import { useEffect, useRef, useState } from 'react';
import { Gamepad2 } from 'lucide-react';
import TestPage from '../components/TestPage';
import { Choice, Mat, Message, Reading, Readings } from '../components/ui';

const NAMES = ['A or ✕', 'B or ○', 'X or □', 'Y or △', 'Left bumper', 'Right bumper', 'Left trigger', 'Right trigger', 'Select', 'Start', 'Left stick press', 'Right stick press', 'Up', 'Down', 'Left', 'Right', 'Home'];
const DRIFT = 0.08;
const pads = () => { try { return [...(navigator.getGamepads?.() ?? [])].filter(Boolean); } catch { return []; } };
const niceName = id => id.replace(/\s*\((?:STANDARD GAMEPAD )?.*(?:Vendor|STANDARD).*\)/i, '').trim() || id;
const fresh = () => ({ tested: new Set(), triggers: [0, 0], reach: [Array(24).fill(0), Array(24).fill(0)] });

export default function GamepadTest() {
    const [list, setList] = useState([]);
    const [index, setIndex] = useState(null);
    const [view, setView] = useState(null);
    const [rest, setRest] = useState(null);
    const [measuring, setMeasuring] = useState(false);
    const [rumbled, setRumbled] = useState(null);
    const seen = useRef(fresh());
    const sampling = useRef(null);

    // Reading state every frame is the only way: controllers send no events for buttons.
    useEffect(() => {
        let frame;
        let before = '';
        const read = () => {
            frame = requestAnimationFrame(read);
            const all = pads();
            const pad = all.find(p => p.index === index) ?? all[0];
            const names = all.map(p => ({ id: p.index, label: niceName(p.id) }));
            const s = seen.current;
            const axes = pad ? [...pad.axes] : [];
            const buttons = pad ? pad.buttons.map(b => ({ on: b.pressed || b.value > 0.5, value: b.value })) : [];
            const now = JSON.stringify([names, pad?.index, axes.map(a => a.toFixed(3)), buttons.map(b => b.value.toFixed(2) + b.on)]);
            if (sampling.current && pad) sampling.current.push(axes);
            if (now === before) return;
            before = now;
            buttons.forEach((b, i) => b.on && s.tested.add(i));
            [6, 7].forEach((b, i) => { s.triggers[i] = Math.max(s.triggers[i], buttons[b]?.value ?? 0); });
            [0, 1].forEach(i => {
                const [x = 0, y = 0] = axes.slice(i * 2, i * 2 + 2);
                const r = Math.hypot(x, y);
                const slot = Math.floor(((Math.atan2(y, x) + Math.PI) / (2 * Math.PI)) * 24) % 24;
                if (r > 0.3) s.reach[i][slot] = Math.max(s.reach[i][slot], r);
            });
            setList(names);
            setView(pad ? { index: pad.index, name: niceName(pad.id), standard: pad.mapping === 'standard', axes, buttons, canRumble: Boolean(pad.vibrationActuator?.playEffect), tested: new Set(s.tested), triggers: [...s.triggers], reach: s.reach.map(r => [...r]) } : null);
        };
        read();
        return () => cancelAnimationFrame(frame);
    }, [index]);

    const padIndex = view?.index;
    useEffect(() => { seen.current = fresh(); setRest(null); setRumbled(null); }, [padIndex]);

    useEffect(() => {
        if (!measuring) return undefined;
        sampling.current = [];
        const id = setTimeout(() => {
            const samples = sampling.current;
            sampling.current = null;
            setMeasuring(false);
            if (!samples.length) return;
            const sticks = Math.min(2, Math.floor(samples[0].length / 2));
            setRest(Array.from({ length: sticks }, (_, i) => Math.max(...samples.map(a => Math.hypot(a[i * 2], a[i * 2 + 1])))));
        }, 2000);
        return () => { clearTimeout(id); sampling.current = null; };
    }, [measuring]);

    const rumble = async () => {
        const pad = pads().find(p => p.index === padIndex);
        try {
            const r = await pad.vibrationActuator.playEffect('dual-rumble', { duration: 700, strongMagnitude: 1, weakMagnitude: 0.6 });
            setRumbled(r === 'complete' || r === 'preempted' ? 'Sent' : 'Refused');
        } catch { setRumbled('Refused'); }
    };

    const drifting = rest?.map((d, i) => (d > DRIFT ? ['left', 'right'][i] : null)).filter(Boolean) ?? [];
    const total = view?.buttons.length ?? 0;
    const concern = drifting.length ? `The ${drifting.join(' and ')} stick moves by itself (${Math.round(Math.max(...rest) * 100)}% off centre). That is stick drift. A larger dead zone in your game hides it. Cleaning or replacing the stick fixes it.` : null;

    if (!view) {
        return (
            <TestPage id="gamepad" title="Test your controller" intro="Plug it in or pair it, then press any button. Browsers keep a controller hidden until you do.">
                <Mat className="flex min-h-72 flex-col items-center justify-center gap-4 text-center">
                    <Gamepad2 aria-hidden="true" className="h-16 w-16" strokeWidth={1.25} />
                    <p className="text-xl font-bold">Waiting for a button press</p>
                </Mat>
                <Message title="Nothing happening?">Try another cable, since many only charge. On Bluetooth, check that it is paired with this computer and not with a console nearby. Close Steam, which can take over controllers.</Message>
            </TestPage>
        );
    }

    return (
        <TestPage id="gamepad" title="Test your controller" intro="Press every button, push both sticks all the way round, and squeeze each trigger slowly." concern={concern}
            findings={[['Controller', view.name], ['Buttons heard', `${view.tested.size} of ${total}`], ['Stick drift', rest && rest.map((d, i) => `${['left', 'right'][i]} ${Math.round(d * 100)}%`).join(', ')], ['Rumble', rumbled]]}>
            {list.length > 1 && <Choice label="Controller" options={list} value={view.index} onChange={setIndex} />}
            <Mat className="space-y-8">
                <p className="text-lg font-bold">{view.name}</p>
                <div className="grid gap-8 md:grid-cols-[auto_1fr]">
                    <div className="flex justify-center gap-6">
                        {[0, 1].filter(i => view.axes.length >= i * 2 + 2).map(i => <Stick key={i} name={['Left stick', 'Right stick'][i]} x={view.axes[i * 2]} y={view.axes[i * 2 + 1]} reach={view.reach[i]} />)}
                    </div>
                    <ul className="grid content-start gap-2 [grid-template-columns:repeat(auto-fill,minmax(8.5rem,1fr))]">
                        {view.buttons.map((b, i) => (
                            <li key={i} className={`relative overflow-hidden rounded-md px-3 py-2 font-semibold ${b.on ? 'bg-ink text-shell' : view.tested.has(i) ? 'bg-live text-on-live' : 'bg-shell'}`}>
                                {view.standard ? NAMES[i] ?? `Button ${i}` : `Button ${i}`}
                                {(i === 6 || i === 7) && view.standard && <span className="num block text-sm font-normal">{Math.round(b.value * 100)}%, most {Math.round(view.triggers[i - 6] * 100)}%</span>}
                            </li>
                        ))}
                    </ul>
                </div>
            </Mat>
            <div className="flex flex-wrap gap-2">
                <button type="button" className="btn-main" disabled={measuring} onClick={() => setMeasuring(true)}>{measuring ? 'Hands off the sticks' : 'Measure stick drift'}</button>
                <button type="button" className="btn-plain" disabled={!view.canRumble} onClick={rumble}>{view.canRumble ? 'Rumble' : 'No rumble in this browser'}</button>
            </div>
            <Readings>
                <Reading label="Buttons heard" value={`${view.tested.size} of ${total}`} tone={view.tested.size === total ? 'works' : undefined} />
                {[0, 1].map(i => <Reading key={i} label={`${['Left', 'Right'][i]} stick at rest`} value={rest?.[i] !== undefined ? Math.round(rest[i] * 100) : null} unit="% off centre" tone={rest?.[i] > DRIFT ? 'problem' : undefined} note={rest?.[i] !== undefined && rest[i] <= DRIFT ? 'Normal. Under 8% is fine' : undefined} />)}
            </Readings>
        </TestPage>
    );
}

/** The dot is the stick now. The filled shape is everywhere it has reached. */
function Stick({ name, x, y, reach }) {
    const points = reach.map((r, i) => {
        const a = ((i + 0.5) / 24) * 2 * Math.PI - Math.PI;
        return `${60 + Math.cos(a) * Math.min(r, 1.1) * 50},${60 + Math.sin(a) * Math.min(r, 1.1) * 50}`;
    }).join(' ');
    return (
        <figure className="text-center">
            <svg viewBox="0 0 120 120" className="w-36" role="img" aria-label={name}>
                <circle cx="60" cy="60" r="50" className="fill-shell stroke-ink" strokeWidth="3" />
                <polygon points={points} className="fill-live/30" />
                <path d="M60 10v100M10 60h100" className="stroke-line" strokeWidth="1" />
                <circle cx={60 + x * 50} cy={60 + y * 50} r="9" className="fill-live" />
            </svg>
            <figcaption className="font-semibold">{name}</figcaption>
            <p className="num">{x.toFixed(2)}, {y.toFixed(2)}</p>
        </figure>
    );
}
