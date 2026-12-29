/**
 * Keyboards as lists of keys with positions in key units (1 = one letter key).
 * `code` is KeyboardEvent.code, which names the physical key, not the letter on it.
 */
const row = (y, x, ...items) => {
    const keys = [];
    for (const item of items.flat()) {
        if (typeof item === 'number') { x += item; continue; }
        const { w = 1, h = 1, ...rest } = item;
        keys.push({ ...rest, x, y, w, h });
        x += w;
    }
    return keys;
};
const k = (code, label, w = 1, extra) => ({ code, label, w, ...extra });
const letters = s => [...s].map(c => k(`Key${c}`, c));
const digits = [...'1234567890'].map(d => k(`Digit${d}`, d));
const fn = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => k(`F${from + i}`, `F${from + i}`));
const G = 0.25; // Gap below the function row, and between blocks.

const upper = letters('QWERTYUIOP');
const home = letters('ASDFGHJKL');
const lower = [...letters('ZXCVBNM'), k('Comma', ','), k('Period', '.'), k('Slash', '/')];
const win = label => [k('ControlLeft', 'Ctrl', 1.25), k('MetaLeft', 'Win', 1.25), k('AltLeft', 'Alt', 1.25), k('Space', 'Space', 6.25), k('AltRight', label, 1.25), k('MetaRight', 'Win', 1.25), k('ContextMenu', 'Menu', 1.25), k('ControlRight', 'Ctrl', 1.25)];
const isoEnter = { iso: true, h: 2 };

const numberRow = y => row(y, 0, k('Backquote', '`'), digits, k('Minus', '-'), k('Equal', '='), k('Backspace', 'Bksp', 2));
const functionRow = row(0, 0, k('Escape', 'Esc'), 1, fn(1, 4), 0.5, fn(5, 8), 0.5, fn(9, 12));

const ansiMain = y => [
    ...numberRow(y),
    ...row(y + 1, 0, k('Tab', 'Tab', 1.5), upper, k('BracketLeft', '['), k('BracketRight', ']'), k('Backslash', '\\', 1.5)),
    ...row(y + 2, 0, k('CapsLock', 'Caps', 1.75), home, k('Semicolon', ';'), k('Quote', "'"), k('Enter', 'Enter', 2.25)),
    ...row(y + 3, 0, k('ShiftLeft', 'Shift', 2.25), lower, k('ShiftRight', 'Shift', 2.75)),
    ...row(y + 4, 0, win('Alt')),
];
const isoMain = y => [
    ...numberRow(y),
    ...row(y + 1, 0, k('Tab', 'Tab', 1.5), upper, k('BracketLeft', '['), k('BracketRight', ']'), k('Enter', 'Enter', 1.5, isoEnter)),
    ...row(y + 2, 0, k('CapsLock', 'Caps', 1.75), home, k('Semicolon', ';'), k('Quote', "'"), k('Backslash', '#')),
    ...row(y + 3, 0, k('ShiftLeft', 'Shift', 1.25), k('IntlBackslash', '\\'), lower, k('ShiftRight', 'Shift', 2.75)),
    ...row(y + 4, 0, win('AltGr')),
];
const jisMain = y => [
    ...row(y, 0, k('Backquote', '半/全'), digits, k('Minus', '-'), k('Equal', '^'), k('IntlYen', '¥'), k('Backspace', 'Bksp')),
    ...row(y + 1, 0, k('Tab', 'Tab', 1.5), upper, k('BracketLeft', '@'), k('BracketRight', '['), k('Enter', 'Enter', 1.5, isoEnter)),
    ...row(y + 2, 0, k('CapsLock', 'Caps', 1.75), home, k('Semicolon', ';'), k('Quote', ':'), k('Backslash', ']')),
    ...row(y + 3, 0, k('ShiftLeft', 'Shift', 2.25), lower, k('IntlRo', '\\'), k('ShiftRight', 'Shift', 1.75)),
    ...row(y + 4, 0, k('ControlLeft', 'Ctrl', 1.25), k('MetaLeft', 'Win', 1.25), k('AltLeft', 'Alt', 1.25), k('NonConvert', '無変換'), k('Space', 'Space', 3.25), k('Convert', '変換'), k('KanaMode', 'かな'), k('AltRight', 'Alt', 1.25), k('MetaRight', 'Win', 1.25), k('ContextMenu', 'Menu', 1.25), k('ControlRight', 'Ctrl', 1.25)),
];

const navigation = [
    ...row(0, 15 + G, k('PrintScreen', 'PrtSc'), k('ScrollLock', 'ScrLk'), k('Pause', 'Pause')),
    ...row(1 + G, 15 + G, k('Insert', 'Ins'), k('Home', 'Home'), k('PageUp', 'PgUp')),
    ...row(2 + G, 15 + G, k('Delete', 'Del'), k('End', 'End'), k('PageDown', 'PgDn')),
    ...row(4 + G, 16 + G, k('ArrowUp', '↑')),
    ...row(5 + G, 15 + G, k('ArrowLeft', '←'), k('ArrowDown', '↓'), k('ArrowRight', '→')),
];
const N = 18 + 2 * G;
const numpad = [
    ...row(1 + G, N, k('NumLock', 'Num'), k('NumpadDivide', '/'), k('NumpadMultiply', '*'), k('NumpadSubtract', '-')),
    ...row(2 + G, N, k('Numpad7', '7'), k('Numpad8', '8'), k('Numpad9', '9'), k('NumpadAdd', '+', 1, { h: 2 })),
    ...row(3 + G, N, k('Numpad4', '4'), k('Numpad5', '5'), k('Numpad6', '6')),
    ...row(4 + G, N, k('Numpad1', '1'), k('Numpad2', '2'), k('Numpad3', '3'), k('NumpadEnter', 'Enter', 1, { h: 2 })),
    ...row(5 + G, N, k('Numpad0', '0', 2), k('NumpadDecimal', '.')),
];

const compactBottom = (y, x) => row(y, x, k('ArrowLeft', '←'), k('ArrowDown', '↓'), k('ArrowRight', '→'));
/** The Fn key is handled inside the keyboard, so no web page ever hears it. */
const fnKey = (w = 1) => k('Fn', 'Fn', w, { silent: true });

const windowsLaptop = [
    ...row(0, 0, k('Escape', 'Esc'), fn(1, 12), k('PrintScreen', 'PrtSc'), k('Delete', 'Del'), k('Home', 'Home')),
    ...numberRow(1), ...row(1, 15, k('PageUp', 'PgUp')),
    ...ansiMain(1).filter(x => x.y === 2 || x.y === 3), ...row(2, 15, k('PageDown', 'PgDn')), ...row(3, 15, k('End', 'End')),
    ...row(4, 0, k('ShiftLeft', 'Shift', 2.25), lower, k('ShiftRight', 'Shift', 1.75), k('ArrowUp', '↑')),
    ...row(5, 0, k('ControlLeft', 'Ctrl'), fnKey(), k('MetaLeft', 'Win'), k('AltLeft', 'Alt'), k('Space', 'Space', 6), k('AltRight', 'Alt'), k('ControlRight', 'Ctrl', 2)), ...compactBottom(5, 13),
];
const macbook = [
    ...row(0, 0, k('Escape', 'esc', 1.5), fn(1, 12)),
    ...row(1, 0, k('Backquote', '`'), digits, k('Minus', '-'), k('Equal', '='), k('Backspace', 'delete', 1.5)),
    ...row(2, 0, k('Tab', 'tab', 1.5), upper, k('BracketLeft', '['), k('BracketRight', ']'), k('Backslash', '\\')),
    ...row(3, 0, k('CapsLock', 'caps', 1.75), home, k('Semicolon', ';'), k('Quote', "'"), k('Enter', 'return', 1.75)),
    ...row(4, 0, k('ShiftLeft', 'shift', 2.25), lower, k('ShiftRight', 'shift', 2.25)),
    ...row(5, 0, fnKey(), k('ControlLeft', 'ctrl'), k('AltLeft', 'opt'), k('MetaLeft', 'cmd', 1.25), k('Space', 'space', 5), k('MetaRight', 'cmd', 1.25), k('AltRight', 'opt'), k('ArrowLeft', '←'), k('ArrowUp', '↑', 1, { h: 0.5 }), 0, k('ArrowRight', '→')),
    { code: 'ArrowDown', label: '↓', x: 12.5, y: 5.5, w: 1, h: 0.5 },
];

const make = (name, keys) => ({
    name,
    keys,
    width: Math.max(...keys.map(x => x.x + x.w)),
    height: Math.max(...keys.map(x => x.y + x.h)),
    codes: keys.filter(x => !x.silent).map(x => x.code),
});

export const LAYOUTS = {
    laptop: make('Windows laptop', windowsLaptop),
    macbook: make('MacBook', macbook),
    ansi: make('Full size, US', [...functionRow, ...ansiMain(1 + G), ...navigation, ...numpad]),
    iso: make('Full size, UK and Europe', [...functionRow, ...isoMain(1 + G), ...navigation, ...numpad]),
    jis: make('Full size, Japan', [...functionRow, ...jisMain(1 + G), ...navigation, ...numpad]),
    tkl: make('No number pad', [...functionRow, ...ansiMain(1 + G), ...navigation]),
    c75: make('75%', [
        ...row(0, 0, k('Escape', 'Esc'), fn(1, 12), k('PrintScreen', 'PrtSc'), k('Pause', 'Pause'), k('Delete', 'Del')),
        ...numberRow(1), ...row(1, 15, k('Home', 'Home')),
        ...ansiMain(1).filter(x => x.y === 2 || x.y === 3), ...row(2, 15, k('PageUp', 'PgUp')), ...row(3, 15, k('PageDown', 'PgDn')),
        ...row(4, 0, k('ShiftLeft', 'Shift', 2.25), lower, k('ShiftRight', 'Shift', 1.75), k('ArrowUp', '↑'), k('End', 'End')),
        ...row(5, 0, k('ControlLeft', 'Ctrl', 1.25), k('MetaLeft', 'Win', 1.25), k('AltLeft', 'Alt', 1.25), k('Space', 'Space', 6.25), k('AltRight', 'Alt'), fnKey(), k('ControlRight', 'Ctrl')), ...compactBottom(5, 13),
    ]),
    c60: make('60%', [...row(0, 0, k('Escape', 'Esc'), digits, k('Minus', '-'), k('Equal', '='), k('Backspace', 'Bksp', 2)), ...ansiMain(0).filter(x => x.y > 0)]),
};
