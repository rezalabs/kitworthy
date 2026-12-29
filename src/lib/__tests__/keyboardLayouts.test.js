import { describe, expect, it } from 'vitest';
import { LAYOUTS } from '../keyboardLayouts';

describe.each(Object.entries(LAYOUTS))('layout %s', (_, layout) => {
    it('uses each key code once', () => {
        expect(new Set(layout.codes).size).toBe(layout.codes.length);
    });
    it('has no overlapping keys', () => {
        const hits = [];
        layout.keys.forEach((a, i) => layout.keys.slice(i + 1).forEach(b => {
            const overlap = a.x < b.x + b.w - 0.01 && b.x < a.x + a.w - 0.01 && a.y < b.y + b.h - 0.01 && b.y < a.y + a.h - 0.01;
            // The L-shaped Enter key is stored as its bounding box, with its lower left cut away.
            if (overlap && !a.iso && !b.iso) hits.push(`${a.code} and ${b.code}`);
        }));
        expect(hits).toEqual([]);
    });
});

it('has the right number of keys', () => {
    expect(LAYOUTS.ansi.codes).toHaveLength(104);
    expect(LAYOUTS.iso.codes).toHaveLength(105);
    expect(LAYOUTS.tkl.codes).toHaveLength(87);
    expect(LAYOUTS.c60.codes).toHaveLength(61);
});
