# 华夏剧典

[打开时间轴](https://dramatimeline.vercel.app/) · [按朝代找剧](https://dramatimeline.vercel.app/dynasties/) · [查历史人物](https://dramatimeline.vercel.app/people/) · [查历史事件](https://dramatimeline.vercel.app/events/)

同样是唐朝，从《贞观之治》的结尾到《长安十二时辰》里的那一天，隔了 **95 年**。

华夏剧典把华语历史剧按故事发生的年代排在一条时间轴上。看完一部剧，可以顺着时间往后找下一部。要是对剧里某个人、某件事意犹未尽，点开名字，就能看看还有哪些剧也讲过这段故事。

[![华夏剧典首页，时间轴上依次列出春秋、战国两组剧集，每张海报下方标有剧名和故事年代](assets/readme/timeline.png)](https://dramatimeline.vercel.app/)

## 看完《贞观之治》，接着看什么？

[《贞观之治》](https://dramatimeline.vercel.app/dramas/zhenguanzhizhi/)讲到唐太宗在位的最后一年，公元 649 年。沿着[唐朝的时间轴](https://dramatimeline.vercel.app/dynasties/tang/)往后翻，到了景云二年（711 年），[《唐朝诡事录》](https://dramatimeline.vercel.app/dramas/tangchaoguishilu/)的故事开始了。再过 33 年，就是[《长安十二时辰》](https://dramatimeline.vercel.app/dramas/changan12shichen/)里的天宝三载。

想接着看朝局如何变化，可以在首页选「正剧」。喜欢看虚构人物在这段历史里的遭遇，可以选「演义」。点开海报，能看到故事背景、相关人物和事件，也能找到观看入口。

如果你想找的是某年播过的剧，[剧集目录](https://dramatimeline.vercel.app/dramas/)按首播年份排列。

## 哪些剧里有诸葛亮？

在「历史人物」里搜「孔明」，就能找到[诸葛亮](https://dramatimeline.vercel.app/people/zhugeliang/)。只记得字号或称号时，也可以这样找。

在两版三国里，他从隆中出山，一路辅佐刘备父子。到了《虎啸龙吟》，故事集中在他与司马懿的较量。《风起陇西》里，北伐失利牵出了一桩谍案。

人物页按戏份把相关剧集分为「核心人物」「重要人物」和「出场人物」，同一组按首播年份排列。

## 马谡失街亭，演到第几集？

在「历史事件」里搜[马谡失街亭](https://dramatimeline.vercel.app/events/masu-shijieting/)，能查到下面这几集。

| 剧集 | 相关集数 | 这场失利在剧中的位置 |
| --- | --- | --- |
| [《三国演义》](https://dramatimeline.vercel.app/dramas/sanguoyanyi/)（1994） | 第 70、71 集 | 从马谡领命守街亭讲到诸葛亮挥泪执法 |
| [《新三国》](https://dramatimeline.vercel.app/dramas/xinsanguo/)（2010） | 第 86 集 | 诸葛亮从布防图上看出危局，连下军令补救 |
| [《大军师司马懿之虎啸龙吟》](https://dramatimeline.vercel.app/dramas/huxiaolongyin/) | 第 8 集 | 马谡失守街亭，魏蜀战局逆转 |
| [《风起陇西》](https://dramatimeline.vercel.app/dramas/fengqilongxi/) | 第 1 集 | 街亭已经失守，蜀汉开始追查一份被调换的军情 |

集数只列有资料可查的代表情节，剧情说明可能涉及剧透。记不清事件名时，也可以按年份或时期查找。

从事件点进剧集，再点开人物，随时可以点「返回」回到上一条详情。想把其中一页发给朋友，复制地址栏里的网址即可。

## 时间轴上的年代怎么看？

- **一部剧只放一次。** 《三国演义》从 184 年讲到 280 年，跨越东汉末年和三国，直到西晋统一。按主要剧情，它放在「三国」，卡片上保留全剧的时间跨度。同一时期的剧按剧情重心大致排列，年代可能重叠。
- **同一时期可以有多个政权。** 《成吉思汗》和《射雕英雄传》都能在「南宋」找到。前者讲蒙古诸部统一与西征，后者讲郭靖在蒙古与南宋之间的选择。详情里的「相关政权」列出了故事涉及的各方。
- **年代有时只能确定一个范围。** 推定的年份标「约」，只能确定时期的就写「北宋·仁宗朝」。正剧和演义都可能改编史实，分类只说明讲故事的方式。

历史分期和事件编年参考[江山时序](https://github.com/DeanChensj/jiangshan-map)。时间轴在战国之前补入春秋，把秦末到西汉建立之间的故事放在「秦与楚汉之争」。人物和事件只展示有关联剧集的条目。资料来源、整理方法与许可见[人物目录](data/人物目录.md)和[事件目录](data/事件目录.md)。

## 本地运行与发布

项目使用 Next.js，构建时导出静态网页。安装依赖后启动本地开发服务器。

```sh
npm ci
npm run dev
```

打开 [localhost:3000](http://localhost:3000/)。剧集、人物、事件及其关联数据在 `data/`，海报在 `public/posters/`。

<details>
<summary>内容维护、链接检查与静态部署</summary>

### 维护详情链接

剧集、人物和时期按已有 ID 生成网址。新增有关联剧集的事件时，在 `data/event-slugs.json` 中为事件 ID 指定唯一的小写拼音路径，例如 `/events/masu-shijieting/`。改标题时保留已发布的 ID 和路径，以免旧链接失效。

每条公开详情都有独立网址。列表筛选和阅读进度不生成额外的索引页。旧版带有 `#drama=` 等片段的链接由浏览器兼容。

### 验证与部署

1. 运行 `npm run verify`，依次完成测试、Lint、静态构建和站内链接检查。已有 `out/` 时，可以单独运行 `npm run check:seo`，核对双向关联、标题、摘要、规范地址、分享图、JSON-LD 和站点地图。
2. 将 `out/` 作为托管目录。页面使用带末尾斜杠的目录索引，未知路径应返回 404。
3. 发布后检查[站点地图](https://dramatimeline.vercel.app/sitemap.xml)和[抓取规则](https://dramatimeline.vercel.app/robots.txt)。

默认站点为 `https://dramatimeline.vercel.app`。更换域名时，将构建环境变量 `SITE_URL` 设为新站根地址，重新构建，并单独配置旧域名跳转。

</details>
