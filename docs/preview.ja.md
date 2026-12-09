# プレビューページ

[English](preview.md) · [简体中文](preview.zh-CN.md) · **日本語**

プレビューを使うには、記事ページと同じレイアウトのページをサイトに 1 枚足して、
`simple-git-cms/preview-client` の `connectPreview`（[ソース](../integrations/preview-client.js)）を読み込み、
`connectPreview(article => …)` の中でタイトル・日付・タグ・`article.html` をページに入れてください。
エディターは本文をサイトと同じ流れ（remark-gfm、smartypants、rehype-figures、rehype-toc）で HTML に変換して送るので、
プレビューページは表示するだけで済みます。

記事ページにそれ以外のものを出している場合も、プレビューに届きます。`article.image` はカバー画像
（未設定のとき、または `imageField` を設定していないときは `null`）で、アップロード前でもそのまま
`<img src>` に入れられます。`article.fields` はそれ以外のフロントマターの項目（著者・カテゴリー・
イベントの日付など）を、ファイルに書かれたとおりに持っています。

```js
connectPreview((article) => {
  cover.hidden = !article.image;
  if (article.image) cover.src = article.image;
  author.textContent = article.fields.author ?? '';
  // …タイトル・日付・タグ・article.html は上のとおり
});
```
