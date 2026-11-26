# 教学网页面与重构边界

## PKU Art 怎样改写教学网

- `src/main.js` 在文档开始加载时启动主题和多个功能。 `src/style.js` 用 URL 正则逐条匹配，把所有匹配到的 CSS 追加到页面。于是一个课程成绩页可以同时收到全局、课程框架、成绩和主题样式。规则顺序影响结果，查询参数顺序也可能使旧规则失配。
- 上游样式直接选择 Blackboard 的原生 DOM，例如门户的 `.containerPortal`、课程左栏的 `#courseMenuPalette_contents`、内容区的 `#content_listContainer`。有些页面会隐藏控件或改尺寸，选择器需要按页面和用户角色核对。
- `src/utils.js` 还处理独立的行为，包括重排或隐藏既有控件、修改部分链接、批量下载附件，以及在录播域名等待播放器请求并加入下载功能。最后一项和录播视觉样式有独立的生命周期。个人空间的外层工具页与其成绩、日历等子页面分别是独立文档。

## AF 预览的接入点

| 位置 | 职责 |
| --- | --- |
| `src/teaching/routes.js` | 根据原生 host、path 和查询参数给文档分型。一个文档只有一个 `data-af-page`。 |
| `src/teaching/main.js`、`header.js`、`theme.js` | AF 入口、独立顶栏和主题。自己的样式由这里加载，沿用此前保存的日夜模式。顶栏将原生站点和门户标签收进「站点导航」，沿用原链接和事件。 |
| `src/teaching/theme.css`、`shell.css` | AF 配色、排版、原生页面框架和交互状态。陌生教学网工具页走 `native-tool`，仍按原生 DOM 交互。 |
| `src/teaching/portal.css`、`login.css` | 当前/历史学期门户及教学网域名内的登录页。 |
| `src/teaching/courseMaterials.css`、`courseCommunity.css`、`learning.css` | 课程内容、公告、互动工具、作业成绩、个人工具和录播等页面的独立样式。 |
| `src/courseProfiles.js`、`courseSidebar.js`、`courseQuickNav.js`、`courseHistory.js` | AF 功能。用 Blackboard 课程 ID 关联本地简称、颜色、星标和路由；移动原生侧栏节点以保持按钮事件和键盘顺序。 |
| `src/teaching/compatibility.js` | 当前唯一调用上游行为的接入点，保留课程内容页已有的附件批量下载。录播继续用页面原生播放器。 |

### 页面范围

- 入口和课程框架包括教学网登录、首页、课程主页、课程资料、文件预览、外部链接包装、空白内容页。
- 课程和个人工作包括作业列表、上传、提交记录、成绩列表、成绩详情、课程及全站公告、个人动态、任务、日历和个人工具外框。
- 教学互动包括教学团队、ClassIn、口语训练、讨论和小组。
- 录播包括列表、教学网播放外框及 `onlineroomse.pku.edu.cn` 播放器本身。两个域之间只同步主题。IAAA 登录和选课网是独立站点。

### 下次大布局改造

以原生路由作页面入口，以课程 ID 作数据键。页面实现可以逐类替换，保留链接、表单和播放器作为 Blackboard 的交互边界。先在正常学生页面确认原生节点与空结果行为，再移植已有 AF 功能。将来接 AF Calendar 时，优先定义课程匹配与颜色/简称读写接口；现有课程配置与星标只存于教学网页面的浏览器存储。

路由回归用 `node --test tests/teachingRoutes.test.js`。浏览器夹具覆盖不同页面的样式和原生交互，真实课程仍可能有教师自定义名称、额外工具和角色专属控件。
