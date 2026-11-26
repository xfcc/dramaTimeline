# 华夏剧典协作入口

开始工作前先读 [知识库索引](docs/knowledge/index.md)，再按任务选择：

- 产品范围与数据现状：[当前产品边界](docs/knowledge/product/current-scope.md)
- 代码结构与依赖方向：[系统架构](docs/knowledge/architecture/system.md)
- 内容编辑、海报与发布：[内容与发布流程](docs/knowledge/operations/content-release.md)
- 当前技术债与优先级：[2026-09-02 项目 Review](docs/knowledge/reviews/2026-09-02-project-review.md)

稳定约束：

- 前台保持 `output: "export"`；引入运行时服务前必须先形成明确决策。
- `data/*.json` 是内容事实源，`public/posters/` 是海报事实源。
- 内容编辑入口是 `drama-edit/`，不要恢复已退役的 `admin/`。
- 不提交 `.env*`、构建产物、内容压缩包或本地缓存。
- 前台改动至少运行 `npm test && npm run lint && npm run build`；编辑器改动至少运行 `npm run typecheck && npm run build:renderer`。
- 更新长期事实时同步修改相关知识文件，并在 `docs/knowledge/log.md` 追加记录。


<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
