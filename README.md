# 五子棋汪

跟汪教练下棋、猜下一手、回看错过的机会。单机运行，支持安卓和桌面浏览器，电脑对手和教练都在设备本地计算。

![在湖边棋室跟汪教练练习四三连攻](docs/board.webp)

## 先下一盘

初次打开会进入一盘已经走了 12 手的教学局。你执黑，找一个既能横向冲四、又能纵向做活三的交叉点。想从空盘开始，点「新对局」选择先后手和难度。

<details>
<summary>看汪教练拆解这道题</summary>

1. 黑下 **G8**。F8、G8、H8 和 J8 之间只差 I8，白棋必须堵住 I8。
2. 再看 G 列。黑下 **G10** 后，G7 到 G10 连成活四。
3. 白若挡 G11，黑下 G6。白若挡 G6，黑下 G11。

用「推演几步」逐手播放。也可以点空位，把自己想下的位置加入比较。只有点「实战落子」才会把所选路线的第一手下到原局。

</details>

| 入口 | 练习方法 |
| --- | --- |
| 人机对弈 | 初级默认自动讲棋，中级预测你的应手，高级增加搜索深度和连续冲四。三个难度都可以主动问教练，也可以随时切换。 |
| 战术课堂 | 12 道分级题。错题标成「重练」，答对后看棋理，或从题面切换到实战。两盘 CodeCup 冠军棋谱可以逐手看、比较下一手、换自己续弈。 |
| 对局复盘 | 保存当前局和最近 30 局。用进度条回看，遇到漏防、错失连五或双胜点时，可跳回关键手。续弈会保留原局记录。 |
| 设置 | 切换落子音效、两次点击确认、棋子手数和初级自动讲棋。手机屏幕较小时建议开启两次确认。 |

<p>
  <img src="docs/mobile.webp" width="30%" alt="手机竖屏对弈">
  <img src="docs/school.webp" width="30%" alt="战术课堂">
  <img src="docs/replay.webp" width="30%" alt="实战复盘">
</p>

采用 **15 × 15 自由规则**，黑先，无禁手，五连或长连都获胜。左下角为 A1，天元是 H8。搜索会限制候选数量和用时，推荐点及变化是学习参考。详见[棋理、搜索与资料来源](docs/strategy.md)。

## 本地运行

需要 Node.js 22 或更高版本和 npm。第一次安装依赖需要联网。

```sh
npm ci
npm run build
npm start
```

浏览器打开 [本地棋室](http://localhost:3000/)。服务器在 3000 端口的所有网卡上提供构建后的页面，改完代码要重新构建并重启。也可把 **dist/index.html** 单独复制到电脑，在现代浏览器中离线打开。单文件版把图片、样式、脚本、计算线程和第三方许可一起内嵌，不加载远端内容。

安卓安装包的构建步骤见 [android/README.md](android/README.md)。安卓、网页和不同设备的进度分别保存在本机。浏览器禁用本地存储、移动离线文件、清空应用数据或卸载应用可能使进度无法恢复。

## 检查修改

```sh
npm test
npm run build
npm run ui
```

界面测试需要 Chromium。默认使用 /usr/bin/chromium 或 Playwright 安装的浏览器，也可以用 CHROME_PATH 指定可执行文件。运行 `npx playwright install chromium` 可安装测试浏览器。设置 WW_SHOTS 为已有目录可以保存截图。

- `src/board.js` 和 `src/engine.js` 负责棋盘、棋形、搜索和应手路线。
- `src/coach.js` 用实际棋形解释推荐点，比较候选和定位复盘关键手。
- `src/lessons.js` 收录练习题、棋谱与讲解。
- `src/app.jsx`、`src/shared.jsx`、`src/style.css` 和 `src/wood.js` 构成界面。教练与棋室为本项目生成的插画。
- `tests/engine.test.mjs` 验证规则、对局合法性、棋形、攻防与镜像局面。`tests/ui.mjs` 断网加载构建物，检查横竖屏、实战、课堂、复盘及存档。

React、React DOM、Scheduler 与 Lucide React 的许可见 [THIRD_PARTY_NOTICES.txt](THIRD_PARTY_NOTICES.txt)。
