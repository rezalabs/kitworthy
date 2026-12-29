/** The inspection sticker a device earns once you have judged it. Text beside it says the same thing. */
export default function Sticker({ verdict, size = 44, className = '' }) {
    if (!verdict || verdict === 'skip') return null;
    const ok = verdict === 'ok';
    return (
        <svg key={verdict} viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" className={`sticker shrink-0 ${className}`} style={{ rotate: ok ? '-9deg' : '7deg' }}>
            <StickerShape ok={ok} />
        </svg>
    );
}

export function StickerShape({ ok }) {
    return (
        <>
            <circle cx="24" cy="24" r="23" className="fill-shell" />
            <circle cx="24" cy="24" r="20.5" className={ok ? 'fill-works' : 'fill-problem'} />
            <path d={ok ? 'M14.5 25l6.5 6.5L34 17.5' : 'M24 13v14M24 33.5v.5'} fill="none" className="stroke-shell" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </>
    );
}
