import { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, Square } from 'lucide-react';
import TestPage from '../components/TestPage';
import { DevicePicker, Message, Reading, Readings } from '../components/ui';
import { useMediaStream } from '../hooks/useMediaStream';
import { loudness } from '../lib/measure';

const RECORD_MS = 6000;
const QUIET_DB = -55;

export default function MicrophoneTest() {
    const { stream, error, starting, devices, start, stop, settings } = useMediaStream('audio');
    const [clean, setClean] = useState(false);
    const [heard, setHeard] = useState({ now: null, peak: null, clips: 0, quietFor: 0 });
    const [recording, setRecording] = useState(false);
    const [clip, setClip] = useState(null);
    const canvas = useRef(null);
    const meter = useRef(null);
    const recorder = useRef(null);

    const open = useCallback((id, processed = clean) => {
        setHeard({ now: null, peak: null, clips: 0, quietFor: 0 });
        start({ echoCancellation: processed, noiseSuppression: processed, autoGainControl: processed, ...(id && { deviceId: { exact: id } }) });
    }, [start, clean]);

    useEffect(() => {
        if (!stream) return undefined;
        const audio = new (window.AudioContext || window.webkitAudioContext)();
        audio.resume?.();
        const analyser = audio.createAnalyser();
        analyser.fftSize = 2048;
        audio.createMediaStreamSource(stream).connect(analyser);
        const data = new Float32Array(analyser.fftSize);
        const c = canvas.current;
        const ctx = c.getContext('2d');
        const colour = `rgb(${getComputedStyle(document.documentElement).getPropertyValue('--ink')})`;

        let peak = -100;
        let clips = 0;
        let lastLoud = performance.now();
        let lastShown = 0;
        let frame = requestAnimationFrame(function draw(now) {
            frame = requestAnimationFrame(draw);
            analyser.getFloatTimeDomainData(data);
            const l = loudness(data);
            peak = Math.max(peak, l.peak);
            if (l.clipped) clips++;
            if (l.rms > QUIET_DB) lastLoud = now;

            const dpr = devicePixelRatio || 1;
            const w = c.clientWidth;
            const h = c.clientHeight;
            if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, w, h);
            ctx.strokeStyle = colour;
            ctx.lineWidth = 3;
            ctx.beginPath();
            for (let i = 0; i < data.length; i += 4) ctx.lineTo((i / data.length) * w, h / 2 - data[i] * h * 0.48);
            ctx.stroke();
            if (meter.current) meter.current.style.transform = `scaleX(${Math.max(0, Math.min(1, (l.rms + 60) / 60))})`;

            if (now - lastShown > 200) { // Numbers that change 60 times a second cannot be read.
                lastShown = now;
                setHeard({ now: Math.round(l.rms), peak: Math.round(peak), clips, quietFor: now - lastLoud });
            }
        });
        return () => { cancelAnimationFrame(frame); audio.close(); };
    }, [stream]);

    useEffect(() => () => { if (clip) URL.revokeObjectURL(clip); }, [clip]);

    const record = () => {
        const chunks = [];
        const r = new MediaRecorder(stream);
        recorder.current = r;
        r.ondataavailable = e => e.data.size && chunks.push(e.data);
        r.onstop = () => {
            clearTimeout(timer);
            setRecording(false);
            if (recorder.current === r) setClip(URL.createObjectURL(new Blob(chunks, { type: r.mimeType })));
        };
        const timer = setTimeout(() => r.state !== 'inactive' && r.stop(), RECORD_MS);
        r.start();
        setRecording(true);
    };
    const stopRecording = () => recorder.current?.state === 'recording' && recorder.current.stop();
    useEffect(() => () => {
        const r = recorder.current;
        recorder.current = null; // Leaving the page: drop the recording instead of saving it to a page that is gone.
        if (r?.state === 'recording') r.stop();
    }, []);

    const silent = stream && heard.quietFor > 4000 && heard.peak < QUIET_DB + 8;
    const concern = silent ? 'Hardly any sound is coming in. Look for a mute switch on the microphone or headset, and check that the right one is chosen.'
        : heard.clips > 20 ? 'The sound is too loud and is being cut off, which others hear as crackling. Lower the input volume in the system settings or move back.' : error && !stream ? error : null;

    return (
        <TestPage id="microphone" title="Test your microphone" intro="Switch it on and talk as you would on a call. Then record a few seconds and listen to how others hear you." concern={concern}
            findings={[['Microphone', stream?.getAudioTracks()[0]?.label], ['Loudest', heard.peak !== null ? `${heard.peak} dB` : null], ['Recorded and played back', clip ? 'Yes' : null]]}>
            <div className="space-y-4">
                <div className="relative h-72 overflow-hidden rounded-lg bg-mat">
                    {stream ? (
                        <>
                            <canvas ref={canvas} role="img" aria-label="Sound wave from your microphone" className="h-full w-full" />
                            <div className="absolute inset-x-6 bottom-6 h-3 overflow-hidden rounded-full bg-shell"><div ref={meter} className="h-full origin-left bg-live" style={{ transform: 'scaleX(0)' }} /></div>
                        </>
                    ) : (
                        <div className="flex h-full flex-col items-center justify-center gap-4 p-4 text-center">
                            <Mic aria-hidden="true" className="h-12 w-12" strokeWidth={1.5} />
                            <button type="button" className="btn-main" disabled={starting} onClick={() => open()}>{starting ? 'Waiting for permission' : 'Switch on the microphone'}</button>
                            <p>Your browser will ask first. The sound stays on this device.</p>
                        </div>
                    )}
                </div>
                {error && <Message tone="problem" title="The microphone did not start">{error}</Message>}
                {stream && (
                    <div className="flex flex-wrap items-end gap-3">
                        <div className="min-w-0 flex-1 basis-64"><DevicePicker label="Microphone" devices={devices} value={settings.deviceId} onChange={id => open(id)} /></div>
                        {'MediaRecorder' in window && (
                            <button type="button" className="btn-main" onClick={recording ? stopRecording : record}>
                                {recording ? <><Square aria-hidden="true" className="h-4 w-4" /> Stop recording</> : clip ? 'Record again' : 'Record 6 seconds'}
                            </button>
                        )}
                        <button type="button" className="btn-plain" onClick={stop}>Switch off</button>
                    </div>
                )}
                {clip && !recording && <audio controls src={clip} className="w-full max-w-md" aria-label="Your recording" />}
                {stream && (
                    <label className="flex min-h-11 max-w-prose items-start gap-3 pt-2">
                        <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0" checked={clean} disabled={recording} onChange={e => { setClean(e.target.checked); open(settings.deviceId, e.target.checked); }} />
                        <span>Clean up the sound the way call apps do. Leave this off to hear the microphone itself.</span>
                    </label>
                )}
            </div>
            <Readings>
                <Reading label="Level now" value={stream ? heard.now : null} unit="dB" note={!stream || heard.now === null ? undefined : heard.now > -12 ? 'Loud' : heard.now > -38 ? 'Good for speech' : 'Quiet'} />
                <Reading label="Loudest so far" value={heard.peak} unit="dB" note="0 is the limit" />
                <Reading label="Too loud" value={heard.clips ? 'Yes' : heard.peak === null ? null : 'No'} tone={heard.clips > 20 ? 'problem' : undefined} />
                <Reading label="Sample rate" value={settings.sampleRate ? settings.sampleRate / 1000 : null} unit="kHz" note={settings.sampleRate && settings.sampleRate <= 16000 ? 'Low. Bluetooth headsets drop to this on calls' : undefined} />
            </Readings>
        </TestPage>
    );
}
