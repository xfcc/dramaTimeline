# 华夏剧典本地编辑器

用于编辑内容包中的 `dynasties.json` 与 `dramas.json`。应用和前台构建复用 [内容校验](../shared/content.mjs)，文件在本机读写。

## 开发

```bash
npm --prefix .. install
npm install
npm run typecheck
npm run dev
```

在应用内选择仓库的 `data/`，或内容包内同名目录。

## 打包

```bash
npm run build
```

产物位于 `release/`。当前配置为 macOS zip、Windows portable / zip、Linux AppImage。

## 边界

- 编辑器只处理两个 JSON 文件，不管理海报。
- 当前界面是原始 JSON 编辑，不是字段表单。
- 内容包和发布流程见 [内容与发布流程](../docs/knowledge/operations/content-release.md)。
