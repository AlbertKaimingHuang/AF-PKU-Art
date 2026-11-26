const menuSelector = [
    ':is(ul, ol)#courseMenuPalette_contents',
    '#courseMenuPalette_contents :is(ul, ol).courseMenu',
    '#courseMenuPalette :is(ul, ol).courseMenu',
].join(', ');

const priorityByLabel = new Map([
    ['课程作业', 0],
    ['作业', 0],
    ['assignments', 0],
    ['教学内容', 1],
    ['课程内容', 1],
    ['coursecontent', 1],
    ['课堂实录', 2],
    ['课堂录播', 2],
    ['课程录播', 2],
    ['个人成绩', 3],
    ['我的成绩', 3],
    ['mygrades', 3],
]);

const priorityClass = 'af-pkuart-course-menu-priority';

function priorityFor(link) {
    const labels = [link.textContent, link.getAttribute('aria-label'), link.title, link.querySelector('span[title]')?.title];
    for (const label of labels) {
        const priority = priorityByLabel.get(label?.normalize('NFKC').replace(/[\s\p{Cf}]/gu, '').toLowerCase());
        if (priority !== undefined) {
            return priority;
        }
    }
    return undefined;
}

function prioritizeCourseMenu(sidebar) {
    const menu = sidebar.querySelector(menuSelector);
    if (!menu || menu.closest('.ineditmode')) {
        return;
    }

    const prioritized = [];
    for (const item of menu.children) {
        if (!item.matches('li')) continue;
        let priority;
        for (const link of item.querySelectorAll('a')) {
            if (link.closest('li') !== item) continue;
            const unavailable = link.closest('[hidden], [aria-hidden="true"], [aria-disabled="true"], [disabled]');
            const candidate = link.hasAttribute('href') && !unavailable ? priorityFor(link) : undefined;
            const promote = priority === undefined && candidate !== undefined;
            link.classList.toggle(priorityClass, promote);
            if (promote) priority = candidate;
        }
        if (priority !== undefined) prioritized.push({ item, priority });
    }

    prioritized.sort((first, second) => first.priority - second.priority);
    const focused = menu.contains(document.activeElement) ? document.activeElement : null;
    let next = menu.firstElementChild;
    for (const { item } of prioritized) {
        if (item === next) {
            next = next.nextElementSibling;
        } else {
            menu.insertBefore(item, next);
        }
    }
    if (focused && document.activeElement !== focused) {
        focused.focus({ preventScroll: true });
    }
}

export function initializeCourseSidebar() {
    const { hostname, pathname, protocol } = window.location;
    if (protocol !== 'https:' || hostname !== 'course.pku.edu.cn' || !pathname.startsWith('/webapps/')) {
        return;
    }

    const root = document.documentElement;
    if (!root) {
        document.addEventListener('DOMContentLoaded', initializeCourseSidebar, { once: true });
        return;
    }
    if (root.hasAttribute('data-af-pkuart-course-sidebar')) {
        return;
    }
    root.setAttribute('data-af-pkuart-course-sidebar', '');

    let sidebar = null;
    const menuObserver = new MutationObserver(() => prioritizeCourseMenu(sidebar));
    const connectSidebar = () => {
        const nextSidebar = document.getElementById('menuWrap');
        if (nextSidebar === sidebar) {
            return;
        }

        menuObserver.disconnect();
        sidebar = nextSidebar;
        if (sidebar) {
            menuObserver.observe(sidebar, {
                attributes: true,
                attributeFilter: ['aria-label', 'href', 'title', 'hidden', 'aria-hidden', 'aria-disabled', 'disabled'],
                characterData: true,
                childList: true,
                subtree: true,
            });
            prioritizeCourseMenu(sidebar);
        }
    };
    const shellObserver = new MutationObserver(connectSidebar);
    shellObserver.observe(root, { childList: true, subtree: true });
    connectSidebar();
}
