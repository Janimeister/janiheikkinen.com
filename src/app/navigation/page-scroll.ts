import { DOCUMENT, ViewportScroller } from '@angular/common';
import {
  DestroyRef,
  inject,
  provideEnvironmentInitializer,
  type EnvironmentProviders,
} from '@angular/core';
import { NavigationEnd, Router, Scroll, withInMemoryScrolling } from '@angular/router';
import { pageOfUrl } from '../i18n/localized-url';
import { injectIsBrowser } from '../platform';

const INSTANT: ScrollOptions = { behavior: 'instant' };

/**
 * What the router does with the scroll position and focus when the address changes:
 * - Opening another page starts it at the top, with focus on its heading, as a page load would.
 * - Back and Forward return to where the visitor was on that page.
 * - A change that stays on the same page (a query parameter such as the departure stop, or the
 *   language) leaves both alone.
 *
 * Pass the result to `provideRouter()`; add {@link providePageFocus} to the app's providers.
 */
export function withPageScrolling() {
  // The router records positions and reports each navigation as a `Scroll` event; it scrolls
  // nothing itself, because it can't tell a new page from a new query on the same one.
  return withInMemoryScrolling({
    scrollPositionRestoration: 'disabled',
    anchorScrolling: 'disabled',
  });
}

/** Acts on the router's `Scroll` events as {@link withPageScrolling} describes. */
export function providePageFocus(): EnvironmentProviders {
  return provideEnvironmentInitializer(() => {
    if (!injectIsBrowser()) return;
    const router = inject(Router);
    const scroller = inject(ViewportScroller);
    const document = inject(DOCUMENT);

    // The browser's own restoration runs before the page is drawn and lands short of the spot.
    scroller.setHistoryScrollRestoration('manual');

    /** Each finished navigation, by id: whether it opened another page than the one before. */
    const changedPage = new Map<number, boolean>();
    let shownPage: string | null = null;

    const subscription = router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        const page = pageOfUrl(event.urlAfterRedirects);
        changedPage.set(event.id, shownPage !== null && page !== shownPage);
        shownPage = page;
        return;
      }
      if (!(event instanceof Scroll) || !(event.routerEvent instanceof NavigationEnd)) return;
      const id = event.routerEvent.id;
      const changed = changedPage.get(id) ?? false;
      changedPage.delete(id);

      if (event.position) {
        scroller.scrollToPosition(event.position, INSTANT);
      } else if (changed) {
        scroller.scrollToPosition([0, 0], INSTANT);
      }
      if (changed) focusPage(document);
    });
    inject(DestroyRef).onDestroy(() => subscription.unsubscribe());
  });
}

/**
 * Moves focus to the new page's heading, unless it is in the header, which stays: the Explore
 * button the launcher hands focus back to, or the home link. Scrolling is left to the caller.
 */
export function focusPage(document: Document): void {
  const main = document.querySelector('main');
  if (!main) return;
  const active = document.activeElement;
  if (active?.isConnected && active.closest('app-navbar')) return;

  const target = main.querySelector<HTMLElement>('h1') ?? main;
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
}
