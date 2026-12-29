const ua = () => navigator.userAgent;

export const isMac = () => /Mac/.test(navigator.userAgentData?.platform ?? navigator.platform ?? '') && navigator.maxTouchPoints < 2;
export const hasTouch = () => navigator.maxTouchPoints > 0;

function browserName() {
    const brand = navigator.userAgentData?.brands?.find(b => !/not|chromium/i.test(b.brand));
    if (brand) return `${brand.brand.replace('Google ', '').replace('Microsoft ', '')} ${brand.version}`;
    const m = /(Edg|OPR|Firefox|Chrome|Version)\/(\d+)/.exec(ua());
    if (!m) return 'Unknown';
    return `${{ Edg: 'Edge', OPR: 'Opera', Version: 'Safari' }[m[1]] ?? m[1]} ${m[2]}`;
}

async function osName() {
    const d = navigator.userAgentData;
    if (d) {
        try {
            const { platformVersion } = await d.getHighEntropyValues(['platformVersion']);
            const major = parseInt(platformVersion, 10);
            // Chromium reports Windows 11 as platform version 13 and above.
            if (d.platform === 'Windows') return major >= 13 ? 'Windows 11' : 'Windows 10 or older';
            return `${d.platform} ${major || ''}`.trim();
        } catch {
            return d.platform;
        }
    }
    if (/iPhone|iPad/.test(ua()) || (/Mac/.test(ua()) && navigator.maxTouchPoints > 1)) return 'iOS or iPadOS';
    return /Windows/.test(ua()) ? 'Windows' : /Android/.test(ua()) ? 'Android' : /Mac/.test(ua()) ? 'macOS' : /Linux/.test(ua()) ? 'Linux' : 'Unknown';
}

function graphics() {
    try {
        const gl = document.createElement('canvas').getContext('webgl');
        const info = gl?.getExtension('WEBGL_debug_renderer_info');
        const raw = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl?.getParameter(gl.RENDERER);
        gl?.getExtension('WEBGL_lose_context')?.loseContext();
        // "ANGLE (Vendor, Model Direct3D11 ..., D3D11)" reads better as just the model.
        const m = /ANGLE \([^,]+, (.+?)(?: Direct3D| \(0x|, )/.exec(raw ?? '');
        return m ? m[1].replace(/^ANGLE Metal Renderer: /, '') : raw;
    } catch {
        return null;
    }
}

export const screenFacts = () => ({
    size: `${Math.round(screen.width * devicePixelRatio)} × ${Math.round(screen.height * devicePixelRatio)}`,
    scale: `${Math.round(devicePixelRatio * 100)}%`,
    gamut: matchMedia('(color-gamut: rec2020)').matches ? 'Rec. 2020' : matchMedia('(color-gamut: p3)').matches ? 'Wide (P3)' : 'Standard (sRGB)',
    hdr: matchMedia('(dynamic-range: high)').matches ? 'Yes' : 'No',
});

/** What the browser is willing to say about this machine. Nothing is sent anywhere. */
export async function describeSystem() {
    const s = screenFacts();
    const rows = [
        ['System', await osName()],
        ['Browser', browserName()],
        ['Processor', navigator.hardwareConcurrency ? `${navigator.hardwareConcurrency} threads` : null],
        ['Memory', navigator.deviceMemory ? (navigator.deviceMemory >= 8 ? '8 GB or more' : `About ${navigator.deviceMemory} GB`) : null],
        ['Graphics', graphics()],
        ['Screen', `${s.size}, scaled ${s.scale}`],
        ['Touch', hasTouch() ? `Yes, ${navigator.maxTouchPoints} points` : 'No'],
    ];
    try {
        const b = await navigator.getBattery?.();
        if (b) rows.push(['Battery', `${Math.round(b.level * 100)}%, ${b.charging ? 'plugged in' : 'on battery'}`]);
    } catch { /* Not offered here. */ }
    return rows.filter(([, v]) => v);
}
