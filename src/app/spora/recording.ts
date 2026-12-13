import { challenge, decode, encode, type Route } from './simulation';

// One departure fits in three base-36 digits (1200 ticks × 9 destinations).
// The same versioned format works for local saves and read-only replay links.
export function recording(day: string, routes: Route[]) {
  const data = encode(routes)
    .map((entries) =>
      entries.map(([tick, to]) => (tick * 9 + to).toString(36).padStart(3, '0')).join(''),
    )
    .join('.');
  return 'v1-' + day + '-' + data;
}

export function readRecording(value: string | null) {
  if (!value || value.length > 480) return null;
  const match = /^v1-(\d{4}-\d{2}-\d{2})-([a-z0-9.]+)$/.exec(value);
  if (!match) return null;
  const [, day, data] = match;
  const date = new Date(day);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== day) return null;
  const routes = data.split('.');
  if (routes.some((r) => !r || r.length % 3 !== 0)) return null;
  const inputs = routes.map((r) =>
    Array.from({ length: r.length / 3 }, (_, i) => {
      const code = parseInt(r.slice(i * 3, i * 3 + 3), 36);
      return [Math.floor(code / 9), code % 9];
    }),
  );
  const night = challenge(day);
  const history = decode(night, inputs);
  return history && { night, history };
}
