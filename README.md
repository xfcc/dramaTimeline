# 华夏剧典

以朝代为锚点的华语历史剧索引。前台把剧集按历史时期编排为纵向时间线，提供「严肃正剧 / 史事演义」筛选、海报卡片和详情抽屉。

## 当前形态

- 对外页面是 Next.js 静态导出，不依赖运行时后端。
- `data/*.json` 是内容事实源，`public/posters/` 保存四档 WebP 海报。
- `drama-edit/` 是本地 Electron 数据编辑器，负责 JSON 编辑与保存前校验。
- 已退役的在线管理后台不再属于当前系统。

## 本地开发

要求 Node.js 20.9 或更高版本。

```bash
npm install
npm run dev
```

常用检查：

```bash
npm test
npm run lint
npm run build
```

本地编辑器：

```bash
npm --prefix drama-edit install
npm --prefix drama-edit run typecheck
npm --prefix drama-edit run dev
```

## 项目导航

- [项目知识库](docs/knowledge/index.md)
- [当前产品边界](docs/knowledge/product/current-scope.md)
- [系统架构](docs/knowledge/architecture/system.md)
- [内容与发布流程](docs/knowledge/operations/content-release.md)
- [2026-09-02 项目 Review](docs/knowledge/reviews/2026-09-02-project-review.md)
