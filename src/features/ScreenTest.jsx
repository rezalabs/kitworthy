import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize } from 'lucide-react';
import TestPage from '../components/TestPage';
import Fullscreen from '../components/Fullscreen';
import { Reading, Readings, Section } from '../components/ui';
import { refreshRate } from '../lib/measure';
import { screenFacts } from '../lib/system';

const solid = (id, name, css, look) => ({ id, name, look, style: { background: css } });
const steps = (from, to) => ({ background: `linear-gradient(90deg, ${Array.from({ length: 16 }, (_, i) => { const v = Math.round(from + ((to - from) * i) / 15); return `rgb(${v},${v},${v}) ${(i / 16) * 100}% ${((i + 1) / 16) * 100}%`; }).join(', ')})` });

const PATTERNS = [
    solid('white', 'White', '#fff', 'Look for dark dots, dust and yellow patches'),
    solid('red', 'Red', '#f00', 'Look for dots of another colour'),
    solid('green', 'Green', '#0f0', 'Look for dots of another colour'),
    solid('blue', 'Blue', '#00f', 'Look for dots of another colour'),
    solid('cyan', 'Cyan', '#0ff', 'Look for dots of another colour'),
    solid('magenta', 'Magenta', '#f0f', 'Look for dots of another colour'),
    solid('yellow', 'Yellow', '#ff0', 'Look for dots of another colour'),
    solid('black', 'Black', '#000', 'In a dark room, look for light leaking in at the edges and for bright dots'),
    solid('grey', 'Dark grey', '#1c1c1c', 'Look for clouds, stripes and burnt-in shapes'),
    solid('mid', 'Mid grey', '#808080', 'Look for a tint on one side and for burnt-in shapes'),
    { id: 'ramp', name: 'Smooth fade', look: 'Should be smooth, with no visible stripes', style: { background: 'linear-gradient(90deg, #000, #fff)' } },
    { id: 'rgb', name: 'Colour fades', look: 'Each strip should be smooth', style: { background: 'linear-gradient(90deg,#000,#f00) 0 0/100% 33.4% no-repeat, linear-gradient(90deg,#000,#0f0) 0 50%/100% 33.4% no-repeat, linear-gradient(90deg,#000,#00f) 0 100%/100% 33.4% no-repeat' } },
    { id: 'shadow', name: 'Darkest greys', look: 'Count the bars. All 16 visible is excellent, 13 or more is fine', style: steps(0, 30) },
    { id: 'bright', name: 'Brightest greys', look: 'Count the bars. All 16 visible is excellent, 13 or more is fine', style: steps(225, 255) },
    { id: 'sharp', name: 'Fine lines', look: 'Even grey is right. Waves or blur mean the screen is not at its own resolution', fine: true },
    { id: 'motion', name: 'Motion', look: 'Follow the blocks with your eyes. A long smear behind them means slow pixels', motion: true },
];

export default function ScreenTest() {
    const [at, setAt] = useState(null);
    const [seen, setSeen] = useState(() => new Set());
    const [hz, setHz] = useState(null);
    const facts = screenFacts();

    useEffect(() => {
        const times = [];
        let id = requestAnimationFrame(function tick(t) {
            times.push(t);
            if (times.length % 60 === 0) setHz(refreshRate(times.slice(-120)));
            id = requestAnimationFrame(tick);
        });
        return () => cancelAnimationFrame(id);
    }, []);

    const show = useCallback(i => {
        const next = (i + PATTERNS.length) % PATTERNS.length;
        setAt(next);
        setSeen(s => new Set(s).add(PATTERNS[next].id));
    }, []);

    return (
        <TestPage id="screen" title="Test your screen" intro="Wipe the screen first, since dust looks just like a dead pixel. Then go through the pictures one by one, up close."
            findings={[['Pictures checked', seen.size ? `${seen.size} of ${PATTERNS.length}` : null], ['Resolution', facts.size], ['Refresh rate', hz && `${hz} Hz`]]}>
            <div className="rounded-lg bg-mat p-4 sm:p-7">
                <button type="button" className="btn-main mb-5" onClick={() => show(0)}><Maximize aria-hidden="true" className="h-5 w-5" /> Go through all {PATTERNS.length}</button>
                <ul className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
                    {PATTERNS.map((p, i) => (
                        <li key={p.id}>
                            <button type="button" className="block w-full text-left font-semibold" onClick={() => show(i)}>
                                <span className="relative mb-1.5 block aspect-video overflow-hidden rounded border-2 border-ink"><Pattern p={p} still /></span>
                                {p.name}{seen.has(p.id) && <span className="font-normal"> (seen)</span>}
                            </button>
                        </li>
                    ))}
                </ul>
            </div>
            <Section title="What this screen says about itself" intro="Useful for checking a used screen or laptop against its advert.">
                <Readings>
                    <Reading label="Resolution" value={facts.size} note={`Scaled ${facts.scale}`} />
                    <Reading label="Refresh rate" value={hz} unit="Hz" note="Measured. Battery saver can lower it" />
                    <Reading label="Colour range" value={facts.gamut} />
                    <Reading label="HDR switched on" value={facts.hdr} />
                </Readings>
            </Section>
            {at !== null && <Viewer at={at} show={show} onClose={() => setAt(null)} />}
        </TestPage>
    );
}

function Pattern({ p, still }) {
    if (p.fine) return <FineLines />;
    if (p.motion) {
        return (
            <span className="absolute inset-0 flex flex-col justify-evenly bg-[#777]">
                {[['#000', 1.6], ['#fff', 1.1], ['#2b3fe0', 0.8]].map(([c, s]) => <span key={c} className={still ? 'ml-3 block h-3 w-4' : 'block h-24 w-24'} style={{ background: c, animation: still ? undefined : `sweep ${s}s linear infinite alternate` }} />)}
            </span>
        );
    }
    return <span className="absolute inset-0" style={p.style} />;
}

/** Alternating lines exactly one screen pixel wide, drawn at the screen's own resolution. */
function FineLines() {
    const canvas = useRef(null);
    useEffect(() => {
        const c = canvas.current;
        const draw = () => {
            const dpr = devicePixelRatio || 1;
            const w = c.width = Math.round(c.clientWidth * dpr);
            const h = c.height = Math.round(c.clientHeight * dpr);
            const ctx = c.getContext('2d');
            ctx.fillStyle = '#fff';
            ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#000';
            for (let x = 0; x < w / 2; x += 2) ctx.fillRect(x, 0, 1, h);
            for (let y = 0; y < h; y += 2) ctx.fillRect(w / 2, y, w / 2, 1);
        };
        const sized = new ResizeObserver(draw);
        sized.observe(c);
        return () => sized.disconnect();
    }, []);
    return <canvas ref={canvas} className="absolute inset-0 h-full w-full" />;
}

function Viewer({ at, show, onClose }) {
    const p = PATTERNS[at];
    useEffect(() => {
        const key = e => {
            if (e.key === 'ArrowRight' || (e.key === ' ' && e.target.tagName !== 'BUTTON')) { e.preventDefault(); show(at + 1); }
            if (e.key === 'ArrowLeft') { e.preventDefault(); show(at - 1); }
        };
        addEventListener('keydown', key);
        return () => removeEventListener('keydown', key);
    }, [at, show]);

    return (
        <Fullscreen label={`Screen test: ${p.name}`} onClose={onClose}
            controls={(
                <>
                    <p className="max-w-md pr-2" aria-live="polite"><strong>{p.name}.</strong> {p.look}.</p>
                    <button type="button" className="btn px-3 hover:bg-panel" aria-label="Previous" onClick={() => show(at - 1)}><ChevronLeft className="h-5 w-5" /></button>
                    <span className="num">{at + 1} of {PATTERNS.length}</span>
                    <button type="button" className="btn px-3 hover:bg-panel" aria-label="Next" onClick={() => show(at + 1)}><ChevronRight className="h-5 w-5" /></button>
                </>
            )}>
            <div className="absolute inset-0" onClick={() => show(at + 1)}><Pattern p={p} /></div>
        </Fullscreen>
    );
}
