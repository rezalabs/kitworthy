import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { deviceById, VERDICTS } from '../lib/devices';
import { useResults } from '../lib/results';
import { usePageMeta } from '../hooks/usePageMeta';
import Sticker from './Sticker';
import { Message } from './ui';

/**
 * The frame round every test: what to do, the test, then the verdict.
 * `findings` is [label, value] pairs saved with the verdict. `concern` is
 * something the test noticed by itself.
 */
export default function TestPage({ id, title, intro, findings = [], concern, children }) {
    const { devices, setDevice, clearDevice, nextAfter, tested, skipped } = useResults();
    const navigate = useNavigate();
    const saved = devices[id];
    const [note, setNote] = useState(saved?.note ?? '');
    const next = nextAfter(id);
    usePageMeta(id);

    const judge = verdict => setDevice(id, {
        verdict,
        note: note.trim(),
        concern: concern ?? null,
        findings: findings.filter(([, v]) => v !== null && v !== undefined && v !== ''),
        at: new Date().toISOString(),
    });

    return (
        <article className="wrap space-y-10 py-8 sm:py-12">
            <header>
                <h1 className="text-3xl sm:text-[2.6rem] sm:leading-[1.08]">{title}</h1>
                <p className="mt-3 max-w-prose text-lg text-soft">{intro}</p>
            </header>

            {children}

            <section aria-labelledby="verdict" className="border-t-2 border-ink pt-7">
                <div className="flex flex-wrap items-start justify-between gap-6">
                    <div className="min-w-0 flex-1 basis-80 space-y-4">
                        <div className="flex items-center gap-4">
                            <h2 id="verdict" className="text-2xl">{saved?.verdict ? `${VERDICTS[saved.verdict]}` : 'So, does it work?'}</h2>
                            <Sticker verdict={saved?.verdict} />
                        </div>
                        {concern && <Message tone="problem" title="This test noticed something">{concern}</Message>}
                        <label className="block max-w-xl">
                            <span className="mb-1 block text-sm text-soft">Note for the report (optional)</span>
                            <input className="field" value={note} maxLength={200} placeholder={saved?.verdict === 'issue' ? 'What is wrong with it?' : ''}
                                onChange={e => { setNote(e.target.value); setDevice(id, { note: e.target.value }); }}
                                onBlur={() => { const trimmed = note.trim(); setNote(trimmed); setDevice(id, { note: trimmed }); }} />
                        </label>
                        <div className="flex flex-wrap gap-2">
                            <button type="button" className="btn-main" onClick={() => judge('ok')}>It works</button>
                            <button type="button" className="btn-plain" onClick={() => judge('issue')}>It has a problem</button>
                            {saved?.verdict
                                ? <button type="button" className="btn hover:bg-panel" onClick={() => { clearDevice(id); setNote(''); }}>Clear answer</button>
                                : <button type="button" className="btn hover:bg-panel" onClick={() => { judge('skip'); navigate(next ? `/${next}` : '/report'); }}>Skip</button>}
                        </div>
                    </div>
                    <div className="space-y-3 sm:text-right">
                        <p className="num text-soft">{tested} tested{skipped ? ` · ${skipped} skipped` : ''}</p>
                        <Link to={next ? `/${next}` : '/report'} className={saved?.verdict ? 'btn-main' : 'btn-plain'}>
                            {next ? `Next: ${deviceById[next].name}` : 'See your report'}
                        </Link>
                    </div>
                </div>
            </section>
        </article>
    );
}
