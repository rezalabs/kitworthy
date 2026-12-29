import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Printer, Share2 } from 'lucide-react';
import Sticker from '../components/Sticker';
import { BY_HAND, DEVICES, deviceById, PLANS, VERDICTS } from '../lib/devices';
import { describeSystem } from '../lib/system';
import { reportText } from '../lib/reportText';
import { useResults } from '../lib/results';
import { usePageMeta } from '../hooks/usePageMeta';

export default function Report() {
    usePageMeta('report');
    const results = useResults();
    const { plan, planIds, devices, label, setLabel, byHand, toggleByHand, reset, done } = results;
    const [system, setSystem] = useState([]);
    const [said, setSaid] = useState('');
    const [asking, setAsking] = useState(false);
    const today = new Date().toLocaleDateString(undefined, { dateStyle: 'long' });

    useEffect(() => {
        let live = true;
        describeSystem().then(rows => live && setSystem(rows));
        return () => { live = false; };
    }, []);

    const ids = useMemo(() => DEVICES.map(d => d.id).filter(id => planIds.includes(id) || devices[id]?.verdict), [planIds, devices]);
    const problems = ids.filter(id => devices[id]?.verdict === 'issue');
    const works = ids.filter(id => devices[id]?.verdict === 'ok');
    const headline = problems.length ? `${problems.length === 1 ? 'One problem' : `${problems.length} problems`}: ${problems.map(id => deviceById[id].name.toLowerCase()).join(', ')}`
        : works.length && done === planIds.length ? 'Everything you tested works' : works.length ? 'No problems so far' : 'Nothing tested yet';
    const text = () => reportText({ headline, label, date: today, ids, devices, system, byHand: plan === 'laptop' ? byHand : null });

    const copy = async () => {
        try { await navigator.clipboard.writeText(text()); setSaid('Copied'); } catch { setSaid('The browser blocked copying. Use Print instead.'); }
        setTimeout(() => setSaid(''), 4000);
    };
    const share = () => navigator.share({ title: 'Kitworthy report', text: text() }).catch(() => {});

    return (
        <article className="wrap space-y-10 py-8 sm:py-12">
            <header className="flex flex-wrap items-start justify-between gap-6">
                <div className="min-w-0 flex-1 basis-96">
                    <h1 className="text-3xl sm:text-[2.6rem] sm:leading-[1.08]">{headline}</h1>
                    <p className="mt-3 text-lg text-soft">{today}. {PLANS[plan].name}, {done} of {planIds.length} answered.</p>
                    <label className="mt-5 block max-w-md">
                        <span className="mb-1 block text-sm text-soft">What did you test?</span>
                        <input className="field" value={label} maxLength={80} placeholder="Make, model or serial number" onChange={e => setLabel(e.target.value)} />
                    </label>
                </div>
                <div className="no-print flex flex-wrap gap-2">
                    {!import.meta.env.VITE_SINGLE_FILE && <button type="button" className="btn-main" onClick={() => window.print()}><Printer aria-hidden="true" className="h-5 w-5" /> Print or save as PDF</button>}
                    <button type="button" className="btn-plain" onClick={copy}><Copy aria-hidden="true" className="h-5 w-5" /> Copy as text</button>
                    {navigator.share && <button type="button" className="btn-plain" onClick={share}><Share2 aria-hidden="true" className="h-5 w-5" /> Share</button>}
                    <p role="status" className="w-full text-soft">{said}</p>
                </div>
            </header>

            <ul className="border-t-2 border-ink">
                {ids.map(id => {
                    const r = devices[id];
                    const verdict = r?.verdict;
                    return (
                        <li key={id} className="flex break-inside-avoid flex-wrap items-start gap-x-6 gap-y-2 border-b border-line py-5">
                            <div className="flex w-full items-center gap-3 md:w-64">
                                <span className="w-10 shrink-0"><Sticker verdict={verdict} size={40} /></span>
                                <div>
                                    <h2 className="text-lg"><Link to={`/${id}`} className="hover:underline">{deviceById[id].name}</Link></h2>
                                    <p className={`font-semibold ${verdict === 'ok' ? 'text-works' : verdict === 'issue' ? 'text-problem' : 'text-soft'}`}>{verdict ? VERDICTS[verdict] : 'Not tested'}</p>
                                </div>
                            </div>
                            <div className="min-w-0 flex-1 basis-80 pl-[3.25rem] md:pl-0">
                                {r?.note && <p className="font-semibold">{r.note}</p>}
                                {r?.concern && verdict !== 'skip' && <p>{r.concern}</p>}
                                {verdict && verdict !== 'skip' && r.findings?.length > 0 && (
                                    <dl className="num mt-1 grid grid-cols-[minmax(7rem,auto)_1fr] gap-x-4 text-soft sm:w-fit">
                                        {r.findings.map(([k, v]) => <div key={k} className="contents"><dt>{k}</dt><dd className="break-words text-ink">{v}</dd></div>)}
                                    </dl>
                                )}
                                {!verdict && <Link to={`/${id}`} className="link no-print">Test it now</Link>}
                            </div>
                        </li>
                    );
                })}
            </ul>

            {plan === 'laptop' && (
                <section className="break-inside-avoid">
                    <h2 className="text-xl">Check these by hand</h2>
                    <p className="mt-1 max-w-prose text-soft">No web page can test them, and they are what used laptops most often hide.</p>
                    <ul className="mt-3 grid gap-x-8 md:grid-cols-2">
                        {BY_HAND.map(([id, name]) => (
                            <li key={id}><label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="h-5 w-5 shrink-0" checked={Boolean(byHand[id])} onChange={() => toggleByHand(id)} /> {name}</label></li>
                        ))}
                    </ul>
                </section>
            )}

            <section className="break-inside-avoid rounded-lg bg-mat p-5 sm:p-7">
                <h2 className="text-xl">This computer</h2>
                <dl className="mt-3 grid gap-x-8 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
                    {system.map(([k, v]) => <div key={k}><dt className="text-sm">{k}</dt><dd className="break-words font-bold">{v}</dd></div>)}
                </dl>
                <p className="mt-4 max-w-prose text-sm">This is what the browser is allowed to know. Some browsers round these down for privacy, so check the system settings before you rely on them.</p>
            </section>

            <div className="no-print flex flex-wrap items-center gap-3">
                {asking ? (
                    <>
                        <p className="font-semibold">Delete all answers and notes?</p>
                        <button type="button" className="btn-main" onClick={() => { reset(); setAsking(false); }}>Delete them</button>
                        <button type="button" className="btn-plain" onClick={() => setAsking(false)}>Keep them</button>
                    </>
                ) : <button type="button" className="btn-plain" onClick={() => setAsking(true)}>Start a new report</button>}
            </div>
        </article>
    );
}
