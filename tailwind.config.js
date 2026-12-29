/** Colours are CSS variables (see src/index.css), so one class works in both themes. */
const token = name => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
    content: ['./index.html', './src/**/*.{js,jsx}'],
    darkMode: 'class',
    theme: {
        extend: {
            colors: {
                shell: token('shell'),
                panel: token('panel'),
                mat: token('mat'),
                'mat-deep': token('mat-deep'),
                ink: token('ink'),
                soft: token('soft'),
                line: token('line'),
                live: token('live'),
                'on-live': token('on-live'),
                works: token('works'),
                problem: token('problem'),
            },
            fontFamily: { sans: ['"Archivo Variable"', 'system-ui', 'sans-serif'] },
        },
    },
    plugins: [],
};
