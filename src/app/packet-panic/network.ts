export const ROUTERS = [
  { name: 'A', capacity: 2, latency: 1 },
  { name: 'B', capacity: 3, latency: 2 },
  { name: 'C', capacity: 4, latency: 3 },
];

export interface Burst {
  traffic: number[];
  offline: number | null;
}

function stage(loads: number[][], failures: Record<number, number>) {
  const bursts = loads.map((traffic, i): Burst => ({ traffic, offline: failures[i + 1] ?? null }));
  const total = loads.flat().reduce((a, b) => a + b, 0);
  return { bursts, total, goal: Math.ceil(total * 0.95) };
}

export const STAGES = [
  stage(
    [
      [2, 3, 4],
      [4, 2, 3],
      [2, 4, 3],
      [1, 2, 2],
      [3, 2, 4],
      [2, 3, 2],
      [4, 2, 3],
      [2, 4, 3],
    ],
    { 4: 2 },
  ),
  stage(
    [
      [4, 3, 2],
      [3, 3, 3],
      [2, 1, 3],
      [4, 2, 2],
      [2, 4, 3],
      [3, 1, 2],
      [3, 2, 4],
      [4, 3, 2],
      [2, 3, 1],
      [2, 4, 3],
    ],
    { 3: 0, 6: 1, 9: 2 },
  ),
  stage(
    [
      [3, 4, 2],
      [2, 3, 4],
      [2, 2, 2],
      [3, 1, 1],
      [4, 2, 3],
      [3, 3, 2],
      [4, 2, 1],
      [3, 4, 2],
      [2, 3, 4],
      [2, 2, 2],
      [1, 4, 1],
      [4, 3, 2],
    ],
    { 3: 2, 4: 2, 7: 0, 10: 1, 11: 1 },
  ),
];

export function newNetwork() {
  return { round: 0, queues: [0, 0, 0], delivered: 0, lost: 0, latency: 0 };
}
export type Network = ReturnType<typeof newNetwork>;

export function incoming(burst: Burst, routes: number[]) {
  const loads = [0, 0, 0];
  routes.forEach((router, i) => (loads[router] += burst.traffic[i]));
  return loads;
}

// Queued packets get priority. One round in the buffer adds two latency
// units. No packet can survive a second wait within the four-unit deadline.
function process(state: Network, loads: number[], offline: number | null): Network {
  const next = { ...state, queues: [0, 0, 0] };
  ROUTERS.forEach(({ capacity, latency }, i) => {
    const slots = offline === i ? 0 : capacity;
    const buffered = state.queues[i];
    const old = Math.min(slots, buffered);
    const fresh = Math.min(slots - old, loads[i]);
    const waiting = loads[i] - fresh;
    next.delivered += old + fresh;
    next.latency += old * (latency + 2) + fresh * latency;
    if (latency + 2 <= 4) next.queues[i] = waiting;
    next.lost += buffered - old + waiting - next.queues[i];
  });
  return next;
}

export function advance(stage: (typeof STAGES)[number], state: Network, routes: number[]) {
  const burst = stage.bursts[state.round];
  if (!burst) return state;
  const next = process(state, incoming(burst, routes), burst.offline);
  next.round++;
  // Drain the buffers once after the last burst, with all routers restored.
  return next.round === stage.bursts.length ? process(next, [0, 0, 0], null) : next;
}

export function points(state: Network) {
  return 10 * state.delivered - state.latency;
}
