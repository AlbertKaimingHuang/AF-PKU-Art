const preferenceKey = 'pku-art-theme-mode';
const themeModes = ['auto', 'light', 'dark'];
const nextLabel = { auto: '切换为浅色', light: '切换为深色', dark: '跟随系统主题' };
const icon = { auto: '◐', light: '☼', dark: '☾' };

function readMode() {
    try {
        const value = typeof GM_getValue === 'function' ? GM_getValue(preferenceKey, null) : null;
        if (themeModes.includes(value)) return value;
    } catch {
        // Some userscript managers only expose local storage.
    }
    try {
        return localStorage.getItem(preferenceKey);
    } catch {
        return null;
    }
}

const teachingOrigin = 'https://course.pku.edu.cn';
const recordingOrigin = 'https://onlineroomse.pku.edu.cn';
const themeRequest = 'af-teaching/request-theme';
const themeUpdate = 'af-teaching/theme';

function syncRecordingTheme(getMode, apply) {
    if (location.origin === recordingOrigin && window.parent !== window) {
        window.addEventListener('message', (event) => {
            if (event.origin === teachingOrigin && event.source === window.parent && event.data?.type === themeUpdate) {
                apply(event.data.mode);
            }
        });
        window.parent.postMessage({ type: themeRequest }, teachingOrigin);
        return null;
    }
    if (location.origin !== teachingOrigin) return null;

    function* playerWindows() {
        for (const iframe of document.querySelectorAll('iframe[src]')) {
            if (iframe.src.startsWith(`${recordingOrigin}/player`) && iframe.contentWindow) {
                yield iframe.contentWindow;
            }
        }
    }

    window.addEventListener('message', (event) => {
        if (event.origin !== recordingOrigin || event.data?.type !== themeRequest) return;
        for (const frame of playerWindows()) {
            if (frame === event.source) frame.postMessage({ type: themeUpdate, mode: getMode() }, recordingOrigin);
        }
    });

    return (mode) => {
        for (const frame of playerWindows()) {
            frame.postMessage({ type: themeUpdate, mode }, recordingOrigin);
        }
    };
}

export function initializeTeachingTheme(root) {
    const system = matchMedia('(prefers-color-scheme: dark)');
    let mode;
    let toggle;
    const notifyRecording = syncRecordingTheme(() => mode, apply);

    function apply(value) {
        mode = themeModes.includes(value) ? value : 'auto';
        const dark = mode === 'dark' || (mode === 'auto' && system.matches);
        root.dataset.afTheme = dark ? 'dark' : 'light';
        notifyRecording?.(mode);
        if (toggle) {
            toggle.textContent = icon[mode];
            toggle.title = nextLabel[mode];
            toggle.setAttribute('aria-label', nextLabel[mode]);
        }
    }

    function cycle() {
        const next = themeModes[(themeModes.indexOf(mode) + 1) % themeModes.length];
        try {
            if (typeof GM_setValue === 'function') GM_setValue(preferenceKey, next);
            localStorage.setItem(preferenceKey, next);
        } catch {
            // The current page still supports switching without persistence.
        }
        apply(next);
    }

    system.addEventListener('change', () => apply(mode));
    window.addEventListener('storage', (event) => {
        if (event.key === preferenceKey || !event.key) apply(readMode());
    });
    if (typeof GM_addValueChangeListener === 'function') {
        GM_addValueChangeListener(preferenceKey, (_key, _oldValue, value, remote) => {
            if (remote) apply(value);
        });
    }
    apply(readMode());

    return function attachToggle(host) {
        if (toggle?.parentElement === host) return;

        toggle ??= document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'af-theme-toggle';
        toggle.onclick = cycle;
        host.append(toggle);
        apply(mode);
    };
}
