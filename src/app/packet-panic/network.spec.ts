import { describe, it, expect } from 'vitest';
import { STAGES, newNetwork, advance, points } from './network';

describe('Packet Panic', () => {
  it('charges latency and serves buffered packets before new arrivals', () => {
    const first = advance(STAGES[0], newNetwork(), [0, 0, 2]);
    expect(first).toEqual({ round: 1, queues: [3, 0, 0], delivered: 6, latency: 14, lost: 0 });
    const next = advance(STAGES[0], first, [2, 0, 1]);
    expect(next).toEqual({ round: 2, queues: [2, 0, 0], delivered: 15, latency: 38, lost: 1 });
    expect(points(next)).toBe(112);
    expect(first.queues).toEqual([3, 0, 0]);
  });
  it('drops overflow on the slow router and keeps a failed fast router buffered for one burst', () => {
    const stage = STAGES[1];
    let s = advance(stage, newNetwork(), [2, 2, 2]);
    expect(s.lost).toBe(5);
    s = advance(stage, s, [1, 2, 0]);
    s = advance(stage, s, [0, 0, 0]);
    expect(s.queues).toEqual([6, 0, 0]);
    expect(s.lost).toBe(6);
    s = advance(stage, s, [2, 1, 1]);
    expect(s.lost).toBe(10);
  });
  const solutions = [
    '012 201 021 110 102 210 201 201',
    '210 210 221 210 021 220 102 210 010 021',
    '120 012 110 100 201 201 211 120 012 220 020 210',
  ];
  STAGES.forEach((stage, i) => {
    it('can beat stage ' + (i + 1) + ' and accounts for every packet', () => {
      let s = newNetwork(),
        total = 0;
      for (const row of solutions[i].split(' ')) {
        total += stage.bursts[s.round].traffic.reduce((a, b) => a + b, 0);
        s = advance(stage, s, [...row].map(Number));
        expect(s.delivered + s.lost + s.queues.reduce((a, b) => a + b, 0)).toBe(total);
      }
      expect(s.queues).toEqual([0, 0, 0]);
      expect(s.delivered).toBeGreaterThanOrEqual(stage.goal);
      expect(total).toBe(stage.total);
      expect(advance(stage, s, [0, 1, 2])).toBe(s);
      expect(
        stage.bursts.reduce((s) => advance(stage, s, [0, 1, 2]), newNetwork()).delivered,
      ).toBeLessThan(stage.goal);
    });
  });
});
