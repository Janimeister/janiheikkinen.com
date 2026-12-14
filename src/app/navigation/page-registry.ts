import type { Route } from '@angular/router';
import { localizeUrl } from '../i18n/localized-url';
import { SUPPORTED_LANGUAGES, type CoreTranslationKey } from '../i18n/translations';

// Everything the registry names ships in the main bundle, so the launcher never waits for a page.
type TranslationKey = CoreTranslationKey;

export const PAGE_GROUPS = [
  { id: 'everyday', labelKey: 'explore.everyday' },
  { id: 'experiments', labelKey: 'explore.experiments' },
  { id: 'play', labelKey: 'explore.play' },
  { id: 'about', labelKey: 'explore.about' },
] as const satisfies readonly { id: string; labelKey: TranslationKey }[];

export const SITE_NAME = 'Jani Heikkinen';
export const SITE_URL = 'https://janiheikkinen.com';

/** What a route tells the title strategy: its page heading and its meta description. */
export interface PageMeta {
  /** The page's heading, shown before the site name; the home page shows the name alone. */
  titleKey?: TranslationKey;
  metaKey: TranslationKey;
  /** Keeps a page out of search results, e.g. "not found". */
  noindex?: boolean;
}

/** The same heading as the page's `<h1>`, then the site name; the home page is the name alone. */
export function pageTitle(heading: string | null): string {
  return heading ? `${heading} · ${SITE_NAME}` : SITE_NAME;
}

/**
 * The address search engines should index for a path, without query or fragment. Pages are
 * published as `weather.html` and served at `/weather`; only the two home pages, `/` and `/fi/`,
 * are directory indexes and keep their trailing slash.
 */
export function canonicalUrl(url: string): string {
  const path = url.split(/[?#]/)[0].replace(/\/+$/, '');
  return `${SITE_URL}${path === '/fi' ? '/fi/' : path || '/'}`;
}

/** The same page in each language, for `hreflang` links; `x-default` is the English one. */
export function alternateUrls(url: string): { hreflang: string; href: string }[] {
  const english = canonicalUrl(localizeUrl(url, 'en'));
  return [
    ...SUPPORTED_LANGUAGES.map(({ code }) => ({
      hreflang: code,
      href: canonicalUrl(localizeUrl(url, code)),
    })),
    { hreflang: 'x-default', href: english },
  ];
}

export interface SitePage extends PageMeta {
  path: string;
  labelKey: TranslationKey;
  descriptionKey: TranslationKey;
  keywordsKey: TranslationKey;
  group: (typeof PAGE_GROUPS)[number]['id'];
  loadComponent: NonNullable<Route['loadComponent']>;
}

// Add a page here to register its route, launcher entry and homepage card together.
export const SITE_PAGES: readonly SitePage[] = [
  {
    path: '',
    metaKey: 'meta.home',
    labelKey: 'nav.home',
    descriptionKey: 'explore.homeDescription',
    keywordsKey: 'explore.homeKeywords',
    group: 'about',
    loadComponent: () => import('../pages/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'weather',
    titleKey: 'weather.title',
    metaKey: 'meta.weather',
    labelKey: 'nav.weather',
    descriptionKey: 'explore.weatherDescription',
    keywordsKey: 'explore.weatherKeywords',
    group: 'everyday',
    loadComponent: () => import('../pages/weather.component').then((m) => m.WeatherPageComponent),
  },
  {
    path: 'electricity',
    titleKey: 'electricity.title',
    metaKey: 'meta.electricity',
    labelKey: 'electricity.title',
    descriptionKey: 'explore.electricityDescription',
    keywordsKey: 'explore.electricityKeywords',
    group: 'everyday',
    loadComponent: () =>
      import('../pages/electricity.component').then((m) => m.ElectricityPageComponent),
  },
  {
    path: 'trams',
    titleKey: 'trams.title',
    metaKey: 'meta.trams',
    labelKey: 'trams.title',
    descriptionKey: 'explore.tramsDescription',
    keywordsKey: 'explore.tramsKeywords',
    group: 'everyday',
    loadComponent: () => import('../pages/trams.component').then((m) => m.TramsPageComponent),
  },
  {
    path: 'departures',
    titleKey: 'departures.title',
    metaKey: 'meta.departures',
    labelKey: 'departures.title',
    descriptionKey: 'explore.departuresDescription',
    keywordsKey: 'explore.departuresKeywords',
    group: 'everyday',
    loadComponent: () =>
      import('../pages/departures.component').then((m) => m.DeparturesPageComponent),
  },
  {
    path: 'github',
    titleKey: 'github.title',
    metaKey: 'meta.github',
    labelKey: 'github.title',
    descriptionKey: 'explore.githubDescription',
    keywordsKey: 'explore.githubKeywords',
    group: 'about',
    loadComponent: () => import('../pages/github.component').then((m) => m.GithubPageComponent),
  },
  {
    path: 'ascii',
    titleKey: 'ascii.title',
    metaKey: 'meta.ascii',
    labelKey: 'ascii.title',
    descriptionKey: 'explore.asciiDescription',
    keywordsKey: 'explore.asciiKeywords',
    group: 'experiments',
    loadComponent: () => import('../pages/ascii.component').then((m) => m.AsciiArtPageComponent),
  },
  {
    path: 'chat',
    titleKey: 'chat.title',
    metaKey: 'meta.chat',
    labelKey: 'chat.title',
    descriptionKey: 'explore.chatDescription',
    keywordsKey: 'explore.chatKeywords',
    group: 'experiments',
    loadComponent: () => import('../pages/chat.component').then((m) => m.ChatPageComponent),
  },
  {
    path: 'snake',
    titleKey: 'snake.title',
    metaKey: 'meta.snake',
    labelKey: 'snake.title',
    descriptionKey: 'explore.snakeDescription',
    keywordsKey: 'explore.snakeKeywords',
    group: 'play',
    loadComponent: () => import('../pages/snake.component').then((m) => m.SnakePageComponent),
  },
  {
    path: 'spora',
    titleKey: 'spora.title',
    metaKey: 'meta.spora',
    labelKey: 'spora.title',
    descriptionKey: 'explore.sporaDescription',
    keywordsKey: 'explore.sporaKeywords',
    group: 'play',
    loadComponent: () => import('../pages/spora.component').then((m) => m.SporaPageComponent),
  },
  {
    path: 'evolution',
    titleKey: 'evolution.title',
    metaKey: 'meta.evolution',
    labelKey: 'evolution.title',
    descriptionKey: 'explore.evolutionDescription',
    keywordsKey: 'explore.evolutionKeywords',
    group: 'play',
    loadComponent: () =>
      import('../pages/evolution.component').then((m) => m.EvolutionPageComponent),
  },
  {
    path: 'orbital',
    titleKey: 'orbital.title',
    metaKey: 'meta.orbital',
    labelKey: 'orbital.title',
    descriptionKey: 'explore.orbitalDescription',
    keywordsKey: 'explore.orbitalKeywords',
    group: 'play',
    loadComponent: () => import('../pages/orbital.component').then((m) => m.OrbitalPageComponent),
  },
  {
    path: 'packet-panic',
    titleKey: 'packet-panic.title',
    metaKey: 'meta.packet',
    labelKey: 'packet-panic.title',
    descriptionKey: 'explore.packetDescription',
    keywordsKey: 'explore.packetKeywords',
    group: 'play',
    loadComponent: () =>
      import('../pages/packet-panic.component').then((m) => m.PacketPanicPageComponent),
  },
  {
    path: 'ascii-abyss',
    titleKey: 'ascii-abyss.title',
    metaKey: 'meta.abyss',
    labelKey: 'ascii-abyss.title',
    descriptionKey: 'explore.abyssDescription',
    keywordsKey: 'explore.abyssKeywords',
    group: 'play',
    loadComponent: () =>
      import('../pages/ascii-abyss.component').then((m) => m.AsciiAbyssPageComponent),
  },
  {
    path: 'pet',
    titleKey: 'pet.title',
    metaKey: 'meta.pet',
    labelKey: 'pet.title',
    descriptionKey: 'explore.petDescription',
    keywordsKey: 'explore.petKeywords',
    group: 'play',
    loadComponent: () => import('../pages/pet.component').then((m) => m.PetPageComponent),
  },
  {
    path: 'sorting',
    titleKey: 'sorting.title',
    metaKey: 'meta.sorting',
    labelKey: 'sorting.title',
    descriptionKey: 'explore.sortingDescription',
    keywordsKey: 'explore.sortingKeywords',
    group: 'experiments',
    loadComponent: () => import('../pages/sorting.component').then((m) => m.SortingPageComponent),
  },
  {
    path: 'searching',
    titleKey: 'searching.title',
    metaKey: 'meta.searching',
    labelKey: 'algorithms.searching',
    descriptionKey: 'explore.searchingDescription',
    keywordsKey: 'explore.searchingKeywords',
    group: 'experiments',
    loadComponent: () =>
      import('../pages/searching.component').then((m) => m.SearchingPageComponent),
  },
  {
    path: 'pathfinding',
    titleKey: 'pathfinding.title',
    metaKey: 'meta.pathfinding',
    labelKey: 'algorithms.pathfinding',
    descriptionKey: 'explore.pathfindingDescription',
    keywordsKey: 'explore.pathfindingKeywords',
    group: 'experiments',
    loadComponent: () =>
      import('../pages/pathfinding.component').then((m) => m.PathfindingPageComponent),
  },
];

/** Pages outside the launcher, reached from the footer. */
export const NOTICES_PAGE = {
  path: 'third-party-notices',
  titleKey: 'thirdParty.title',
  metaKey: 'meta.thirdParty',
} as const satisfies PageMeta & { path: string };

/** Where the not-found page can be opened directly; the build publishes it as `404.html`. */
export const NOT_FOUND_PATH = '404';

export const NOT_FOUND_PAGE = {
  titleKey: 'notFound.title',
  metaKey: 'meta.home',
  noindex: true,
} as const satisfies PageMeta;
