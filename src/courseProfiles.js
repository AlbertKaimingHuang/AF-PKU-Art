const courseDefaults = new Map([
    ['计算机视觉', { alias: 'CV', color: '#77bb41' }],
    ['可视计算与交互概论', { alias: 'VCI', color: '#006d8f' }],
    ['羽毛球', { alias: '', color: '#fecb3e' }],
    ['马克思主义基本原理', { alias: '马原', color: '#606060' }],
    ['AI中的数学', { alias: 'AIM', color: '#874efe' }],
    ['AI中的编程', { alias: 'AIC', color: '#ff8647' }],
    ['数据结构与算法', { alias: 'DSA', color: '#76a9f4' }],
]);

const defaultNames = new Map([
    ...Array.from(courseDefaults, ([name]) => [name, name]),
    ...Array.from(courseDefaults, ([name, { alias }]) => [alias, name]).filter(([alias]) => alias),
    ['计算机视觉导论', '计算机视觉'],
    ['马克思主义基本原理概论', '马克思主义基本原理'],
]);
const fallback = { alias: '', color: '#80a9e9' };
const membershipKey = 'af-pkuart.current-courses.v1';
const profileKey = (id) => `af-pkuart.course-profile.v1.${id}`;
const portalPath = /^\/webapps(?:\/?$|\/portal\/)/;
const currentHeading = /^(?:当前学期课程|本学期课程|本学期的课程|Current(?: Term)? Courses|Courses for (?:the )?Current Term)[:：]?$/i;
const colorPattern = /^#[\da-f]{6}$/i;
const idPattern = /^[a-z\d_-]{1,80}$/i;

function displayCourseTitle(text) {
    return text.trim()
        .replace(/^[\w.-]+\s*[:：]\s*/, '')
        .replace(/\s*[(（]\d{2,4}\s*[-–—]\s*\d{2,4}学年第\s*\d+\s*学期[^)）]*[)）]\s*$/, '')
        .trim();
}

function normalizedName(text) {
    const name = displayCourseTitle(text.normalize('NFKC'))
        .replace(/(?:\s*\([^()]*\)\s*)+$/, '')
        .replace(/\s/g, '');
    return defaultNames.get(name) ?? (/^(?:体育.*)?羽毛球(?:初级|中级|高级)?$/.test(name) ? '羽毛球' : '');
}

function getCourseId(url) {
    if (url.origin !== location.origin || !url.pathname.startsWith('/webapps/')) {
        return null;
    }

    const id = url.searchParams.get('course_id') ??
        (url.searchParams.get('type')?.toLowerCase() === 'course' ? url.searchParams.get('id') : null);
    return id && idPattern.test(id) ? id : null;
}

function readStorage(key) {
    try {
        return JSON.parse(localStorage.getItem(key));
    } catch {
        return null;
    }
}

function readProfile(id, defaultName) {
    const saved = readStorage(profileKey(id));
    const base = courseDefaults.get(defaultName) ?? fallback;
    return {
        alias: typeof saved?.alias === 'string' ? saved.alias : base.alias,
        color: typeof saved?.color === 'string' && colorPattern.test(saved.color) ? saved.color : base.color,
    };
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
        const profile = { alias: alias.value.trim(), color: color.value };
        const base = courseDefaults.get(course.defaultName) ?? fallback;
        try {
            if (profile.alias === base.alias && profile.color === base.color) {
                localStorage.removeItem(profileKey(course.id));
            } else {
                localStorage.setItem(profileKey(course.id), JSON.stringify(profile));
            }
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
    let currentModule;
    let openEditor;

    const refresh = () => {
        const heading = Array.from(document.querySelectorAll('.containerPortal .portlet h2'))
            .find((item) => currentHeading.test(item.textContent.trim()));
        const module = heading?.closest('.portlet');
        if (module !== currentModule) {
            currentModule?.classList.remove('af-current-module');
            module?.classList.add('af-current-module');
            currentModule = module;
        }

        const links = module?.querySelectorAll(':is(.courseListing, .portletList-img) > li > a[href]') ?? [];
        const active = new Map();
        const currentLinks = new Map();
        for (const link of links) {
            try {
                const id = getCourseId(new URL(link.href, location.href));
                if (id) currentLinks.set(link, id);
            } catch {
                // Ignore malformed, non-course links in the list.
            }
        }

        for (const [link, record] of decorated) {
            const isCurrent = currentLinks.get(link) === record.id;
            const labelIntact = record.label.parentElement === link &&
                record.original.parentElement === record.label &&
                record.native.parentElement === record.original;
            if (!isCurrent || !labelIntact) {
                if (record.label.parentElement === link) {
                    record.label.replaceWith(...record.native.childNodes);
                }
                record.edit.remove();
                record.row.classList.remove('af-current-course');
                record.row.style.removeProperty('--af-course-color');
                decorated.delete(link);
            }
        }

        for (const [link, id] of currentLinks) {
            let record = decorated.get(link);
            if (!record) {
                const row = link.parentElement;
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

                const edit = document.createElement('button');
                edit.type = 'button';
                edit.className = 'af-course-edit';
                edit.textContent = '编辑';
                record = { id, row, label, original, native, title, alias, edit };
                edit.addEventListener('click', () => {
                    openEditor ??= createCourseEditor(refresh);
                    openEditor(record);
                });
                row.append(edit);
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
            const profile = readProfile(id, record.defaultName);
            active.set(id, record.defaultName);
            record.row.style.setProperty('--af-course-color', profile.color);
            record.edit.setAttribute('aria-label', `编辑${name}的简称和颜色`);
            if (record.alias.textContent !== profile.alias) {
                record.alias.textContent = profile.alias;
            }
            record.alias.hidden = !profile.alias;
        }

        if (active.size || module?.querySelector('.noItems')) {
            try {
                const membership = JSON.stringify(Object.fromEntries(active));
                if (localStorage.getItem(membershipKey) !== membership) {
                    localStorage.setItem(membershipKey, membership);
                }
            } catch {
                // 默认课程样式也可以在禁用本地存储时显示。
            }
        }
    };

    watchPage(refresh);
}

function enhanceCoursePage() {
    const root = document.documentElement;
    const urlId = getCourseId(new URL(location.href));
    if (urlId) {
        root.classList.add('af-pkuart-course');
    }

    watchPage(() => {
        const menu = document.getElementById('courseMenuPalette_contents');
        if (!urlId && !menu) return;
        root.classList.add('af-pkuart-course');

        const shellId = document.querySelector('input[name="course_id"]')?.value;
        const id = urlId ?? (shellId && idPattern.test(shellId) ? shellId : null);
        const active = readStorage(membershipKey);
        const enrolled = id && active && Object.hasOwn(active, id);
        root.classList.toggle('af-course-profile', Boolean(enrolled));
        if (!enrolled) {
            root.style.removeProperty('--af-course-color');
            document.querySelector('.af-course-badge')?.remove();
            return;
        }

        const profile = readProfile(id, active[id]);
        root.style.setProperty('--af-course-color', profile.color);
        const title = document.querySelector('#breadcrumbs .coursePath');
        let badge = title?.querySelector('.af-course-badge');
        if (!profile.alias) {
            badge?.remove();
        } else if (title) {
            if (!badge) {
                badge = document.createElement('span');
                badge.className = 'af-course-badge';
                title.prepend(badge);
            }
            if (badge.textContent !== profile.alias) {
                badge.textContent = profile.alias;
            }
        }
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
