# Context

当前 `feat/all-new-ui` 的欢迎页、登录页和主页跳转可以运行，但登录只是 UI 演示：账号密码没有接入验证，空表单也能进入主页。`main` 已具备完整账号系统，包括 `/api/auth`、bcrypt、Supabase、token、注册审核和忘记密码，但技术栈与旧汇总分支不同，不能直接合并。

目标是从 `origin/main` 新建 `feat/main-new-ui`，移植已确认的新 UI，同时保留 `main` 的真实认证、APP、安装状态、Dock、编辑和内部页面功能。原有 feature 分支保持不动，废弃的 `feat/home-screen-beige-card` 不参与。

## 实施方案

### 1. 建立干净分支与素材

- 从 `origin/main` 创建 `feat/main-new-ui`，不合并 `feat/all-new-ui`，不直接修改或推送 `main`。
- 只选择性移植欢迎页、登录页样式、主页视觉参考和 PNG 素材。
- 不带入旧分支的 `package.json`、`useStore`、演示身份设置弹窗或硬编码 APP 状态。

### 2. 欢迎页入口

- 移植 `src/app/welcome/page.tsx`、`welcome.module.css` 和 `public/images/welcome/mimi-hero.png`。
- 将 main 的 `src/app/page.tsx` 从重定向 `/phone` 改为欢迎页。
- “进入米米宇宙”使用普通 `<a href="/login">`；`/` 始终显示欢迎页，不因已有 token 自动跳过。

### 3. 抽取唯一真实认证组件

新增 `src/components/AuthScreen.tsx`，从 main 的 `src/app/phone/page.tsx` 中抽取现有 `renderLoginScreen` 和 `handleLogin`，避免两个路由各写一套认证：

- 组件内部管理账号、密码、登录/注册模式、错误、加载、注册字段、待审核提示和忘记密码状态。
- 只调用 main 已有的 `POST /api/auth`；空账号、空密码、错误凭据、网络失败和注册待审核均不进入主页。
- 防止按钮双击与 Enter 重复提交；保留邀请码、微博昵称、微博链接及忘记密码流程。
- 仅在真实认证成功后调用 `onSuccess(result)`；组件自身不处理路由，不挂载主页数据。

`PhonePage` 保留并集中处理认证后的会话初始化：`isLoggedIn`、token、管理员状态、用户名、个人资料、邀请码、微博验证、默认密码提示等。主动登录和 token 自动恢复复用同一套收尾逻辑，避免两处行为不一致。

### 4. 独立登录路由

- 新建轻量 `src/app/login/page.tsx`，只渲染共享 `AuthScreen`。
- `/login` 主动登录成功后保存 `auth_token` 并 `router.replace('/phone')`，不加载 APP、轮询或版本弹窗。
- `/login` 不自动恢复 token，确保从欢迎页进入后能看到登录页。
- `/phone` 保留 token 自动验证；未登录时也渲染同一 `AuthScreen`，避免另一套旧登录 UI。
- 增加明确的认证检查状态，避免从 `/login` 进入 `/phone` 时登录页闪烁；无效 token 只清理并显示登录，不制造路由循环。

### 5. 登录页新 UI

- 移植 `src/app/login/login.module.css` 和 `public/images/login_avatar.png`，由共享 `AuthScreen` 使用。
- 账号、密码、登录按钮和 Enter 继续绑定真实认证逻辑。
- “注册”切换 main 的注册模式，“忘记密码”打开原流程，不能保留演示页的 `href="#"`。
- 显示真实错误、待审核、加载与被踢下线提示；注册扩展字段和矮屏场景允许纵向滚动，适配安全区与软键盘。

### 6. 主页只移植视觉

以 `feat/home-screen-ui` 的 `HomeScreen.tsx` 为视觉参考，只修改 main 首页展示段及专属样式：

- 继续使用 main 的 `time`、`dateStr`、`parentStatus`，不引入演示 store 或另一套父母状态计算。
- 第一页保留隐藏白色 banner 的高度、下移绿色状态框和 7 个 APP 位；照片占位及 PNG 回退保持参考版本效果。
- 第二页保留顶部白框，APP 一行四个，按确认版保留 11 个槽位。
- 第三页保留为空页；真实可见的商店 APP 先填第二页，超过 11 个后再进入第三页。
- 第一页继续使用 `homeAppIds` 和 `FIRST_PAGE_APPS`；第二、三页由 main 的 `SECOND_PAGE_APPS` 与 `installedStoreApps` 过滤后切片，不能用硬编码状态制造空洞。
- 图标继续经 `renderAppIcon`，点击继续经 `handleAppItemClick/openApp`；保留 Dock、长按编辑、排序持久化、安装/卸载和内部 APP。
- 分页触摸、鼠标和圆点统一支持三页；新样式限定作用域，避免影响其他 APP。

### 7. 验证

使用 main 工具链运行 `pnpm validate` 和 `pnpm build`，并实际验证：

1. `/` → `/login` → `/phone`；空账号、空密码、错误账号、错误密码均停留登录页并显示错误。
2. 正确账号只提交一次，保存 token 后进入主页；有效 token 可直接恢复 `/phone`，无效 token 无循环。
3. 注册缺字段、注册待审核、忘记密码取消/提交与 main 一致。
4. `/login` 不触发主页 APP、微博、新闻、版本轮询等请求。
5. 主页时间、父母状态、APP 打开/关闭、Dock、编辑、安装状态正常；第二页满 11 个后第 12 个进入第三页。
6. 检查 320、375/390、460、768px 和桌面宽度，确认无横向溢出、按钮遮挡或 hydration 错误。

真实登录云端验收需要部署环境已有 main 所需的 Supabase 配置与测试账号。密钥只放在部署环境变量中，不写入仓库。

### 8. 推送与预览

- 分阶段审查 `git diff origin/main...HEAD`，确认没有 `.uploads`、环境文件、密钥或无关重构。
- 推送 `feat/main-new-ui`，保留所有原有分支。
- 基于该分支建立云端预览，验证真实登录和主页功能后输出 URL 与提交号。

## 关键文件

- `src/components/AuthScreen.tsx`（新增）
- `src/app/phone/page.tsx`
- `src/app/page.tsx`
- `src/app/login/page.tsx`（新增）
- `src/app/welcome/page.tsx`、`welcome.module.css`（移植）
- `src/app/login/login.module.css`（移植）
- `src/app/globals.css` 或主页专属样式
- `public/images/welcome/mimi-hero.png`、`public/images/login_avatar.png`
