import { describe, expect, it } from 'vitest';
import { summarizePlan } from '../reportSummary';
import { reportText } from '../reportText';

describe('summarizePlan', () => {
    it('keeps earlier plan results out of the selected checklist', () => {
        const devices = {
            keyboard: { verdict: 'ok' },
            mouse: { verdict: 'ok' },
            camera: { verdict: 'skip' },
            microphone: { verdict: 'skip' },
            speakers: { verdict: 'skip' },
            gamepad: { verdict: 'issue' },
        };
        const summary = summarizePlan(['camera', 'microphone', 'speakers'], devices);

        expect(summary.currentIds).toEqual(['camera', 'microphone', 'speakers']);
        expect(summary.earlierIds).toEqual(['keyboard', 'mouse', 'gamepad']);
        expect(summary.headline).toBe('Nothing tested yet');
        expect(summary.tested).toBe(0);
        expect(summary.skipped).toEqual(['camera', 'microphone', 'speakers']);
        expect(summary.untested).toEqual([]);
    });

    it('reports problems only from the selected checklist', () => {
        const devices = {
            keyboard: { verdict: 'issue' },
            camera: { verdict: 'ok' },
            microphone: { verdict: 'issue' },
        };

        expect(summarizePlan(['camera', 'microphone'], devices).headline).toBe('One problem: microphone');
    });

    it('only says everything works when every selected check was tested', () => {
        expect(summarizePlan(['camera', 'microphone'], { camera: { verdict: 'ok' }, microphone: { verdict: 'ok' } }).headline)
            .toBe('Everything you tested works');
        expect(summarizePlan(['camera', 'microphone'], { camera: { verdict: 'ok' }, microphone: { verdict: 'skip' } }).headline)
            .toBe('No problems so far');
    });
});

describe('reportText', () => {
    it('lists earlier results in their own section', () => {
        const text = reportText({
            headline: 'No problems so far',
            label: '',
            date: '2026-12-29',
            ids: ['camera', 'microphone'],
            earlierIds: ['keyboard'],
            devices: {
                camera: { verdict: 'ok', findings: [['Picture', '1280 × 720']] },
                microphone: { verdict: 'skip' },
                keyboard: { verdict: 'issue', note: 'Broken key' },
            },
            system: [],
        });

        expect(text).toMatch(/^No problems so far/);
        expect(text).toContain('Camera: Works');
        expect(text).toContain('\nEarlier results\nKeyboard: Has a problem. Broken key');
    });

    it('does not print a draft note before a verdict is chosen', () => {
        const text = reportText({
            headline: 'Nothing tested yet',
            label: '',
            date: '2026-12-29',
            ids: ['camera'],
            devices: { camera: { note: 'Half typed' } },
            system: [],
        });

        expect(text).toContain('Camera: Not tested\n');
        expect(text).not.toContain('Half typed');
    });
});
