const portalPath = /^\/webapps(?:\/?$|\/portal(?:\/|$))/;
const chineseTitle = /^(?:(?:历史|歷史)(?:学期|學期)?|往期|往年|历年|歷年|过往|過往|以往|以前(?:学期|學期)?)(?:的)?(?:课程|課程)$/u;
const englishTitle = /^(?:history|course history|history courses|(?:past|previous) (?:(?:semester|term)s?(?: courses)?|courses)|courses (?:from|for) (?:the )?(?:past|previous) (?:semester|term)s?)$/i;
const headingControls = 'button, .edit_controls, .contextMenuContainer, .contextMenuLink, .moduleControlWrapper, .hideoff, .sr-only, [role="menu"], [aria-hidden="true"], a[aria-haspopup]';

function isHistoryHeading(heading) {
    const title = heading.cloneNode(true);
    title.querySelectorAll(headingControls).forEach((control) => control.remove());
    const text = title.textContent.normalize('NFKC')
        .replace(/[\u200b-\u200d\ufeff]/gu, '')
        .trim()
        .replace(/:$/, '')
        .trim()
        .replace(/\s+/gu, ' ');
    return chineseTitle.test(text.replaceAll(' ', '')) || englishTitle.test(text);
}

function findHistorySection() {
    for (const portlet of document.querySelectorAll('.containerPortal .portlet')) {
        const belongsToPortlet = (element) => element.closest('.portlet') === portlet;
        const isPortletTitle = (element) => belongsToPortlet(element) && !element.closest('.collapsible');
        const nativeTitle = Array.from(portlet.querySelectorAll('.moduleTitle')).find(isPortletTitle);
        const title = nativeTitle ?? Array.from(portlet.querySelectorAll('h2, [role="heading"]')).find(isPortletTitle);
        if (!title || !isHistoryHeading(title)) {
            continue;
        }

        const titleParent = title.closest('h2, [role="heading"]') ?? title;
        const header = titleParent.closest('button, a') ?? titleParent;
        const heading = belongsToPortlet(header) ? header : title;
        const panel = Array.from(portlet.querySelectorAll('.collapsible, ul.courseListing, ul.portletList-img'))
            .find((element) => belongsToPortlet(element) && !element.contains(heading));
        if (panel) {
            return { heading, panel };
        }
    }
    return {};
}

export function initializeCourseHistory() {
    const { protocol, hostname, pathname } = window.location;
    if (protocol !== 'https:' || hostname !== 'course.pku.edu.cn' || !portalPath.test(pathname)) {
        return;
    }

    const root = document.documentElement;
    if (!root) {
        document.addEventListener('DOMContentLoaded', initializeCourseHistory, { once: true });
        return;
    }
    if (root.hasAttribute('data-af-pkuart-course-history')) {
        return;
    }
    root.setAttribute('data-af-pkuart-course-history', '');

    let expanded = false;
    let current;
    let nextPanelId = 1;

    const updateExpanded = () => {
        const { button, panel } = current;
        panel.classList.toggle('af-history-collapsed', !expanded);
        button.setAttribute('aria-expanded', String(expanded));
        button.setAttribute('aria-label', expanded ? '收起历史课程' : '展开历史课程');
        button.textContent = expanded ? '收起' : '展开';
    };

    const refresh = () => {
        const { heading, panel } = findHistorySection();
        if (current && current.heading === heading && current.panel === panel && heading.nextElementSibling === current.button) {
            return;
        }

        if (current) {
            current.button.remove();
            current.heading.classList.remove('af-history-heading');
            current.panel.classList.remove('af-history-collapsed');
            if (current.generatedId && current.panel.id === current.generatedId) {
                current.panel.removeAttribute('id');
            }
            current = undefined;
        }
        if (!heading || !panel) {
            return;
        }

        let generatedId;
        if (!panel.id) {
            do {
                generatedId = `af-history-panel-${nextPanelId++}`;
            } while (document.getElementById(generatedId));
            panel.id = generatedId;
        }

        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'af-history-toggle';
        button.setAttribute('aria-controls', panel.id);
        button.addEventListener('click', () => {
            expanded = !expanded;
            updateExpanded();
        });

        current = { heading, panel, button, generatedId };
        updateExpanded();
        heading.classList.add('af-history-heading');
        heading.after(button);
    };

    let framePending = false;
    const observer = new MutationObserver(() => {
        if (!framePending) {
            framePending = true;
            requestAnimationFrame(() => {
                framePending = false;
                refresh();
            });
        }
    });
    observer.observe(root, { childList: true, subtree: true, characterData: true });
    refresh();
}
