# Simple Git CMS

[English](README.md) · [简体中文](README.zh-CN.md) · **日本語**

![Simple Git CMS エディター：説明付きの画像がある記事を編集しているところ](docs/screenshot.png)

**[ブラウザーで試す](https://simple-git-cms.azq1994.com/demo/)** — エディターそのものです。GitHub の代わりに Service Worker が応答します。ログインは不要。

**GitHub リポジトリをバックエンドにする**静的サイト用のコンテンツエディターです。記事はリポジトリ内の
Markdown ファイルで、エディター自体はただの静的ページ。書く人のブラウザから GitHub API を直接読み書き
するので、**自前のサーバーもデータベースも要りません**。

Astro や Hugo のような静的サイトに向いています。記事を書いて画像を入れて公開する——その裏側は
git のコミット 1 回で、あとは GitHub Actions などの CI がビルドして公開します。

## できること

- **見たまま編集、しかもファイルを書き換えない**：記事を開いて保存しても、誰も触っていないところは
  元のとおりに書き戻します。ショートコード、HTML、サイトが自分で展開するコンポーネントも同じです
- **画像と添付ファイル**：貼り付け・ドロップ・複数選択でアップロードし、ブラウザーで webp に圧縮。
  切り抜き、説明、横並び。PDF などはそのままリポジトリへ
- **表、コード、カバー画像**、そして**自分で定義するブロック**——動画、お知らせ枠、セルを結合した
  HTML の表——それぞれに専用の編集方法があります
- **複数の種類の記事**（ニュース、お知らせ、イベント）。種類ごとに**独自のフィールド**——会場、価格、状態——を足せます
- **多言語の記事**。原文が変わると、訳が古くなったことを知らせます
- **下書き、公開、履歴**：記事のどの版も見返して復元できます。保存は 1 回で 1 コミット、その間に
  誰かが変えていたらどちらの版にするか選べます
- **プレビュー**：保存前でもサイト自身のレイアウトで確認できます。ブラウザーが落ちてもタブを閉じても、
  書きかけは消えません
- 公開後は**デプロイの進み具合**を表示。自分のワークフローを動かすボタンも置けます
- **GitHub App でログイン**、または Fine-grained トークン。push できる人が編集でき、誰が何を変えたかは git に残ります
- **画面は英語・简体中文・日本語**、ライト / ダーク

## はじめる

### 1. エディターをインストールする

サイトのリポジトリで：

```bash
npm install --save-dev simple-git-cms
npx simple-git-cms install public/editor   # サイトの静的ディレクトリ。URL は /editor/ になります
```

インストールで上書きされるのはエディター自身のファイルだけで、インストール先の `config.json` と
`logo.png` はそのまま残ります。更新するときは新しい版を入れて、2 行目をもう一度実行してください。

### 2. `config.json` を書く

エディターの `index.html` の隣に置きます。最小限なら：

```json
{
  "repo": "owner/site",
  "auth": { "base": "https://cms-auth.example.com" },
  "collections": [{ "label": "ニュース", "dir": "src/content/news", "url": "/news/{id}/" }],
  "media": { "dir": "public/uploads", "url": "/uploads" }
}
```

すべての設定は [config.json](docs/configuration.ja.md) にあります。一緒に入る `config.example.json`
にも、ほとんどの設定の例が書いてあります。

### 3. ログイン中継を置く

[auth/README.ja.md](auth/README.ja.md) を参照してください。手順は Cloudflare Workers で書いていますが、
中継は標準の Web API しか使っていないので、Deno Deploy・Vercel・Netlify・Bun・普通の Node サーバーでも
そのまま動きます。

### 4. サイト側

画像の説明・横並び、長い記事の目次をサイトに出すには [integrations/astro](integrations/astro/README.ja.md) を参照。
「プレビュー」ボタンを使うなら[プレビューページ](docs/preview.ja.md)を足します。

### 5. 書く人を追加する

GitHub アカウントと、リポジトリの共同作業者（Write）権限が必要です。GitHub App もそのリポジトリに
インストールしておきます。

## ドキュメント

| | |
|---|---|
| [config.json](docs/configuration.ja.md) | すべての設定、実行ボタン、添付ファイルの大きさ、0.x からの更新 |
| [記事の形式](docs/articles.ja.md) | ファイルの形と、その中の HTML や表をエディターがどう扱うか |
| [自分でフィールドを定義する](docs/fields.ja.md) | フォームに入力欄が出るフロントマターの項目と、サイトが自分で書く入力欄 |
| [自分でブロックを定義する](docs/blocks.ja.md) | 記事で使っているタグを、編集方法のあるブロックにする |
| [多言語の記事](docs/languages.ja.md) | 言語ごとに 1 ファイル、古くなったことに気づく訳 |
| [プレビューページ](docs/preview.ja.md) | 保存前の記事をサイト自身のレイアウトで見せる |
| [エディターを締めておく](docs/security.ja.md) | エディターに付ける Content-Security-Policy |
| [手元のマシンで編集する](docs/local-editing.ja.md) | `npm run dev ../my-site`：GitHub を通さず手元のチェックアウトを編集 |
| [ログイン中継](auth/README.ja.md) | 置き方と GitHub App |
| [Astro と rehype](integrations/astro/README.ja.md) | サイト側の画像の説明、横並び、目次、多言語 |

## わかっている制限

- 書く人に GitHub アカウントが必要です（なしで済ませるなら、GitHub App としてコミットする
  自前のログインを別に用意することになります）
- 種類ごとに[独自のフィールド](docs/fields.ja.md)を足しても、タイトル・日付・タグ・要約は
  常にあります。また、それぞれ 1 つの平らなディレクトリで、サブディレクトリの中の記事は一覧に出ません
- プレビューはブラウザ内で Markdown を変換するので、サイト側で別途足した Markdown プラグインは
  反映されません
- 外部の画像アドレス（他のページから貼り付けたもの）は保存時に弾かれます。ダウンロードして
  アップロードし直してください
- GitHub のトークンは `localStorage` に入ります。バックエンドのないエディターでは普通の割り切りですが、
  エディターと同じオリジンにスクリプトを差し込める人はトークンを読めます。自分で管理している
  ドメインに置き、素性の分からないスクリプトを同じドメインに置かず、[エディターを締めておく](docs/security.ja.md)
  のポリシーを付けてください

## 開発に参加する

プルリクエスト歓迎です。ビルドやテストの方法、変更に必要なことは [CONTRIBUTING.md](CONTRIBUTING.md) にあります。
セキュリティの問題は issue ではなく [SECURITY.md](SECURITY.md) の方法で知らせてください。

## ライセンス

[MIT](LICENSE)。`auth/` は
[sveltia/sveltia-cms-auth](https://github.com/sveltia/sveltia-cms-auth) から派生したもので、
その MIT 表示は [auth/LICENSE](auth/LICENSE) に残しています。バンドルされている依存は
[THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) にまとめてあります。
