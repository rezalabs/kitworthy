import { Keyboard, Mouse, Hand, Monitor, Camera, Mic, Volume2, Gamepad2 } from 'lucide-react';

/** Every test in the app, in the order a full check runs. */
export const DEVICES = [
    { id: 'keyboard', name: 'Keyboard', icon: Keyboard, checks: 'Dead keys, keys that type twice, how many register at once', minutes: 2 },
    { id: 'mouse', name: 'Mouse or trackpad', icon: Mouse, checks: 'Buttons, wheel, tracking, polling rate', minutes: 1 },
    { id: 'touch', name: 'Touchscreen', icon: Hand, checks: 'Dead zones and multi-finger touch', minutes: 1 },
    { id: 'screen', name: 'Screen', icon: Monitor, checks: 'Dead pixels, light bleed, banding, refresh rate', minutes: 2 },
    { id: 'camera', name: 'Camera', icon: Camera, checks: 'Picture, resolution and true frame rate', minutes: 1 },
    { id: 'microphone', name: 'Microphone', icon: Mic, checks: 'Level, clipping, and how you sound played back', minutes: 1 },
    { id: 'speakers', name: 'Speakers or headphones', icon: Volume2, checks: 'Left and right, tone range, Bluetooth delay', minutes: 2 },
    { id: 'gamepad', name: 'Controller', icon: Gamepad2, checks: 'Buttons, stick drift, triggers, rumble', minutes: 2 },
];

export const deviceById = Object.fromEntries(DEVICES.map(d => [d.id, d]));

/** What people come here to do. Each plan is a subset of tests in a sensible order. */
export const PLANS = {
    everything: { name: 'Everything', ids: DEVICES.map(d => d.id) },
    laptop: { name: 'A used laptop', ids: ['keyboard', 'mouse', 'screen', 'touch', 'camera', 'microphone', 'speakers'] },
    call: { name: 'Before a call', ids: ['camera', 'microphone', 'speakers'] },
    gaming: { name: 'Gaming gear', ids: ['keyboard', 'mouse', 'gamepad', 'screen', 'speakers'] },
};

/** Things a web page has no way to test. Offered as tick boxes in the report. */
export const BY_HAND = [
    ['ports', 'Every USB port, plus HDMI and the headphone jack'],
    ['charging', 'Charges from its own charger, with the cable moved about'],
    ['battery', 'Battery health and cycle count, in the system settings'],
    ['hinge', 'Hinge holds, and the screen does not flicker when moved'],
    ['wifi', 'Wi-Fi and Bluetooth connect'],
    ['locks', 'No owner lock, work account or firmware password left on it'],
];

export const VERDICTS = { ok: 'Works', issue: 'Has a problem', skip: 'Skipped' };
