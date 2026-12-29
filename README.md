# Kitworthy

Check that your keyboard, mouse, touchscreen, screen, camera, microphone, speakers and controller work. It runs in the browser, works offline, and sends nothing anywhere.

**[Open Kitworthy](https://rezalabs.github.io/kitworthy/)**

"Roadworthy", but for your kit.

![Kitworthy home screen with the desk illustration and the list of device tests](docs/overview.png)

## What it tests

| Test | What it finds |
| --- | --- |
| Keyboard | Dead keys, keys that type twice, stuck keys, how many keys register at once. Eight layouts, with the real letters of your language where the browser knows them |
| Mouse or trackpad | All five buttons, worn switches, faulty wheels, tracking, polling rate, click speed, reaction time |
| Touchscreen | Dead zones, number of fingers |
| Screen | Dead pixels, light bleed, banding, burn-in, sharpness, motion, real refresh rate |
| Camera | Picture, resolution, true frame rate, brightness |
| Microphone | Level, clipping, silence, record and play back |
| Speakers or headphones | Left and right, 20 Hz to 20 kHz, Bluetooth delay |
| Controller | Buttons, stick drift and reach, triggers, rumble |

Answer each test with "It works" or "It has a problem" and the report builds itself. Print it, save it as a PDF or copy it as text.

## Run it

Needs Node.js 22.12 or newer.

```bash
git clone https://github.com/rezalabs/kitworthy.git
cd kitworthy
npm ci
npm run dev      # http://localhost:19776/kitworthy/
npm test
npm run build
npm run preview  # http://localhost:20026/kitworthy/
```

Cameras and microphones only work on `localhost` or over `https`.

Bundled fonts and libraries ship with their notices in [`THIRD_PARTY_NOTICES.txt`](./THIRD_PARTY_NOTICES.txt).

## Deploy

`.github/workflows/ci.yml` runs on every push and pull request. Every push to `main` runs CI, builds the site and puts it on GitHub Pages with `.github/workflows/pages.yml`. `.github/workflows/security.yml` scans dependencies for advisories every week.

Pages needs one setting, once: in the repository, open Settings, then Pages, and set Source to "GitHub Actions".

To move the site to another address, change `ORIGIN` and `BASE` in `src/lib/pages.js` and `homepage` in `package.json`.

## Browser support

Current Chrome, Edge, Firefox and Safari. Two readings are best in Chrome or Edge: mouse polling rate, and choosing which speakers to play through.

## Development Process

This project is built by [RezaLabs](https://rezalabs.com) with heavy assistance from large language models. Architecture, implementation, tests, and documentation are drafted through iterative prompting, and RezaLabs reviews every change before it lands.

- RezaLabs reviews and approves every commit and every release. AI proposes changes, and RezaLabs accepts, rejects, or rewrites them.
- RezaLabs owns every result. A defect is a failure of review, and RezaLabs fixes it as its own.
- The goal is deliberate: to show what AI-assisted engineering produces when it is held to strict standards of correctness, testing, and documentation.

## Contributing

RezaLabs does not accept outside contributions to this project. Pull requests, issues, and discussions are turned off.

Report security vulnerabilities privately as described in [`SECURITY.md`](./SECURITY.md).

## Support

If this project saves you time, you can support its continued development on [Ko-fi](https://ko-fi.com/rezalabs).

## License

MIT License: see [`LICENSE`](./LICENSE).

Copyright (c) 2026 RezaLabs
