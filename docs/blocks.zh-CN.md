# 自己定义控件

[English](blocks.md) · **简体中文** · [日本語](blocks.ja.md)

这里的 Markdown 是 Markdown 加 HTML——`<table>`、`<iframe>`，以及你的构建流程本来就会透传的东西。
编辑器碰到没见过的标签，会显示成一个源码框。在 `config.json` 里把这个标签说出来，它就进「插入」
菜单，并且有了自己的编辑方式：

```json
"blocks": [
  {
    "tag": "YouTube",
    "label": "YouTube",
    "preview": "https://i.ytimg.com/vi/{id}/hqdefault.jpg",
    "fields": [{ "name": "id", "label": "视频 ID", "placeholder": "dQw4w9WgXcQ" }]
  },
  {
    "tag": "aside",
    "name": "notice",
    "label": "提示框",
    "attrs": { "class": "notice" },
    "fields": [{ "name": "text", "from": "content", "multiline": true }]
  },
  {
    "tag": "table",
    "label": "高级表格",
    "edit": "table"
  }
]
```

元素的属性就是表单的字段；编辑器本身不知道 YouTube 是什么。没被认领的标签保持原来的行为：
普通 HTML，按源码编辑。

| 字段 | 作用 |
|---|---|
| `tag` | 标签名，比如 `YouTube` 或 `aside` |
| `label` | 「插入」菜单里的文字，不填就用标签名 |
| `name` | 只有两条定义共用一个标签时才需要 |
| `edit` | 这个控件怎么编辑：`fields`（默认）是小表单，`table` 是表格编辑器（行、列、对齐、合并单元格），`source` 就是它自己的 HTML，显示成一个写着这个控件名字的源码框 |
| `attrs` | 必须具备、而且总是写回去的属性——`<aside class="notice">` 就是靠它和别的 `<aside>` 区分开 |
| `starts` | 某个属性值必须以什么开头，才算这个控件——不同的 `<iframe>` 就是靠它分开的。它只是条件，和 `attrs` 不一样，不会被写进文件 |
| `fields` | 要人填的属性。写 `from: "content"` 则这个字段是标签之间的内容，`multiline` 给它多行输入 |
| `preview` | 可选，编辑器里显示的预览图，用 `{字段名}` 占位。图片来自别的网站时，要加进[那份策略](security.zh-CN.md)的 `img-src` |

文件里有、但 `fields` 没提到的属性，照样保留、照样作为字段显示出来，所以不存在「只能手工改」的
东西——只是折起来放在一行后面，点开就是。视频网站给的那段嵌入代码一口气带八个属性，其中七个每次
都一样，不折起来这张卡片就没法看了。不挡路，但也没藏起来。如果一个元素说了表单装不下的话（有内容但没有对应字段），它就还是普通 HTML——不会被读进一个
会丢东西的表单里。

被认领的标签，即使在文件里跨了空行，也当成一个元素来读。Markdown 里一块 HTML 到第一个空行就结束
了，所以一个正文有两段的提示框，本来会变成「开标签 + 一段文字 + 一个孤零零的 `</aside>`」，关闭标签
就直接露在正文里了。

编辑器本身不知道什么是视频、地图或者推文。文章里现在嵌的是什么，那就是一个标签，把这个标签写进
config.json 就成了控件——网站有自己的组件就写那个组件名，正文里直接是嵌入代码就写 `iframe`。

光凭标签常常太宽：`<iframe>` 可能是视频、地图，也可能是表单，到底是哪个，看地址。`starts` 就是
干这个的——只有某个属性值以它开头的元素才算这个控件；不符合的交给下一条定义，再没有就还是普通
HTML：

```json
{
  "tag": "iframe",
  "name": "video",
  "label": "视频",
  "starts": { "src": "https://www.youtube.com/embed/" },
  "fields": [{ "name": "src", "label": "嵌入地址" }]
}
```

元素写回文件时保持它原来的写法：自闭合还是成对、属性有哪些，都不变——`<iframe …>` 是 HTML，
关闭标签留着；`<YouTube … />` 是组件，那个斜杠也留着。

表单并不适合所有东西，`edit` 就是为这个准备的：`table` 让 `<table>` 用表格编辑器；`source` 适合
那些值得有个名字、但不值得做成表单的标签——还是那个 HTML 框，只是挂着你起的名字，插入时元素已经
替你写好了。

在网站上怎么显示，仍然是网站自己的事。编辑器的预览是在浏览器里转换 Markdown 的，所以由网站展开的
标签不会出现在预览里。
