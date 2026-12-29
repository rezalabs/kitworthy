import { Link } from 'react-router-dom';
import DeskScene from '../components/DeskScene';
import Sticker from '../components/Sticker';
import { Choice } from '../components/ui';
import { deviceById, PLANS, VERDICTS } from '../lib/devices';
import { useResults } from '../lib/results';
import { usePageMeta } from '../hooks/usePageMeta';

export default function Overview() {
    usePageMeta();
    const { plan, setPlan, planIds, devices, tested, skipped, answered } = useResults();
    const next = planIds.find(id => !devices[id]?.verdict);
    const skippedIds = planIds.filter(id => devices[id]?.verdict === 'skip');
    const minutes = planIds.filter(id => !devices[id]?.verdict).reduce((t, id) => t + deviceById[id].minutes, 0);
    const resume = next ?? skippedIds[0];
    const action = next ? (answered ? `Carry on: ${deviceById[next].name}` : 'Start checking')
        : skippedIds.length ? `Resume skipped: ${deviceById[skippedIds[0]].name}` : 'See your report';
    const progress = `${tested} tested${skipped ? ` · ${skipped} skipped` : ''}${next ? `, about ${minutes} min left` : ''}`;

    return (
        <>
            <section className="bg-mat">
                <div className="mx-auto w-full max-w-6xl px-4 pt-8 sm:px-8 sm:pt-10">
                    <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
                        <div>
                            <h1 className="max-w-[17ch] text-4xl sm:text-5xl">Find out what works and what doesn’t</h1>
                            <p className="mt-3 max-w-prose text-lg">Press a key or click. The desk below shows what your computer hears.</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <Link to={resume ? `/${resume}` : '/report'} className="btn-main">{action}</Link>
                            {!next && skippedIds.length > 0 && <Link to="/report" className="btn-plain">See your report</Link>}
                        </div>
                    </div>
                    <div className="mt-6 pb-4"><DeskScene /></div>
                </div>
            </section>

            <section className="wrap py-10 sm:py-14">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h2 className="mb-3 text-2xl">What are you checking?</h2>
                        <Choice label="What are you checking?" value={plan} onChange={setPlan} options={Object.entries(PLANS).map(([id, p]) => ({ id, label: p.name }))} />
                    </div>
                    <p className="num text-soft">{progress}</p>
                </div>
                <ul className="mt-6 border-t border-line">
                    {planIds.map(id => {
                        const d = deviceById[id];
                        const verdict = devices[id]?.verdict;
                        return (
                            <li key={id} className="border-b border-line">
                                <Link to={`/${id}`} className="group flex min-h-20 items-center gap-4 py-3 hover:bg-panel sm:gap-6 sm:px-3">
                                    <d.icon aria-hidden="true" className="h-7 w-7 shrink-0" strokeWidth={1.75} />
                                    <span className="min-w-0 flex-1 lg:flex lg:items-baseline lg:gap-6">
                                        <span className="block text-lg font-bold group-hover:underline lg:w-64 lg:shrink-0">{d.name}</span>
                                        <span className="block text-soft">{devices[id]?.note || d.checks}</span>
                                    </span>
                                    <Sticker verdict={verdict} size={36} className="hidden sm:block" />
                                    <span className={`shrink-0 text-right font-semibold ${verdict === 'ok' ? 'text-works' : verdict === 'issue' ? 'text-problem' : 'font-normal text-soft'}`}>
                                        {verdict ? VERDICTS[verdict] : 'Not tested'}
                                    </span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
                <p className="mt-6 max-w-prose text-soft">Nothing you type, say or show leaves this device. Kitworthy also works with no connection once it has loaded.</p>
            </section>
        </>
    );
}
