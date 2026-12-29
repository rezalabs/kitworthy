import { AlertCircle, Info } from 'lucide-react';

/** One reading. Big enough to see from a step back, since hands are usually on the device. */
export function Reading({ label, value, unit, note, tone }) {
    return (
        <div>
            <dt className="text-sm text-soft">{label}</dt>
            <dd className={`num text-2xl font-bold leading-tight ${tone === 'problem' ? 'text-problem' : tone === 'works' ? 'text-works' : ''}`}>
                {value ?? <span className="font-normal text-soft">None yet</span>}
                {value != null && unit && <span className="ml-1 text-base font-medium text-soft">{unit}</span>}
            </dd>
            {note && <dd className="text-sm text-soft">{note}</dd>}
        </div>
    );
}

export const Readings = ({ children }) => (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:grid-cols-4">{children}</dl>
);

export function Choice({ label, options, value, onChange, disabled }) {
    return (
        <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
            {options.map(o => (
                <button key={o.id} type="button" disabled={disabled} aria-pressed={value === o.id} onClick={() => onChange(o.id)}
                    className={`min-h-11 rounded-md px-4 font-semibold disabled:opacity-50 ${value === o.id ? 'bg-ink text-shell' : 'bg-panel text-ink hover:bg-line'}`}>
                    {o.label}
                </button>
            ))}
        </div>
    );
}

export function Message({ tone = 'info', title, children }) {
    const Icon = tone === 'problem' ? AlertCircle : Info;
    return (
        <div role={tone === 'problem' ? 'alert' : undefined} className="flex gap-3 rounded-md bg-panel p-4">
            <Icon aria-hidden="true" className={`mt-0.5 h-5 w-5 shrink-0 ${tone === 'problem' ? 'text-problem' : 'text-live'}`} />
            <div className="max-w-prose">
                {title && <p className="font-bold">{title}</p>}
                <div>{children}</div>
            </div>
        </div>
    );
}

/** The pink mat a test happens on. */
export const Mat = ({ children, className = '', ...rest }) => (
    <div className={`relative rounded-lg bg-mat p-4 sm:p-7 ${className}`} {...rest}>{children}</div>
);

export const Section = ({ title, intro, children }) => (
    <section className="space-y-4">
        <div>
            <h2 className="text-xl">{title}</h2>
            {intro && <p className="mt-1 max-w-prose text-soft">{intro}</p>}
        </div>
        {children}
    </section>
);

export function DevicePicker({ label, devices, value, onChange }) {
    if (devices.length < 2) return null;
    return (
        <label className="block max-w-md">
            <span className="mb-1 block text-sm text-soft">{label}</span>
            <select className="field" value={value} onChange={e => onChange(e.target.value)}>
                {devices.map((d, i) => <option key={d.deviceId || i} value={d.deviceId}>{d.label || `Device ${i + 1}`}</option>)}
            </select>
        </label>
    );
}
