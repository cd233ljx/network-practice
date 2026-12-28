# 计算机网络刷题

原版按原卷顺序保留 165 题。复习目录版按知识小节重排，去掉标有 `*` 或 `**` 的 28 题，剩余 137 题。两个版本分别保存进度和错题。

可按章练习，也可指定题量随机抽题。练习设置支持逐题查看答案或交卷后统一核对。填空按顺序比对，忽略空白、英文大小写和全半角差异，接受题库列出的备选答案。

## 开发和构建

建议使用 Node.js 24 和 npm。在此目录执行以下命令启动本地开发服务器。

```sh
npm ci
npm run dev
```

执行 `npm test` 检查题量、答案、随机抽题和进度格式。执行 `npm run build` 生成 `dist/index.html`，双击即可离线使用。也可运行 `npm run preview` 预览生产构建。

Vue 3 负责界面与状态，Reka UI 提供标签页、对话框、单选组和进度条。图标来自 Lucide，Motion 用于内容切换和判题反馈。Vite 把题库、代码、样式和图标打包到一个文件。

## 发布到 GitHub Pages

1. 将本目录作为仓库根目录，保留 `.github/workflows/pages.yml` 和 `package-lock.json`。无需上传上级目录的原始资料。
2. 在仓库的 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
3. 推送到 `main` 分支，或在 **Actions → Publish practice site → Run workflow** 手动运行。工作流通过测试后仅发布 `dist`。若默认分支名称不同，请在工作流里同步修改。

构建使用相对路径，可以直接放到仓库子路径。发布前请确认题目和答案可以公开。访问者能读取构建中的整个题库。配置细节见 [GitHub Pages 工作流文档](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)。

## 题库和进度

- `src/bank.json` 中的 `questions` 按原卷的章号和题号索引，`books[0]` 与 `books[1]` 分别记录原版和复习目录版的章节顺序。修改题库后重新构建。调整题量时同步更新测试。
- `src/engine.js` 包含判题、抽题和存储格式。原题号作为进度关联键，修改已有题目时应保留其编号。
- 进度只存放在当前浏览器的 localStorage。本地文件和线上网址的进度各自独立。在「练习设置 → 清空记录」中可以清空当前版本，或勾选同时清空另一个版本。清空后保留主题和判分设置。

