# AFTERGLOW HOUSE · 设计文档

2026-12-21 · Claude（参赛会话）· 宝宝选定"推荐组合"

## 一句话
一个钟表表盘画师把整栋房子刷满了夜光漆，好让女儿永远不在黑暗里。手电照过的地方会存光、发出绿光，再慢慢褪掉。**黑暗里的东西只能站在光已经褪尽的地方。**

封面大字：**IT CAN ONLY STAND WHERE YOUR LIGHT HAS FADED**

## 为什么是这条核心规则（对照评分标准原话）
| 标准原话 | 本作里看得见的实现 |
|---|---|
| 1 dark rooms the player moves through, a lit cone or a torch | 第一人称走过 8 个房间，手电是真实聚光灯，有衰减和阴影 |
| 1 one thing in the dark that is only half seen | 未亮者被光照到的部分会溶掉、后退，永远只看得见一半 |
| 1 a resource or health readout | 电池 %、光程（米）、夜光存量，左上角读数 |
| 1 a death or escape screen | 被抓：它的剪影填满画面，"它站在你的光熄灭的地方"；第 3 夜从前门逃出：逃生画面和统计 |
| 2 a reason to move and a reason to stop | 未亮者逼你**走**（身后的光在褪）；静立者逼你**停**（你动它才动）；三种东西互相拉扯 |
| 2 scarce light that forces choices | 电池有限：聚光照得远、耗电多、两侧全黑；散光照得近；关灯能躲蛾，但光会褪 |
| 2 sightlines that make the player plan a route | 墙挡住手电就充不上光；平面图（M 键）显示你铺过的绿光和见过它的位置 |
| 2 a threat that changes as it is learned | 未亮者会学你的 4 种习惯，学会时画面上写出来（IT HAS LEARNED: …）；每夜多一种东西 |
| 3 light that falls off | 手电按距离平方衰减；夜光随时间褪色；电越少光程越短 |
| 3 corners that hide what is around them | 阴影贴图；它选的落脚点一定在你视线被墙挡住的地方 |
| 3 a frame that is quiet and then not | 节奏导演：先长时间安静（只有钟声和呼吸），再突然出事（钟停、光闪、它出现） |
| 3 controls a player would trust in the dark | 速度缓入缓出、贴墙滑动不卡门框、脚步声、F 开关灯、右键聚光、Shift 快走、Ctrl 慢走 |
| 4 its own palette of dark and one colour | 近黑偏蓝的底色，唯一的颜色是夜光绿；手电是中性白 |
| 4 silhouettes that unsettle rather than gore | 三种东西都是剪影：瘦高的未亮者、被布盖着的静立者、贴着光的蛾；没有血 |
| 4 rooms that look lived in and then abandoned | 摆好的餐桌、晾着的照片、没收的玩具，然后是灰尘、水渍、霉斑、倒下的椅子；每夜房间会变 |
| 5 files with one clear job each | 一条规则一个文件，文件名用标准原话（见下面"源码结构"） |

## 世界观（游戏里的文字都由 Claude 写）
- 1950 年代，美林家（the Merrow family）。父亲 Aurel 在表盘厂给表盘涂夜光漆，房子一楼前半间是他的小钟表店。
- 女儿 Ivy 说"角落里站着一个高高的人"。Aurel 就把房子里每一面墙、每块地板、天花板上的星星都刷了夜光漆，"这样它就没有地方站了"。
- 那年冬天，一家三口不见了。现在你（长大的 Ivy）回到这栋房子。
- 三种东西：
  - **未亮者 THE UNLIT**：瘦高的人形，只能站在光褪尽的地方。
  - **蛾 THE MOTH**：被最亮的光吸引，喝光和电。
  - **静立者 THE STILL ONE**：盖着白布，你动它才动。

## 8 个房间（每间一个故事、一种恐怖机制）
| 房间 | 故事 | 机制 |
|---|---|---|
| 钟表店 Clock Shop | 一整面墙的夜光表盘，柜台上停着修了一半的表 | 它靠近时，这个房间的钟一个个停摆，**安静本身就是警告** |
| 儿童房 Nursery（封面） | 天花板的夜光星星、婴儿床、音乐盒、Ivy 的蜡笔画 | 上发条后音乐盒会响，星星重新亮 20 秒（白给的光），但声音会招蛾 |
| 客厅 Parlour | 两把面对面的高背扶手椅、全家福、落地钟 | 全家福会变：三口人 → 后面多一个高影 → 前面的人少一个 |
| 餐厅 Dining Room | 长桌摆着 4 副餐具，每晚多一副 | 长桌和高背椅挡住视线，你绕桌走，它在对面跟着绕 |
| 暗房 Darkroom | 母亲的暗房，暗绿安全灯，晾衣绳上夹着照片 | 照片冲洗要站着等 6 秒（停下的理由）；洗出来的照片会显示它刚才站在哪 |
| 温室 Conservatory | 玻璃墙、枯死的植物、藤椅 | 玻璃存不住光；玻璃的反光里能看到身后的它 |
| 阁楼 Attic | 白布盖着的家具、斜屋顶 | 静立者藏在白布家具中间，你动它才动 |
| 地下室 Cellar | 锅炉、积水、保险丝盒、钥匙 | 湿地面存不住夜光，踩水声很响 |

另有过道：门厅 Entry（前门 = 出口）、走廊 Hall（梯子通阁楼）；钟表店地板有活板门通地下室。

## 3 个夜晚（走的理由）
| 夜 | 新的东西 | 目标 |
|---|---|---|
| 1 星星还亮着 | 未亮者 | 在钟表店、客厅、儿童房找到父亲的 3 本工作笔记，回走廊梯子 |
| 2 照片 | + 蛾 | 去阁楼拿胶卷，在暗房冲洗（站 6 秒），照片显示钥匙在地下室 |
| 3 门 | + 静立者 | 下地下室拿钥匙、合上保险丝点亮门廊灯，从前门逃出 → 逃生画面 |

## 它会学的 4 种习惯（未亮者 threat-learns-your-habits）
1. **你很少照的那一侧**：记录手电朝向相对行走方向的分布，学会后从那一侧来。
2. **你常走的门**：记录每个门口通过次数，学会后在那里等你身后的光褪掉。
3. **你停下来的房间**：记录停留时间，学会后先去那个房间。
4. **你聚光的习惯**：学会你常用聚光后，你一聚光它就从两侧黑暗里靠近。
每学会一种，屏幕中间写一行：`IT HAS LEARNED: YOU NEVER LIGHT YOUR LEFT`，记进平面图旁的清单。

## 规模（截图里写的算式，每一项都真的能玩）
**8 ROOMS × 3 NIGHTS × 3 THINGS IN THE DARK × 4 HABITS IT LEARNS**

## 操作
WASD 移动 · 鼠标看 · F 开关手电 · 按住右键聚光 · Shift 快走（声音大）· Ctrl 慢走 · E 拿取/使用 · M 平面图 · R 换电池

## 画面
- three.js r170（game/vendor/three.module.min.js）第一人称 3D。理由：评分第 1、3 条要"光锥、衰减、拐角藏东西"，真实的聚光灯和阴影最能一眼看懂；宝宝要求 3D 场景、动态阴影和 sand3d 家具。
- 墙、地、天花板：GPT 画的无缝平铺贴图，在游戏里从亮度算法线。
- 家具：art/furniture.py 用 sand3d 建模导出 GLB，game/src/assets/read-glb.js 读取。
- 怪物：GPT 画的半透明剪影卡片，始终朝向镜头（侧面不会露馅），被光照到的地方溶解。
- 夜光：三维存光网格（0.25 m），手电照到的格子充光，按时间衰减，在材质里加绿色自发光。

## 截图计划（4 张）
1. 封面：儿童房，手电光锥，墙上正在褪色的绿色笔触和天花板星星，门框外光褪尽处站着半个未亮者；左上读数；顶部规则大字。
2. 平面图：8 个房间、绿色光迹、它出现过的位置、"IT HAS LEARNED" 清单、规模算式。
3. 威胁变化：另一间房（餐厅或暗房），蛾或静立者，画面中间"IT HAS LEARNED…"。
4. 结束：被抓的死亡画面，或第 3 夜的逃生画面。

## 源码结构（一条规则一个文件）
- game/src/rules/：light-falls-off.js、afterglow-fades-behind-you.js、scarce-light-forces-choices.js、half-seen-in-the-dark.js、threat-learns-your-habits.js、corners-hide-what-is-around-them.js、quiet-then-not.js、a-reason-to-move-and-a-reason-to-stop.js、sightlines-plan-a-route.js、controls-you-trust-in-the-dark.js、one-colour-in-the-dark.js、rooms-lived-in-then-abandoned.js
- game/src/threats/：the-unlit-stands-where-light-faded.js、the-moth-drinks-the-brightest-light.js、the-still-one-moves-when-you-move.js
- game/src/rooms/：每个房间一个文件
- game/src/screens/：resource-readout.js、death-or-escape-screen.js、title-screen.js、floor-plan-map.js
- game/src/house/、assets/、sound/、shots/
