import { afterEach, describe, expect, it, vi } from 'vitest';
import { safeStorage } from './storage';

const blocked = () => {
  throw new DOMException('Blocked', 'SecurityError');
};

describe('safeStorage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('reads, writes and removes through localStorage', () => {
    const storage = safeStorage(window);
    expect(storage.get('key')).toBeNull();
    expect(storage.set('key', 'value')).toBe(true);
    expect(localStorage.getItem('key')).toBe('value');
    expect(storage.get('key')).toBe('value');
    storage.remove('key');
    expect(localStorage.getItem('key')).toBeNull();
  });

  it('survives a localStorage getter that throws', () => {
    const view = Object.defineProperty({}, 'localStorage', { get: blocked }) as Window;
    const storage = safeStorage(view);
    expect(storage.get('key')).toBeNull();
    expect(storage.set('key', 'value')).toBe(false);
    expect(() => storage.remove('key')).not.toThrow();
  });

  it('survives a getItem that throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
    const storage = safeStorage(window);
    expect(storage.get('key')).toBeNull();
    expect(storage.set('key', 'value')).toBe(true);
  });

  it('survives a setItem or removeItem that throws', () => {
    localStorage.setItem('key', 'kept');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Full', 'QuotaExceededError');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(blocked);
    const storage = safeStorage(window);
    expect(storage.set('key', 'value')).toBe(false);
    expect(() => storage.remove('key')).not.toThrow();
    expect(storage.get('key')).toBe('kept');
  });

  it('reads as empty without a window, as while prerendering', () => {
    const storage = safeStorage(null);
    expect(storage.get('key')).toBeNull();
    expect(storage.set('key', 'value')).toBe(false);
  });
});
