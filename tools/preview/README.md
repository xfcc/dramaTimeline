# 人物与事件资料核对

在仓库根目录运行 `node tools/preview/preview-people.mjs` 或 `node tools/preview/preview-events.mjs`。本地预览写到 `docs/knowledge/reviews/`，包含内嵌海报，人物预览还生成 `people-audit.md`。打开外部资料和地图需要联网。预览不提交。网站的 `/people.json` 和 `/events.json` 只发布有关联的条目，公开仓库和内容包另含完整目录与核查记录。

- 新增剧集时核对版本、角色身份和剧情依据。保留已发布的 ID 和网址。事件首次有关联时补充 `data/event-slugs.json`，同步移除对应剧集的暂缺记录。
- 人物沿用原始 key。档案及生平可按 profileFile、profileLine、detailLine 回查。spanUnknown 的生卒年只供粗略排序。evCount 来自原地图，与剧典收录规模无关。
- 事件通过 source_id 对应编年原录。更新上游版本前，先核对原文差异、人物标识、行号和现有关联，再更新测试快照。避免按数组下标、展示顺序或年份重新分配 ID。
- 维护后运行 `npm run readme` 同步首页统计，再运行 `npm run verify` 并重新生成预览。收录原则见[人物说明](../../data/人物目录.md)和[事件说明](../../data/事件目录.md)。
