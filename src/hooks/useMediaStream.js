import { useCallback, useEffect, useRef, useState } from 'react';

function explain(error, what) {
    if (import.meta.env.VITE_SINGLE_FILE) return `This preview is not allowed to use the ${what}. It works in the app itself.`;
    if (!window.isSecureContext) return `Browsers only allow the ${what} on secure pages. Open this page with https.`;
    switch (error?.name) {
        case 'NotAllowedError':
        case 'SecurityError':
            return `The browser is blocking the ${what}. Click the icon next to the web address, allow the ${what}, then try again. If it is already allowed there, check the privacy settings of your computer.`;
        case 'NotFoundError':
            return `No ${what} was found. Check that it is plugged in and switched on. Some laptops have a key or a slider that turns it off.`;
        case 'NotReadableError':
        case 'AbortError':
            return `The ${what} is there but would not start. Another app is probably using it. Close video call apps and other tabs, then try again.`;
        case 'OverconstrainedError':
            return `That ${what} is no longer available. Pick another one.`;
        default:
            return `The ${what} could not start${error?.message ? `: ${error.message}` : '.'}`;
    }
}

/**
 * One camera or microphone at a time. Whatever order things happen in (switching
 * device, leaving the page while the permission prompt is still open), exactly one
 * stream is live and it is always stopped.
 */
export function useMediaStream(kind) {
    const what = kind === 'video' ? 'camera' : 'microphone';
    const [stream, setStream] = useState(null);
    const [error, setError] = useState(null);
    const [starting, setStarting] = useState(false);
    const [devices, setDevices] = useState([]);
    const current = useRef(null);
    const request = useRef(0);

    const listDevices = useCallback(async () => {
        try {
            const all = await navigator.mediaDevices.enumerateDevices();
            setDevices(all.filter(d => d.kind === `${kind}input` && d.deviceId));
        } catch { /* The picker is a convenience. The test runs without it. */ }
    }, [kind]);

    const release = useCallback(() => {
        current.current?.getTracks().forEach(t => t.stop());
        current.current = null;
    }, []);

    const stop = useCallback(() => {
        request.current++;
        release();
        setStream(null);
        setStarting(false);
    }, [release]);

    const start = useCallback(async constraints => {
        const mine = ++request.current;
        release();
        setError(null);
        setStarting(true);
        if (!navigator.mediaDevices?.getUserMedia) {
            setStarting(false);
            setStream(null);
            setError(window.isSecureContext ? `This browser has no way to use a ${what}. Try an up-to-date Chrome, Edge, Firefox or Safari.` : explain(null, what));
            return;
        }
        try {
            const next = await navigator.mediaDevices.getUserMedia({ [kind]: constraints });
            if (mine !== request.current) { next.getTracks().forEach(t => t.stop()); return; }
            next.getTracks()[0].addEventListener('ended', () => {
                if (mine !== request.current) return;
                stop();
                setError(`The ${what} disconnected.`);
            });
            current.current = next;
            setStream(next);
            setStarting(false);
            listDevices();
        } catch (err) {
            if (mine !== request.current) return;
            setStream(null);
            setStarting(false);
            setError(explain(err, what));
        }
    }, [kind, what, release, stop, listDevices]);

    useEffect(() => {
        const md = navigator.mediaDevices;
        const changed = () => { if (current.current) listDevices(); };
        md?.addEventListener?.('devicechange', changed);
        return () => {
            md?.removeEventListener?.('devicechange', changed);
            request.current++;
            release();
        };
    }, [listDevices, release]);

    return { stream, error, starting, devices, start, stop, settings: stream?.getTracks()[0]?.getSettings?.() ?? {} };
}
