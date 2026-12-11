import { DOCUMENT } from '@angular/common';
import type { HttpResourceRef } from '@angular/common/http';
import { computed, DestroyRef, inject, linkedSignal, type Signal } from '@angular/core';
import { injectIsBrowser } from './platform';

/** How often an open, visible tab checks whether its data is due for a refresh. */
export const LIVE_CHECK_MS = 30_000;

export interface LiveDataOptions {
  /** Reload once the data is this old, in ms. */
  maxAge: number;
  /**
   * Reload sooner when this says the data no longer covers what the page needs (say, today's
   * prices once the day has turned), but at most once every `retryAfter` ms.
   */
  outdated?: () => boolean;
  retryAfter?: number;
  /**
   * What the data is for (a location, say). Data loaded for one key is never shown for another,
   * so a page that changes it starts from its loading state, not someone else's data.
   */
  key?: () => unknown;
}

export interface LiveData<T> {
  /** The latest data that loaded, kept on screen while a refresh is under way or has failed. */
  readonly value: Signal<T | undefined>;
  /** When `value` arrived, in ms; null before anything has. */
  readonly updated: Signal<number | null>;
  /** The latest refresh failed, so `value` is older than it should be. */
  readonly failed: Signal<boolean>;
  /** Reloads now, unless a request is already in flight. */
  refresh(): void;
}

interface Loaded<T> {
  key: unknown;
  value: T;
  updated: number;
}

/**
 * Keeps an `httpResource` up to date in a tab that stays open: it reloads the data when it is
 * `maxAge` old, checking every {@link LIVE_CHECK_MS} while the tab is visible and as soon as a
 * hidden tab is shown again, so a hidden tab makes no requests. A refresh that fails leaves the
 * last data that loaded on screen, with `failed` set. Call it in an injection context.
 */
export function liveData<T>(
  resource: HttpResourceRef<T | undefined>,
  options: LiveDataOptions,
): LiveData<T> {
  const document = inject(DOCUMENT);
  const key = options.key ?? (() => null);

  const loaded = linkedSignal<{ key: unknown; value: T | undefined }, Loaded<T> | null>({
    source: () => ({ key: key(), value: resource.hasValue() ? resource.value() : undefined }),
    computation: (source, previous) => {
      if (source.value !== undefined) {
        return { key: source.key, value: source.value, updated: Date.now() };
      }
      const kept = previous?.value;
      return kept && kept.key === source.key ? kept : null;
    },
  });

  /** When a request was last started, so a failing source is retried at a steady pace. */
  let lastTry = Date.now();
  let lastEarlyTry = 0;
  const refresh = () => {
    if (resource.isLoading()) return;
    lastTry = Date.now();
    resource.reload();
  };

  if (injectIsBrowser()) {
    const check = () => {
      if (document.visibilityState !== 'visible' || resource.isLoading()) return;
      const now = Date.now();
      if (now - lastTry >= options.maxAge) {
        refresh();
      } else if (
        loaded() &&
        options.outdated?.() &&
        now - Math.max(lastTry, lastEarlyTry) >= (options.retryAfter ?? options.maxAge)
      ) {
        lastEarlyTry = now;
        refresh();
      }
    };
    const timer = setInterval(check, LIVE_CHECK_MS);
    document.addEventListener('visibilitychange', check);
    inject(DestroyRef).onDestroy(() => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    });
  }

  return {
    value: computed(() => loaded()?.value),
    updated: computed(() => loaded()?.updated ?? null),
    failed: computed(() => !!loaded() && resource.status() === 'error'),
    refresh,
  };
}
