/** Where the site lives. Change these two lines, and `homepage` in package.json, to move it. */
export const ORIGIN = 'https://rezalabs.github.io';
export const BASE = '/kitworthy/';

/** Title and description of every page. Also used at build time to write one HTML file per page. */
export const PAGE_META = {
    '': ['Check your keyboard, mouse, touchscreen, screen, camera and sound', 'Check that your keyboard, mouse, touchscreen, screen, camera, microphone, speakers and controller work. Free, private, and runs in your browser.'],
    keyboard: ['Test your keyboard', 'Find dead keys, keys that type twice and how many keys register at once. Free, private, and runs in your browser.'],
    mouse: ['Test your mouse or trackpad', 'Check buttons, wheel, tracking and polling rate. Free, private, and runs in your browser.'],
    touch: ['Test your touchscreen', 'Find dead zones and check multi-finger touch. Free, private, and runs in your browser.'],
    screen: ['Test your screen', 'Look for dead pixels, light bleed and banding, and measure the refresh rate. Free, private, and runs in your browser.'],
    camera: ['Test your camera', 'See the picture, resolution and true frame rate. Free, and nothing you show leaves your device.'],
    microphone: ['Test your microphone', 'Check the level, then record yourself and listen back. Free, and nothing you say leaves your device.'],
    speakers: ['Test your speakers or headphones', 'Check left and right, the tone range and Bluetooth delay. Free, private, and runs in your browser.'],
    gamepad: ['Test your controller', 'Check buttons, stick drift, triggers and rumble. Free, private, and runs in your browser.'],
    report: ['Your report', 'Everything you tested, ready to print, copy or share.'],
    help: ['Help', 'Fix blocked cameras, missing keys and controllers that do not show up.'],
};

export const fullTitle = page => (page ? `${PAGE_META[page][0]} | Kitworthy` : `Kitworthy: ${PAGE_META[''][0].toLowerCase()}`);
export const pageUrl = page => `${ORIGIN}${BASE}${page}`;
