import { useCallback, useEffect, useRef, useState } from 'react';
import TestPage from '../components/TestPage';
import { Choice, Mat, Message, Reading, Readings } from '../components/ui';
import { chatterKeys, createPressTracker, median, nearestRate, pollingRate } from '../lib/measure';
import { useTestTimer } from '../hooks/useTestTimer';
import { useLocalStorage } from '../hooks/useLocalStorage';

const BUTTONS = ['Left', 'Middle', 'Right', 'Back', 'Forward'];
const MODES = [{ id: 'check', label: 'Buttons and wheel' }, { id: 'polling', label: 'Polling rate' }, { id: 'speed', label: 'Click speed' }, { id: 'reaction', label: 'Reaction time' }];

export default function MouseTest() {
    const [mode, setMode] = useState('check');
    const [found, setFound] = useState({});
    const learn = useCallback(patch => setFound(f => ({ ...f, ...patch })), []);

    const concern = found.chatter ? `The ${found.chatter} button keeps clicking twice from one press. That is a usual sign of a worn switch.`
        : found.bounce >= 3 ? `The wheel jumped backwards ${found.bounce} times while turning. Dust in the wheel often causes this. Try blowing it out.` : null;

    return (
        <TestPage id="mouse" title="Test your mouse or trackpad" intro="Click every button, turn the wheel both ways and draw a few circles on the mat." concern={concern}
            findings={[['Buttons heard', found.buttons], ['Wheel', found.wheel], ['Polling rate', found.polling], ['Clicks per second', found.cps], ['Reaction time', found.reaction]]}>
            <Choice label="Mouse test" options={MODES} value={mode} onChange={setMode} />
            {mode === 'check' && <Check learn={learn} />}
            {mode === 'polling' && <Polling learn={learn} />}
            {mode === 'speed' && <ClickSpeed learn={learn} />}
            {mode === 'reaction' && <Reaction learn={learn} />}
        </TestPage>
    );
}

function Check({ learn }) {
    const tracker = useRef(null);
    tracker.current ??= createPressTracker({ chatterMs: 45 });
    const [snap, setSnap] = useState(() => tracker.current.snapshot());
    const [wheel, setWheel] = useState({ up: 0, down: 0, side: 0, bounce: 0 });
    const [doubles, setDoubles] = useState(0);
    const mat = useRef(null);
    const canvas = useRef(null);

    useEffect(() => {
        const el = mat.current;
        const c = canvas.current;
        const ctx = c.getContext('2d');
        const refresh = () => setSnap(tracker.current.snapshot());

        const fit = () => {
            const dpr = devicePixelRatio || 1;
            c.width = Math.round(c.clientWidth * dpr);
            c.height = Math.round(c.clientHeight * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.lineWidth = 2.5;
            ctx.lineCap = 'round';
        };
        const sized = new ResizeObserver(fit);
        sized.observe(c);

        let from = null;
        const move = e => {
            const box = c.getBoundingClientRect();
            ctx.strokeStyle = `rgb(${getComputedStyle(document.documentElement).getPropertyValue('--live')})`;
            ctx.beginPath();
            const events = e.getCoalescedEvents?.() ?? [];
            for (const p of events.length ? events : [e]) {
                const at = [p.clientX - box.left, p.clientY - box.top];
                if (from) { ctx.moveTo(...from); ctx.lineTo(...at); }
                from = at;
            }
            ctx.stroke();
        };
        const leave = () => { from = null; };
        const down = e => {
            if (e.button === 1 || e.button > 2) e.preventDefault();
            tracker.current.down(e.button, e.timeStamp);
            refresh();
        };
        const up = e => {
            if (e.button > 2) e.preventDefault(); // Back and forward would leave the page.
            if (tracker.current.snapshot().held.has(e.button)) { tracker.current.up(e.button, e.timeStamp); refresh(); }
        };
        const lastTurn = { dir: 0, at: 0 };
        const turn = e => {
            e.preventDefault();
            const vertical = Math.abs(e.deltaY) >= Math.abs(e.deltaX);
            const dir = Math.sign(e.deltaY);
            // Turning a wheel, then turning back within a tenth of a second, is the wheel's sensor and not a finger.
            const bounced = vertical && dir && lastTurn.dir && dir !== lastTurn.dir && e.timeStamp - lastTurn.at < 60;
            if (vertical && dir) Object.assign(lastTurn, { dir, at: e.timeStamp });
            setWheel(w => ({ up: w.up + (vertical && dir < 0), down: w.down + (vertical && dir > 0), side: w.side + !vertical, bounce: w.bounce + Boolean(bounced) }));
        };
        const stop = e => e.preventDefault();
        const dbl = () => setDoubles(n => n + 1);
        const blur = () => { tracker.current.releaseAll(); refresh(); };
        const on = [[el, 'pointermove', move], [el, 'pointerleave', leave], [el, 'mousedown', down], [window, 'mouseup', up], [el, 'wheel', turn, { passive: false }], [el, 'contextmenu', stop], [el, 'auxclick', stop], [el, 'dblclick', dbl], [window, 'blur', blur]];
        on.forEach(([t, ...a]) => t.addEventListener(...a));
        return () => { sized.disconnect(); on.forEach(([t, ...a]) => t.removeEventListener(...a)); };
    }, []);

    const repeated = chatterKeys(snap);
    const chattering = repeated.map(b => BUTTONS[b]?.toLowerCase()).filter(Boolean);
    useEffect(() => {
        const buttons = [...snap.tested].sort().map(b => BUTTONS[b] ?? `Button ${b + 1}`).join(', ');
        learn({
            ...(buttons && { buttons }),
            ...(chattering.length && { chatter: chattering.join(' and ') }),
            ...((wheel.up || wheel.down) && { wheel: wheel.up && wheel.down ? 'Both ways' : wheel.up ? 'Up only' : 'Down only', bounce: wheel.bounce }),
        });
    }, [snap, wheel, learn, chattering.join()]); // eslint-disable-line react-hooks/exhaustive-deps

    const clear = () => {
        tracker.current.reset();
        setSnap(tracker.current.snapshot());
        setWheel({ up: 0, down: 0, side: 0, bounce: 0 });
        setDoubles(0);
        learn({ buttons: null, chatter: null, wheel: null, bounce: 0 });
        const c = canvas.current;
        c.getContext('2d').clearRect(0, 0, c.width, c.height);
    };
    const look = b => (snap.held.has(b) ? 'fill-ink' : snap.chatter.has(b) ? 'fill-problem' : snap.tested.has(b) ? 'fill-live' : 'fill-shell');

    return (
        <>
            <Mat className="h-[26rem] cursor-crosshair select-none overflow-hidden !p-0">
                <div ref={mat} className="absolute inset-0 touch-none">
                    <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />
                    <svg viewBox="0 0 200 300" role="img" aria-label={`Mouse. Buttons heard: ${[...snap.tested].map(b => BUTTONS[b]).join(', ') || 'none'}`} className="pointer-events-none absolute left-1/2 top-1/2 h-[82%] -translate-x-1/2 -translate-y-1/2 stroke-ink" strokeWidth="4" strokeLinejoin="round">
                        <rect x="20" y="8" width="160" height="284" rx="80" className="fill-shell" />
                        <path d="M100 8C56 8 20 44 20 88v32h80z" className={look(0)} />
                        <path d="M100 8c44 0 80 36 80 80v32h-80z" className={look(2)} />
                        <rect x="86" y="38" width="28" height="58" rx="14" className={look(1)} />
                        <path d="M93 57l7-8 7 8" fill="none" strokeWidth="5" opacity={wheel.up ? 1 : 0.25} />
                        <path d="M93 77l7 8 7-8" fill="none" strokeWidth="5" opacity={wheel.down ? 1 : 0.25} />
                        <path d="M20 134h16v32H20z" className={look(4)} />
                        <path d="M20 172h16v32H20z" className={look(3)} />
                    </svg>
                </div>
            </Mat>
            <div className="flex flex-wrap items-start justify-between gap-6">
                <div className="min-w-0 flex-1 basis-96">
                    <Readings>
                        <Reading label="Buttons heard" value={snap.tested.size ? [...snap.tested].sort().map(b => BUTTONS[b] ?? b + 1).join(', ') : null} />
                        <Reading label="Wheel, up and down" value={`${wheel.up} and ${wheel.down}`} />
                        <Reading label="Wheel jumps back" value={wheel.bounce} tone={wheel.bounce >= 3 ? 'problem' : undefined} />
                        <Reading label="Double clicks" value={doubles} />
                        <Reading label="One press, two clicks" value={[...snap.chatter.values()].reduce((a, b) => a + b, 0)} tone={repeated.length ? 'problem' : undefined} note="Click slowly 20 times to be sure" />
                    </Readings>
                </div>
                <button type="button" className="btn-plain" onClick={clear}>Start again</button>
            </div>
            <p className="text-soft">The two small buttons on the side are Back and Forward. Many mice, and all trackpads, do without them. Turning the wheel over the mat is measured, so the page stays put there.</p>
        </>
    );
}

function Polling({ learn }) {
    const [rates, setRates] = useState([]);
    const area = useRef(null);
    const raw = 'onpointerrawupdate' in window;

    useEffect(() => {
        const el = area.current;
        let times = [];
        const collect = e => {
            const events = e.getCoalescedEvents?.() ?? [];
            for (const p of events.length ? events : [e]) times.push(p.timeStamp);
        };
        const type = raw ? 'pointerrawupdate' : 'pointermove';
        el.addEventListener(type, collect);
        const id = setInterval(() => {
            const hz = pollingRate(times);
            times = times.slice(-1);
            if (hz) setRates(r => [...r, hz].slice(-40));
        }, 250);
        return () => { el.removeEventListener(type, collect); clearInterval(id); };
    }, [raw]);

    const typical = rates.length >= 4 ? Math.round(median(rates)) : null;
    const peak = rates.length ? Math.max(...rates) : null;
    const nearest = typical && nearestRate(peak);
    useEffect(() => { if (typical) learn({ polling: `${typical} Hz (peak ${peak})` }); }, [typical, peak, learn]);

    return (
        <>
            <div ref={area} className="flex h-80 touch-none flex-col rounded-lg bg-mat p-6">
                <p className="text-lg font-semibold">{rates.length ? 'Keep circling, as fast as you can' : 'Move in fast circles here'}</p>
                <div aria-hidden="true" className="pointer-events-none mt-4 flex flex-1 items-end gap-1">
                    {rates.map((r, i) => <div key={i} className="max-w-6 flex-1 rounded-t-sm bg-live" style={{ height: `${(r / peak) * 100}%` }} />)}
                </div>
            </div>
            <Readings>
                <Reading label="Typical" value={typical} unit="Hz" />
                <Reading label="Peak" value={peak} unit="Hz" />
                <Reading label="Closest standard rate" value={nearest || null} unit="Hz" />
            </Readings>
            <Message title="How to read this">
                {raw ? 'Slow movement sends fewer reports, so go by the peak. Office mice run at 125 Hz, gaming mice at 1000 Hz or more. If yours is well below its box, look for a rate setting in its software and avoid USB hubs.'
                    : 'This browser may hand over mouse movement only once per screen refresh, which hides the true rate. For a reading you can trust, use Chrome or Edge.'}
            </Message>
        </>
    );
}

function ClickSpeed({ learn }) {
    const [seconds, setSeconds] = useState(5);
    const [best, setBest] = useLocalStorage('kitworthy-click-speed', {});
    const [result, setResult] = useState(null);
    const timer = useTestTimer(seconds * 1000, ({ count }) => {
        const cps = (count / seconds).toFixed(1);
        setResult(cps);
        learn({ cps: `${cps} over ${seconds} s` });
        setBest(b => (Number(cps) > Number(b?.[`${seconds}s`] ?? 0) ? { ...b, [`${seconds}s`]: cps } : b));
    });
    const locked = useRef(0);

    const click = () => {
        if (result !== null) {
            if (performance.now() < locked.current) return; // Clicks that spill over the end must not start a new round.
            setResult(null);
            timer.reset();
        }
        if (!timer.isRunning) timer.start();
        timer.increment(); // The click that starts the clock counts too.
    };
    useEffect(() => { if (result !== null) locked.current = performance.now() + 1200; }, [result]);

    return (
        <>
            <Choice label="Length" value={seconds} disabled={timer.isRunning} options={[5, 10, 30, 60].map(s => ({ id: s, label: `${s} s` }))} onChange={s => { setSeconds(s); timer.reset(s * 1000); setResult(null); }} />
            <button type="button" onPointerDown={click} onKeyDown={e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); click(); } }} onContextMenu={e => e.preventDefault()}
                className={`num flex h-80 w-full touch-manipulation select-none flex-col items-center justify-center rounded-lg ${timer.isRunning ? 'bg-live text-on-live' : 'bg-mat'}`}>
                {timer.isRunning ? <><span className="text-7xl font-bold">{timer.count}</span><span className="text-xl">{(timer.timeLeft / 1000).toFixed(1)} s left</span></>
                    : result !== null ? <><span className="text-6xl font-bold">{result}</span><span className="text-xl">clicks per second. Click to go again.</span></>
                        : <span className="text-2xl font-bold">Click here as fast as you can</span>}
            </button>
            <Readings>{[5, 10, 30, 60].map(s => <Reading key={s} label={`Your best, ${s} s`} value={best?.[`${s}s`] ?? null} />)}</Readings>
        </>
    );
}

function Reaction({ learn }) {
    const [state, setState] = useState('idle');
    const [times, setTimes] = useState([]);
    const timeout = useRef(null);
    const shownAt = useRef(0);
    useEffect(() => () => clearTimeout(timeout.current), []);

    // Start the clock when the colour is on its way to the screen, not when it was asked for.
    useEffect(() => {
        if (state !== 'go') return undefined;
        const id = requestAnimationFrame(t => { shownAt.current = t; });
        return () => cancelAnimationFrame(id);
    }, [state]);

    const press = stamp => {
        if (state === 'wait') { clearTimeout(timeout.current); setState('early'); return; }
        if (state === 'go') {
            const ms = Math.round(stamp - shownAt.current);
            if (!shownAt.current || ms < 0) return;
            const next = [...times, ms].slice(-10);
            setTimes(next);
            learn({ reaction: `${Math.round(median(next))} ms` });
            setState('done');
            return;
        }
        shownAt.current = 0;
        setState('wait');
        timeout.current = setTimeout(() => setState('go'), 1500 + Math.random() * 3000);
    };
    const text = { idle: 'Click to begin', wait: 'Wait for blue', go: 'Click now', early: 'Too early. Click to try again.', done: `${times.at(-1)} ms. Click to go again.` }[state];

    return (
        <>
            <button type="button" onPointerDown={e => press(e.timeStamp)} onKeyDown={e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); press(e.timeStamp); } }}
                className={`h-80 w-full touch-manipulation select-none rounded-lg text-3xl font-bold ${state === 'go' ? 'bg-live text-on-live' : state === 'wait' ? 'bg-ink text-shell' : 'bg-mat'}`}>{text}</button>
            <Readings>
                <Reading label="Typical" value={times.length ? Math.round(median(times)) : null} unit="ms" />
                <Reading label="Best" value={times.length ? Math.min(...times) : null} unit="ms" />
                <Reading label="Tries" value={times.length} />
            </Readings>
            <p className="max-w-prose text-soft">Most people land between 200 and 300 ms. That includes the delay of your screen and mouse, so compare devices on the same computer.</p>
        </>
    );
}
