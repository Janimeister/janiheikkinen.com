import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { CookieNoticeComponent, UNREAD_CLASS } from './cookie-notice.component';
import { LanguageService } from '../../i18n/language.service';

describe('CookieNoticeComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    document.documentElement.classList.remove(UNREAD_CLASS);
    await TestBed.configureTestingModule({
      imports: [CookieNoticeComponent],
    }).compileComponents();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.documentElement.classList.remove(UNREAD_CLASS);
  });

  it('should create', () => {
    const fixture = TestBed.createComponent(CookieNoticeComponent);
    expect(fixture.componentInstance).toBeTruthy();
  });

  /** The notice reads its stored consent once the page has rendered in a browser. */
  function render() {
    const fixture = TestBed.createComponent(CookieNoticeComponent);
    fixture.detectChanges();
    fixture.detectChanges();
    return fixture;
  }

  it('should leave showing it to CSS until it has checked for stored consent', () => {
    // Prerendered with the page; the head script in index.html decides whether it shows.
    const fixture = TestBed.createComponent(CookieNoticeComponent);
    expect(fixture.componentInstance.visible()).toBe(true);
    expect(document.documentElement.classList).not.toContain(UNREAD_CLASS);
  });

  it('should be visible when no consent stored', () => {
    expect(render().componentInstance.visible()).toBe(true);
    expect(document.documentElement.classList).toContain(UNREAD_CLASS);
  });

  it('should not be visible when consent is already stored', () => {
    localStorage.setItem('cookie-consent', 'accepted');
    const fixture = render();
    expect(fixture.componentInstance.visible()).toBe(false);
    expect(fixture.nativeElement.querySelector('aside')).toBeNull();
    expect(document.documentElement.classList).not.toContain(UNREAD_CLASS);
  });

  it('should hide and store consent when accept is called', () => {
    const component = render().componentInstance;
    expect(component.visible()).toBe(true);

    component.accept();

    expect(component.visible()).toBe(false);
    expect(localStorage.getItem('cookie-consent')).toBe('accepted');
    expect(document.documentElement.classList).not.toContain(UNREAD_CLASS);
  });

  it('should show and still dismiss when reading the storage property throws', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });
    const component = render().componentInstance;
    expect(component.visible()).toBe(true);
    component.accept();
    expect(component.visible()).toBe(false);
  });

  it('should show when getItem throws, and dismiss when setItem throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Full', 'QuotaExceededError');
    });
    const component = render().componentInstance;
    expect(component.visible()).toBe(true);
    component.accept();
    expect(component.visible()).toBe(false);
  });

  it('should put the dismiss button before the details, which hold the full note', () => {
    const aside = render().nativeElement.querySelector('aside') as HTMLElement;
    const button = aside.querySelector('button')!;
    const details = aside.querySelector('details')!;
    expect(button.compareDocumentPosition(details) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(details.textContent).toContain('localStorage');
  });

  it('should render the accept button when visible', () => {
    const fixture = render();
    const button = fixture.nativeElement.querySelector('button');
    expect(button).toBeTruthy();
    expect(button.textContent.trim()).toBe('Got it');
  });

  it('should be a labelled landmark that names the third-party services', () => {
    const fixture = render();
    const aside = fixture.nativeElement.querySelector('aside') as HTMLElement;
    expect(aside).toBeTruthy();
    const title = aside.querySelector(`#${aside.getAttribute('aria-labelledby')}`);
    expect(title?.textContent).toContain('Privacy note');
    for (const service of [
      'Open-Meteo',
      'Cloudflare',
      'GitHub',
      'catfact.ninja',
      'HSL',
      'Hugging Face',
    ]) {
      expect(aside.textContent).toContain(service);
    }
    expect(aside.textContent).toContain('tram map view');
  });

  it('should translate notice text when language changes', async () => {
    const fixture = TestBed.createComponent(CookieNoticeComponent);
    const language = TestBed.inject(LanguageService);

    await language.setLanguage('fi');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Tietosuoja');
    expect(fixture.nativeElement.querySelector('button').textContent.trim()).toBe('Selvä');
  });
});
