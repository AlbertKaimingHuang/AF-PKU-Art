import theme from './theme.css?inline';
import shell from './shell.css?inline';
import login from './login.css?inline';
import portal from './portal.css?inline';
import materials from './courseMaterials.css?inline';
import community from './courseCommunity.css?inline';
import learning from './learning.css?inline';
import courseHistory from '../css/courseHistory.css?inline';
import courseQuickNav from '../css/courseQuickNav.css?inline';
import { mountTeachingHeader } from './header.js';
import { identifyTeachingPage } from './routes.js';
import { initializeTeachingTheme } from './theme.js';
import { initializeTeachingCompatibility } from './compatibility.js';
import { initializeCourseHistory } from '../courseHistory.js';
import { initializeCourseProfiles } from '../courseProfiles.js';
import { initializeCourseSidebar } from '../courseSidebar.js';

const pageStyles = [theme, shell, login, materials, community, learning, courseQuickNav];

function start() {
    const root = document.documentElement;
    const page = identifyTeachingPage(location.href);
    if (!page || root.hasAttribute('data-af-page')) return;

    root.dataset.afPage = page;
    const attachToggle = initializeTeachingTheme(root);
    const style = document.createElement('style');
    style.id = 'af-teaching-styles';
    style.textContent = (page === 'portal' ? [...pageStyles, portal, courseHistory] : pageStyles).join('\n');
    root.append(style);

    if (page !== 'login' && page !== 'recording-frame') {
        mountTeachingHeader(attachToggle);
        initializeCourseProfiles();
        initializeCourseHistory();
        initializeCourseSidebar();
    }
    initializeTeachingCompatibility(page);
}

if (document.documentElement) {
    start();
} else {
    document.addEventListener('DOMContentLoaded', start, { once: true });
}
