import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import TestPage from '../components/TestPage';
import { Mat, Message, Reading, Readings } from '../components/ui';
import { LAYOUTS } from '../lib/keyboardLayouts';
import { chatterKeys, createPressTracker } from '../lib/measure';
import { isMac } from '../lib/system';
import { useLocalStorage } from '../hooks/useLocalStorage';

const STUCK_MS = 6000;
const allKeys = Object.values(LAYOUTS).flatMap(l => l.keys);
const nameOf = code => allKeys.find(key => key.code === code)?.label ?? code;
const listed = codes => {
    const names = codes.map(nameOf);
    return names.length > 12 ? `${names.slice(0, 12).join('  ')}  and ${names.length - 12} more` : names.join('  ');
};

export default function KeyboardTest() {
    const tracker = useRef(null);
    tracker.current ??= createPressTracker({ chatterExempt: ['Escape'] });
    const [snap, setSnap] = useState(() => tracker.current.snapshot());
    const [last, setLast] = useState(null);
    const [listening, setListening] = useState(true);
    const [stuck, setStuck] = useState(null);
    const [caps, setCaps] = useState(null);
    const [layoutId, setLayoutId] = useLocalStorage('kitworthy-layout', isMac() ? 'macbook' : 'laptop');
    const lastEscape = useRef(0);

    const layout = LAYOUTS[layoutId] ?? LAYOUTS.laptop;
    const refresh = useCallback(() => setSnap(tracker.current.snapshot()), []);

    // The real letters on this keyboard (AZERTY, QWERTZ and so on), where the browser knows them.
    useEffect(() => {
        let live = true;
        navigator.keyboard?.getLayoutMap?.().then(map => live && setCaps(map)).catch(() => {});
        return () => { live = false; };
    }, []);

    useEffect(() => {
        if (!listening) return undefined;
        const typingElsewhere = e => e.target.closest?.('input, textarea, select');
        const down = e => {
            if (typingElsewhere(e) || !e.code) return;
            // Leave shortcuts such as Ctrl+R alone, but stop single keys from moving the page.
            if (!(e.ctrlKey || e.metaKey || e.altKey) || ['Alt', 'Control', 'Meta'].includes(e.key)) e.preventDefault();
            if (e.repeat) return;
            if (e.code === 'Escape') {
                const gap = e.timeStamp - lastEscape.current;
                lastEscape.current = e.timeStamp;
                if (gap < 500 && gap > 60) {
                    setListening(false);
                    tracker.current.releaseAll();
                    return;
                }
            }
            tracker.current.down(e.code, e.timeStamp);
            setLast({ key: e.key === ' ' ? 'Space' : e.key, code: e.code });
            refresh();
        };
        const up = e => {
            if (typingElsewhere(e) || !e.code) return;
            tracker.current.up(e.code, e.timeStamp);
            // macOS does not report other keys being released while Cmd is held.
            if (e.key === 'Meta') tracker.current.releaseAll();
            refresh();
        };
        const leave = () => { tracker.current.releaseAll(); refresh(); };
        addEventListener('keydown', down);
        addEventListener('keyup', up);
        addEventListener('blur', leave);
        const watch = setInterval(() => {
            const longest = tracker.current.heldLongest(performance.now());
            setStuck(longest && longest.ms > STUCK_MS ? longest.id : null);
        }, 500);
        return () => {
            removeEventListener('keydown', down);
            removeEventListener('keyup', up);
            removeEventListener('blur', leave);
            clearInterval(watch);
        };
    }, [listening, refresh]);

    const clear = () => { tracker.current.reset(); setLast(null); setStuck(null); refresh(); };

    const { missing, tested, extra } = useMemo(() => {
        const known = new Set(layout.codes);
        return {
            missing: layout.codes.filter(c => !snap.tested.has(c)),
            tested: layout.codes.filter(c => snap.tested.has(c)).length,
            extra: [...snap.tested].filter(c => !known.has(c)),
        };
    }, [layout, snap.tested]);

    const chatter = chatterKeys(snap);
    const concern = stuck ? `${nameOf(stuck)} has been down for a while. If you are not holding it, it is stuck.`
        : chatter.length ? `Repeatedly typed twice from one press: ${listed(chatter)}. The gap was under 40 ms, too quick for a finger. Cleaning the switch sometimes fixes it, otherwise the switch is wearing out.` : null;

    return (
        <TestPage id="keyboard" title="Test your keyboard" intro="Press every key once. A key that turns blue was heard. A key that never changes colour was not." concern={concern}
            findings={[['Keys heard', `${tested} of ${layout.codes.length} (${layout.name})`], ['Not heard', tested && missing.length ? listed(missing) : null], ['Most keys at once', snap.maxHeld || null], ['Typed twice', chatter.length ? listed(chatter) : null]]}>
            <div className="space-y-4">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <label className="block w-64 max-w-full">
                        <span className="mb-1 block text-sm text-soft">Your keyboard</span>
                        <select className="field" value={layoutId in LAYOUTS ? layoutId : 'laptop'} onChange={e => { setLayoutId(e.target.value); e.target.blur(); }}>
                            {Object.entries(LAYOUTS).map(([id, l]) => <option key={id} value={id}>{l.name}</option>)}
                        </select>
                    </label>
                    <button type="button" className="btn-plain" onClick={e => { clear(); e.currentTarget.blur(); }}>Start again</button>
                </div>

                <Mat>
                    <div className="overflow-x-auto pb-2">
                        <Board layout={layout} snap={snap} caps={caps} />
                    </div>
                    <div className="mt-4 flex min-h-12 flex-wrap items-center justify-between gap-3">
                        <p aria-live="off" className="text-lg">
                            {last ? <><strong className="text-2xl">{last.key}</strong> <span className="ml-2">({last.code})</span></> : 'Waiting for a key'}
                        </p>
                        {listening
                            ? <p>Tab is being tested too. Press Esc twice quickly to get it back.</p>
                            : <button type="button" className="btn-main" onClick={e => { setListening(true); e.currentTarget.blur(); }}>Listen to the keyboard again</button>}
                    </div>
                </Mat>
            </div>

            {!snap.presses && matchMedia('(pointer: coarse)').matches && <Message title="Testing from a phone or tablet?">Plug in or pair a keyboard first. The keyboard on the screen does not count, and you can skip this test without one.</Message>}

            <Readings>
                <Reading label="Keys heard" value={`${tested} of ${layout.codes.length}`} tone={missing.length ? undefined : 'works'} />
                <Reading label="Most keys held at once" value={snap.maxHeld || null} note={snap.maxHeld >= 6 ? 'Good for games' : 'Hold several to find the limit'} />
                <Reading label="Keys that typed twice" value={chatter.length} tone={chatter.length ? 'problem' : undefined} note="Repeated, from a single press" />
                <Reading label="Fastest double press" value={snap.fastest} unit="ms" />
            </Readings>

            {tested >= 20 && missing.length > 0 && missing.length <= 40 && (
                <p className="max-w-prose"><strong>Not heard yet:</strong> <span className="break-words">{listed(missing)}</span></p>
            )}
            {extra.length > 0 && <p className="max-w-prose text-soft">Also heard, but not on this drawing: {extra.join(', ')}. Another keyboard above may match yours better.</p>}

            <Message title="Some keys never reach a web page">
                Fn works inside the keyboard. The Windows or Cmd key, Print Screen, volume and brightness keys are often taken by the system first. If one of those never turns blue, try what it normally does before calling it broken.
            </Message>
        </TestPage>
    );
}

function Board({ layout, snap, caps }) {
    const pct = (v, of) => `${(v / of) * 100}%`;
    return (
        <div role="img" aria-label={`${layout.name} keyboard. ${snap.tested.size} keys heard so far.`} className="relative" style={{ aspectRatio: `${layout.width} / ${layout.height}`, minWidth: `${layout.width * 2.1}rem`, containerType: 'inline-size' }}>
            {layout.keys.map(key => {
                const held = snap.held.has(key.code);
                const bad = snap.chatter.has(key.code);
                const heard = snap.tested.has(key.code);
                const real = !key.silent && /^(Key|Digit|Minus|Equal|Bracket|Back(slash|quote)|Semicolon|Quote|Comma|Period|Slash|Intl)/.test(key.code) ? caps?.get(key.code) : null;
                const label = real ? real.toUpperCase() : key.label;
                const look = held ? 'bg-ink text-shell' : bad ? 'bg-problem text-shell' : heard ? 'bg-live text-on-live' : key.silent ? 'border-2 border-dashed border-ink/50' : 'bg-shell';
                return (
                    <div key={`${key.code}-${key.x}`} className="absolute p-[0.15cqw]" style={{ left: pct(key.x, layout.width), top: pct(key.y, layout.height), width: pct(key.w, layout.width), height: pct(key.h, layout.height) }}>
                        <div className={`flex h-full w-full items-start overflow-hidden rounded-[0.5cqw] px-[0.6cqw] py-[0.35cqw] font-semibold leading-tight ${look}`}
                            style={{ fontSize: `clamp(9px, ${label.length > 1 ? 19 / layout.width : 24 / layout.width}cqw, 17px)`, transform: held ? 'translateY(1px)' : undefined, clipPath: key.iso ? 'polygon(0 0, 100% 0, 100% 100%, 17% 100%, 17% 49%, 0 49%)' : undefined }}>
                            {label}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
