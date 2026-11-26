import assert from 'node:assert/strict';
import test from 'node:test';
import { identifyTeachingPage } from '../src/teaching/routes.js';

const course = 'https://course.pku.edu.cn';
const cases = [
    ['/', 'login'],
    ['/webapps/login/?action=logout', 'login'],
    ['/webapps/bb-lxslogin-bb_bb60/login.jsp', 'login'],
    ['/webapps/?home=1', 'portal'],
    ['/webapps/portal', 'portal'],
    ['/webapps/portal/execute/tabs/tabAction?tab_tab_group_id=_1_1', 'portal'],
    ['/webapps/blackboard/execute/launcher?id=PkId%7Bkey%3D_42_1%7D&type=Course', 'content'],
    ['/webapps/blackboard/execute/courseMain?course_id=_42_1', 'content'],
    ['/webapps/blackboard/content/listContentEditable.jsp?course_id=_42_1', 'content'],
    ['/webapps/blackboard/content/file?content_id=_1_1&cmd=view', 'file-preview'],
    ['/webapps/blackboard/content/contentWrapperNoFrame?content_id=_2_1', 'external-link'],
    ['/webapps/blackboard/content/blankPage?course_id=_42_1', 'blank'],
    ['/webapps/blackboard/assignment/listAssignment?course_id=_42_1', 'assignments'],
    ['/webapps/assignment/uploadAssignment?course_id=_42_1', 'assignment-submit'],
    ['/webapps/assessment/viewAttempts.jsp?course_id=_42_1', 'assignment-attempt'],
    ['/webapps/blackboard/execute/myGrades?is_stream=false&course_id=_42_1', 'grades'],
    ['/webapps/streamViewer/streamViewer?streamName=mygrades&extra=1', 'grades'],
    ['/webapps/gradebook/do/student/viewCourses', 'grades'],
    ['/webapps/tools/view?gradable_item_id=_3_1&extra=2&stream_name=mygrades_d', 'grade-detail'],
    ['/webapps/streamViewer/streamViewer?x=1&streamName=alerts', 'updates'],
    ['/webapps/blackboard/execute/announcement?method=search&context=mybb', 'announcements'],
    ['/webapps/blackboard/execute/announcement?context=course_entry&course_id=_42_1', 'announcements'],
    ['/webapps/blackboard/execute/getTeachingStaffList?course_id=_42_1', 'staff'],
    ['/webapps/classin/classinCourseClass?course_id=_42_1', 'classroom'],
    ['/webapps/oral/oralTraining?course_id=_42_1', 'oral-training'],
    ['/webapps/discussionboard/execute/viewGroup?course_id=_42_1', 'groups'],
    ['/webapps/discussionboard/execute/courseDiscussion?course_id=_42_1', 'discussion'],
    ['/webapps/calendar/viewMyBb?globalNavigation=false', 'calendar'],
    ['/webapps/blackboard/execute/viewCalendar?calcontext=personal', 'calendar'],
    ['/webapps/blackboard/execute/taskEditList?context=mybb', 'tasks'],
    ['/webapps/streammedia/videoList.action?course_id=_42_1', 'recordings'],
    ['/webapps/streammedia/playVideo.action?token=synthetic', 'recording-player'],
    ['/webapps/bb-social-learning-BBLEARN/execute/mybb?cmd=display&toolId=MyGradesOnMyBb', 'tool-frame'],
    ['/webapps/blackboard/execute/addressBook/manage?action=display', 'native-tool'],
    ['/bbcswebdav/file/example.pdf', null],
];

test('teaching route families tolerate query ordering and stay within the teaching service', () => {
    for (const [path, page] of cases) {
        assert.equal(identifyTeachingPage(course + path), page, path);
    }
    assert.equal(identifyTeachingPage('https://onlineroomse.pku.edu.cn/player?x=1&course_id=_42_1'), 'recording-frame');
    assert.equal(identifyTeachingPage('https://onlineroomse.pku.edu.cn/player-settings'), null);
    assert.equal(identifyTeachingPage('https://elective.pku.edu.cn/webapps/portal/'), null);
    assert.equal(identifyTeachingPage('https://iaaa.pku.edu.cn/iaaa/oauth.jsp'), null);
    assert.equal(identifyTeachingPage('http://course.pku.edu.cn/webapps/portal/'), null);
});
