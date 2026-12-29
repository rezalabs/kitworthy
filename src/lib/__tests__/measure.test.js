import { describe, expect, it } from 'vitest';
import { chatterKeys, createPressTracker, loudness, median, nearestRate, offsetFromBeat, pollingRate, refreshRate } from '../measure';

describe('createPressTracker', () => {
    it('counts a held key once', () => {
        const t = createPressTracker();
        t.down('KeyA', 0); t.down('KeyA', 30); t.down('KeyA', 60);
        expect(t.snapshot().presses).toBe(1);
    });
    it('flags a press that follows its own release too fast', () => {
        const t = createPressTracker();
        t.down('KeyA', 0); t.up('KeyA', 80); t.down('KeyA', 92);
        expect(t.snapshot().chatter.get('KeyA')).toBe(1);
        expect(t.snapshot().fastest).toBe(null);
    });
    it('does not flag a quick human double press, or two different keys', () => {
        const t = createPressTracker();
        t.down('KeyA', 0); t.up('KeyA', 60); t.down('KeyB', 65); t.up('KeyB', 100); t.down('KeyA', 130);
        expect(t.snapshot().chatter.size).toBe(0);
        expect(t.snapshot().fastest).toBe(130);
    });
    it('remembers the most keys held together', () => {
        const t = createPressTracker();
        t.down('a', 0); t.down('b', 1); t.down('c', 2); t.up('a', 3); t.down('d', 4);
        expect(t.snapshot().maxHeld).toBe(3);
    });
    it('accepts keys that only report being released', () => {
        const t = createPressTracker();
        t.up('PrintScreen', 5);
        expect(t.snapshot().tested.has('PrintScreen')).toBe(true);
    });
    it('does not flag exempt keys such as the Escape shortcut', () => {
        const t = createPressTracker({ chatterExempt: ['Escape'] });
        t.down('Escape', 0); t.up('Escape', 80); t.down('Escape', 90);
        expect(t.snapshot().chatter.size).toBe(0);
    });
});

describe('timing', () => {
    const every = (ms, n) => Array.from({ length: n }, (_, i) => i * ms);
    it('reads polling rate and ignores pauses', () => {
        expect(pollingRate(every(1, 100))).toBe(1000);
        expect(pollingRate([...every(8, 40), ...every(8, 40).map(t => t + 5000)])).toBe(125);
        expect(pollingRate([0, 1])).toBe(0);
        expect(nearestRate(940)).toBe(1000);
    });
    it('reads refresh rate through a dropped frame', () => {
        expect(refreshRate([0, 7, 14, 21, 60, 67, 74])).toBe(143);
    });
    it('measures taps on both sides of the beat', () => {
        expect(offsetFromBeat(1980, 0, 500)).toEqual({ beat: 4, offset: -20 });
        expect(offsetFromBeat(2050, 0, 500)).toEqual({ beat: 4, offset: 50 });
    });
    it('finds the middle value', () => {
        expect(median([3, 1, 2])).toBe(2);
        expect(median([])).toBe(null);
    });
});

describe('chatter evidence', () => {
    it('needs repeated events before reporting a key', () => {
        const t = createPressTracker();
        t.down('KeyA', 0); t.up('KeyA', 80); t.down('KeyA', 90);
        expect(chatterKeys(t.snapshot())).toEqual([]);
        t.up('KeyA', 200); t.down('KeyA', 210);
        expect(chatterKeys(t.snapshot())).toEqual(['KeyA']);
    });
});

describe('loudness', () => {
    it('reads silence, half scale and clipping', () => {
        expect(loudness(new Float32Array(8)).rms).toBe(-100);
        expect(loudness(new Float32Array(8).fill(0.5)).peak).toBeCloseTo(-6.02, 1);
        expect(loudness(new Float32Array(8).fill(1)).clipped).toBe(true);
    });
});
