import { describe, expect, it } from 'vitest';
import { EN_TRANSLATIONS } from '../i18n/translations';
import { FI_TRANSLATIONS } from '../i18n/translations.fi';
import { suggestPages } from './page-search';

const en = (key: keyof typeof EN_TRANSLATIONS) => EN_TRANSLATIONS[key];
const fi = (key: keyof typeof FI_TRANSLATIONS) => FI_TRANSLATIONS[key];
const paths = (query: string, translate: (key: keyof typeof EN_TRANSLATIONS) => string = en) =>
  suggestPages(query, translate).map((suggestion) => suggestion.page.path);

describe('suggestPages', () => {
  it('suggests nothing for a blank search and nothing that does not match', () => {
    expect(suggestPages('   ', en)).toEqual([]);
    expect(suggestPages('no-such-page', en)).toEqual([]);
  });

  it('suggests pages from part of their name, ignoring case', () => {
    expect(paths('WEA')).toEqual(['weather']);
    expect(paths('path')).toEqual(['pathfinding']);
    expect(paths('ma')).toContain('trams');
  });

  it('lists names that start with the typed text first, then names containing it', () => {
    // "Sorting", "SPORA" and "Snake" start with "s"; "ASCII", "Electricity" and others only contain it.
    expect(paths('s').slice(0, 4)).toEqual(['snake', 'spora', 'sorting', 'searching']);
    // "Tram Map" has a word that starts with "map"; the rest match by description or keywords.
    expect(paths('ar')[0]).toBe('ascii');
    expect(paths('map')[0]).toBe('trams');
  });

  it('still finds pages by description, keywords and category, after name matches', () => {
    expect(paths('forecast')).toEqual(['weather']);
    expect(paths('dijkstra')).toEqual(['pathfinding']);
    expect(paths('MERGE algorithms')).toEqual(['sorting']);
    expect(paths('Everyday')).toEqual(['weather', 'electricity', 'trams', 'departures']);
    expect(paths('binary search')).toContain('searching');
  });

  it('ignores accents, so Finnish words can be typed without them', () => {
    expect(paths('saa', fi)[0]).toBe('weather');
    expect(paths('LÄMPÖTILA', fi)[0]).toBe('weather');
    expect(paths('elain', fi)).toEqual(['pet']);
  });

  it('marks the typed part of each name for highlighting', () => {
    expect(suggestPages('ather', en)[0].nameParts).toEqual([
      { text: 'We', match: false },
      { text: 'ather', match: true },
    ]);
    expect(suggestPages('map tr', en)[0].nameParts).toEqual([
      { text: 'Tr', match: true },
      { text: 'am ', match: false },
      { text: 'Map', match: true },
    ]);
    // Accents are kept in the name even when the search left them out.
    expect(suggestPages('saa', fi)[0].nameParts).toEqual([{ text: 'Sää', match: true }]);
    // A match outside the name highlights nothing.
    expect(suggestPages('forecast', en)[0].nameParts).toEqual([{ text: 'Weather', match: false }]);
  });

  it('names the category each suggestion belongs to', () => {
    expect(suggestPages('snake', en)[0].groupLabelKey).toBe('explore.play');
  });
});
