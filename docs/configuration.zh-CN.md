# config.json

[English](configuration.md) · **简体中文** · [日本語](configuration.ja.md)

放在编辑器同目录，参照 `config.example.json`。

| 字段 | 说明 |
|---|---|
| `title` / `siteName` / `logo` | 界面上的名称和 logo |
| `lang` | 界面的初始语言：`en` / `zh` / `ja`。不填就跟随浏览器；使用者自己在菜单里选过的优先 |
| `repo` / `branch` | 内容所在的仓库 |
| `siteUrl` | 网站地址，用于「在网站查看」；编辑器不在网站同域名下时也用来加载图片 |
| `timeZone` | 日期显示、图片目录和新文章编号用的时区 |
| `auth.base` | 登录中转的地址 |
| `languages` | 文章用哪几种语言写，多于一种时填，比如 `["ja", "zh"]`；第一个是默认语言。见[多语言文章](languages.zh-CN.md) |
| `collections` | 网站有哪几种文章，是一个列表（至少一项）。多于一项时，侧栏会出现切换用的菜单。每一项： |
| `collections[].dir` | 文章目录（仓库内路径），每篇文章一个 `<id>.md`（必填） |
| `collections[].name` | 地址栏里的名字（`?c=news`），只能用字母、数字、`-` 和 `_`。不填就是 `dir` 的最后一段；不能重复 |
| `collections[].label` | 界面上显示的名字，比如 `新闻` |
| `collections[].url` | 文章网址，`{id}` 会被替换。有 `languages` 时是第一个语言的网址 |
| `collections[].urls` | 有 `languages` 时，其他语言的网址，比如 `{ "zh": "/zh/news/{id}/" }`。没写的语言不显示「在网站查看」 |
| `collections[].imageField` | 封面图写在 frontmatter 的哪个字段，比如 `image`。不填就没有封面图这个控件 |
| `collections[].preview` | 这种文章在网站上的预览页（见[预览页](preview.zh-CN.md)），不填则没有「预览」按钮 |
| `collections[].fields` | 这种文章自己的 frontmatter 字段，表单里各有一个输入框，见[自己定义字段](fields.zh-CN.md) |
| `collections[].languages` | 这种文章自己的语言，代替 `languages`。写 `["ja"]` 就只有一种 |
| `media.dir` / `media.url` | 图片在仓库里的目录 / 在网站上的路径前缀，新图片放在 `<日期>/` 子目录 |
| `media.maxWidth` / `media.quality` | 上传时压缩的最大宽度和 webp 质量 |
| `media.maxFileMB` | 附件大小上限，单位 MB（默认 20，理由见下） |
| `blocks` | 这个网站自己定义的控件，见[自己定义控件](blocks.zh-CN.md) |
| `deploy.skipCiForDrafts` | 草稿保存时加 `[skip ci]`（默认 true） |
| `toc` | 网站用了 rehype-toc（长文章目录）时写上，内容和传给插件的选项一样（用默认值就写 `{}`），预览里也会显示目录。见 [integrations/astro](../integrations/astro/README.zh-CN.md#文章目录) |
| `actions` | 侧栏的执行按钮，每个运行一个有 `workflow_dispatch` 触发器的 workflow 并显示进度。每项：`label`（按钮文字，必填）、`workflow`（文件名，如 `release.yml`，必填）、`ref`（分支，默认 `branch`）、`inputs`（固定传给 workflow 的参数）、`confirm`（确认框的文字）、`url`（成功后显示的链接）。GitHub App 需要 **Actions: Read and write**（[auth/README.zh-CN.md](../auth/README.zh-CN.md)） |

```json
"collections": [
  { "name": "news", "label": "News", "dir": "src/content/news", "url": "/news/{id}/", "imageField": "image", "preview": "/news/preview/" },
  { "name": "notices", "label": "Notices", "dir": "src/content/notices", "url": "/notices/{id}/" }
]
```

其余的设置——仓库、图片、自定义控件、部署、执行按钮——都是所有种类共用的。文章的 id 只在同一种里
不重复，所以地址栏里两样都带上（`?c=notices&id=202610120800`）。

**`media.maxFileMB` 该设多大。** 文件不经过登录中转——浏览器直接发给 GitHub——所以限制它的是网站
发布在哪里，以及 GitHub 愿意留什么。Cloudflare Pages 和 Cloudflare Workers 静态资源上单个文件最多
25 MiB（免费和付费都一样），默认的 20 就是特意留在它下面的余量。GitHub 那边超过 100MB 直接拒绝、
超过 50MB 警告，而且上传走的是 base64，请求体还要再大三分之一。另外值得知道的是：附件的每一版都会
永久留在仓库历史里，所以每年换一次的宣传册更适合放对象存储、文章里只留一个链接。几 MB 的一次性文件
才是这个功能的用处。

`config.schema.json` 会一起装在它旁边，所以认 JSON Schema 的编辑器会给出补全，拼错了当场标出来。
编辑器自己在启动时也会检查这个文件，并且一次把所有问题都列出来——包括它不认识的配置项，那种以前
是被静默忽略的。

## 从 0.x 升级

1.0 把 `collection` 换成了列表 `collections`，并把 `preview.url` 移进每一项，改叫
`preview`。编辑器发现旧写法时会指出这两处；`npx simple-git-cms install` 旁边的 config.json 还是旧写法时，
安装完也会提示。原来的

```json
"collection": { "label": "news", "dir": "src/content/news", "url": "/news/{id}/" },
"preview": { "url": "/news/preview/" }
```

现在写成

```json
"collections": [{ "label": "news", "dir": "src/content/news", "url": "/news/{id}/", "preview": "/news/preview/" }]
```

以前的文章链接（`?id=…`）仍然会在第一种文章里打开。
