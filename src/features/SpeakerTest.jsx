import { useCallback, useEffect, useRef, useState } from 'react';
import TestPage from '../components/TestPage';
import { DevicePicker, Mat, Message, Reading, Readings, Section } from '../components/ui';
import { median, offsetFromBeat } from '../lib/measure';

const toHz = v => Math.round(20 * 1000 ** v); // 0 to 1 becomes 20 Hz to 20 kHz, evenly by ear.
const BEAT = 0.75; // seconds
const WARM_UP = 4;
const BEATS = 16;

export default function SpeakerTest() {
    const audio = useRef(null);
    const playing = useRef(null);
    const [volume, setVolume] = useState(0.4);
    const [sound, setSound] = useState(null);
    const [sides, setSides] = useState(() => new Set());
    const [pitch, setPitch] = useState(toHz(0.45));
    const [outputs, setOutputs] = useState([]);
    const [output, setOutput] = useState('');
    const [delay, setDelay] = useState(null);

    const context = useCallback(() => {
        audio.current ??= new (window.AudioContext || window.webkitAudioContext)();
        audio.current.resume();
        return audio.current;
    }, []);

    const stop = useCallback(() => {
        const p = playing.current;
        if (!p) return;
        playing.current = null;
        clearTimeout(p.timer);
        cancelAnimationFrame(p.frame);
        const t = p.ctx.currentTime;
        p.gain.gain.cancelScheduledValues(t);
        p.gain.gain.setTargetAtTime(0, t, 0.015); // Fading out avoids a click that sounds like a fault.
        p.osc.stop(t + 0.1);
        setSound(null);
    }, []);

    useEffect(() => () => { stop(); audio.current?.close(); audio.current = null; }, [stop]);
    useEffect(() => {
        navigator.mediaDevices?.enumerateDevices?.().then(all => setOutputs(all.filter(d => d.kind === 'audiooutput' && d.deviceId))).catch(() => {});
    }, []);

    const play = ({ name, hz, pan = 0, ms, sweep }) => {
        stop();
        const ctx = context();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        gain.gain.value = 0;
        gain.gain.setTargetAtTime(volume, ctx.currentTime, 0.015);
        // A merger sends sound to exactly one side, so nothing leaks into the other.
        const merge = ctx.createChannelMerger(2);
        osc.connect(gain);
        if (pan <= 0) gain.connect(merge, 0, 0);
        if (pan >= 0) gain.connect(merge, 0, 1);
        merge.connect(ctx.destination);
        osc.frequency.value = hz;
        osc.start();
        const p = { osc, gain, ctx };
        playing.current = p;
        setSound(name);
        if (ms) p.timer = setTimeout(stop, ms);
        if (sweep) {
            const began = performance.now();
            const step = now => {
                const v = (now - began) / 20000;
                if (v >= 1) { stop(); return; }
                const next = toHz(Math.max(0, v));
                osc.frequency.setTargetAtTime(next, ctx.currentTime, 0.01);
                setPitch(next);
                p.frame = requestAnimationFrame(step);
            };
            p.frame = requestAnimationFrame(step);
        }
    };
    const side = (name, pan) => { play({ name, hz: 440, pan, ms: 1200 }); setSides(s => new Set(s).add(name)); };
    const changeVolume = v => {
        setVolume(v);
        const p = playing.current;
        p?.gain.gain.setTargetAtTime(v, p.ctx.currentTime, 0.02);
    };
    const changePitch = hz => {
        setPitch(hz);
        const p = playing.current;
        if (sound === 'tone') p.osc.frequency.setTargetAtTime(hz, p.ctx.currentTime, 0.01);
    };
    const canPick = typeof AudioContext !== 'undefined' && 'setSinkId' in AudioContext.prototype;

    return (
        <TestPage id="speakers" title="Test your speakers or headphones" intro="Play each side by itself. You should hear it only there, clear and without buzzing."
            findings={[['Played', sides.size ? [...sides].join(', ') : null], ['Sound delay', delay]]}>
            <Mat className="space-y-6">
                <div className="grid grid-cols-3 gap-2 sm:gap-4">
                    {[['Left', -1], ['Both', 0], ['Right', 1]].map(([name, pan]) => (
                        <button key={name} type="button" onClick={() => side(name, pan)} className={`min-h-36 rounded-lg border-[3px] border-ink text-2xl font-bold ${sound === name ? 'bg-live text-on-live' : 'bg-shell hover:bg-panel'}`}>{name}</button>
                    ))}
                </div>
                <label className="block max-w-md">
                    <span className="mb-1 block">Volume of the test sounds</span>
                    <input type="range" min="0.05" max="1" step="0.05" value={volume} onChange={e => changeVolume(Number(e.target.value))} className="h-11 w-full" />
                </label>
            </Mat>
            {canPick && outputs.length > 1 && <DevicePicker label="Play through" devices={outputs} value={output} onChange={id => { setOutput(id); context().setSinkId(id === 'default' ? '' : id).catch(() => {}); }} />}

            <Section title="From lowest to highest" intro="Start low on volume. Laptop speakers often stay silent below 150 Hz, and many adults hear nothing above 15,000 Hz. Rattling in the middle means a damaged speaker.">
                <div className="flex flex-wrap items-center gap-3">
                    <button type="button" className={sound === 'sweep' ? 'btn-main' : 'btn-plain'} onClick={() => (sound === 'sweep' ? stop() : play({ name: 'sweep', hz: 20, sweep: true }))}>{sound === 'sweep' ? 'Stop' : 'Play the whole range'}</button>
                    <button type="button" className={sound === 'tone' ? 'btn-main' : 'btn-plain'} onClick={() => (sound === 'tone' ? stop() : play({ name: 'tone', hz: pitch }))}>{sound === 'tone' ? 'Stop' : 'Hold one tone'}</button>
                    <span className="num text-xl font-bold">{pitch.toLocaleString()} Hz</span>
                </div>
                <input type="range" aria-label="Pitch" aria-valuetext={`${pitch} hertz`} min="0" max="1" step="0.005" disabled={sound === 'sweep'} value={Math.log(pitch / 20) / Math.log(1000)} onChange={e => changePitch(toHz(Number(e.target.value)))} className="h-11 w-full" />
            </Section>

            <Section title="Is the sound late?" intro="Bluetooth headphones can lag behind the picture. Tap along to a flash, then to a click. The difference is how late the sound reaches you.">
                <SyncTest context={context} volume={volume} onStart={stop} onResult={ms => setDelay(`About ${ms} ms behind the picture`)} />
            </Section>
        </TestPage>
    );
}

/** Tapping habits cancel out because the same person taps both rounds. */
function SyncTest({ context, volume, onStart, onResult }) {
    const [round, setRound] = useState(null);
    const [flash, setFlash] = useState(false);
    const [beat, setBeat] = useState(0);
    const [scores, setScores] = useState({});
    const run = useRef(null);

    const halt = useCallback(() => {
        const r = run.current;
        run.current = null;
        if (r) { cancelAnimationFrame(r.frame); r.sources.forEach(s => { try { s.stop(); } catch { /* Already over. */ } }); }
        setRound(null);
        setFlash(false);
    }, []);
    useEffect(() => halt, [halt]);

    const begin = kind => {
        halt();
        onStart();
        const ctx = context();
        const lead = 1;
        const r = { kind, taps: [], sources: [], first: performance.now() + lead * 1000 };
        run.current = r;
        if (kind === 'click') {
            const at = ctx.currentTime + lead;
            for (let i = 0; i < BEATS; i++) {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.frequency.value = 1000;
                gain.gain.setValueAtTime(volume, at + i * BEAT);
                gain.gain.exponentialRampToValueAtTime(0.001, at + i * BEAT + 0.06);
                osc.connect(gain).connect(ctx.destination);
                osc.start(at + i * BEAT);
                osc.stop(at + i * BEAT + 0.07);
                r.sources.push(osc);
            }
        }
        setRound(kind);
        setBeat(0);
        const tick = now => {
            const since = (now - r.first) / 1000;
            const n = Math.floor(since / BEAT);
            if (n >= BEATS) { finish(r); return; }
            setBeat(Math.max(0, n + 1));
            if (kind === 'flash') setFlash(since >= 0 && since % BEAT < 0.09);
            r.frame = requestAnimationFrame(tick);
        };
        r.frame = requestAnimationFrame(tick);
    };

    const finish = r => {
        const typical = r.taps.length >= 6 ? median(r.taps) : NaN;
        const next = { ...scores, [r.kind]: typical };
        setScores(next);
        halt();
        if (Number.isFinite(next.flash) && Number.isFinite(next.click)) onResult(Math.max(0, Math.round(next.click - next.flash)));
    };

    const tap = stamp => {
        const r = run.current;
        if (!r) return;
        const { beat: n, offset } = offsetFromBeat(stamp, r.first, BEAT * 1000);
        if (n >= WARM_UP) r.taps.push(offset);
    };

    const ready = Number.isFinite(scores.flash) && Number.isFinite(scores.click);
    const diff = ready ? Math.round(scores.click - scores.flash) : null;
    const missed = Object.values(scores).some(Number.isNaN);

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
                <button type="button" className={Number.isFinite(scores.flash) ? 'btn-plain' : 'btn-main'} disabled={round !== null} onClick={() => begin('flash')}>Round 1: tap to the flash</button>
                <button type="button" className={Number.isFinite(scores.flash) ? 'btn-main' : 'btn-plain'} disabled={round !== null || !Number.isFinite(scores.flash)} onClick={() => begin('click')}>Round 2: tap to the click</button>
            </div>
            <button type="button" disabled={round === null} onPointerDown={e => tap(e.timeStamp)} onKeyDown={e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); tap(e.timeStamp); } }}
                className={`h-48 w-full touch-manipulation select-none rounded-lg text-2xl font-bold ${flash ? 'bg-ink text-shell' : 'bg-mat'}`}>
                {round === null ? 'Start a round, then tap here' : beat === 0 ? 'Get ready' : beat <= WARM_UP ? 'Find the beat' : `Keep tapping, ${BEATS - beat} to go`}
            </button>
            {missed && round === null && <Message>That round had too few taps to measure. Tap once on every beat and try it again.</Message>}
            {ready && (
                <Readings>
                    <Reading label="Sound arrives" value={Math.max(0, diff)} unit="ms late" tone={diff > 150 ? 'problem' : undefined} note={diff < 50 ? 'You will not notice this' : diff < 150 ? 'Fine for films, noticeable in games' : 'Speech will look out of step with lips'} />
                </Readings>
            )}
        </div>
    );
}
