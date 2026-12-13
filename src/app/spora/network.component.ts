import { Component, input, output } from '@angular/core';
import { adjacent, END, STOPS, type Simulation } from './simulation';

const points = [
  [106, 77],
  [351, 53],
  [596, 80],
  [98, 212],
  [346, 203],
  [619, 219],
  [136, 354],
  [356, 361],
  [576, 342],
].map(([x, y]) => ({ x, y }));

export function networkView(game: Simulation, active: boolean, locked: boolean) {
  const stops = points.map((point, i) => ({
    ...point,
    name: STOPS[i],
    waiting: game.queues[i].length,
    here: active && game.origin === i,
    queued: game.queued === i,
    selectable: active && !locked && adjacent(game.origin, i) && game.option(i).trip.end <= END,
  }));
  const trams = game.trams.map((tram, i) => {
    const from = points[tram.stop];
    const to = points[tram.trip?.to ?? tram.stop];
    const elapsed = tram.trip
      ? (game.tick - tram.trip.start) / (tram.trip.end - tram.trip.start)
      : 0;
    // Ease away from the stop and brake before arrival.
    const progress = elapsed * elapsed * (3 - 2 * elapsed);
    const player = active && tram === game.player;
    return {
      player,
      x: from.x + (to.x - from.x) * progress,
      y: from.y + (to.y - from.y) * progress,
      visible: player || !!tram.trip,
      color: player ? 'var(--color-pop-yellow)' : 'var(--color-line-' + (i + 2) + ')',
    };
  });
  return { stops, trams, origin: points[game.origin] };
}

@Component({
  selector: 'app-spora-network',
  templateUrl: './network.component.html',
  host: { class: 'block relative' },
})
export class NetworkComponent {
  readonly view = input.required<ReturnType<typeof networkView>>();
  readonly selectStop = output<number>();
  readonly edges = points.flatMap((from, i) =>
    points.filter((_, j) => j > i && adjacent(i, j)).map((to) => ({ from, to })),
  );
}
