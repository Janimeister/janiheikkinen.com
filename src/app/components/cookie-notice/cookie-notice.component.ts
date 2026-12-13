import { DOCUMENT } from '@angular/common';
import { afterNextRender, Component, signal, inject } from '@angular/core';
import { LanguageService } from '../../i18n/language.service';
import { injectStorage } from '../../storage';

/** Set on `<html>` by the script in `index.html` before the page is drawn, and kept in step here. */
export const UNREAD_CLASS = 'privacy-note-unread';
export const CONSENT_KEY = 'cookie-consent';

/**
 * The privacy note: a short line with its dismiss button first and the full text behind
 * "Details". It sits in the page's flow under the header, so it never covers what keyboard
 * focus moves to, and it can't grow taller than the screen.
 *
 * It is in every prerendered page, hidden by CSS unless `<html>` has {@link UNREAD_CLASS}, so
 * neither a visitor who has read it nor one who hasn't sees the page jump once the app starts.
 */
@Component({
  selector: 'app-cookie-notice',
  template: `
    @if (visible()) {
      <aside class="privacy-note" aria-labelledby="privacy-note-title">
        <div class="max-w-3xl mx-auto bg-bg-card border-2 border-ink p-4 shadow-brutal">
          <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
            <div class="flex-1 min-w-[min(100%,14rem)]">
              <h2 id="privacy-note-title" class="text-sm font-bold text-text-primary">
                {{ i18n.t('cookie.title') }}
              </h2>
              <p class="text-xs text-text-secondary leading-relaxed mt-0.5">
                {{ i18n.t('cookie.summary') }}
              </p>
            </div>
            <button
              type="button"
              (click)="accept()"
              class="shrink-0 px-5 py-2 text-sm font-bold border-2 border-ink bg-pop-lime text-ink shadow-brutal-sm brutal-hover brutal-press cursor-pointer"
            >
              {{ i18n.t('cookie.accept') }}
            </button>
          </div>
          <details class="mt-2">
            <summary class="text-xs font-semibold text-text-primary cursor-pointer w-fit">
              {{ i18n.t('cookie.details') }}
            </summary>
            <p class="text-xs text-text-secondary leading-relaxed mt-2">
              {{ i18n.t('cookie.storage') }}
            </p>
            <p class="text-xs text-text-secondary leading-relaxed mt-1">
              {{ i18n.t('cookie.services') }}
            </p>
          </details>
        </div>
      </aside>
    }
  `,
  styles: `
    .privacy-note {
      position: relative;
      z-index: 20;
      /* Clear the fixed header above; the page's own top padding then follows, less this. */
      padding: 5rem 1.5rem 0;
      margin-bottom: -2.5rem;
    }
    /* Where the header wraps onto a second row (see the navbar). */
    @media (max-width: 640px) {
      .privacy-note {
        padding: 7rem 1rem 0;
      }
    }
  `,
})
export class CookieNoticeComponent {
  protected readonly i18n = inject(LanguageService);
  private readonly root = inject(DOCUMENT).documentElement;
  private readonly storage = injectStorage();
  /**
   * Rendered in the prerendered page, where CSS decides whether it shows; once the app runs
   * in the browser it follows what is stored.
   */
  visible = signal(true);

  constructor() {
    afterNextRender(() => this.show(this.storage.get(CONSENT_KEY) !== 'accepted'));
  }

  accept() {
    // Storage may be unavailable (e.g. private browsing) - the notice is still dismissed.
    this.storage.set(CONSENT_KEY, 'accepted');
    this.show(false);
  }

  private show(visible: boolean) {
    this.root.classList.toggle(UNREAD_CLASS, visible);
    this.visible.set(visible);
  }
}
