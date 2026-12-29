/** Pure measuring code, kept free of React and the DOM so it can be tested. */

/**
 * Tracks presses of keys or buttons. A switch that is wearing out "chatters":
 * one press reaches the computer as two, a few milliseconds apart, which is far
 * faster than a finger can let go and press again.
 */
export function createPressTracker({ chatterMs = 40, chatterExempt = [] } = {}) {
    let state;
    const exempt = new Set(chatterExempt);
    const reset = () => {
        state = { presses: 0, tested: new Set(), held: new Map(), releasedAt: new Map(), pressedAt: new Map(), chatter: new Map(), maxHeld: 0, fastest: null };
    };
    reset();
    return {
        reset,
        down(id, time) {
            if (state.held.has(id)) return false;
            const released = state.releasedAt.get(id);
            const pressed = state.pressedAt.get(id);
            const chattering = !exempt.has(id) && released !== undefined && time - released < chatterMs;
            if (chattering) {
                state.chatter.set(id, (state.chatter.get(id) ?? 0) + 1);
            } else if (pressed !== undefined && time - pressed < 500) {
                state.fastest = Math.min(state.fastest ?? Infinity, Math.round(time - pressed));
            }
            state.presses++;
            state.tested.add(id);
            state.held.set(id, time);
            state.pressedAt.set(id, time);
            state.maxHeld = Math.max(state.maxHeld, state.held.size);
            return true;
        },
        up(id, time) {
            // Some keys (Print Screen on Windows) only ever report being released.
            if (!state.held.has(id) && !state.tested.has(id)) {
                state.presses++;
                state.tested.add(id);
            }
            state.held.delete(id);
            state.releasedAt.set(id, time);
        },
        releaseAll() { state.held.clear(); },
        heldLongest(now) {
            let found = null;
            for (const [id, since] of state.held) if (!found || since < found.since) found = { id, since };
            return found && { id: found.id, ms: now - found.since };
        },
        snapshot: () => ({
            presses: state.presses,
            tested: new Set(state.tested),
            held: new Set(state.held.keys()),
            chatter: new Map(state.chatter),
            maxHeld: state.maxHeld,
            fastest: state.fastest,
        }),
    };
}

/** Keys with chatter seen at least `min` times, so one noisy sample does not claim a worn switch. */
export const chatterKeys = (snapshot, min = 2) => [...snapshot.chatter.entries()].filter(([, count]) => count >= min).map(([id]) => id);

const RATES = [60, 90, 125, 250, 500, 1000, 2000, 4000, 8000];

/** Reports per second from event timestamps, ignoring gaps where the mouse was still. */
export function pollingRate(times, maxGap = 40) {
    let total = 0;
    let n = 0;
    for (let i = 1; i < times.length; i++) {
        const gap = times[i] - times[i - 1];
        if (gap >= 0 && gap < maxGap) { total += gap; n++; }
    }
    return total > 0 && n >= 10 ? Math.round((n / total) * 1000) : 0;
}

export const nearestRate = hz => RATES.reduce((a, b) => (Math.abs(Math.log(b / hz)) < Math.abs(Math.log(a / hz)) ? b : a));

export const median = values => {
    if (!values.length) return null;
    const s = [...values].sort((a, b) => a - b);
    const mid = s.length >> 1;
    return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

/** Signed distance from a tap to the closest beat. Early taps are negative. */
export const offsetFromBeat = (tap, firstBeat, interval) => {
    const beats = Math.max(0, Math.round((tap - firstBeat) / interval));
    return { beat: beats, offset: tap - (firstBeat + beats * interval) };
};

/** Peak and average loudness of a block of samples, in decibels below full scale. */
export function loudness(samples) {
    let sum = 0;
    let peak = 0;
    for (let i = 0; i < samples.length; i++) {
        const v = Math.abs(samples[i]);
        sum += v * v;
        if (v > peak) peak = v;
    }
    const db = v => (v > 0 ? Math.max(-100, 20 * Math.log10(v)) : -100);
    return { rms: db(Math.sqrt(sum / samples.length)), peak: db(peak), clipped: peak >= 0.99 };
}

/** Refresh rate from animation frame timestamps, using the median so one slow frame does not count. */
export function refreshRate(times) {
    const gaps = [];
    for (let i = 1; i < times.length; i++) gaps.push(times[i] - times[i - 1]);
    const m = median(gaps.filter(g => g > 0));
    return m ? Math.round(1000 / m) : 0;
}
