const renderedCourses = new WeakMap();

export function renderCourseQuickNav(courses, activeId, header = document.getElementById('globalNavPageNavArea')) {
    if (!header) return;

    let nav = header.querySelector(':scope > .af-course-quick-nav');
    if (courses.length === 0) {
        nav?.remove();
        return;
    }

    const state = JSON.stringify([courses, activeId]);
    if (renderedCourses.get(nav) === state) return;

    const doc = header.ownerDocument;
    if (!nav) {
        nav = doc.createElement('nav');
        nav.className = 'af-course-quick-nav';
        nav.setAttribute('aria-label', '置顶课程');
        header.prepend(nav);
    }

    const focusedId = nav.contains(doc.activeElement) ? doc.activeElement.dataset.courseId : null;
    const scrollLeft = nav.scrollLeft;
    let focusedLink;
    let activeLink;
    const links = courses.map(({ id, title, alias, color, href }) => {
        const link = doc.createElement('a');
        link.className = 'af-course-quick-link';
        link.dataset.courseId = id;
        link.href = href;
        link.title = title;
        if (color) link.style.setProperty('--af-quick-color', color);
        if (alias && alias !== title) link.setAttribute('aria-label', `${alias} · ${title}`);

        const label = doc.createElement('span');
        label.textContent = alias || title;
        link.append(label);

        if (id === activeId) {
            link.setAttribute('aria-current', 'location');
            activeLink = link;
        }
        if (id === focusedId) focusedLink = link;
        return link;
    });

    nav.replaceChildren(...links);
    renderedCourses.set(nav, state);
    nav.scrollLeft = scrollLeft;
    if (focusedLink) focusedLink.focus({ preventScroll: true });

    const visibleLink = focusedLink ?? activeLink;
    if (visibleLink && nav.clientWidth > 0) {
        const linkBounds = visibleLink.getBoundingClientRect();
        const navBounds = nav.getBoundingClientRect();
        if (linkBounds.left < navBounds.left) {
            nav.scrollLeft += linkBounds.left - navBounds.left - 4;
        } else if (linkBounds.right > navBounds.right) {
            nav.scrollLeft += linkBounds.right - navBounds.right + 4;
        }
    }
}
