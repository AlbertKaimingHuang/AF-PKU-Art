const portalPath = '/webapps/portal/execute/tabs/tabAction?tab_tab_group_id=_1_1';
const nativeTabGroups = [
    ['site', '#appTabList:not([data-af-site-nav-group])'],
    ['portal', '.locationPane .paneTabs:not([data-af-site-nav-group])'],
];

function createSiteMenu() {
    const menu = document.createElement('details');
    menu.className = 'af-site-menu';
    const summary = document.createElement('summary');
    summary.textContent = '☰';
    summary.title = '站点导航';
    summary.setAttribute('aria-label', '站点导航');
    const panel = document.createElement('div');
    panel.className = 'af-site-menu-panel';
    menu.append(summary, panel);

    document.addEventListener('pointerdown', (event) => {
        if (menu.open && !menu.contains(event.target)) menu.open = false;
    });
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && menu.open) {
            menu.open = false;
            summary.focus();
        }
    });
    return { menu, panel };
}

export function mountTeachingHeader(attachToggle) {
    if (window.top !== window || location.hostname !== 'course.pku.edu.cn') return;

    let navigation;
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

        const tools = nativeTools ?? themeSlot;
        attachToggle(tools);

        for (const [name, selector] of nativeTabGroups) {
            const tabs = document.querySelector(selector);
            if (!tabs?.querySelector('a[href]')) continue;

            navigation ??= createSiteMenu();
            navigation.panel.querySelector(`[data-af-site-nav-group="${name}"]`)?.remove();
            tabs.dataset.afSiteNavGroup = name;
            if (name === 'site') navigation.panel.prepend(tabs);
            else navigation.panel.append(tabs);
        }

        if (navigation && navigation.menu.parentElement !== tools) tools.append(navigation.menu);
        if (nativeTools) themeSlot?.remove();

        header.toggleAttribute('data-af-site-menu', Boolean(navigation));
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
