import { DOCUMENT } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import {
  dungeon,
  finished,
  flash,
  FLOORS,
  MAX_LIFE,
  STEPS,
  walk,
  WIDTH,
  type Direction,
  type Notice,
} from '../ascii-abyss/dungeon';
import { PageHeaderComponent } from '../components/shared/page-header.component';
import { registerTranslations } from '../i18n/dictionaries';
import { LanguageService } from '../i18n/language.service';
import { ASCII_ABYSS_EN } from '../i18n/pages/ascii-abyss.en';

registerTranslations('en', ASCII_ABYSS_EN);

const shortcuts: Record<string, Direction> = {
  arrowup: 'up',
  arrowdown: 'down',
  arrowleft: 'left',
  arrowright: 'right',
  w: 'up',
  a: 'left',
  s: 'down',
  d: 'right',
};
const colors: Record<string, string> = {
  '@': 'hero',
  S: 'shade',
  k: 'key',
  '>': 'exit',
  $: 'gold',
  '+': 'life',
  '#': 'wall',
  '.': 'floor',
};

@Component({
  selector: 'app-ascii-abyss-page',
  imports: [PageHeaderComponent],
  templateUrl: './ascii-abyss.component.html',
  styleUrl: './ascii-abyss.component.css',
  host: { '(window:keydown)': 'keyDown($event)' },
})
export class AsciiAbyssPageComponent {
  readonly i18n = inject(LanguageService);
  private readonly document = inject(DOCUMENT);
  readonly floors = FLOORS;
  readonly maxLife = MAX_LIFE;
  readonly run = signal(dungeon(13));
  readonly done = computed(() => finished(this.run()));
  readonly directions = [
    { id: 'up', arrow: '↑' },
    { id: 'left', arrow: '←' },
    { id: 'right', arrow: '→' },
    { id: 'down', arrow: '↓' },
  ] as const;
  readonly legend = [
    ['@', 'hero'],
    ['k', 'key'],
    ['>', 'exit'],
    ['S', 'shade'],
    ['+', 'life'],
    ['$', 'gold'],
  ] as const;
  readonly map = computed(() => {
    const { tiles, shadows, player, light } = this.run();
    return tiles.map((tile, i) => {
      const glyph = i === player ? '@' : shadows.includes(i) ? 'S' : tile;
      const dx = (i % WIDTH) - (player % WIDTH),
        dy = Math.floor(i / WIDTH) - Math.floor(player / WIDTH);
      const lit = dx * dx + dy * dy <= (light ? 36 : 8);
      // Keep the outline of each wall, leaving deeper rock in darkness.
      if (
        glyph === '#' &&
        !Object.values(STEPS).some((delta) => tiles[i + delta] && tiles[i + delta] !== '#')
      )
        return { glyph: ' ', style: 'rock' };
      return { glyph, style: colors[glyph] + (lit ? ' lit' : '') };
    });
  });
  readonly message = computed(() => {
    const notice: Notice = this.run().notice;
    if (notice === 'key') return this.i18n.t('ascii-abyss.unlocked');
    return this.i18n.t(`ascii-abyss.${notice}`);
  });
  readonly surroundings = computed(() => {
    const g = this.run();
    return this.directions
      .map(({ id }) => {
        const to = g.player + STEPS[id];
        const glyph = this.map()[to].glyph;
        const label = this.legend.find(([symbol]) => symbol === glyph);
        const name = label?.[1] ?? (g.tiles[to] === '#' ? 'stone' : 'path');
        return this.i18n.t(`ascii-abyss.${id}`) + ' ' + this.i18n.t(`ascii-abyss.${name}`);
      })
      .join(', ');
  });

  move(dir: Direction) {
    this.run.update((g) => walk(g, dir));
  }
  light() {
    this.run.update(flash);
  }
  keyDown(event: KeyboardEvent) {
    if (
      event.defaultPrevented ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      this.done() ||
      this.document.querySelector('dialog[open]') ||
      (event.target instanceof Element &&
        event.target.closest('input, textarea, select, [contenteditable]'))
    )
      return;
    const key = event.key.toLowerCase();
    if (key === 'f') this.light();
    else if (Object.hasOwn(shortcuts, key)) this.move(shortcuts[key]);
    else return;
    event.preventDefault();
  }
  restart() {
    this.run.set(dungeon(this.run().seed));
  }
  newDungeon() {
    const offset = 1 + Math.floor(Math.random() * 9998);
    this.run.set(dungeon(1 + ((this.run().seed - 1 + offset) % 9999)));
  }
}
