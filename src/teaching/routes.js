const teachingHost = 'course.pku.edu.cn';
const recordingHost = 'onlineroomse.pku.edu.cn';

export function identifyTeachingPage(input) {
    const url = new URL(input);
    if (url.protocol !== 'https:') return null;

    const { hostname, searchParams } = url;
    const path = url.pathname.toLowerCase().replace(/\/$/, '') || '/';
    if (hostname === recordingHost) return path === '/player' ? 'recording-frame' : null;
    if (hostname !== teachingHost) return null;
    if (path === '/' || /^\/webapps\/login(?:[./]|$)/.test(path)) return 'login';
    if (path === '/webapps' || path === '/webapps/portal' || path.startsWith('/webapps/portal/')) return 'portal';
    if (!path.startsWith('/webapps/')) return null;

    const query = new Map();
    for (const [key, value] of searchParams) query.set(key.toLowerCase(), value.toLowerCase());
    const action = path.split('/').at(-1)?.replace(/\.(?:jsp|action|do)$/, '');
    const method = query.get('method');
    if (action === 'login') return 'login';
    const stream = query.get('stream_name') ?? query.get('streamname');

    if (stream === 'mygrades_d' || query.has('gradable_item_id')) return 'grade-detail';
    if (stream === 'mygrades' || path.startsWith('/webapps/gradebook/') || action === 'mygrades') return 'grades';
    if (stream === 'alerts') return 'updates';

    if (action === 'playvideo') return 'recording-player';
    if (action === 'videolist') return 'recordings';
    if (action === 'uploadassignment') return 'assignment-submit';
    if (['viewattempt', 'viewattempts', 'reviewsubmission'].includes(action)) return 'assignment-attempt';
    if (action === 'listassignment' || action === 'listassignments' || action === 'assignmentlist') return 'assignments';
    if (action === 'announcement' || action === 'announcements') return 'announcements';
    if (action === 'getteachingstafflist' || method === 'getteachingstafflist') return 'staff';
    if (action === 'classincourseclass') return 'classroom';
    if (action === 'oraltraining') return 'oral-training';
    if (action === 'viewgroup' || action === 'groupcontentlist' || path.startsWith('/webapps/groups/')) return 'groups';
    if (path.includes('/discussionboard')) return 'discussion';
    if (path.startsWith('/webapps/calendar/') || action === 'viewcalendar') return 'calendar';
    if (['taskview', 'taskedit', 'taskeditlist'].includes(action)) return 'tasks';
    if (action === 'blankpage') return 'blank';
    if (action === 'contentwrappernoframe') return 'external-link';
    if (path.endsWith('/content/file') && query.get('cmd') === 'view') return 'file-preview';
    if (['listcontent', 'listcontenteditable', 'coursemain'].includes(action) ||
        (action === 'launcher' && query.get('type') === 'course')) return 'content';
    if (query.has('toolid')) return 'tool-frame';

    return 'native-tool';
}
