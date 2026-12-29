import { BY_HAND, deviceById, VERDICTS } from './devices';
import { pageUrl } from './pages';

/** The report as plain text, for pasting into a listing, a warranty claim or a chat. */
export function reportText({ headline, label, date, ids, earlierIds = [], devices, system, byHand }) {
    const lines = [headline, [label, date].filter(Boolean).join(', '), ''];
    const addDevices = list => {
        for (const id of list) {
            const r = devices[id];
            lines.push(`${deviceById[id].name}: ${r?.verdict ? VERDICTS[r.verdict] : 'Not tested'}${r?.verdict && r?.note ? `. ${r.note}` : ''}`);
            if (r?.verdict && r.verdict !== 'skip') {
                if (r.concern) lines.push(`  ${r.concern}`);
                for (const [k, v] of r.findings ?? []) lines.push(`  ${k}: ${v}`);
            }
        }
    };
    addDevices(ids);
    if (byHand) {
        lines.push('', 'Checked by hand');
        for (const [id, name] of BY_HAND) lines.push(`  [${byHand[id] ? 'x' : ' '}] ${name}`);
    }
    if (earlierIds.length) {
        lines.push('', 'Earlier results');
        addDevices(earlierIds);
    }
    if (system.length) lines.push('', 'Computer', ...system.map(([k, v]) => `  ${k}: ${v}`));
    lines.push('', `Made with Kitworthy, ${pageUrl('')}`);
    return lines.join('\n');
}
