import { describe, expect, it } from 'vitest';
import { EN_TRANSLATIONS } from '../i18n/translations';
import { FI_TRANSLATIONS } from '../i18n/translations.fi';
import { routes } from '../app.routes';
import { SITE_PAGES } from './page-registry';

describe('Page registry', () => {
  it('registers unique destinations with routes and complete bilingual metadata', () => {
    expect(new Set(SITE_PAGES.map((page) => page.path)).size).toBe(SITE_PAGES.length);
    for (const page of SITE_PAGES) {
      expect(routes.find((route) => route.path === page.path)?.loadComponent).toBe(
        page.loadComponent,
      );
      const keys = [page.labelKey, page.descriptionKey, page.keywordsKey, page.metaKey];
      for (const key of page.titleKey ? [...keys, page.titleKey] : keys) {
        expect(EN_TRANSLATIONS[key]).toBeTruthy();
        expect(FI_TRANSLATIONS[key]).toBeTruthy();
      }
    }
  });
});
