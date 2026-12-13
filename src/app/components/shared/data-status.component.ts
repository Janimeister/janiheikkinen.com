import { Component, computed, inject, input, output } from '@angular/core';
import { LanguageService } from '../../i18n/language.service';

/** The look of the small option buttons used across the data pages. */
const BUTTON_CLASS =
  'inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold text-ink bg-bg-card border-2 border-ink shadow-brutal-sm brutal-hover brutal-press transition-transform cursor-pointer disabled:opacity-50 disabled:cursor-wait';

/**
 * When a page's live data last arrived, whether the latest refresh failed (leaving that older
 * data on screen), and a button to refresh it now.
 */
@Component({
  selector: 'app-data-status',
  template: `
    <span
      class="text-xs"
      [class]="failed() ? 'text-red-400 font-semibold' : 'text-text-secondary'"
      data-testid="data-updated"
      >{{ i18n.t(failed() ? 'common.refreshFailed' : 'common.updated', { time: time() }) }}</span
    >
    <button type="button" [class]="buttonClass" [disabled]="refreshing()" (click)="refresh.emit()">
      <span aria-hidden="true">↻</span> {{ i18n.t(failed() ? 'common.retry' : 'common.refresh') }}
    </button>
  `,
  host: { class: 'flex flex-wrap items-center gap-x-3 gap-y-2' },
})
export class DataStatusComponent {
  protected readonly i18n = inject(LanguageService);
  protected readonly buttonClass = BUTTON_CLASS;

  /** When the data on screen arrived, in ms. */
  readonly updated = input.required<number>();
  /** The current time in ms, so the label can say when "today" is. */
  readonly now = input.required<number>();
  readonly failed = input(false);
  readonly refreshing = input(false);
  readonly refresh = output<void>();

  /** "14:05" today; with the weekday on any other day, so day-old data can't pass for fresh. */
  protected readonly time = computed(() => {
    const updated = new Date(this.updated());
    const now = new Date(this.now());
    const sameDay = updated.toDateString() === now.toDateString();
    return updated.toLocaleString(this.i18n.locale(), {
      ...(sameDay ? {} : { weekday: 'short' }),
      hour: '2-digit',
      minute: '2-digit',
    });
  });
}
