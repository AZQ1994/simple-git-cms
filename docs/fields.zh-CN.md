# 自己定义字段

[English](fields.md) · **简体中文** · [日本語](fields.ja.md)

每篇文章都有标题、日期、标签和摘要。一种文章还可以有自己的字段——活动的地点和日期、课程的学费——
文章表单里日期和标签下面会给每个字段一个输入框：

```json
{
  "name": "events", "label": "Events", "dir": "src/content/events", "url": "/events/{id}/",
  "fields": [
    { "name": "starts", "label": "Starts", "type": "date", "required": true },
    { "name": "venue", "label": "Venue", "required": true },
    { "name": "seats", "label": "Seats", "type": "number", "min": 0, "unit": "people" },
    { "name": "status", "label": "Status", "type": "select", "list": true, "default": "open",
      "options": [{ "value": "open", "label": "Open" }, { "value": "full", "label": "Full" }] },
    { "name": "online", "label": "Online", "type": "boolean" },
    { "name": "access", "label": "Getting there", "multiline": true }
  ]
}
```

| 设置 | 含义 |
|---|---|
| `name` | frontmatter 的键名（必填）。不能是 `title`、`description`、`date`、`tags`、`draft` 、这种文章的 `imageField`，以及 config.json 有 `toc` 时的 `toc`，这些编辑器已经在写了 |
| `label` | 表单上显示的名字，不填就用 `name` |
| `type` | `text`（默认）、`number`、`select`、`boolean`（勾选框）、`date`，或者 `plugin`（网站自己提供的输入界面，见[下面](#自己做输入界面)） |
| `required` | 发布时必须填。存草稿时可以空着 |
| `default` | 新文章的初始值 |
| `placeholder` | 输入框空着时的提示 |
| `list` | 在侧栏列表里、日期旁边显示这个值，搜索也能搜到 |
| `multiline` | 只用于 `text`：多行输入 |
| `min` / `max` / `step` / `unit` | 只用于 `number`。发布时数字必须在 `min` 和 `max` 之间，草稿可以超出。`step` 是点输入框的箭头时每次变多少。`unit` 显示在输入框旁边，不写进文件 |
| `options` | 只用于 `select`（必填）：选项，写值，或者写 `{ "value", "label" }` 让界面显示的和文件里存的不一样 |
| `module` | 只用于 `plugin`（必填）：它的脚本在编辑器所在网站上的地址，以 `/` 或 `./` 开头 |

写进 frontmatter 时保持原本的类型：

```yaml
venue: Main hall
seats: 120
status: open
online: true
starts: 2026-11-15
```

- 数字是数字，勾上是 `true`，日期是 `YYYY-MM-DD`，选项写它的 `value`。认识日期的 YAML 解析器（Astro
  的就是）会把 `2026-11-15` 读成日期而不是文字，所以网站的 schema 里要按日期写（`z.coerce.date()`）。
- 空着的字段、没勾的勾选框不写进文件。默认值请在网站的 schema 里给。
- 改过的字段在 frontmatter 里位置不变；文章原来没有的字段排在后面，顺序和 config.json 里一样。
- **没人动过的字段根本不会写**，所以文件里写的东西打开再保存也不会变——即使是输入框显示不了的值，
  比如数字字段里写了文字、某个选项后来从列表里删掉了。表单会说文件里这一项是什么，有人改之前一直
  保持原样。
- 预览页从 `article.fields` 拿到它们，保存之前就能看到。

## 自己做输入界面

上面的类型都不合适的时候——要填几行表格、要根据其他字段算出一个数——可以让网站自己提供这个字段的输入界面：

```json
{ "name": "costs", "label": "Costs", "type": "plugin", "module": "/editor-plugins/costs.js" }
```

脚本是放在编辑器所在网站上的 ES module（[把编辑器锁紧一点](security.zh-CN.md)里的安全策略不加载别的网站的脚本），导出 `mount`：

```js
export function mount(el, { value, get, set, onFieldChange, field, lang }) {
  // 把输入界面画进 el。value 是文件里这一项的副本。
  // get('seats')：另一个字段现在的值，包括还没保存的修改。
  // set(newValue)：写进文件的值，可以是文字、数字、列表或对象；null 表示不写。
  // onFieldChange((name) => …)：有人改了其他字段时调用。
}
```

- `set()` 交过来的值原样写进 frontmatter，网站读到的就是算好的结果，不用再算一遍。没调用 `set()` 之前，
  这个字段算没动过，文件里的值原样保留。
- `mount` 执行期间交给 `set()` 的值是这个字段的初始值：下次保存时会写进去，但只是打开文章不会变成「有未保存的修改」。
  交回和现在一样的值不算修改。
- **脚本在编辑器里面、以登录者的身份运行**：登录者在仓库里能做的事它都能做。请像对待编辑器自己的代码一样对待它：
  只用网站自己的脚本，并且和其他修改一样经过审查。
- `required`：里面有值就算填了。`list`：只有值是文字或数字时才显示。
- 脚本没加载成功、或者没有导出 `mount` 的话，字段下面会写出来，文件里的值原样保留。
