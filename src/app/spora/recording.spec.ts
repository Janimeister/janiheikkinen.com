import { describe, expect, it } from 'vitest';
import { readRecording, recording } from './recording';
import { challenge, Simulation } from './simulation';

describe('SPORA replay links', () => {
  it('round-trips an entire shift including saved turns and waits', () => {
    const night = challenge('2026-03-29');
    const game = new Simulation(night);
    game.choose(1);
    game.choose(0);
    game.finish();
    const second = new Simulation(night, [game.route]);
    second.choose(4);
    second.finish();
    const history = [game.route, second.route];
    const saved = recording(night.day, history);
    expect(readRecording(saved)).toEqual({ night, history });
  });

  it('ignores malformed dates, empty loops and illegal turns', () => {
    for (const input of [
      null,
      '',
      'v1-2026-02-31-001',
      'v1-2026-10-09-001.',
      'v1-2026-10-09-000',
      'v1-2026-10-09-01',
      'v1-2026-10-09-' + '001'.repeat(200),
    ]) {
      expect(readRecording(input)).toBeNull();
    }
  });
});
