import { renderCourseQuickNav } from './courseQuickNav.js';

const courseDefaults = new Map([
    ['计算机视觉', { alias: 'CV', color: '#77bb41' }],
    ['可视计算与交互概论', { alias: 'VCI', color: '#006d8f' }],
    ['羽毛球', { alias: '', color: '#fecb3e' }],
    ['马克思主义基本原理', { alias: '马原', color: '#606060' }],
    ['AI中的数学', { alias: 'AIM', color: '#874efe' }],
    ['AI中的编程', { alias: 'AIC', color: '#ff8647' }],
    ['数据结构与算法', { alias: 'DSA', color: '#76a9f4' }],
]);

const namesByAlias = new Map([
    ['计算机视觉导论', '计算机视觉'],
    ['马克思主义基本原理概论', '马克思主义基本原理'],
    ['人工智能中的数学', 'AI中的数学'],
    ['人工智能中的编程', 'AI中的编程'],
]);
for (const [name, { alias }] of courseDefaults) {
    if (alias) namesByAlias.set(alias, name);
}

const fallback = { alias: '', color: '#80a9e9' };
const membershipKey = 'af-pkuart.current-courses.v1';
const profileKey = (id) => `af-pkuart.course-profile.v1.${id}`;
const portalPath = /^\/webapps(?:\/?$|\/portal(?:\/|$))/;
const currentHeading = /^(?:当前学期课程|本学期课程|本学期的课程|Current(?: (?:Term|Semester))? Courses|Current Semester|Courses for (?:the )?Current (?:Term|Semester))[:：]?$/i;
const colorPattern = /^#[\da-f]{6}$/i;
const idPattern = /^[a-z\d_-]{1,80}$/i;
const wrappedIdPattern = /^PkId\{\s*key\s*=\s*(_\d+_\d+)(?=\s*[,}])/i;

function displayCourseTitle(text) {
    return text.replace(/\p{Cf}/gu, '').trim()
        .replace(/^[\w.*•()（）-]+\s*[:：]\s*/, '')
        .replace(/\s*[(（]\d{2,4}\s*[-–—]\s*\d{2,4}学年第\s*\d+\s*学期[^)）]*[)）]\s*$/, '')
        .trim();
}

function normalizedName(text) {
    const name = displayCourseTitle(text.normalize('NFKC'))
        .replace(/(?:\s*\([^()]*\)\s*)+$/, '')
        .replace(/\s/g, '');
    if (courseDefaults.has(name)) return name;
    return namesByAlias.get(name.toUpperCase()) ?? (/^(?:体育.*)?羽毛球(?:初级|中级|高级)?$/.test(name) ? '羽毛球' : '');
}

function catalogDefault(entry) {
    if (typeof entry === 'string') return entry;
    const title = typeof entry?.title === 'string' ? normalizedName(entry.title) : '';
    return title || entry?.defaultName;
}

function courseId(value) {
    if (!value) return null;
    return idPattern.test(value) ? value : wrappedIdPattern.exec(value)?.[1] ?? null;
}

function getCourseId(url) {
    if (url.origin !== location.origin || !url.pathname.startsWith('/webapps/')) {
        return null;
    }

    return courseId(url.searchParams.get('course_id')) ??
        (url.searchParams.get('type')?.toLowerCase() === 'course' ? courseId(url.searchParams.get('id')) : null);
}

function readStorage(key) {
    try {
        return JSON.parse(localStorage.getItem(key));
    } catch {
        return null;
    }
}

function readProfile(id, defaultName, previousEntry) {
    const saved = readStorage(profileKey(id));
    const base = courseDefaults.get(defaultName) ?? fallback;
    const inheritedOldFallback = saved?.version === undefined && saved?.pinned === true &&
        saved.alias === fallback.alias && saved.color === fallback.color &&
        previousEntry?.defaultName === '' && courseDefaults.has(defaultName);
    if (inheritedOldFallback) {
        // The older pin action saved the failed lookup's defaults as if they were edits.
        try {
            saveProfile(id, defaultName, { ...base, pinned: true });
        } catch {
            // Still show the recovered profile if storage is unavailable.
        }
        return { ...base, pinned: true };
    }

    return {
        alias: typeof saved?.alias === 'string' ? saved.alias : base.alias,
        color: typeof saved?.color === 'string' && colorPattern.test(saved.color) ? saved.color : base.color,
        pinned: saved?.pinned === true,
    };
}

function saveProfile(id, defaultName, profile) {
    const base = courseDefaults.get(defaultName) ?? fallback;
    const overrides = {};
    if (profile.alias !== base.alias) overrides.alias = profile.alias;
    if (profile.color !== base.color) overrides.color = profile.color;
    if (profile.pinned) overrides.pinned = true;

    if (Object.keys(overrides).length) {
        localStorage.setItem(profileKey(id), JSON.stringify({ version: 2, ...overrides }));
    } else {
        localStorage.removeItem(profileKey(id));
    }
}

function renderPinnedCourses(catalog, activeId) {
    if (window.top !== window) return;

    const courses = [];
    for (const [id, entry] of Object.entries(catalog ?? {})) {
        if (typeof entry?.title !== 'string' || typeof entry?.href !== 'string') continue;
        const profile = readProfile(id, catalogDefault(entry), entry);
        if (!profile.pinned) continue;

        try {
            const url = new URL(entry.href, location.origin);
            if (getCourseId(url) === id) {
                courses.push({ id, title: entry.title, alias: profile.alias, color: profile.color, href: url.href });
            }
        } catch {
            // Ignore URLs that are no longer valid.
        }
    }
    renderCourseQuickNav(courses, activeId);
}

function getCurrentModule() {
    return Array.from(document.querySelectorAll('.containerPortal .portlet')).find((portlet) => {
        const heading = portlet.querySelector('.moduleTitle') ?? portlet.querySelector('h2');
        if (!heading) return false;
        const title = heading.cloneNode(true);
        title.querySelectorAll('.moduleControlWrapper, .edit_controls, .contextMenuContainer, .hideoff, button, [aria-hidden="true"]')
            .forEach((control) => control.remove());
        return currentHeading.test(title.textContent.trim().replace(/\s+/g, ' '));
    });
}

function watchPage(update) {
    let pending = false;
    const schedule = () => {
        if (!pending) {
            pending = true;
            requestAnimationFrame(() => {
                pending = false;
                update();
            });
        }
    };

    const start = () => {
        new MutationObserver(schedule).observe(document.body, {
            childList: true,
            subtree: true,
            characterData: true,
            attributes: true,
            attributeFilter: ['href'],
        });
        update();
    };

    if (document.body) {
        start();
    } else {
        document.addEventListener('DOMContentLoaded', start, { once: true });
    }
    window.addEventListener('pageshow', schedule);
    window.addEventListener('popstate', schedule);
    window.addEventListener('storage', (event) => {
        if (!event.key || event.key === membershipKey || event.key.startsWith('af-pkuart.course-profile.v1.')) {
            schedule();
        }
    });
}

function createCourseEditor(onSave) {
    const dialog = document.createElement('dialog');
    dialog.className = 'af-course-dialog';
    dialog.setAttribute('aria-labelledby', 'af-course-dialog-title');
    dialog.innerHTML = `
        <form method="dialog">
            <h2 id="af-course-dialog-title"></h2>
            <label>课程简称 <input name="alias" type="text" maxlength="24" placeholder="留空显示原名"></label>
            <label>课程颜色 <input name="color" type="color"></label>
            <p class="af-course-dialog-error" role="alert" hidden></p>
            <footer>
                <button type="button" data-action="reset">恢复默认</button>
                <button type="button" data-action="cancel">取消</button>
                <button type="submit" value="save">保存</button>
            </footer>
        </form>`;

    const form = dialog.querySelector('form');
    const alias = form.elements.namedItem('alias');
    const color = form.elements.namedItem('color');
    const error = dialog.querySelector('.af-course-dialog-error');
    let course;

    dialog.querySelector('[data-action="reset"]').addEventListener('click', () => {
        const defaults = courseDefaults.get(course.defaultName) ?? fallback;
        alias.value = defaults.alias;
        color.value = defaults.color;
    });
    dialog.querySelector('[data-action="cancel"]').addEventListener('click', () => dialog.close());
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const profile = readProfile(course.id, course.defaultName);
        try {
            saveProfile(course.id, course.defaultName, { ...profile, alias: alias.value.trim(), color: color.value });
        } catch {
            error.textContent = '浏览器无法保存课程偏好。';
            error.hidden = false;
            return;
        }
        dialog.close();
        onSave();
    });

    document.body.append(dialog);
    return (record) => {
        course = record;
        const profile = readProfile(course.id, course.defaultName);
        dialog.querySelector('h2').textContent = course.name;
        alias.value = profile.alias;
        color.value = profile.color;
        error.hidden = true;
        dialog.showModal();
    };
}

function enhancePortal() {
    const decorated = new Map();
    let courseLists = new Set();
    let currentModule;
    let openEditor;

    const refresh = () => {
        const module = getCurrentModule();
        if (module !== currentModule) {
            currentModule?.classList.remove('af-current-module');
            module?.classList.add('af-current-module');
            currentModule = module;
        }

        const links = module?.querySelectorAll('li a[href]') ?? [];
        const active = new Map();
        const previousCatalog = readStorage(membershipKey);
        const currentLinks = new Map();
        const rows = new Set();
        const lists = new Set();
        for (const link of links) {
            const row = link.closest('li');
            const list = row?.parentElement;
            if (!list?.matches('ul, ol') || rows.has(row) || !link.textContent.trim()) continue;

            try {
                const url = new URL(link.href, location.href);
                const id = getCourseId(url);
                if (id) {
                    currentLinks.set(link, { id, row, href: url.href });
                    rows.add(row);
                    lists.add(list);
                }
            } catch {
                // Ignore malformed, non-course links in the list.
            }
        }
        for (const list of courseLists) {
            if (!lists.has(list)) list.classList.remove('af-current-course-list');
        }
        for (const list of lists) list.classList.add('af-current-course-list');
        courseLists = lists;

        for (const [link, record] of decorated) {
            const isCurrent = currentLinks.get(link)?.id === record.id && currentLinks.get(link)?.row === record.row;
            const labelIntact = record.label.parentElement === link &&
                record.original.parentElement === record.label &&
                record.native.parentElement === record.original;
            if (!isCurrent || !labelIntact) {
                if (record.label.parentElement === link) {
                    record.label.replaceWith(...record.native.childNodes);
                }
                record.edit.remove();
                record.pin.remove();
                link.classList.remove('af-course-link');
                record.row.classList.remove('af-current-course');
                record.row.style.removeProperty('--af-course-color');
                decorated.delete(link);
            }
        }

        for (const [link, { id, row, href }] of currentLinks) {
            let record = decorated.get(link);
            if (!record) {
                const label = document.createElement('span');
                label.className = 'af-course-label';
                const native = document.createElement('span');
                native.className = 'af-course-native';
                native.append(...link.childNodes);
                const title = document.createElement('span');
                title.className = 'af-course-title';
                const original = document.createElement('span');
                original.className = 'af-course-original';
                original.append(native, title);
                const alias = document.createElement('span');
                alias.className = 'af-course-alias';
                label.append(alias, original);
                link.append(label);
                link.classList.add('af-course-link');

                const edit = document.createElement('button');
                edit.type = 'button';
                edit.className = 'af-course-edit';
                edit.textContent = '编辑';
                const pin = document.createElement('button');
                pin.type = 'button';
                pin.className = 'af-course-pin';
                record = { id, row, label, original, native, title, alias, edit, pin };
                pin.addEventListener('click', () => {
                    const profile = readProfile(id, record.defaultName);
                    try {
                        saveProfile(id, record.defaultName, { ...profile, pinned: !profile.pinned });
                        refresh();
                    } catch {
                        window.alert('浏览器无法保存重点课设置。');
                    }
                });
                edit.addEventListener('click', () => {
                    openEditor ??= createCourseEditor(refresh);
                    openEditor(record);
                });
                row.append(pin, edit);
                row.classList.add('af-current-course');
                decorated.set(link, record);
            }

            const rawName = record.native.textContent.trim();
            const name = displayCourseTitle(rawName) || rawName;
            record.name = name;
            record.defaultName = normalizedName(name);
            record.native.hidden = name !== rawName;
            record.title.hidden = name === rawName;
            if (!record.title.hidden && record.title.textContent !== name) {
                record.title.textContent = name;
            }
            const profile = readProfile(id, record.defaultName, previousCatalog?.[id]);
            active.set(id, { defaultName: record.defaultName, title: name, href });
            record.row.style.setProperty('--af-course-color', profile.color);
            record.edit.setAttribute('aria-label', `编辑${name}的简称和颜色`);
            record.pin.setAttribute('aria-pressed', String(profile.pinned));
            record.pin.setAttribute('aria-label', `${name}重点课`);
            record.pin.title = profile.pinned ? '取消重点课' : '设为重点课';
            const star = profile.pinned ? '★' : '☆';
            if (record.pin.textContent !== star) record.pin.textContent = star;
            if (record.alias.textContent !== profile.alias) {
                record.alias.textContent = profile.alias;
            }
            record.alias.hidden = !profile.alias;
        }

        if (active.size || module?.querySelector('.noItems')) {
            const catalog = Object.fromEntries(active);
            renderPinnedCourses(catalog, null);
            try {
                const membership = JSON.stringify(catalog);
                if (localStorage.getItem(membershipKey) !== membership) {
                    localStorage.setItem(membershipKey, membership);
                }
            } catch {
                // 默认课程样式也可以在禁用本地存储时显示。
            }
        } else {
            renderPinnedCourses(readStorage(membershipKey), null);
        }
    };

    watchPage(refresh);
}

function showCourseAlias(container, className, alias) {
    if (!container) return;
    let label = container.querySelector(`.${className}`);
    if (!alias) {
        label?.remove();
        return;
    }
    if (!label) {
        label = document.createElement('span');
        label.className = className;
        container.prepend(label);
    }
    if (label.textContent !== alias) label.textContent = alias;
}

function enhanceCoursePage() {
    const root = document.documentElement;
    const urlId = getCourseId(new URL(location.href));
    if (urlId) {
        root.classList.add('af-pkuart-course');
    }

    watchPage(() => {
        const menu = document.getElementById('courseMenuPalette_contents');
        const shellId = document.querySelector('input[name="course_id"]')?.value;
        const id = getCourseId(new URL(location.href)) ?? courseId(shellId);
        const active = readStorage(membershipKey);
        if (!id && !menu) return;
        root.classList.add('af-pkuart-course');
        renderPinnedCourses(active, id);
        const enrolled = id && active && Object.hasOwn(active, id);
        root.classList.toggle('af-course-profile', Boolean(enrolled));
        const entry = enrolled ? active[id] : null;
        const profile = enrolled ? readProfile(id, catalogDefault(entry), entry) : null;
        if (profile) {
            root.style.setProperty('--af-course-color', profile.color);
        } else {
            root.style.removeProperty('--af-course-color');
        }

        const breadcrumbs = document.querySelector('#breadcrumbs .coursePath');
        const heading = document.querySelector('#courseMenuPalette_paletteTitleHeading h3');
        const sidebarTitle = heading?.querySelector('a, button') ?? heading;
        showCourseAlias(breadcrumbs, 'af-course-badge', profile?.alias);
        showCourseAlias(sidebarTitle, 'af-course-sidebar-alias', profile?.alias);
    });
}

export function initializeCourseProfiles() {
    if (location.hostname !== 'course.pku.edu.cn' || !location.pathname.startsWith('/webapps')) return;

    if (portalPath.test(location.pathname)) {
        enhancePortal();
    } else {
        enhanceCoursePage();
    }
}
