import { DEVICES, deviceById } from './devices';

/** Report sections and headline for the selected plan only. */
export function summarizePlan(planIds, devices) {
    const currentIds = [...planIds];
    const verdictOf = id => devices[id]?.verdict;
    const problems = currentIds.filter(id => verdictOf(id) === 'issue');
    const works = currentIds.filter(id => verdictOf(id) === 'ok');
    const skipped = currentIds.filter(id => verdictOf(id) === 'skip');
    const untested = currentIds.filter(id => !verdictOf(id));
    const earlierIds = DEVICES.map(d => d.id).filter(id => !currentIds.includes(id) && Boolean(verdictOf(id)));
    const tested = problems.length + works.length;
    const headline = problems.length
        ? `${problems.length === 1 ? 'One problem' : `${problems.length} problems`}: ${problems.map(id => deviceById[id].name.toLowerCase()).join(', ')}`
        : works.length
            ? (skipped.length === 0 && untested.length === 0 ? 'Everything you tested works' : 'No problems so far')
            : 'Nothing tested yet';

    return { currentIds, earlierIds, problems, works, skipped, untested, tested, headline };
}
