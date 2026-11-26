const portalPath = '/webapps/portal/execute/tabs/tabAction?tab_tab_group_id=_1_1';

export function mountTeachingHeader(attachToggle) {
    if (window.top !== window || location.hostname !== 'course.pku.edu.cn') return;

    const refresh = () => {
        const header = document.getElementById('globalNavPageNavArea');
        if (!header) return;

        if (!header.querySelector(':scope > .af-home-link')) {
            const home = document.createElement('a');
            home.className = 'af-home-link';
            home.href = portalPath;
            home.setAttribute('aria-label', '教学网首页');
            home.title = '教学网首页';
            header.prepend(home);
        }

        const nativeTools = header.querySelector('.global-nav-bar-wrap') ?? document.querySelector('.global-nav-bar-wrap');
        let themeSlot = header.querySelector(':scope > .af-theme-slot');
        if (!nativeTools && !themeSlot) {
            themeSlot = document.createElement('div');
            themeSlot.className = 'af-theme-slot';
            header.append(themeSlot);
        }
        if (nativeTools) {
            attachToggle(nativeTools);
            themeSlot?.remove();
        } else {
            attachToggle(themeSlot);
        }
    };

    let pending = false;
    const observer = new MutationObserver(() => {
        if (pending) return;
        pending = true;
        requestAnimationFrame(() => {
            pending = false;
            refresh();
        });
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
    refresh();
}
