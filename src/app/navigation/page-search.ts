import type { CoreTranslationKey } from '../i18n/translations';
import { PAGE_GROUPS, SITE_PAGES, type SitePage } from './page-registry';

type Translate = (key: CoreTranslationKey) => string;

/** A run of a page's name, marked when it is the part the visitor typed. */
export interface NamePart {
  text: string;
  match: boolean;
}

export interface PageSuggestion {
  page: SitePage;
  name: string;
  /** The name split so the typed part can be highlighted. */
  nameParts: NamePart[];
  groupLabelKey: (typeof PAGE_GROUPS)[number]['labelKey'];
}

/** How well a typed word fits a page; lower is better. */
const FIT = { nameStart: 0, nameWordStart: 1, nameInside: 2, elsewhere: 3 } as const;

/** Lower case without accents, so `saa` finds "Sää" and `elain` finds "eläin". */
function fold(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();
}

/** `text` folded, with the index in `text` that each folded character came from. */
function foldWithIndex(text: string): { folded: string; origin: number[] } {
  let folded = '';
  const origin: number[] = [];
  let index = 0;
  for (const char of text) {
    for (const part of fold(char)) {
      folded += part;
      for (let i = 0; i < part.length; i++) origin.push(index);
    }
    index += char.length;
  }
  origin.push(text.length);
  return { folded, origin };
}

/** Where `word` starts a word of `text`, else where it first appears; -1 if nowhere. */
function bestIndex(text: string, word: string): number {
  let index = text.indexOf(word);
  const first = index;
  while (index > 0 && /[\p{L}\p{N}]/u.test(text[index - 1])) index = text.indexOf(word, index + 1);
  return index === -1 ? first : index;
}

/**
 * Pages whose name, address, description, keywords or category contain every typed word, best
 * first: names that start with what was typed, then names with a word that does, then names that
 * contain it, then pages that match only by description or keywords. Ties keep registry order.
 */
export function suggestPages(query: string, translate: Translate): PageSuggestion[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const suggestions: (PageSuggestion & { score: number; order: number })[] = [];
  SITE_PAGES.forEach((page, order) => {
    const group = PAGE_GROUPS.find((group) => group.id === page.group)!;
    const name = translate(page.labelKey);
    const { folded, origin } = foldWithIndex(name);
    const elsewhere = fold(
      [
        page.path,
        translate(page.descriptionKey),
        translate(page.keywordsKey),
        translate(group.labelKey),
      ].join(' '),
    );
    const ranges: [number, number][] = [];
    let score = 0;
    for (const word of words) {
      const index = bestIndex(folded, word);
      if (index === 0) score += FIT.nameStart;
      else if (index > 0 && !/[\p{L}\p{N}]/u.test(folded[index - 1])) score += FIT.nameWordStart;
      else if (index > 0) score += FIT.nameInside;
      else if (elsewhere.includes(word)) score += FIT.elsewhere;
      else return;
      if (index >= 0) ranges.push([origin[index], origin[index + word.length]]);
    }
    suggestions.push({
      page,
      name,
      nameParts: splitName(name, ranges),
      groupLabelKey: group.labelKey,
      score,
      order,
    });
  });
  return suggestions
    .sort((a, b) => a.score - b.score || a.order - b.order)
    .map(({ score: _score, order: _order, ...suggestion }) => suggestion);
}

/** `name` cut into plain and matched runs; overlapping matches merge. */
function splitName(name: string, ranges: [number, number][]): NamePart[] {
  const matched = new Array<boolean>(name.length).fill(false);
  for (const [start, end] of ranges) matched.fill(true, start, end);
  const parts: NamePart[] = [];
  for (let i = 0; i < name.length; i++) {
    const last = parts[parts.length - 1];
    if (last && last.match === matched[i]) last.text += name[i];
    else parts.push({ text: name[i], match: matched[i] });
  }
  return parts;
}
