import { DOCUMENT } from '@angular/common';
import { inject } from '@angular/core';

/**
 * The browser's `localStorage`, made safe to touch. Reading the `window.localStorage` property
 * itself throws a `SecurityError` when the visitor blocks site data, and `getItem`, `setItem`
 * and `removeItem` can each throw too (a full quota, a private window). None of that may stop
 * the app: a read that fails reads as nothing stored, and a write that fails is dropped, so the
 * caller keeps its in-memory value for this visit.
 */
export interface SafeStorage {
  /** The stored value, or null when there is none or storage can't be read. */
  get(key: string): string | null;
  /** Stores `value`; false when storage refused it. */
  set(key: string, value: string): boolean;
  remove(key: string): void;
}

/** Guards `view.localStorage`, looking the property up again on every call. */
export function safeStorage(view: Pick<Window, 'localStorage'> | null | undefined): SafeStorage {
  const storage = (): Storage | null => {
    try {
      return view?.localStorage ?? null;
    } catch {
      return null;
    }
  };
  return {
    get(key) {
      try {
        return storage()?.getItem(key) ?? null;
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        const store = storage();
        if (!store) return false;
        store.setItem(key, value);
        return true;
      } catch {
        return false;
      }
    },
    remove(key) {
      try {
        storage()?.removeItem(key);
      } catch {
        // Nothing to undo: the value just stays.
      }
    },
  };
}

/** This document's guarded `localStorage`. While prerendering there is none, so reads are empty. */
export function injectStorage(): SafeStorage {
  return safeStorage(inject(DOCUMENT).defaultView);
}
