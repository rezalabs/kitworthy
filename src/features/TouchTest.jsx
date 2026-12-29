import { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize } from 'lucide-react';
import TestPage from '../components/TestPage';
import Fullscreen from '../components/Fullscreen';
import { Message, Reading, Readings } from '../components/ui';
import { hasTouch } from '../lib/system';

const CELL = 44;

export default function TouchTest() {
    const [open, setOpen] = useState(false);
    const [covered, setCovered] = useState(null);
    const [fingers, setFingers] = useState(0);
    const touch = hasTouch();
    const missed = covered && covered.total - covered.hit;
    const concern = covered && missed > 0 && covered.hit / covered.total > 0.9 ? `${missed} squares never felt your finger. Go over them again. If the same ones never turn blue, that part of the screen is dead.` : null;

    return (
        <TestPage id="touch" title="Test your touchscreen" intro="Colour in the whole screen with one finger, then press down with as many fingers as you can." concern={concern}
            findings={[['Screen covered', covered && `${Math.round((covered.hit / covered.total) * 100)}%`], ['Fingers at once', fingers || null]]}>
            {!touch && <Message title="This screen does not report touch">The browser sees no touchscreen here. If yours should have one, check that its driver is installed and touch is switched on in the system settings. Otherwise skip this test.</Message>}
            <div className="flex min-h-64 flex-col items-start justify-end gap-4 rounded-lg bg-mat p-6">
                <p className="max-w-prose text-lg">The screen fills with squares. Each one turns blue when it feels your finger, right up to the edges and corners.</p>
                <button type="button" className="btn-main" onClick={() => setOpen(true)}><Maximize aria-hidden="true" className="h-5 w-5" /> Fill the screen</button>
            </div>
            <Readings>
                <Reading label="Screen covered" value={covered && Math.round((covered.hit / covered.total) * 100)} unit="%" tone={covered && !missed ? 'works' : undefined} />
                <Reading label="Most fingers at once" value={fingers || null} note={touch ? `This screen says it can follow ${navigator.maxTouchPoints}` : undefined} />
            </Readings>
            {open && <Paint onClose={() => setOpen(false)} onCover={setCovered} onFingers={n => setFingers(f => Math.max(f, n))} />}
        </TestPage>
    );
}

function Paint({ onClose, onCover, onFingers }) {
    const canvas = useRef(null);
    const [left, setLeft] = useState(null);
    const report = useRef({});
    report.current = { onCover, onFingers };
    const finish = useCallback(onClose, [onClose]);

    useEffect(() => {
        const c = canvas.current;
        const ctx = c.getContext('2d');
        let cols; let rows; let hit;
        const fingers = new Map();
        const colour = name => `rgb(${getComputedStyle(document.documentElement).getPropertyValue(name)})`;
        const colours = { blank: colour('--mat'), line: colour('--mat-deep'), on: colour('--live') };

        const square = (x, y) => {
            const w = c.clientWidth / cols;
            const h = c.clientHeight / rows;
            ctx.fillStyle = hit.has(y * cols + x) ? colours.on : colours.blank;
            ctx.fillRect(x * w, y * h, w, h);
            ctx.strokeStyle = colours.line;
            ctx.strokeRect(x * w, y * h, w, h);
        };
        const tell = () => {
            const total = cols * rows;
            setLeft(total - hit.size);
            if (hit.size) report.current.onCover({ hit: hit.size, total });
        };
        const fit = () => {
            const dpr = devicePixelRatio || 1;
            c.width = c.clientWidth * dpr;
            c.height = c.clientHeight * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            cols = Math.max(1, Math.round(c.clientWidth / CELL));
            rows = Math.max(1, Math.round(c.clientHeight / CELL));
            hit = new Set();
            for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) square(x, y);
            tell();
        };
        const mark = (px, py) => {
            const x = Math.min(cols - 1, Math.max(0, Math.floor((px / c.clientWidth) * cols)));
            const y = Math.min(rows - 1, Math.max(0, Math.floor((py / c.clientHeight) * rows)));
            const id = y * cols + x;
            if (!hit.has(id)) { hit.add(id); square(x, y); return true; }
            return false;
        };
        const paint = e => {
            if (e.type === 'pointerdown') { fingers.set(e.pointerId, e.pointerType); }
            if (!fingers.has(e.pointerId)) return;
            if (e.pointerType !== 'mouse') report.current.onFingers([...fingers.values()].filter(t => t !== 'mouse').length);
            const events = e.getCoalescedEvents?.() ?? [];
            let fresh = false;
            for (const p of events.length ? events : [e]) fresh = mark(p.clientX, p.clientY) || fresh;
            if (fresh) tell();
        };
        const lift = e => fingers.delete(e.pointerId);
        const no = e => e.preventDefault();
        const sized = new ResizeObserver(fit);
        sized.observe(c);
        const on = [[c, 'pointerdown', paint], [c, 'pointermove', paint], [window, 'pointerup', lift], [window, 'pointercancel', lift], [c, 'contextmenu', no]];
        on.forEach(([t, ...a]) => t.addEventListener(...a));
        return () => { sized.disconnect(); on.forEach(([t, ...a]) => t.removeEventListener(...a)); };
    }, []);

    return (
        <Fullscreen label="Touchscreen test" hideOnTouch onClose={finish} controls={<p className="num pr-2 font-semibold">{left === 0 ? 'Every square felt your finger' : `${left ?? ''} squares left`}</p>}>
            <canvas ref={canvas} className="h-full w-full touch-none" />
        </Fullscreen>
    );
}
