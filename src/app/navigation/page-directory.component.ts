import { Component, inject, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LanguageService } from '../i18n/language.service';
import { PAGE_GROUPS, SITE_PAGES } from './page-registry';

/** A plain click follows the link here; a modified one opens a new tab or window instead. */
export function opensInPlace(event: MouseEvent): boolean {
  return event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
}

/** Every launcher page under its category, in registry order. */
export const PAGE_DIRECTORY = PAGE_GROUPS.map((group) => ({
  ...group,
  pages: SITE_PAGES.filter((page) => page.group === group.id),
}));

@Component({
  selector: 'app-page-directory',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <div class="page-groups">
      @for (group of groups; track group.id) {
        <section>
          <h3>{{ i18n.t(group.labelKey) }}</h3>
          <ul>
            @for (page of group.pages; track page.path) {
              <li>
                <a
                  class="brutal-hover brutal-press"
                  [routerLink]="i18n.path('/' + page.path)"
                  routerLinkActive="current-page"
                  [routerLinkActiveOptions]="{
                    paths: 'exact',
                    queryParams: 'ignored',
                    matrixParams: 'ignored',
                    fragment: 'ignored',
                  }"
                  ariaCurrentWhenActive="page"
                  (click)="onSelect($event)"
                >
                  <span
                    ><strong>{{ i18n.t(page.labelKey) }}</strong>
                    <span class="description">{{ i18n.t(page.descriptionKey) }}</span></span
                  >
                  <span aria-hidden="true">→</span>
                </a>
              </li>
            }
          </ul>
        </section>
      }
    </div>
  `,
  styles: `
    .page-groups {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1.5rem;
    }
    h3 {
      font-family: var(--font-mono);
      font-size: 0.8rem;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      margin-bottom: 0.65rem;
    }
    ul {
      display: grid;
      gap: 0.65rem;
    }
    a {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 0.75rem;
      padding: 0.85rem;
      border: 2px solid var(--color-ink);
      background: var(--color-bg-card);
      color: var(--color-ink);
      text-decoration: none;
      min-height: 72px;
    }
    a:hover {
      background: var(--color-pop-yellow);
      box-shadow: var(--shadow-brutal-sm);
    }
    a.current-page {
      background: var(--color-pop-pink);
    }
    strong {
      font-size: 0.95rem;
    }
    .description {
      display: block;
      margin-top: 0.2rem;
      font-size: 0.8rem;
      overflow-wrap: anywhere;
    }
    @media (max-width: 540px) {
      .page-groups {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class PageDirectoryComponent {
  protected readonly i18n = inject(LanguageService);
  readonly selected = output<void>();
  protected readonly groups = PAGE_DIRECTORY;

  onSelect(event: MouseEvent): void {
    if (opensInPlace(event)) this.selected.emit();
  }
}
