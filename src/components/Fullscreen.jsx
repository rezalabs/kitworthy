import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

/**
 * Covers the whole screen. Uses real full screen where the browser has it and a
 * page-filling layer where it does not (iPhone). Controls and pointer hide while still.
 */
export default function Fullscreen({ onClose, label, controls, children, hideOnTouch = false }) {
    const root = useRef(null);
    const close = useRef(onClose);
    close.current = onClose;
    const [quiet, setQuiet] = useState(false);

    useEffect(() => {
        const el = root.current;
        const before = document.activeElement;
        let wasFull = false;
        let live = true;
        let timer;
        let touched = false;
        const press = e => { touched = !e.target.closest?.('button'); wake(); };
        const wake = () => {
            clearTimeout(timer);
            // Painting has to reach the squares under the controls, so there they step aside and come back after.
            setQuiet(hideOnTouch && touched);
            timer = setTimeout(() => setQuiet(!hideOnTouch), hideOnTouch ? 1200 : 2500);
        };
        const change = () => {
            if (document.fullscreenElement === el) wasFull = true;
            else if (wasFull) close.current();
        };
        const key = e => { if (e.key === 'Escape' && !document.fullscreenElement) close.current(); };
        document.addEventListener('fullscreenchange', change);
        addEventListener('keydown', key);
        addEventListener('pointermove', wake);
        addEventListener('pointerdown', press);
        document.body.style.overflow = 'hidden';
        el.focus();
        el.requestFullscreen?.().then(() => { if (!live) document.exitFullscreen?.().catch(() => {}); }).catch(() => {});
        wake();
        return () => {
            live = false;
            clearTimeout(timer);
            document.removeEventListener('fullscreenchange', change);
            removeEventListener('keydown', key);
            removeEventListener('pointermove', wake);
            removeEventListener('pointerdown', press);
            document.body.style.overflow = '';
            if (document.fullscreenElement === el) document.exitFullscreen().catch(() => {});
            before?.focus?.();
        };
    }, [hideOnTouch]);

    const hidden = quiet;
    return createPortal(
        <div ref={root} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} className={`fixed inset-0 z-50 bg-black outline-none ${hidden ? 'cursor-none' : ''}`}>
            {children}
            <div onClick={e => e.stopPropagation()} className={`absolute inset-x-0 bottom-0 flex justify-center p-4 transition-opacity focus-within:opacity-100 ${hidden ? 'pointer-events-none opacity-0' : ''}`}>
                <div className="flex max-w-full flex-wrap items-center justify-center gap-2 rounded-lg bg-shell p-2 pl-4 text-ink shadow-xl">
                    {controls}
                    <button type="button" className="btn px-3 hover:bg-panel" onClick={onClose}><X aria-hidden="true" className="h-5 w-5" /> Close</button>
                </div>
            </div>
        </div>,
        document.body,
    );
}
