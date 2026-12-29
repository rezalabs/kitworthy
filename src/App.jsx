import { useEffect, useRef, useState } from 'react';
import { BrowserRouter, MemoryRouter, Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { DEVICES } from './lib/devices';
import { BASE } from './lib/pages';
import { ResultsProvider, useResults } from './lib/results';
import Sticker, { StickerShape } from './components/Sticker';
import Overview from './features/Overview';
import KeyboardTest from './features/KeyboardTest';
import MouseTest from './features/MouseTest';
import TouchTest from './features/TouchTest';
import ScreenTest from './features/ScreenTest';
import CameraTest from './features/CameraTest';
import MicrophoneTest from './features/MicrophoneTest';
import SpeakerTest from './features/SpeakerTest';
import GamepadTest from './features/GamepadTest';
import Report from './features/Report';
import Help from './features/Help';

const PAGES = { keyboard: KeyboardTest, mouse: MouseTest, touch: TouchTest, screen: ScreenTest, camera: CameraTest, microphone: MicrophoneTest, speakers: SpeakerTest, gamepad: GamepadTest };
const SHORT = { mouse: 'Mouse', touch: 'Touch', speakers: 'Speakers' };

function useTheme() {
    const [theme, setTheme] = useState(() => {
        try {
            const saved = localStorage.getItem('kitworthy-theme');
            if (saved === 'dark' || saved === 'light') return saved;
        } catch { /* Storage blocked. */ }
        return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    });
    useEffect(() => {
        document.documentElement.classList.toggle('dark', theme === 'dark');
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#1b1221' : '#ffffff');
    }, [theme]);
    return [theme, next => {
        setTheme(next);
        try { localStorage.setItem('kitworthy-theme', next); } catch { /* Storage blocked. */ }
    }];
}

function NavItem({ to, children, end, verdict }) {
    return (
        <NavLink to={to} end={end} className={({ isActive }) => `relative flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 font-semibold hover:bg-panel ${isActive ? 'underline decoration-mat-deep decoration-[3px] underline-offset-8' : ''}`}>
            {children}
            <Sticker verdict={verdict} size={17} />
        </NavLink>
    );
}

function Shell() {
    const [theme, setTheme] = useTheme();
    const [open, setOpen] = useState(false);
    const { devices } = useResults();
    const { pathname } = useLocation();
    const main = useRef(null);
    const first = useRef(true);

    useEffect(() => {
        setOpen(false);
        if (first.current) { first.current = false; return; }
        window.scrollTo(0, 0);
        main.current?.focus({ preventScroll: true }); // Screen readers start at the new page, not the link just used.
    }, [pathname]);

    const links = (
        <>
            {DEVICES.map(d => <NavItem key={d.id} to={`/${d.id}`} verdict={devices[d.id]?.verdict}>{SHORT[d.id] ?? d.name}</NavItem>)}
            <NavItem to="/report">Report</NavItem>
            <NavItem to="/help">Help</NavItem>
        </>
    );

    return (
        <div className="flex min-h-screen flex-col">
            <a href="#main" onClick={e => { e.preventDefault(); main.current?.focus(); }} className="btn-main fixed left-3 top-3 z-50 -translate-y-20 focus:translate-y-0">Skip to content</a>
            <header className="no-print relative z-30 border-b border-line bg-shell">
                <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-2 sm:px-8">
                    <Link to="/" className="flex min-h-11 items-center gap-2 text-xl" style={{ fontStretch: '125%', fontWeight: 800, letterSpacing: '-0.02em' }}>
                        <svg viewBox="0 0 48 48" width="28" height="28" aria-hidden="true" style={{ rotate: '-9deg' }}><StickerShape ok /></svg>
                        Kitworthy
                    </Link>
                    <nav aria-label="Tests" className="hidden xl:flex">{links}</nav>
                    <div className="flex gap-1">
                        <button type="button" className="btn px-3 hover:bg-panel" aria-label={theme === 'dark' ? 'Use light colours' : 'Use dark colours'} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
                            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                        </button>
                        <button type="button" className="btn px-3 hover:bg-panel xl:hidden" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
                            {open ? <X aria-hidden="true" className="h-5 w-5" /> : <Menu aria-hidden="true" className="h-5 w-5" />} Tests
                        </button>
                    </div>
                </div>
                {open && <nav id="menu" aria-label="Tests" className="absolute inset-x-0 top-full grid grid-cols-2 gap-x-3 border-b border-line bg-shell px-2 py-3 shadow-lg sm:grid-cols-3 sm:px-6 xl:hidden">{links}</nav>}
            </header>

            <main id="main" ref={main} tabIndex={-1} className="flex-1 outline-none">
                <Routes>
                    <Route path="/" element={<Overview />} />
                    {Object.entries(PAGES).map(([id, Page]) => <Route key={id} path={`/${id}`} element={<Page />} />)}
                    <Route path="/report" element={<Report />} />
                    <Route path="/help" element={<Help />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </main>

            <footer className="no-print border-t border-line">
                <div className="wrap flex flex-wrap justify-between gap-3 py-6 text-soft">
                    <p>Kitworthy by <a className="link" href="https://rezalabs.com">RezaLabs</a>. <a className="link" href="https://github.com/rezalabs/kitworthy">Open source</a>, MIT licence.</p>
                    <p>No accounts, no tracking.</p>
                </div>
            </footer>
        </div>
    );
}

// The single-file preview build has no server to handle addresses.
const Router = import.meta.env.VITE_SINGLE_FILE
    ? MemoryRouter
    : ({ children }) => <BrowserRouter basename={BASE}>{children}</BrowserRouter>;

export default function App() {
    return <Router><ResultsProvider><Shell /></ResultsProvider></Router>;
}
