# Simple Git CMS

[English](README.md) · **简体中文** · [日本語](README.ja.md)

![Simple Git CMS 编辑器：正在编辑一篇带图片说明的文章](docs/screenshot.png)

**[在浏览器里试一下](https://simple-git-cms.azq1994.com/demo/)** — 就是这个编辑器本身，只是用 Service Worker 冒充了 GitHub。不用登录任何账号。

以 **GitHub 仓库为后端**的静态网站内容编辑器。文章是仓库里的 Markdown 文件，编辑器是一个纯静态页面，
在使用者的浏览器里直接通过 GitHub API 读写，**不需要自己的后端服务器和数据库**。

适合 Astro / Hugo 等静态网站：编辑者在网页上写文章、传图片、发布，背后是一次 git 提交，
再由 GitHub Actions 等 CI 自动构建上线。

## 功能

- **所见即所得，而且不乱改文件**：打开一篇文章再保存，没人动过的地方原样写回——短代码、HTML、
  网站自己展开的组件都一样
- **图片和附件**：粘贴 / 拖入 / 多选上传，在浏览器里压缩成 webp；裁剪、加说明、多张并排。PDF 之类原样进仓库
- **表格、代码、封面图**，以及**自己定义控件**——视频、提示框、带合并单元格的 HTML 表格——各有自己的编辑方式
- **多种文章**（新闻、公告、活动），每种可以有**自己定义的字段**——地点、价格、状态
- **多语言文章**，原文改了之后会提醒译文已经过期
- **草稿、发布、历史版本**：每个版本都能翻看、恢复；每次保存是一个提交，期间别人改过时让你选用哪个版本
- **预览**：保存之前就能按网站自己的排版看；浏览器崩溃、标签页误关也不会丢掉没保存的内容
- 发布后显示**部署进度**，还可以加按钮运行你自己的 workflow
- **用 GitHub App 登录**，或用 Fine-grained 访问令牌。能推送的人才能编辑，谁改了什么都在 git 历史里
- **界面支持英文、简体中文、日文**，浅色 / 深色

## 开始使用

### 1. 安装编辑器

在网站的仓库里：

```bash
npm install --save-dev simple-git-cms
npx simple-git-cms install public/editor   # 复制到网站的静态目录，网址就是 /editor/
```

安装只覆盖编辑器文件，不动目标目录里的 `config.json` 和 `logo.png`。升级时装上新版本，再运行一次第二行。

### 2. 写 `config.json`

放在编辑器的 `index.html` 旁边。最少要写这些：

```json
{
  "repo": "owner/site",
  "auth": { "base": "https://cms-auth.example.com" },
  "collections": [{ "label": "新闻", "dir": "src/content/news", "url": "/news/{id}/" }],
  "media": { "dir": "public/uploads", "url": "/uploads" }
}
```

所有设置见 [config.json](docs/configuration.zh-CN.md)；一起装进去的 `config.example.json` 里大部分都填好了示例。

### 3. 部署登录中转

见 [auth/README.zh-CN.md](auth/README.zh-CN.md)。文档里用的是 Cloudflare Workers，但中转只用标准的 Web API，
Deno Deploy、Vercel、Netlify、Bun 和普通的 Node 服务器都能跑。

### 4. 网站端

在网站上显示图片说明、并排和长文章目录，见 [integrations/astro](integrations/astro/README.zh-CN.md)。
要用「预览」按钮，再加一个[预览页](docs/preview.zh-CN.md)。

### 5. 编辑者

需要 GitHub 账号，并加为仓库的协作者（Write 权限）；GitHub App 要安装到这个仓库。

## 文档

| | |
|---|---|
| [config.json](docs/configuration.zh-CN.md) | 所有设置、执行按钮、附件能多大、从 0.x 升级 |
| [文章格式](docs/articles.zh-CN.md) | 文件长什么样，编辑器怎么处理里面的 HTML 和表格 |
| [自己定义字段](docs/fields.zh-CN.md) | 表单里各有输入框的 frontmatter 字段，以及网站自己写的输入界面 |
| [自己定义控件](docs/blocks.zh-CN.md) | 把文章里已经在用的标签变成有编辑方式的控件 |
| [多语言文章](docs/languages.zh-CN.md) | 每种语言一个文件，译文知道自己什么时候过期 |
| [预览页](docs/preview.zh-CN.md) | 按网站自己的排版显示还没保存的文章 |
| [把编辑器锁紧一点](docs/security.zh-CN.md) | 编辑器该配的 Content-Security-Policy |
| [在自己的电脑上编辑](docs/local-editing.zh-CN.md) | `npm run dev ../my-site`：编辑本地检出，不经过 GitHub |
| [登录中转](auth/README.zh-CN.md) | 怎么部署，以及 GitHub App |
| [Astro 和 rehype](integrations/astro/README.zh-CN.md) | 网站上的图片说明、并排、文章目录和多语言 |

## 已知限制

- 编辑者必须有 GitHub 账号（不想用 GitHub 账号的话，需要再加一层自己的登录服务，以 GitHub App 身份提交）
- 不管一种文章加了哪些[自己的字段](docs/fields.zh-CN.md)，标题、日期、标签和摘要总是在的；而且每种文章是
  一个平的目录：子目录里的文章不会列出来
- 预览是在浏览器里转换 Markdown，网站另外加的 Markdown 插件不会体现在预览里
- 外部图片地址（从别的网页粘贴来的）会被拒绝保存，需要下载后重新上传
- GitHub 令牌存在 `localStorage` 里。这是「没有后端的编辑器」的通常取舍：
  任何能往编辑器所在域名注入脚本的人都能读到它。请把编辑器放在自己能控制的域名下，
  不要在同一个域名上放来路不明的脚本，并给它配上[把编辑器锁紧一点](docs/security.zh-CN.md)里的那份策略。

## 参与开发

欢迎提 Pull Request，怎么构建、测试以及改动需要什么，写在 [CONTRIBUTING.md](CONTRIBUTING.md)。
安全问题请不要开 issue，按 [SECURITY.md](SECURITY.md) 里的方式私下报告。

## 许可证

[MIT](LICENSE)。`auth/` 基于
[sveltia/sveltia-cms-auth](https://github.com/sveltia/sveltia-cms-auth)，
其 MIT 声明保留在 [auth/LICENSE](auth/LICENSE)；打包进来的依赖列在
[THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)。
