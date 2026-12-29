# 华夏剧典

- 本地知识库如存在，仅用于了解产品意图与操作背景，不提交或发布。审计时独立检查源码、数据和可复现结果，历史判断可以重评。
- 保持静态导出。引入运行时服务前先明确决策。内容以 `data/*.json` 和 `web/public/posters/` 为准，直接维护数据，不恢复旧后台或桌面编辑器。
- 在仓库根目录运行 npm 命令。网站在 `web/`，静态导出到 `web/out/`。构建、校验、测试、海报和本地预览工具按用途放在 `tools/`。
- 不提交敏感信息、构建产物、内容包或缓存。
- 前台或数据改动运行 `npm run verify`（测试、lint、静态构建）。按影响补充验证。
- 产品目标、操作流程或长期决策变化时更新对应文档。实现变动由 Git 记录。

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
