# 预览页

[English](preview.md) · **简体中文** · [日本語](preview.ja.md)

要用预览，在网站上加一个预览页：用文章页同样的排版，引入
`simple-git-cms/preview-client` 里的 `connectPreview`（[源码](../integrations/preview-client.js)），在
`connectPreview(article => …)` 里把标题、日期、标签和 `article.html` 填进去。
编辑器把正文按网站相同的流程（remark-gfm、smartypants、rehype-figures、rehype-toc）转成 HTML 发过去，
预览页只负责显示。

文章页上还显示别的东西的话，预览页也拿得到：`article.image` 是封面图（没有封面、或没配置
`imageField` 时为 `null`），还没上传也能直接放进 `<img src>`；`article.fields` 是其余的
frontmatter 字段（作者、分类、活动日期之类），和文件里写的一样。

```js
connectPreview((article) => {
  cover.hidden = !article.image;
  if (article.image) cover.src = article.image;
  author.textContent = article.fields.author ?? '';
  // …标题、日期、标签和 article.html 同上
});
```
