import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NavigationStart, provideRouter, Router } from '@angular/router';
import { describe, it, expect, vi } from 'vitest';
import { NavbarComponent } from './navbar.component';
import { LanguageService } from '../../i18n/language.service';

@Component({ template: '' })
class TestPage {}

describe('NavbarComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [NavbarComponent],
      providers: [provideRouter([{ path: '**', component: TestPage }])],
    }).compileComponents();
  });

  function setup() {
    const fixture = TestBed.createComponent(NavbarComponent);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const dialog = element.querySelector('dialog')!;
    // jsdom has no modal dialog implementation; browser behavior is covered in e2e.
    dialog.showModal = vi.fn(() => dialog.setAttribute('open', ''));
    dialog.close = vi.fn(() => dialog.removeAttribute('open'));
    return { fixture, element, dialog, component: fixture.componentInstance };
  }

  it('renders a compact header with a home link, language controls and Explore', () => {
    const { element } = setup();
    expect(element.querySelectorAll('nav a.logo')).toHaveLength(1);
    expect(element.querySelector('nav a.logo')?.getAttribute('href')).toBe('/');
    // Each language is a link to the same page at that language's address.
    const languages = [...element.querySelectorAll('nav app-language-toggle a')];
    expect(languages.map((a) => a.getAttribute('href'))).toEqual(['/', '/fi']);
    expect(languages.map((a) => a.getAttribute('aria-current'))).toEqual(['true', null]);
    expect(element.querySelector('nav app-language-toggle')).toBeTruthy();
    expect(element.querySelector('.explore-button')?.getAttribute('aria-expanded')).toBe('false');
    expect(element.querySelector('dialog')?.hasAttribute('open')).toBe(false);
  });

  it('opens, focuses search, locks scrolling, and restores focus and scrolling on close', () => {
    const { fixture, element, component, dialog } = setup();
    const trigger = element.querySelector<HTMLButtonElement>('.explore-button')!;
    document.documentElement.style.overflow = 'auto';
    trigger.focus();
    trigger.click();
    fixture.detectChanges();
    expect(dialog.showModal).toHaveBeenCalledOnce();
    expect(document.activeElement).toBe(element.querySelector('input'));
    expect(document.documentElement.style.overflow).toBe('hidden');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    component.close();
    fixture.detectChanges();
    expect(document.activeElement).toBe(trigger);
    expect(document.documentElement.style.overflow).toBe('auto');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    document.documentElement.style.overflow = '';
  });

  it('does not focus search when opened by a touch tap, so no on-screen keyboard opens', () => {
    const { fixture, element, component } = setup();
    const tap = new MouseEvent('click', { detail: 1 });
    Object.defineProperty(tap, 'pointerType', { value: 'touch' });
    component.open(tap);
    fixture.detectChanges();
    expect(document.activeElement).toBe(element.querySelector('.close-button'));
    component.close();
    const click = new MouseEvent('click', { detail: 1 });
    Object.defineProperty(click, 'pointerType', { value: 'mouse' });
    component.open(click);
    fixture.detectChanges();
    expect(document.activeElement).toBe(element.querySelector('input'));
    component.close();
  });

  it('treats a tap as touch when the click reports mouse, as Safari/WebKit do', () => {
    const { fixture, element } = setup();
    const trigger = element.querySelector<HTMLButtonElement>('.explore-button')!;
    const pointerdown = new Event('pointerdown');
    Object.defineProperty(pointerdown, 'pointerType', { value: 'touch' });
    trigger.dispatchEvent(pointerdown);
    const click = new MouseEvent('click', { detail: 1 });
    Object.defineProperty(click, 'pointerType', { value: 'mouse' });
    trigger.dispatchEvent(click);
    fixture.detectChanges();
    expect(document.activeElement).toBe(element.querySelector('.close-button'));
  });

  it('filters results by keywords and shows a no-results message', () => {
    const { fixture, element, component } = setup();
    component.open();
    const search = element.querySelector('input')!;
    search.value = '  MERGE  ';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(element.querySelectorAll('dialog a')).toHaveLength(1);
    expect(element.querySelector('dialog a')?.getAttribute('href')).toBe('/sorting');
    expect(element.querySelector('[role="status"]')?.textContent).toContain('1 matching pages');
    component.query.set('no-such-page');
    fixture.detectChanges();
    expect(element.querySelectorAll('dialog a')).toHaveLength(0);
    expect(element.querySelector('[role="status"]')?.textContent).toContain('No matching pages');
    component.close();
    component.open();
    fixture.detectChanges();
    expect(search.value).toBe('');
    expect(element.querySelectorAll('dialog a')).toHaveLength(18);
  });

  it('suggests pages while typing part of a name, best match first, with the match marked', () => {
    const { fixture, element, component } = setup();
    component.open();
    const search = element.querySelector('input')!;
    expect(search.getAttribute('role')).toBe('combobox');
    expect(search.getAttribute('aria-expanded')).toBe('false');
    search.value = 'sn';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    const options = [...element.querySelectorAll('[role="listbox"] [role="option"]')];
    expect(options[0].getAttribute('href')).toBe('/snake');
    expect(options[0].querySelector('mark')?.textContent).toBe('Sn');
    expect(options[0].querySelector('strong')?.textContent).toBe('Snake Game');
    expect(options[0].getAttribute('aria-selected')).toBe('true');
    expect(element.querySelector('app-page-directory')).toBeNull();
    expect(search.getAttribute('aria-expanded')).toBe('true');
    expect(search.getAttribute('aria-activedescendant')).toBe(options[0].id);
  });

  it('moves through suggestions with the arrow keys and opens one with Enter', async () => {
    const { fixture, element, component } = setup();
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    component.open();
    const search = element.querySelector('input')!;
    search.value = 's';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    const press = (key: string) => {
      const event = new KeyboardEvent('keydown', { key, cancelable: true });
      search.dispatchEvent(event);
      fixture.detectChanges();
      return event;
    };
    const options = () => [...element.querySelectorAll('[role="option"]')];
    expect(press('ArrowDown').defaultPrevented).toBe(true);
    expect(options()[1].getAttribute('aria-selected')).toBe('true');
    expect(search.getAttribute('aria-activedescendant')).toBe(options()[1].id);
    press('ArrowUp');
    press('ArrowUp');
    // Up from the first suggestion wraps to the last.
    expect(options().at(-1)?.getAttribute('aria-selected')).toBe('true');
    press('ArrowDown');
    press('ArrowDown');
    const second = options()[1].getAttribute('href');
    expect(press('Enter').defaultPrevented).toBe(true);
    expect(navigate).toHaveBeenCalledWith(second);
    expect(component.isOpen()).toBe(false);
  });

  it('starts again from the best match when the search changes, and ignores Enter when empty', () => {
    const { fixture, element, component } = setup();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    component.open();
    const search = element.querySelector('input')!;
    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(navigate).not.toHaveBeenCalled();
    component.onSearch('s');
    component.activeIndex.set(2);
    component.onSearch('sn');
    fixture.detectChanges();
    expect(component.activeIndex()).toBe(0);
    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(navigate).toHaveBeenCalledWith('/snake');
  });

  it('reacts to language changes in labels, groups, and search', async () => {
    const { fixture, element, component } = setup();
    component.open();
    await TestBed.inject(LanguageService).setLanguage('fi');
    component.query.set('eläin');
    fixture.detectChanges();
    expect(element.querySelector('.explore-button')?.textContent).toContain('Tutustu');
    expect(element.querySelector('dialog .group')?.textContent).toBe('Pelit');
    expect(element.querySelectorAll('dialog a')).toHaveLength(1);
    expect(element.querySelector('dialog a')?.getAttribute('href')).toBe('/fi/pet');
    expect(element.querySelector('nav a.logo')?.getAttribute('href')).toBe('/fi');
  });

  it('opens with either keyboard shortcut and cancels cleanly', () => {
    const { component } = setup();
    for (const modifier of ['ctrlKey', 'metaKey']) {
      const shortcut = new KeyboardEvent('keydown', {
        key: 'k',
        [modifier]: true,
        cancelable: true,
      });
      component.onShortcut(shortcut);
      expect(component.isOpen()).toBe(true);
      expect(shortcut.defaultPrevented).toBe(true);
      const cancel = new Event('cancel', { cancelable: true });
      component.onCancel(cancel);
      expect(cancel.defaultPrevented).toBe(true);
      expect(component.isOpen()).toBe(false);
    }
  });

  it('updates the current page on direct navigation and closes after navigation', async () => {
    const { fixture, element, component } = setup();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/sorting?size=20#chart');
    fixture.detectChanges();
    expect(element.querySelector('.current-location')?.textContent).toBe('Sorting Algorithms');
    expect(element.querySelector('a[href="/sorting"]')?.getAttribute('aria-current')).toBe('page');
    component.open();
    await router.navigateByUrl('/third-party-notices');
    fixture.detectChanges();
    expect(component.isOpen()).toBe(false);
    expect(element.querySelector('.current-location')?.textContent).toBe('Third-Party Notices');
  });

  it('keeps the launcher open if it was opened while a page was still loading', async () => {
    const { component } = setup();
    const router = TestBed.inject(Router);
    const subscription = router.events.subscribe((event) => {
      if (event instanceof NavigationStart) component.open();
    });
    await router.navigateByUrl('/weather');
    subscription.unsubscribe();
    expect(component.isOpen()).toBe(true);
  });

  it('only dismisses ordinary link clicks, preserving modified-click behavior', () => {
    const { fixture, element, component } = setup();
    component.open();
    fixture.detectChanges();
    const home = element.querySelector<HTMLAnchorElement>('dialog a[href="/"]')!;
    home.dispatchEvent(new MouseEvent('click', { ctrlKey: true, bubbles: true, cancelable: true }));
    expect(component.isOpen()).toBe(true);
    home.click();
    expect(component.isOpen()).toBe(false);
  });

  it('surprises with an experiment or game other than the current page', async () => {
    const { component } = setup();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/ascii');
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    component.surprise();
    expect([
      '/sorting',
      '/searching',
      '/pathfinding',
      '/chat',
      '/snake',
      '/spora',
      '/evolution',
      '/orbital',
      '/packet-panic',
      '/ascii-abyss',
      '/pet',
    ]).toContain(navigate.mock.calls[0][0]);
  });

  it('restores scrolling when destroyed while open', () => {
    const { fixture, component } = setup();
    component.open();
    fixture.destroy();
    expect(document.documentElement.style.overflow).toBe('');
  });
});
