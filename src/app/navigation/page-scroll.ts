import { DOCUMENT, ViewportScroller } from '@angular/common';
import {
  DestroyRef,
  inject,
  provideEnvironmentInitializer,
  type EnvironmentProviders,
} from '@angular/core';
import {
  NavigationEnd,
  NavigationStart,
  Router,
  Scroll,
  withInMemoryScrolling,
} from '@angular/router';
import { pageOfUrl } from '../i18n/localized-url';
import { injectIsBrowser } from '../platform';

const INSTANT: ScrollOptions = { behavior: 'instant' };

/**
 * What the router does with the scroll position and focus when the address changes:
 * - Opening another page starts it at the top, with focus on its heading, as a page load would.
 * - Back and Forward restore the position and, when visible, the control that had focus.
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

    // Use the same history entry ids as the router's saved scroll positions. Keep only a
    // selector because the old page and its DOM nodes are destroyed on navigation.
    const targets = new Map<number, string>();
    let shownId = 0;
    let shownPage: string | null = null;
    let changed = false;
    let restoredId = 0;
    let pending: AbortController | undefined;

    const subscription = router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        pending?.abort();
        const active = document.activeElement;
        if (shownId && active?.closest('main, app-footer')) {
          const href = active.getAttribute('href');
          if (href) targets.set(shownId, `a[href="${CSS.escape(href)}"]`);
          else if (active.id) targets.set(shownId, `#${CSS.escape(active.id)}`);
        }
        restoredId = event.restoredState?.navigationId ?? 0;
        return;
      }
      if (event instanceof NavigationEnd) {
        const page = pageOfUrl(event.urlAfterRedirects);
        changed = shownPage !== null && page !== shownPage;
        shownPage = page;
        shownId = event.id;
        return;
      }
      // Scroll is dispatched asynchronously. Ignore it if another navigation has begun.
      if (
        !(event instanceof Scroll) ||
        event.routerEvent.id !== shownId ||
        router.currentNavigation()
      )
        return;

      if (event.position) {
        const target = changed ? targets.get(restoredId) : undefined;
        targets.delete(restoredId);
        pending = restorePosition(document, scroller, event.position, target);
      } else if (changed) {
        scroller.scrollToPosition([0, 0], INSTANT);
        focusPage(document);
      }
    });
    inject(DestroyRef).onDestroy(() => {
      pending?.abort();
      subscription.unsubscribe();
    });
  });
}

/** A loading placeholder can be much shorter than the page that was left. */
function restorePosition(
  document: Document,
  scroller: ViewportScroller,
  position: [number, number],
  selector?: string,
): AbortController | undefined {
  const restore = () => {
    scroller.scrollToPosition(position, INSTANT);
    if (Math.abs(scroller.getScrollPosition()[1] - position[1]) > 1) return false;

    if (selector) restoreFocus(document, selector);
    return true;
  };
  if (restore()) return;

  // Retry only on layout changes, and yield as soon as the visitor takes control.
  const controller = new AbortController();
  const stop = () => controller.abort();
  const observer = new ResizeObserver(() => {
    if (restore()) stop();
  });
  observer.observe(document.body);
  const timeout = setTimeout(stop, 10_000);
  controller.signal.addEventListener('abort', () => {
    clearTimeout(timeout);
    observer.disconnect();
  });
  for (const event of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
    document.addEventListener(event, stop, {
      capture: true,
      passive: true,
      signal: controller.signal,
    });
  }
  return controller;
}

/** Restore a visible control without moving the viewport back to an off-screen heading. */
function restoreFocus(document: Document, selector: string): void {
  if (document.activeElement?.closest('app-navbar')) return;
  const target = document.querySelector<HTMLElement>(`:is(main, app-footer) ${selector}`);
  if (!target) return;
  const box = target.getBoundingClientRect();
  const header = document.querySelector('app-navbar nav')?.getBoundingClientRect().bottom ?? 0;
  if (box.bottom > header && box.top < document.documentElement.clientHeight) {
    target.focus({ preventScroll: true });
  }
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
