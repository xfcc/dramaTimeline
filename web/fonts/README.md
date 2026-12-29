# 华夏剧典的中文字体

源流明体 TC 2.100 的 Medium 用于列表，SemiBold 用于站名、详情标题和文字海报，Regular 用于剧情叙述。朱雀仿宋 0.212 用于历史记述。导航、出处、日期和数字信息沿用系统字体。

源文件和来源见本目录及 OFL.txt。执行 npm run dev 或 npm run build 时，tools/build/build-fonts.mjs 按当前数据生成 web/public/fonts 下的 WOFF2 和许可文件。只改数据时可执行 npm run fonts 再刷新开发页面。不要直接编辑生成文件。

首页朝代说明使用单独的朱雀仿宋小子集。朱雀仿宋未收录的字自动加入源流明体 Regular 子集。构建会打印补字列表，若源流明体也不支持则报错。新增展示字段时，同步更新脚本中的字段清单。
