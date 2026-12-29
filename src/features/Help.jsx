import { usePageMeta } from '../hooks/usePageMeta';

const QUESTIONS = [
    ['The camera or microphone is blocked', 'Click the icon to the left of the web address and allow it there, then reload. If that changes nothing, the system is blocking the browser. On Windows look in Settings, Privacy and security. On a Mac look in System Settings, Privacy and Security, then restart the browser.'],
    ['A key never turns blue but works in other apps', 'The system or the keyboard probably caught it first. Fn, volume, brightness, Print Screen and the Windows key often never reach a web page. Also check that the keyboard chosen above the drawing matches yours.'],
    ['My controller does not show up', 'Press one of its buttons, since browsers hide it until then. If it still does not appear, try another USB cable or pair it again, and close Steam or console apps that may be holding it.'],
    ['How far can I trust the numbers?', 'Counts of keys, buttons and dead spots are exact. Timings are what the browser sees, which is a few milliseconds coarser than lab equipment. They are good for comparing two devices on one computer. A web page cannot measure the delay inside a keyboard or mouse, so Kitworthy does not claim to.'],
    ['Does anything get sent anywhere?', 'No. There is no server behind the tests, no account and no tracking. Pictures and recordings vanish when you leave the page. Your answers are kept in this browser until you start a new report.'],
    ['Does it work with no internet?', 'Yes, after the first visit. Use Install in your browser menu to keep it as an app. That is handy when you go to look at a used laptop: open the page there once while you have a connection.'],
];

export default function Help() {
    usePageMeta('help');
    return (
        <article className="wrap py-8 sm:py-12">
            <h1 className="text-3xl sm:text-[2.6rem] sm:leading-[1.08]">Help</h1>
            <div className="mt-8 border-t-2 border-ink">
                {QUESTIONS.map(([q, a], i) => (
                    <details key={q} open={i === 0} className="group border-b border-line">
                        <summary className="flex min-h-16 cursor-pointer items-center justify-between gap-4 py-3 text-lg font-bold">{q}</summary>
                        <p className="max-w-prose pb-6">{a}</p>
                    </details>
                ))}
            </div>
        </article>
    );
}
