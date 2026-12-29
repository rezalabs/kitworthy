import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Download } from 'lucide-react';
import TestPage from '../components/TestPage';
import { DevicePicker, Message, Reading, Readings } from '../components/ui';
import { useMediaStream } from '../hooks/useMediaStream';

const sizeName = h => (h >= 2160 ? '4K' : h >= 1440 ? '1440p' : h >= 1080 ? 'Full HD' : h >= 720 ? 'HD' : 'Below HD');

export default function CameraTest() {
    const { stream, error, starting, devices, start, stop, settings } = useMediaStream('video');
    const video = useRef(null);
    const [size, setSize] = useState(null);
    const [fps, setFps] = useState(null);
    const [light, setLight] = useState(null);
    const [mirror, setMirror] = useState(true);
    const [shot, setShot] = useState(null);

    const open = useCallback(id => {
        setFps(null); setLight(null);
        start({ width: { ideal: 3840 }, height: { ideal: 2160 }, frameRate: { ideal: 60 }, ...(id && { deviceId: { exact: id } }) });
    }, [start]);

    useEffect(() => {
        const v = video.current;
        v.srcObject = stream;
        if (!stream) return undefined;
        const sized = () => setSize({ w: v.videoWidth, h: v.videoHeight });
        v.addEventListener('resize', sized);
        v.addEventListener('loadedmetadata', sized);

        // Count frames the camera delivered, not how often the screen refreshed.
        let live = true;
        let frames = 0;
        let handle;
        const hasCallback = 'requestVideoFrameCallback' in v;
        const frame = () => { frames++; if (live) handle = v.requestVideoFrameCallback(frame); };
        if (hasCallback) handle = v.requestVideoFrameCallback(frame);
        let since = performance.now();
        let total = v.getVideoPlaybackQuality?.().totalVideoFrames ?? 0;

        const tiny = document.createElement('canvas');
        tiny.width = 32; tiny.height = 18;
        const ctx = tiny.getContext('2d', { willReadFrequently: true });
        const id = setInterval(() => {
            const now = performance.now();
            if (!hasCallback) { const t = v.getVideoPlaybackQuality?.().totalVideoFrames ?? 0; frames = t - total; total = t; }
            setFps(Math.round((frames * 1000) / (now - since)));
            frames = 0; since = now;
            if (v.videoWidth) {
                ctx.drawImage(v, 0, 0, 32, 18);
                const { data } = ctx.getImageData(0, 0, 32, 18);
                let sum = 0;
                for (let i = 0; i < data.length; i += 4) sum += data[i] * 0.21 + data[i + 1] * 0.72 + data[i + 2] * 0.07;
                setLight(Math.round((sum / (data.length / 4) / 255) * 100));
            }
        }, 1000);
        return () => {
            live = false;
            clearInterval(id);
            if (handle) v.cancelVideoFrameCallback?.(handle);
            v.removeEventListener('resize', sized);
            v.removeEventListener('loadedmetadata', sized);
        };
    }, [stream]);

    useEffect(() => () => { if (shot) URL.revokeObjectURL(shot.url); }, [shot]);

    const snap = () => {
        const v = video.current;
        if (!v.videoWidth) return;
        const c = document.createElement('canvas');
        c.width = v.videoWidth; c.height = v.videoHeight;
        c.getContext('2d').drawImage(v, 0, 0);
        c.toBlob(blob => blob && setShot({ url: URL.createObjectURL(blob), name: `kitworthy-camera-${Date.now()}.png` }), 'image/png');
    };

    const black = stream && light !== null && light < 3;
    return (
        <TestPage id="camera" title="Test your camera" intro="Switch it on, look at the picture and wave. You should see yourself move without stutter."
            concern={black ? 'The picture is almost black. Check for a privacy shutter over the lens, or a key that turns the camera off.' : error && !stream ? error : null}
            findings={[['Camera', stream?.getVideoTracks()[0]?.label], ['Picture', size && `${size.w} × ${size.h}`], ['Frame rate', fps && `${fps} per second`]]}>
            <div className="space-y-4">
                <div className="relative aspect-video max-h-[70vh] w-full overflow-hidden rounded-lg bg-mat">
                    <video ref={video} autoPlay playsInline muted aria-label="What your camera sees" className={`h-full w-full object-contain ${stream ? '' : 'hidden'}`} style={{ transform: mirror ? 'scaleX(-1)' : undefined }} />
                    {!stream && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-4 text-center">
                            <Camera aria-hidden="true" className="h-12 w-12" strokeWidth={1.5} />
                            <button type="button" className="btn-main" disabled={starting} onClick={() => open()}>{starting ? 'Waiting for permission' : 'Switch on the camera'}</button>
                            <p className="hidden sm:block">Your browser will ask first. The picture stays on this device.</p>
                        </div>
                    )}
                </div>
                {error && <Message tone="problem" title="The camera did not start">{error}</Message>}
                {stream && (
                    <div className="flex flex-wrap items-end gap-3">
                        <div className="min-w-0 flex-1 basis-64"><DevicePicker label="Camera" devices={devices} value={settings.deviceId} onChange={open} /></div>
                        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="h-5 w-5" checked={mirror} onChange={e => setMirror(e.target.checked)} /> Mirror the picture</label>
                        <button type="button" className="btn-plain" onClick={snap}><Camera aria-hidden="true" className="h-5 w-5" /> Take a photo</button>
                        <button type="button" className="btn-plain" onClick={stop}>Switch off</button>
                    </div>
                )}
            </div>
            <Readings>
                <Reading label="Picture" value={size && `${size.w} × ${size.h}`} note={size && `${sizeName(Math.min(size.w, size.h))}, ${((size.w * size.h) / 1e6).toFixed(1)} megapixels`} />
                <Reading label="Frame rate" value={stream ? fps : null} unit="per second" note={fps > 0 && fps < 20 ? 'Low. More light often helps' : undefined} />
                <Reading label="Brightness" value={stream ? light : null} unit="%" note={light === null || !stream ? undefined : light < 20 ? 'Dark. Face a window or a lamp' : light > 80 ? 'Very bright. Turn away from the light' : 'Good'} />
            </Readings>
            {shot && (
                <figure className="max-w-md space-y-3">
                    <img src={shot.url} alt="The photo you just took" className="rounded-lg" />
                    <a className="btn-plain" href={shot.url} download={shot.name}><Download aria-hidden="true" className="h-5 w-5" /> Save photo</a>
                </figure>
            )}
        </TestPage>
    );
}
