import applyStylesForCurrentPage from './style.js';
import { initializeCourseProfiles } from './courseProfiles.js';
import { initializeCourseHistory } from './courseHistory.js';
import { initializeCourseSidebar } from './courseSidebar.js';
import { initializeThemeManager, initializeThemeToggleButton } from './theme.js';
import {
    initializeLogoNavigation,
    ensureSidebarVisible,
    overrideSiteIcons,
    removeCourseSerialNumbers,
    initializeDirectDownload,
    redirectGlobalMoreLink,
    enableDirectOpenLinks,
    manageElectiveCourseQueryForm,
    insertHTMLForDebug,
    initializeBatchDownload,
    refactorIaaaPage,
    refactorElectiveFaqPage,
    refactorElectivePlanPage,
    refactorElectiveWorkPage,
    refactorElectiveCourseQueryPage,
    refactorElectiveSupplementPage,
} from './utils.js';

applyStylesForCurrentPage();
initializeThemeManager();
initializeThemeToggleButton();
initializeLogoNavigation();
ensureSidebarVisible();
overrideSiteIcons();
removeCourseSerialNumbers();
initializeCourseProfiles();
initializeCourseHistory();
initializeCourseSidebar();
initializeDirectDownload();
redirectGlobalMoreLink();
enableDirectOpenLinks();
manageElectiveCourseQueryForm();
initializeBatchDownload();
refactorIaaaPage();
refactorElectiveFaqPage();
refactorElectivePlanPage();
refactorElectiveWorkPage();
refactorElectiveCourseQueryPage();
refactorElectiveSupplementPage();
// insertHTMLForDebug();
