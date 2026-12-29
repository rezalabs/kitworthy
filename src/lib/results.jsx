import { createContext, useCallback, useContext, useMemo } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { PLANS } from './devices';

const EMPTY = { plan: 'everything', label: '', devices: {}, byHand: {} };
const ResultsContext = createContext(null);

/** Keeps verdicts, notes and the chosen plan on this device only. */
export function ResultsProvider({ children }) {
    const [stored, setStored] = useLocalStorage('kitworthy-report', EMPTY);
    const data = useMemo(() => {
        const merged = { ...EMPTY, ...(stored && typeof stored === 'object' ? stored : {}) };
        return PLANS[merged.plan] ? merged : { ...merged, plan: 'everything' };
    }, [stored]);

    const update = useCallback(patch => setStored(prev => ({ ...EMPTY, ...prev, ...patch(({ ...EMPTY, ...prev })) })), [setStored]);

    const value = useMemo(() => {
        const planIds = PLANS[data.plan].ids;
        const tested = planIds.filter(id => ['ok', 'issue'].includes(data.devices[id]?.verdict)).length;
        const skipped = planIds.filter(id => data.devices[id]?.verdict === 'skip').length;
        const answered = planIds.filter(id => data.devices[id]?.verdict).length;
        return {
            ...data,
            planIds,
            tested,
            skipped,
            answered,
            setPlan: plan => update(() => ({ plan })),
            setLabel: label => update(() => ({ label })),
            setDevice: (id, result) => update(d => ({ devices: { ...d.devices, [id]: { ...d.devices[id], ...result } } })),
            clearDevice: id => update(d => {
                const devices = { ...d.devices };
                delete devices[id];
                return { devices };
            }),
            toggleByHand: id => update(d => ({ byHand: { ...d.byHand, [id]: !d.byHand[id] } })),
            reset: () => update(d => ({ ...EMPTY, plan: d.plan })),
            /** Next test in the plan without a verdict, looking forward first and then wrapping round. */
            nextAfter: id => {
                const at = planIds.indexOf(id);
                const order = [...planIds.slice(at + 1), ...planIds.slice(0, Math.max(at, 0))];
                return order.find(x => !data.devices[x]?.verdict) ?? null;
            },
        };
    }, [data, update]);

    return <ResultsContext.Provider value={value}>{children}</ResultsContext.Provider>;
}

export const useResults = () => useContext(ResultsContext);
