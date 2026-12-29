# CLAUDE.md

Kitworthy is a client-only React 18, Vite and Tailwind PWA that tests input and output devices. There is no backend. It is hosted on GitHub Pages at `rezalabs.github.io/kitworthy/`.

Commands: `npm run dev`, `npm test`, `npm run build`, `npm run preview`.

## Map

- `src/lib/devices.js`: the list of tests, the plans (used laptop, before a call...), and the by-hand checklist. Start here to add a device, then add its page to `PAGES` in `App.jsx` and a drawing to `DeskScene.jsx`.
- `src/lib/measure.js`: all measuring maths, free of React and the DOM. Tested.
- `src/lib/results.jsx`: verdicts and notes, saved in localStorage under `kitworthy-report`.
- `src/lib/reportSummary.js` and `src/lib/reportText.js`: report sections, counts, headline and plain-text export for the selected plan.
- `src/components/TestPage.jsx`: the frame of every test. Pass `findings` ([label, value] pairs for the report) and `concern` (a fault the test noticed).
- `src/lib/pages.js`: the site address, and the title and description of every page. A new page needs an entry here, because the build writes one HTML file per entry.
- `src/hooks/useMediaStream.js`: the only place that opens a camera or microphone.
- `src/features/*`: one file per page.

## Rules

- Never put a callback from a parent in the dependencies of an effect that opens hardware. Each render would open it again.
- High-frequency events write to refs or the canvas. React state changes a few times a second at most.
- Use `event.timeStamp` for measured timings in input handlers, not `performance.now()`.
- Start every localStorage key with `kitworthy-`. All RezaLabs projects on GitHub Pages share one origin, and so one storage.
- The site lives under `/kitworthy/`. In application code, use router links or imports instead of paths that start with `/`. In `index.html`, root-relative paths are fine because Vite rewrites them with `base` at build time.
- Do not report something a browser cannot know, such as the delay inside a keyboard.

## Design

Pink (`mat`) is the desk mat a test sits on. Blue (`live`) means pressed or measured. Green and red are only for verdicts. Colours are CSS variables in `src/index.css` and switch by theme, so do not write `dark:` colours. One typeface, Archivo, wide for headings. Copy is plain and in sentence case.
