import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { deviceById } from '../lib/devices';
import { useResults } from '../lib/results';
import { StickerShape } from './Sticker';

const KEY_ROWS = [
    ['Backquote', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal', ['Backspace', 2]],
    [['Tab', 1.5], 'KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'BracketLeft', 'BracketRight', ['Backslash', 1.5]],
    [['CapsLock', 1.75], 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'Semicolon', 'Quote', ['Enter', 2.25]],
    [['ShiftLeft', 2.25], 'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma', 'Period', 'Slash', ['ShiftRight', 2.75]],
    [['ControlLeft', 1.25], ['MetaLeft', 1.25], ['AltLeft', 1.25], ['Space', 6.25], ['AltRight', 1.25], ['MetaRight', 1.25], ['ContextMenu', 1.25], ['ControlRight', 1.25]],
];
const U = 24.4;
const KEYS = KEY_ROWS.flatMap((r, y) => {
    let x = 0;
    return r.map(item => {
        const [code, w] = Array.isArray(item) ? item : [item, 1];
        const key = { code, x: 417 + x * U, y: 414 + y * U, w: w * U - 3 };
        x += w;
        return key;
    });
});

/** One drawn device: a link to its test, with its name and its sticker. */
function Device({ id, label, stickerAt, children }) {
    const { devices } = useResults();
    const verdict = devices[id]?.verdict;
    const said = { ok: ', works', issue: ', has a problem', skip: ', skipped' }[verdict] ?? '';
    return (
        <Link to={`/${id}`} aria-label={`Test ${deviceById[id].name.toLowerCase()}${said}`} className="group outline-none">
            <g className="stroke-ink" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" fill="none">{children}</g>
            <text x={label[0]} y={label[1]} textAnchor="middle" className="hidden fill-ink text-[22px] font-bold underline-offset-4 group-hover:underline group-focus-visible:underline md:block lg:text-[19px]">{label[2]}</text>
            {(verdict === 'ok' || verdict === 'issue') && (
                <g transform={`translate(${stickerAt[0]} ${stickerAt[1]}) rotate(${verdict === 'ok' ? -9 : 7}) scale(1.15)`}><StickerShape ok={verdict === 'ok'} /></g>
            )}
        </Link>
    );
}

/** A drawing of a desk that answers when you touch your own: keys, mouse and controller all light up. */
export default function DeskScene() {
    const [held, setHeld] = useState(() => new Set());
    const [buttons, setButtons] = useState(0);
    const [padButtons, setPadButtons] = useState('');
    const mouse = useRef(null);
    const pointer = useRef(null);

    useEffect(() => {
        const down = e => setHeld(s => (s.has(e.code) ? s : new Set(s).add(e.code)));
        const up = e => setHeld(s => {
            const next = new Set(s);
            next.delete(e.code);
            if (e.key === 'Meta') next.clear(); // macOS never reports keys released while Cmd is down.
            return next;
        });
        const clear = () => { setHeld(new Set()); setButtons(0); };
        const press = e => setButtons(e.buttons);
        const move = e => {
            const dx = (e.clientX / innerWidth - 0.5) * 44;
            const dy = (e.clientY / innerHeight - 0.5) * 30;
            if (e.pointerType === 'mouse') mouse.current?.setAttribute('transform', `translate(${dx} ${dy})`);
            pointer.current?.setAttribute('transform', `translate(${dx * 5} ${dy * 4})`);
        };
        addEventListener('keydown', down);
        addEventListener('keyup', up);
        addEventListener('blur', clear);
        addEventListener('mousedown', press);
        addEventListener('mouseup', press);
        addEventListener('pointermove', move);
        let frame;
        const poll = () => {
            const pad = [...(navigator.getGamepads?.() ?? [])].find(Boolean);
            setPadButtons(pad ? pad.buttons.map(b => (b.pressed ? 1 : 0)).join('') : '');
            frame = requestAnimationFrame(poll);
        };
        poll();
        return () => {
            removeEventListener('keydown', down);
            removeEventListener('keyup', up);
            removeEventListener('blur', clear);
            removeEventListener('mousedown', press);
            removeEventListener('mouseup', press);
            removeEventListener('pointermove', move);
            cancelAnimationFrame(frame);
        };
    }, []);

    const live = on => (on ? 'fill-live' : 'fill-shell');
    const pad = i => padButtons[i] === '1';

    return (
        <svg viewBox="30 0 1160 620" className="block w-full" role="group" aria-label="Your desk. Choose a device to test it.">
            <Device id="screen" label={[600, 372, 'Screen']} stickerAt={[765, 70]}>
                <path d="M560 300h80l10 44h-100z" className="fill-shell" />
                <rect x="386" y="62" width="428" height="244" rx="12" className="fill-shell" />
                <rect x="400" y="76" width="400" height="216" rx="4" className="fill-mat-deep" />
                <g strokeWidth="0">
                    {['fill-[#fff]', 'fill-[#f2d400]', 'fill-[#00b7c7]', 'fill-[#12a150]', 'fill-[#d427b4]', 'fill-[#dd2c20]', 'fill-[#2b3fe0]', 'fill-[#000]'].map((c, i) => <rect key={c} x={400 + i * 50} y="76" width="50.5" height="164" className={c} />)}
                    {Array.from({ length: 10 }, (_, i) => <rect key={i} x={400 + i * 40} y="240" width="40.5" height="52" fill={`rgb(${i * 28.3},${i * 28.3},${i * 28.3})`} />)}
                </g>
                <g ref={pointer}><path d="M596 160v34l8-8 6 13 7-3-6-13h12z" className="fill-shell" /></g>
            </Device>
            <Device id="camera" label={[680, 46, 'Camera']} stickerAt={[530, 8]}>
                <rect x="572" y="22" width="56" height="40" rx="12" className="fill-shell" />
                <circle cx="600" cy="42" r="10" className="fill-ink" />
                <circle cx="603" cy="39" r="2.5" className="fill-shell" strokeWidth="0" />
            </Device>
            <Device id="keyboard" label={[600, 580, 'Keyboard']} stickerAt={[755, 520]}>
                <rect x="404" y="400" width="392" height="148" rx="10" className="fill-ink" />
                <g strokeWidth="0">
                    {KEYS.map(key => <rect key={key.code} x={key.x} y={key.y + (held.has(key.code) ? 1.5 : 0)} width={key.w} height={U - 3} rx="3.5" className={held.has(key.code) ? 'fill-[rgb(var(--key-on))]' : 'fill-shell'} />)}
                </g>
            </Device>
            <Device id="mouse" label={[906, 580, 'Mouse']} stickerAt={[925, 400]}>
                <g ref={mouse}>
                    <path d="M906 422c0-30-22-26-18-58" />
                    <rect x="872" y="422" width="68" height="112" rx="34" className="fill-shell" />
                    <path d="M906 422h-0c-19 0-34 15-34 34v14h34z" className={live(buttons & 1)} />
                    <path d="M906 422c19 0 34 15 34 34v14h-34z" className={live(buttons & 2)} />
                    <rect x="900" y="436" width="12" height="24" rx="6" className={live(buttons & 4)} />
                </g>
            </Device>
            <Device id="touch" label={[1086, 580, 'Touchscreen']} stickerAt={[1110, 370]}>
                <rect x="1030" y="388" width="112" height="156" rx="12" className="fill-shell" />
                <rect x="1041" y="400" width="90" height="126" rx="3" className="fill-mat-deep" />
                <path d="M1060 500c10-30 26-10 34-40s12-34 20-38" strokeWidth="6" className="stroke-live" />
                <circle cx="1086" cy="535" r="2" className="fill-ink" />
            </Device>
            <Device id="speakers" label={[985, 340, 'Speakers']} stickerAt={[1050, 118]}>
                {[900, 1002].map(x => (
                    <g key={x}>
                        <rect x={x} y="136" width="70" height="172" rx="8" className="fill-shell" />
                        <circle cx={x + 35} cy="172" r="13" className="fill-ink" />
                        <circle cx={x + 35} cy="244" r="27" className="fill-ink" />
                        <circle cx={x + 35} cy="244" r="9" className="fill-shell" strokeWidth="0" />
                    </g>
                ))}
            </Device>
            <Device id="microphone" label={[222, 340, 'Microphone']} stickerAt={[262, 80]}>
                <path d="M222 236v64M176 304h92" strokeWidth="6" />
                <path d="M176 178v12c0 60 92 60 92 0v-12" />
                <rect x="194" y="84" width="56" height="126" rx="28" className="fill-shell" />
                <path d="M194 122h56M194 138h56M194 154h56" strokeWidth="2.5" />
            </Device>
            <Device id="gamepad" label={[216, 580, 'Controller']} stickerAt={[300, 396]}>
                <path d="M146 412c-44 0-62 62-58 104 3 28 34 26 48 2l18-30h124l18 30c14 24 45 26 48-2 4-42-14-104-58-104-14 0-16 8-28 8h-84c-12 0-14-8-28-8z" className="fill-shell" />
                <path d="M138 432h14v13h13v14h-13v13h-14v-13h-13v-14h13z" className={live(pad(12) || pad(13) || pad(14) || pad(15))} />
                <circle cx="182" cy="478" r="13" className={live(pad(10))} />
                <circle cx="250" cy="478" r="13" className={live(pad(11))} />
                {[[288, 471, 0], [306, 453, 1], [270, 453, 2], [288, 435, 3]].map(([x, y, i]) => <circle key={i} cx={x} cy={y} r="8" className={live(pad(i))} />)}
            </Device>
        </svg>
    );
}
