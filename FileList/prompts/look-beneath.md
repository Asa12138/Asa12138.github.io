# 《望向深处 · Look Beneath》手把手制作教程与 36 镜完整提示词

> 出品：**Asa的AI Lab**｜栏目：**AI创意**
> 这是一份面向创作者和粉丝的完整复刻指南：从创意构思、实拍电影风提示词公式、中线校准技巧、低成本图生视频策略，到 92 BPM 踩拍剪辑与全片 **36 镜可直接复制的生图 + 生视频提示词**，一步步带你做出同款高级质感短片。

---

## 一、作品拆解：为什么这条 25 秒短片能一眼抓住人？

整条片子只死磕一个核心视觉母题——**50/50 绝对水平分界线（`y = 50%`）**，但拒绝单纯的素材堆砌，而是按**时间、空间尺度与明度**编排了五幕递进结构：

1. **第一幕（S01–S07）· 一昼夜的静镜催眠**：沿同一条水平线走过拂晓、清晨、晴昼、暮色、晚霞、银河、极光，用极致对称建立“所见即全部”的视觉惯性。
2. **第二幕（S08–S11）· 潜入水面之下**：从“镜面反射”突然切为“水线剖面”——冰山水下 90%、座头鲸水下巨躯、睡莲茎蔓、孤岛下的珊瑚礁，瞬间破题。
3. **第三幕（S12–S19）· 走进人间与大地**：古树与地下根网、麦浪与暗河、雨夜都市、深夜孤窗、雾湖沉船、金字塔地宫、雪峰岩浆、静湖与海底光缆，诉说“每一份不动声色的盛放，背后都藏着沉默的深根”。
4. **第四幕（S20–S27）· 从微观拉向宇宙再回到凝视**：细胞膜、光学棱镜、海面血月、地球昼夜线、土星刀锋冰环、宇航员面罩、极简美术馆，最终落回人类虹膜。
5. **第五幕（S28–S35）· 明→暗八分音符冲刺**：8 镜 0.33 秒快切，色调从纯白盐碱地一路平滑压暗到极夜黑湖，为高潮屏息蓄力。
6. **终章（S36）· 一颗石子击碎虚像**：黑石子落入静湖，银白涟漪缓缓揉碎下半幅倒影，上半幅真实山海纹丝不动——点题 **「望向深处 · 你所见的，只是世界的一半」**。

**成片基础参数一览**：
- **画幅与帧率**：`16:9` 横屏（`1920×1080`，`30fps`）
- **总片长**：`25.36 秒`（36 个零重复镜头）
- **音乐节拍**：`92.025 BPM`（1 拍 ≈ `0.652 秒`，半拍 ≈ `0.326 秒`）
- **画面风格**：真实相机光学实拍质感 + 柔和 35mm 电影胶片调色滤镜（拒绝塑料 CGI / 过度 HDR 壁纸感）

---

## 二、你需要准备的工具

| 环节 | 推荐工具（任选同类均可） | 本片用法说明 |
|---|---|---|
| 1. 生成首帧静帧 | ChatGPT（GPT Image）等支持 16:9 写实摄影的模型 | 一次性产出 36 张实拍电影风 16:9 关键帧 |
| 2. 图生视频 | Grok Video / 可灵 / Runway / Veo 等支持「锁首帧」的工具 | S01–S35 仅需生成 **2 秒**，仅终章 S36 生成 **5–6 秒** |
| 3. 剪辑与字幕 | 剪映 / Premiere / DaVinci Resolve / Remotion | 踩拍对齐、居中缓慢推镜、宋体电影字幕与混音 |
| 4. 配乐与拟音 | 90–95 BPM 递进式纯音乐 + 真实石子入水音效（如 Freesound CC0） | 音乐推进 8 小节后在第 20.86 秒落拍，卡点石子入水声 |

---

## 三、6 步手把手制作流程

### Step 1：先锁定音乐和节拍表，再动手做画面
节奏类视觉短片一定要**音乐先行**。选一首节奏清晰、有 8 小节渐进推高并紧接舒缓落点（Drop）的器乐纯音乐（本片为 `92.025 BPM`），按下面的节拍表切分镜头时长：
- **开场入戏（S01）**：`2 拍`（约 `1.30 秒`），让观众眼睛迅速锁定正中水平线。
- **主体展开（S02–S27）**：每镜 `1 拍`（约 `0.65 秒`），每 `4 镜`（1 小节 ≈ `2.61 秒`）配一句简短中文文案，避免每镜换字造成视觉疲劳。
- **冲刺收束（S28–S35）**：每镜 `0.5 拍`（约 `0.33 秒`），8 镜连续明暗渐变推向情绪顶点。
- **终章留白（S36）**：`4.50 秒`，音乐骤然舒展，石子落水、涟漪散开、主副标题浮现。

### Step 2：用「实拍光学 + 柔和电影滤镜」公式生成 36 张首帧
AI 生图最容易翻车的地方是出现“一眼假”的 3D 渲染感、过度饱和 HDR 或奇幻发光粒子。想做出电影实拍质感，提示词记住 **4 个关键写法**：
1. **指定真实相机、镜头与介质**：例如 `ARRI Alexa 35`、`Hasselblad medium format`、`Leica M 35mm`；水下分界镜头一定要写 `Nauticam 8-inch glass dome-port split-shot, 16mm rectilinear wide lens`（真实水下球面罩广角镜头）。
2. **叠加柔和电影胶片滤镜**：用 `Kodak Vision3 250D/500T`、`Portra 400`、`CineStill 800T` 配合 `1/8 Black Pro-Mist optical diffusion filter`，既有真实颗粒与自然高光滚落，又比纯新闻纪实多一层电影美感。
3. **加入真实的物理“不完美”细节**：盐壳裂纹、水下悬浮微粒与水雾衰减、球面罩玻璃上的细小水珠、雨夜沥青的粗糙颗粒、混凝土模板孔洞——这些正是骗过人眼的关键。
4. **强约束 50/50 绝对水平中线**：每条提示词末尾都附上下方统一的风格与构图锁定尾词：

```text
AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```

### Step 3：先把全部首帧校准到精确 `y = 50%`（成片丝滑的秘诀！）
**千万不要跳过这一步！** 哪怕提示词写了 `y=50%`，AI 生图仍可能有 10–60 像素的上下偏差。只要 36 张图里有一两张中线偏了，快切时观众就会明显觉得画面“跳了一下”。
- **手动做法（剪映 / PS / Figma）**：新建 `1920×1080` 画布，在正中 `y = 540px` 拉一条参考线，把每张图的水平分界线严丝合缝贴到参考线上，稍微放大 2%–8% 裁切掉黑边，再统一导出 `1920×1080` PNG。
- **进阶提示**：如果你用脚本按边缘梯度自动对齐，记得最后把 36 张图拼成一张 6×6 总览图并画上 `y=50%` 红线肉眼过一遍——像**白沙滩孤岛（S11）、地球云层（S23）、火山熔岩崖（S33）**这类上半画面对比度很强的镜头，自动算法容易吸偏，肉眼微调几像素就能彻底对齐。

### Step 4：用「锁首帧」图生视频让画面自然流动（最省额度策略）
把校准好的 `1920×1080` 首帧逐一上传到支持首帧锁定（First Frame / Reference-to-Video）的图生视频工具：
- **时长策略（省一半以上额度）**：`S01–S35` 在成片里每镜只用 `0.33–1.30 秒`，所以**只需要生成 2 秒**（若所用工具最短为 3 秒或 5 秒则选最短档）；**只有终章 `S36` 需要生成 6 秒**，保证能完整展现石子落水、王冠水花和涟漪散开全过程。
- **视频提示词统一尾词（防止画面歪斜或 AI 鬼畜）**：

```text
Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

### Step 5：踩拍剪辑、居中微推运镜与极简电影字幕
1. **精准踩拍切镜**：按下方总表起止时间将 36 段视频放入 `1920×1080 / 30fps` 时间线。`S01–S35` 可从素材第 `0.15 秒`处切入，直接进入最流畅的动态区间；终章 `S36` 从 `0.00 秒`切入，完整保留石子悬空下坠的瞬间。
2. **居中缓慢推镜（绝不上下位移）**：给每段视频加一点极轻微的推进缩放（例如从 `101.5%` 平滑推到 `105.5%`，冲刺段推到 `104.2%`，终章缓推 `100.5% → 103.2%`），**缩放锚点务必锁在 `(50%, 50%)`**，这样镜头有电影呼吸感，同时水平中线 1 像素都不会偏！
3. **视觉锚点微光**：每次切镜的第 1–5 帧，可以在画面 `y = 50%` 处叠加一条极细的 1px 白色渐变光丝（透明度 `0.22 → 0` 快速淡出），能无形中帮观众锁定中线。
4. **统一影调微调**：全片视频层可统一加一层极轻的电影感微调（对比度 `+3%`、饱和度 `+4%`）以及柔和四周暗角，并在顶部加极淡黑色渐变遮罩衬托白字。
5. **极简电影宋体排版**：选用 `Songti SC / 思源宋体`，居中放在顶部约 `5.5%` 高度处，字间距放宽至 `0.16em`，每句文案跨 4 镜停留，仅在换句首镜做约 `0.23 秒`的轻柔淡入上浮。终章主标 `望向深处` 在石子落水后 `0.6 秒`优雅浮现，底部落副标与品牌署名。

### Step 6：终章声画卡点混音与封面制作
1. **石子入水帧级同步**：把终章 `S36` 拉到时间线放大逐帧看，找到石子刚好触碰水面、激起第一圈水花的精确时刻（本片实测在 S36 播放后 `0.28 秒`，即全片 `21.144 秒`），将真实石子入水“扑通”声（如 Freesound CC0 `Water splash`）精准贴在这一帧，紧接着叠一层低通柔化的水波涟漪尾音和温暖大厅混响，最后用响度标准化将整条音轨控制在约 **`-14.5 LUFS`**（真峰值 `< -1.5 dBTP`）。
2. **封面制作**：直接取终章 `S36` 对齐后的高清首帧（悬空黑石子 + 极夜雪山镜湖），分别裁切为 `3:4`（`1080×1440`）和 `4:3`（`1440×1080`），上下留足深色留白排主副标题即可，高级感拉满。

---

## 四、新手最容易踩的 5 个坑（避坑清单）

1. **避开“8K / HDR / 史诗大片 / 霓虹发光”等词**：这些词会瞬间触发 AI 的塑料壁纸画风；改用真实相机型号、胶片型号和自然光描述，质感立马上一个台阶。
2. **先对齐静帧，再图生视频**：中线偏了再进视频模型，动起来之后几乎没法靠后期救回来。
3. **别全片都生成 5–10 秒视频**：0.65 秒的快切镜头用 2 秒片段完全够用，省时省钱。
4. **切忌加左右摇镜或上下位移**：任何非居中移动都会打破 50/50 中线魔法，只做 `(50%, 50%)` 中心微推就够惊艳。
5. **字幕别塞太满**：全片 25 秒只放 6 句极短诗意文案 + 1 个片尾主标，让画面自己说话。

---

## 五、36 镜节拍总览表

| 镜号 | 幕 | 起止时间 (s) | 成片时长 | 视频建议时长 | 屏幕文案 | 画面主题 |
|---|---:|---|---:|---:|---|---|
| S01 | 第 1 幕 | `0.000–1.304` | `1.304s` | `2s` | — | 拂晓 · 乌尤尼盐湖天空之镜 |
| S02 | 第 1 幕 | `1.304–1.956` | `0.652s` | `2s` | — | 清晨 · 晨雾落羽杉湿地黑镜 |
| S03 | 第 1 幕 | `1.956–2.608` | `0.652s` | `2s` | — | 晴昼 · 富士山雪顶河口湖静镜 |
| S04 | 第 1 幕 | `2.608–3.260` | `0.652s` | `2s` | 我们总以为，看见的就是全部 | 暮色 · 古罗马石拱桥与河面合圆 |
| S05 | 第 1 幕 | `3.260–3.912` | `0.652s` | `2s` | 我们总以为，看见的就是全部 | 晚霞 · 冰岛黑沙滩火烧云镜面 |
| S06 | 第 1 幕 | `3.912–4.564` | `0.652s` | `2s` | 我们总以为，看见的就是全部 | 银河 · 极地雪山暗夜冰湖星河 |
| S07 | 第 1 幕 | `4.564–5.216` | `0.652s` | `2s` | 我们总以为，看见的就是全部 | 极光 · 北极翡翠极光冰湖镜像 |
| S08 | 第 2 幕 | `5.216–5.868` | `0.652s` | `2s` | 直到潜入水面之下 | 破题 · 冰山水上10%与水下90%剖面 |
| S09 | 第 2 幕 | `5.868–6.520` | `0.652s` | `2s` | 直到潜入水面之下 | 蓄力 · 座头鲸破水跃出与水下巨躯尾鳍 |
| S10 | 第 2 幕 | `6.520–7.172` | `0.652s` | `2s` | 直到潜入水面之下 | 托举 · 睡莲浮叶与水下交错茎蔓游鱼 |
| S11 | 第 2 幕 | `7.172–7.824` | `0.652s` | `2s` | 直到潜入水面之下 | 生机 · 荒寂白沙孤岛与水下绚丽珊瑚礁 |
| S12 | 第 3 幕 | `7.824–8.476` | `0.652s` | `2s` | 每一份不动声色的盛放 | 深根 · 孤树树冠与地下深扎根系剖面 |
| S13 | 第 3 幕 | `8.476–9.128` | `0.652s` | `2s` | 每一份不动声色的盛放 | 血脉 · 金黄麦浪与地下岩层幽蓝暗河 |
| S14 | 第 3 幕 | `9.128–9.780` | `0.652s` | `2s` | 每一份不动声色的盛放 | 灯火 · 雨夜都市街头与积水倒影 |
| S15 | 第 3 幕 | `9.780–10.432` | `0.652s` | `2s` | 每一份不动声色的盛放 | 孤灯 · 深夜暖光独窗与雨后长街倒影 |
| S16 | 第 3 幕 | `10.432–11.084` | `0.652s` | `2s` | 背后都藏着沉默的深根 | 岁月 · 雾湖孤舟与水下深渊沉船遗迹 |
| S17 | 第 3 幕 | `11.084–11.736` | `0.652s` | `2s` | 背后都藏着沉默的深根 | 秩序 · 沙漠金字塔与地下隐秘石室剖面 |
| S18 | 第 3 幕 | `11.736–12.388` | `0.652s` | `2s` | 背后都藏着沉默的深根 | 滚烫 · 冰封火山雪峰与地下炽热岩浆 |
| S19 | 第 3 幕 | `12.388–13.040` | `0.652s` | `2s` | 背后都藏着沉默的深根 | 算力 · 静谧暗镜湖面与水下光缆算力脉络 |
| S20 | 第 4 幕 | `13.040–13.692` | `0.652s` | `2s` | 你所见的光亮，只是世界的一半 | 微观 · 荧光细胞脂质双分子层水平界面 |
| S21 | 第 4 幕 | `13.692–14.344` | `0.652s` | `2s` | 你所见的光亮，只是世界的一半 | 光谱 · 光学棱镜水平白光切开明暗双界 |
| S22 | 第 4 幕 | `14.344–14.996` | `0.652s` | `2s` | 你所见的光亮，只是世界的一半 | 潮汐 · 海平面超级血月水平对半切分 |
| S23 | 第 4 幕 | `14.996–15.648` | `0.652s` | `2s` | 你所见的光亮，只是世界的一半 | 昼夜 · 轨道视角地球白昼与黑夜水平切分 |
| S24 | 第 4 幕 | `15.648–16.300` | `0.652s` | `2s` | 另一半，在静默的深处 | 星环 · 土星侧面刀锋冰环绝对水平横贯 |
| S25 | 第 4 幕 | `16.300–16.952` | `0.652s` | `2s` | 另一半，在静默的深处 | 望乡 · 宇航员金色面罩绝对水平线倒影 |
| S26 | 第 4 幕 | `16.952–17.604` | `0.652s` | `2s` | 另一半，在静默的深处 | 空间 · 极简美术馆长廊与抛光黑大理石倒影 |
| S27 | 第 4 幕 | `17.604–18.256` | `0.652s` | `2s` | 另一半，在静默的深处 | 凝视 · 人类虹膜水平分界：澄空与星海 |
| S28 | 第 5 幕 | `18.256–18.582` | `0.326s` | `2s` | — | 归寂 1 · 纯白盐碱地孤树绝对镜像 |
| S29 | 第 5 幕 | `18.582–18.908` | `0.326s` | `2s` | — | 归寂 2 · 水墨山水孤舟淡墨水镜 |
| S30 | 第 5 幕 | `18.908–19.234` | `0.326s` | `2s` | — | 归寂 3 · 海龟破水呼吸与水下丁达尔剖面 |
| S31 | 第 5 幕 | `19.234–19.560` | `0.326s` | `2s` | — | 归寂 4 · 深红丹霞峡谷溪流对称镜面 |
| S32 | 第 5 幕 | `19.560–19.886` | `0.326s` | `2s` | — | 归寂 5 · 沙漠黑曜石水镜红日水平切分 |
| S33 | 第 5 幕 | `19.886–20.212` | `0.326s` | `2s` | — | 归寂 6 · 火山熔岩入海水平蒸汽线剖面 |
| S34 | 第 5 幕 | `20.212–20.538` | `0.326s` | `2s` | — | 归寂 7 · 暗夜紫电劈裂天穹与湖面镜像 |
| S35 | 第 5 幕 | `20.538–20.864` | `0.326s` | `2s` | — | 归寂 8 · 极夜黑曜石镜湖一线冷银微光 |
| S36 | 第 6 幕 | `20.864–25.364` | `4.500s` | `6s` | 望向深处 | 终章 · 小石子轻落镜湖揉碎下半幅世界 |

---

## 六、36 镜完整提示词大全（直接复制使用）

> 使用说明：每镜均提供可直接粘贴的 **Image Prompt（16:9 生图提示词）** 与 **Video Prompt（锁首帧图生视频提示词）**。生图时选择 `16:9` 横屏比例；生成后先核对水平分界线是否位于正中 `y = 50%`，再放入图生视频工具。

### 第一幕 · 一昼夜的平静表象（拂晓 → 极光）

#### S01 · 拂晓 · 乌尤尼盐湖天空之镜
- **剪辑时间**：`0.000s – 1.304s`（时长 `1.304s`，视频生成 `2s`）
- **Image Prompt（生图提示词）**：
```text
Candid documentary landscape photograph of Salar de Uyuni salt flat in Bolivia just before sunrise, shot on medium-format film with 35mm lens at f/5.6. Restrained pale silver-blue pre-dawn sky with soft muted dusty-peach horizon clouds in the upper 50%, naturally mirrored in a thin shallow sheet of chilly water over subtle polygonal salt crust ridges and tiny damp mineral imperfections in the lower 50%. Exact level horizon line at y=50%, authentic cool raw atmosphere, understated National Geographic documentary realism. AUTHENTIC DOCUMENTARY PHOTOGRAPHY — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad / 35mm Kodak Vision3 250D/500T film stock): natural restrained exposure and muted true-to-life color science, subtle organic film grain, authentic atmospheric haze, imperfect natural textures, subtle natural lens vignette and soft highlight roll-off. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Ultra-slow serene forward glide over the mirror-flat Salar de Uyuni salt flat at pre-dawn, soft muted peach-grey clouds drifting imperceptibly in the upper sky and mirrored in the shallow water over polygonal salt crust below, horizon pinned dead-level at y=50%. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

#### S02 · 清晨 · 晨雾落羽杉湿地黑镜
- **剪辑时间**：`1.304s – 1.956s`（时长 `0.652s`，视频生成 `2s`）
- **Image Prompt（生图提示词）**：
```text
Candid fine-art landscape photograph of ancient bald cypress trees standing in a still dark Louisiana bayou swamp at foggy sunrise, shot on Hasselblad medium format with 50mm lens at f/4, Kodak Portra 400 film grade with gentle morning diffusion. Upper 50%: weathered moss-draped cypress trunks veiled in thin silver morning mist with soft muted warm amber sunrise light filtering through distant foliage. Lower 50%: calm dark tannin-stained swamp water naturally mirroring the trunks and warm misty light with subtle floating duckweed and delicate surface stillness, exact shoreline at y=50%. AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Delicate wisps of real morning mist drifting slowly between the moss-draped cypress trunks and their dark tannin water reflections, slow steady forward glide with waterline pinned at y=50%. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

#### S03 · 晴昼 · 富士山雪顶河口湖静镜
- **剪辑时间**：`1.956s – 2.608s`（时长 `0.652s`，视频生成 `2s`）
- **Image Prompt（生图提示词）**：
```text
Authentic Japanese fine-art landscape photograph of snow-capped Mount Fuji viewed across a glassy calm Lake Kawaguchi shoreline in crisp clear morning air, shot on Leica M11 with 50mm Summilux and subtle Fuji Provia 100F film color grade. Upper 50%: understated real Mount Fuji summit with natural weathered snow gullies under a serene pale cerulean-indigo sky and thin atmospheric haze along the distant cedar shore. Lower 50%: clear deep cool-blue lake surface reflecting the inverted mountain peak with faint natural micro-ripples near the far bank, exact straight shoreline at y=50%. AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Ultra-slow steady forward push across glassy Lake Kawaguchi, faint high-altitude cloud wisps drifting past Mount Fuji while delicate real water micro-shimmer breathes softly along y=50%. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

#### S04 · 暮色 · 古罗马石拱桥与河面合圆
- **剪辑时间**：`2.608s – 3.260s`（时长 `0.652s`，视频生成 `2s`）｜**屏幕文案**：`我们总以为，看见的就是全部`
- **Image Prompt（生图提示词）**：
```text
Authentic European architectural landscape photograph of a weathered medieval semicircular stone arch bridge spanning a calm dark river at golden-hour dusk, shot on 35mm Kodak Vision3 250D with a subtle warm cinematic filter. Upper 50%: mossy weathered limestone masonry arch with muted warm amber dusk sky glowing softly through the opening and dusky cypress silhouettes along the banks. Lower 50%: dark slow-moving river mirroring the stone semicircle so bridge and reflection naturally form a full circle bisected cleanly by the horizontal waterline at exact y=50%, faint real river surface texture and fallen leaves. AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Soft golden twilight drifting gently behind the weathered stone arch while subtle natural river shimmer breathes across the circular reflection below, camera gliding slowly forward with y=50% locked. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

#### S05 · 晚霞 · 冰岛黑沙滩火烧云镜面
- **剪辑时间**：`3.260s – 3.912s`（时长 `0.652s`，视频生成 `2s`）｜**屏幕文案**：`我们总以为，看见的就是全部`
- **Image Prompt（生图提示词）**：
```text
Candid atmospheric landscape photograph of Stokksnes volcanic black sand tidal flat in Iceland at sunset, shot on medium-format film with 28mm lens and subtle warm-cool Kodak Vision3 500T film grade. Upper 50%: dramatic real Atlantic storm clouds catching restrained burnt-copper, deep terracotta, and muted amber sunset light above distant misty volcanic ridges. Lower 50%: thin receding sheet of seawater over wet dark basalt sand and tiny sand ripples reflecting the glowing sunset sky with natural wet-sand roughness and soft foam edges, exact flat horizon at y=50%. AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Slow real-time ocean tide film receding gently across the wet black volcanic sand in the lower half while dramatic amber-copper storm clouds drift slowly above, horizon strictly locked at y=50%. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

#### S06 · 银河 · 极地雪山暗夜冰湖星河
- **剪辑时间**：`3.912s – 4.564s`（时长 `0.652s`，视频生成 `2s`）｜**屏幕文案**：`我们总以为，看见的就是全部`
- **Image Prompt（生图提示词）**：
```text
Authentic long-exposure astrophotography landscape of jagged Patagonian granite peaks and an untouched glacial tarn at midnight, shot on full-frame 24mm f/1.4 with natural restrained night-sky exposure and deep slate-indigo cinema color grade. Upper 50%: realistic delicate Milky Way dust lanes and crisp pinprick stars rising above dark snow-dusted silhouettes (subtle natural star glow, NOT overprocessed purple/cyan HDR). Lower 50%: still ink-black alpine glacial water faithfully reflecting the dark peaks and soft starlight, razor-straight shoreline at exact y=50%. AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Subtle serene forward glide over the ink-black alpine glacial lake, delicate starlight breathing softly in the still night water below while crisp dark peaks stand steady above exact y=50%. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

#### S07 · 极光 · 北极翡翠极光冰湖镜像
- **剪辑时间**：`4.564s – 5.216s`（时长 `0.652s`，视频生成 `2s`）｜**屏幕文案**：`我们总以为，看见的就是全部`
- **Image Prompt（生图提示词）**：
```text
Authentic documentary night-sky photograph of northern lights over a calm icy Lofoten fjord lake in winter, shot on 24mm f/1.4 real camera sensor with natural high-ISO film grain and understated Nordic cinema color grade. Upper 50%: realistic translucent pale-emerald and soft teal aurora borealis veils drifting naturally across a starry dark slate Arctic sky above snow-patched dark mountains. Lower 50%: sub-zero dark fjord water and thin shoreline slush mirroring the soft emerald aurora glow with genuine muted water attenuation, crisp dark horizon strictly at exact y=50%. AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Authentic translucent pale-emerald aurora curtains rippling softly across the Arctic night sky and mirrored simultaneously in the dark fjord water below, slow forward glide locked at y=50%. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

### 第二幕 · 破开水面（水线上下剖面）

#### S08 · 破题 · 冰山水上10%与水下90%剖面
- **剪辑时间**：`5.216s – 5.868s`（时长 `0.652s`，视频生成 `2s`）｜**屏幕文案**：`直到潜入水面之下`
- **Image Prompt（生图提示词）**：
```text
Authentic National Geographic underwater dome-port split-shot photograph (Nauticam 8-inch glass dome, 16mm rectilinear wide lens) of a massive weathered Greenland iceberg in frigid overcast Arctic ocean. A physically real, slightly wavy translucent water meniscus cuts strictly horizontally across exact vertical center y=50% with tiny clinging water droplets on the upper dome glass. Upper 50%: pale grey overcast polar sky, choppy dark slate-blue sea, and a rough snow-crusted white iceberg tip. Lower 50%: cold slightly murky deep teal-slate Arctic seawater filled with fine natural suspended glacial silt and faint diffused downwelling daylight illuminating the colossal jagged, scarred underwater ice mass plunging into dark ocean depths. Real underwater optical attenuation and muted documentary color, NO neon glowing cyan. AUTHENTIC DOCUMENTARY PHOTOGRAPHY — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad / 35mm Kodak Vision3 250D/500T film stock): natural restrained exposure and muted true-to-life color science, subtle organic film grain, authentic atmospheric haze, imperfect natural textures, subtle natural lens vignette and soft highlight roll-off. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Over-under underwater dome-port split-shot gliding slowly forward, choppy cold Arctic surface meniscus trembling naturally along exact y=50% while faint diffused polar light shifts across the colossal submerged iceberg below. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

#### S09 · 蓄力 · 座头鲸破水跃出与水下巨躯尾鳍
- **剪辑时间**：`5.868s – 6.520s`（时长 `0.652s`，视频生成 `2s`）｜**屏幕文案**：`直到潜入水面之下`
- **Image Prompt（生图提示词）**：
```text
Authentic BBC Blue Planet / National Geographic wildlife dome-port split-shot photograph (16mm underwater wide lens, fast shutter 1/1000s) of a wild humpback whale surging through the North Pacific ocean surface. A crisp turbulent ocean waterline meniscus bisects exact vertical center y=50%. Upper 50%: candid unposed dark barnacle-scarred whale head and pectoral fin breaking into natural white sea spray under soft natural sunlit marine clouds. Lower 50%: slightly murky natural deep slate-blue open ocean with real suspended plankton particulates, organic trails of turbulent air bubbles, and dappled real sunlight shafts falling across the whale's weathered dark-grey submerged flank and tail. Raw wildlife photojournalism, natural contrast, slight water refraction distortion along the seam. AUTHENTIC DOCUMENTARY PHOTOGRAPHY — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad / 35mm Kodak Vision3 250D/500T film stock): natural restrained exposure and muted true-to-life color science, subtle organic film grain, authentic atmospheric haze, imperfect natural textures, subtle natural lens vignette and soft highlight roll-off. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Natural wildlife slow-motion over-under split-shot: crisp white sea spray arcing off the whale's pectoral fin above exact y=50% while turbulent trails of silver air bubbles and dappled sunlit ocean water sweep across its massive submerged flank below. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

#### S10 · 托举 · 睡莲浮叶与水下交错茎蔓游鱼
- **剪辑时间**：`6.520s – 7.172s`（时长 `0.652s`，视频生成 `2s`）｜**屏幕文案**：`直到潜入水面之下`
- **Image Prompt（生图提示词）**：
```text
Authentic National Geographic underwater dome-port split-shot photograph of a quiet botanical pond in soft warm morning sunlight (Nauticam glass dome, 16mm rectilinear lens, Kodak Vision3 250D film grade). Exact translucent pond surface meniscus bisects vertical center y=50% with subtle water refraction along the glass. Upper 50%: natural weathered green lily pads and delicate pale-pink and ivory water-lily blossoms in misty morning air with soft bokeh trees behind. Lower 50%: slightly amber-green natural pond water revealing real tangled muddy-green lily stems descending downward, suspended fine pond silt, soft real sunlit shafts, and two small muted orange-gold carp drifting quietly. AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Serene natural-history over-under pond shot: lily blossoms bob gently on the exact y=50% waterline while soft dappled sunbeams and small carp glide gracefully through the submerged stem forest below. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

#### S11 · 生机 · 荒寂白沙孤岛与水下绚丽珊瑚礁
- **剪辑时间**：`7.172s – 7.824s`（时长 `0.652s`，视频生成 `2s`）｜**屏幕文案**：`直到潜入水面之下`
- **Image Prompt（生图提示词）**：
```text
Authentic documentary underwater dome-port split-shot photograph of a remote South Pacific coral cay at mid-morning (16mm rectilinear dome port, natural daylight exposure with clean cinema teal-sand film grade). Translucent gently undulating lagoon waterline locked strictly at exact y=50%. Upper 50%: minimalist small weathered white coral-sand islet with one windswept leaning coconut palm under natural pale-blue tropical sky and soft trade-wind clouds. Lower 50%: clear natural turquoise seawater with realistic underwater depth falloff, authentic branching staghorn and table corals in natural muted ochre, olive, and soft coral tones, schooling reef fish, and real sunlit caustics. AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Crystal-clear documentary over-under split-shot pushing slowly forward: palm fronds sway gently in the breeze above exact y=50% while natural schools of reef fish weave through sunlit corals below. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

### 第三幕 · 走进人间与大地（表象与沉默深根）

#### S12 · 深根 · 孤树树冠与地下深扎根系剖面
- **剪辑时间**：`7.824s – 8.476s`（时长 `0.652s`，视频生成 `2s`）｜**屏幕文案**：`每一份不动声色的盛放`
- **Image Prompt（生图提示词）**：
```text
Authentic natural-history documentary cross-section photograph (shot like an architectural field rhizotron / clean vertical riverbank earth cut, 35mm lens f/5.6 in overcast soft morning daylight) strictly bisected along exact horizontal soil surface y=50%. Upper 50%: a solitary weathered old oak tree standing in a misty damp temperate meadow with natural muted olive-green foliage and overcast pale sky. Lower 50%: raw damp dark-brown soil and clay cross-section studded with real pebbles, moisture variations, and the tree's dense, tangled, muddy woody roots and fine pale natural root hairs spreading deeply underground. ZERO fantasy lights, ZERO glowing golden sparks — 100% tangible earthy botanical documentary realism. AUTHENTIC DOCUMENTARY PHOTOGRAPHY — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad / 35mm Kodak Vision3 250D/500T film stock): natural restrained exposure and muted true-to-life color science, subtle organic film grain, authentic atmospheric haze, imperfect natural textures, subtle natural lens vignette and soft highlight roll-off. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Slow steady camera push-in along the exact y=50% ground horizon: gentle breeze rustling the oak leaves and soft meadow mist drifting above while fine soil dust motes and earthy depth shift subtly across the tangled underground root cross-section below. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

#### S13 · 血脉 · 金黄麦浪与地下岩层幽蓝暗河
- **剪辑时间**：`8.476s – 9.128s`（时长 `0.652s`，视频生成 `2s`）｜**屏幕文案**：`每一份不动声色的盛放`
- **Image Prompt（生图提示词）**：
```text
Authentic natural-history geological cross-section photograph (like a real field excavation trench and natural karst cliff cut, 35mm lens at f/5.6, warm golden-hour Kodak Vision3 250D cinema grade) strictly bisected along exact horizontal soil line y=50%. Upper 50%: sunlit ripe golden wheat field swaying in late-afternoon breeze under soft pale-blue sky with warm atmospheric haze. Lower 50%: authentic damp layered earth, dark topsoil, weathered ochre limestone strata with real stone cracks, tiny root fibers, and a real cold crystal-clear mineral-blue subterranean karst spring stream winding quietly through a dark damp rock cavity below (NO neon glow, 100% real geological texture). AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Golden wheat stalks rippling naturally in late-afternoon breeze above exact y=50% while real clear cold underground spring water flows steadily through dark layered limestone rock strata below. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

#### S14 · 灯火 · 雨夜都市街头与积水倒影
- **剪辑时间**：`9.128s – 9.780s`（时长 `0.652s`，视频生成 `2s`）｜**屏幕文案**：`每一份不动声色的盛放`
- **Image Prompt（生图提示词）**：
```text
Authentic candid 35mm street photograph taken at exact ground-level puddle height on a rainy night in Tokyo (Leica M, 28mm f/2.8, CineStill 800T film stock, natural halation and fine grain). Exact wet asphalt puddle shoreline cuts cleanly and horizontally across exact vertical center y=50%. Upper 50%: damp gritty metropolitan avenue in light drizzle, realistic office towers, wet parked car silhouettes, restrained warm sodium/tungsten streetlamps and subtle muted distant signage (no legible text). Lower 50%: slightly textured dark rainwater puddle over coarse grainy black asphalt reflecting the rainy cityscape upside-down with tiny real raindrop rings and subtle oil-sheen roughness. Raw cinema street-photography realism, NO cyberpunk oversaturation. AUTHENTIC DOCUMENTARY PHOTOGRAPHY — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad / 35mm Kodak Vision3 250D/500T film stock): natural restrained exposure and muted true-to-life color science, subtle organic film grain, authentic atmospheric haze, imperfect natural textures, subtle natural lens vignette and soft highlight roll-off. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Subtle candid 35mm nocturnal rain motion: fine drizzle falling softly past pedestrians and warm streetlights above exact y=50% while tiny real raindrop rings expand gently across the glossy wet asphalt puddle reflection below. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

#### S15 · 孤灯 · 深夜暖光独窗与雨后长街倒影
- **剪辑时间**：`9.780s – 10.432s`（时长 `0.652s`，视频生成 `2s`）｜**屏幕文案**：`每一份不动声色的盛放`
- **Image Prompt（生图提示词）**：
```text
Poetic candid 35mm cinema still taken at low puddle height on a quiet rainy midnight street in an old European/East Asian neighborhood (Leica M, 35mm f/2, CineStill 800T film stock with natural warm tungsten halation). Exact wet cobblestone puddle edge cuts horizontally across vertical center y=50%. Upper 50%: dark rain-dampened brick apartment facade in cool slate-blue midnight drizzle with ONE single warm golden tungsten-lit window glowing peacefully on the ground floor, visible book-lined silhouette inside. Lower 50%: dark wet cobblestone street puddle mirroring that solitary warm golden window light stretching softly downward with tiny natural raindrop ripples and coarse wet stone grain. AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Gentle midnight raindrops landing softly on the wet street puddle below exact y=50%, sending delicate ripples through the warm golden window reflection while steady drizzle falls past the quiet dark facade above. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

#### S16 · 岁月 · 雾湖孤舟与水下深渊沉船遗迹
- **剪辑时间**：`10.432s – 11.084s`（时长 `0.652s`，视频生成 `2s`）｜**屏幕文案**：`背后都藏着沉默的深根`
- **Image Prompt（生图提示词）**：
```text
Authentic documentary underwater dome-port split-shot photograph of a misty northern lake at cold grey dawn (Nauticam 8-inch dome, 16mm wide lens, restrained Nordic cinema film grade). Slightly rippling translucent dark waterline bisects exact vertical center y=50%. Upper 50%: a small weathered wooden rowboat floating silently in thick pale silver lake fog with faint distant pine shore barely visible. Lower 50%: murky cold dark emerald-slate freshwater with fine suspended lake sediment and realistic underwater visibility attenuation revealing the weathered, algae-draped timber ribs and broken mast of an authentic sunken historic wooden schooner resting deep in the gloom below. AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Pale cold lake mist drifting slowly around the small floating wooden rowboat above exact y=50% while suspended underwater particles drift quietly across the dark weathered sunken timber wreck below. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

#### S17 · 秩序 · 沙漠金字塔与地下隐秘石室剖面
- **剪辑时间**：`11.084s – 11.736s`（时长 `0.652s`，视频生成 `2s`）｜**屏幕文案**：`背后都藏着沉默的深根`
- **Image Prompt（生图提示词）**：
```text
Authentic architectural archaeological cross-section photograph in warm documentary film look (Hasselblad 35mm lens, Kodak Vision3 250D cinema color grade, soft desert dust haze) strictly divided along exact flat desert sand horizon y=50%. Upper 50%: a weathered sunlit ancient limestone pyramid standing solitary on wind-rippled Sahara dunes under a muted pale dusty-blue late-afternoon sky. Lower 50%: realistic cutaway into raw compressed desert bedrock and ochre limestone revealing authentic carved ancient stone corridors, stepped vaults, and sunken chambers dimly illuminated by narrow natural dusty daylight shafts and subtle cool stone shadow contrast (ZERO sci-fi blue neon, 100% tactile stone). AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Fine windblown Sahara sand grains skimming lightly across the sunlit dunes above exact y=50% while subtle dust motes float slowly inside the dusty sunbeams of the ancient subterranean stone chambers below. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

#### S18 · 滚烫 · 冰封火山雪峰与地下炽热岩浆
- **剪辑时间**：`11.736s – 12.388s`（时长 `0.652s`，视频生成 `2s`）｜**屏幕文案**：`背后都藏着沉默的深根`
- **Image Prompt（生图提示词）**：
```text
Authentic National Geographic geological cross-section photograph (35mm lens, restrained theatrical Kodak Vision3 500T film grade with realistic dynamic range) strictly bisected along exact horizontal ground line y=50%. Upper 50%: a stark snow-covered Icelandic volcanic cone rising into cold pale slate-blue twilight mist with windblown snow ridges. Lower 50%: raw fractured black basalt bedrock cross-section split by natural jagged geological fissures oozing authentic thick incandescent orange-red molten lava with dark cooling crust, genuine heat haze, and restrained photographic highlight roll-off (NOT glossy CGI flame). AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Wispy windblown snow spindrift drifting off the frozen white peak above exact y=50% while thick real incandescent molten lava pulses slowly inside dark cooling basalt rock fissures below. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

#### S19 · 算力 · 静谧暗镜湖面与水下光缆算力脉络
- **剪辑时间**：`12.388s – 13.040s`（时长 `0.652s`，视频生成 `2s`）｜**屏幕文案**：`背后都藏着沉默的深根`
- **Image Prompt（生图提示词）**：
```text
Authentic high-craft cinema split-level photograph shot on ARRI Alexa 35 with anamorphic 35mm lens and restrained Roger Deakins / Blade Runner 2049 practical-lighting film grade, strictly divided along exact horizontal dark water surface y=50%. Upper 50%: an austere, ultra-calm misty dark fjord lake at deep blue-hour dusk with soft cool silver-indigo fog over distant low hills. Lower 50%: dark murky underwater depth revealing real physical submerged subsea fiber-optic cable conduits and dark industrial glass-optic server filaments carrying delicate, restrained cool pale-cyan and warm-white optical pulses through real underwater haze and micro-bubbles (tactile real-world infrastructure photography, NOT generic CGI wireframe). AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Calm dark blue-hour water surface trembling subtly along exact y=50% above while delicate real optical light pulses glide smoothly along the submerged subsea fiber-optic conduits in the dark water haze below. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

### 第四幕 · 升维宇宙与自我凝视（微观 → 宇宙 → 虹膜）

#### S20 · 微观 · 荧光细胞脂质双分子层水平界面
- **剪辑时间**：`13.040s – 13.692s`（时长 `0.652s`，视频生成 `2s`）｜**屏幕文案**：`你所见的光亮，只是世界的一半`
- **Image Prompt（生图提示词）**：
```text
Authentic high-magnification scientific darkfield and confocal optical microscopy photograph captured through real Zeiss microscope optics with shallow optical depth of field and subtle organic specimen grain, strictly bisected horizontally at exact vertical center y=50% by a translucent organic biological cell membrane boundary. Upper 50%: quiet pale cool-slate extracellular medium with sparse out-of-focus suspended micro-droplets. Lower 50%: living cellular interior stained in restrained natural scientific amber, muted teal, and soft ivory fluorescence showing delicate translucent vesicles, cytoskeletal strands, and organic depth of focus (real lab microscopy look, NOT plastic 3D CGI illustration). AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Delicate real-microscope organic drift: the translucent biological membrane boundary breathes softly along exact y=50% while tiny out-of-focus vesicles and micro-particles drift fluidly in the lower cell. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

#### S21 · 光谱 · 光学棱镜水平白光切开明暗双界
- **剪辑时间**：`13.692s – 14.344s`（时长 `0.652s`，视频生成 `2s`）｜**屏幕文案**：`你所见的光亮，只是世界的一半`
- **Image Prompt（生图提示词）**：
```text
Authentic darkroom optical-bench studio macro photograph shot on Hasselblad 120mm macro lens on Kodak Vision3 500T film stock with natural optical halation. A single crisp razor-straight horizontal slit beam of warm-white sunlight cuts dead-level across exact vertical center y=50% through fine suspended dust in dark air above a matte dark optical surface. Upper 50%: quiet luminous monochrome silver-grey haze catching soft light above the beam. Lower 50%: deep charcoal darkroom shadow softly illuminated by authentic subtle prismatic optical dispersion bands of muted indigo, warm emerald, and dusty amber refracted through real heavy optical glass (pure physical optics, NO fake CGI glitter). AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Fine real dust motes drifting slowly through the dead-level horizontal white light beam at y=50%, catching soft monochrome light above and delicate real refracted spectral light below. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

#### S22 · 潮汐 · 海平面超级血月水平对半切分
- **剪辑时间**：`14.344s – 14.996s`（时长 `0.652s`，视频生成 `2s`）｜**屏幕文案**：`你所见的光亮，只是世界的一半`
- **Image Prompt（生图提示词）**：
```text
Authentic 600mm super-telephoto astronomical documentary photograph of a deep burnt-copper harvest blood moon rising directly on a razor-straight midnight ocean horizon at exact y=50%, shot on real full-frame sensor with subtle atmospheric heat shimmer and Kodak 500T film grain. Upper 50%: genuine cratered upper semicircle of the warm rust-orange moon emerging behind thin natural marine horizon haze against a dark navy-slate night sky. Lower 50%: dark rolling Atlantic ocean surface reflecting broken shimmering horizontal ribbons of muted copper moonlight across the waves below y=50%. AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Natural telephoto ocean swells rolling slowly beneath the exact y=50% horizon, breaking the muted copper moonlight into liquid horizontal shimmer bands below while the cratered moon hangs steady above. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

#### S23 · 昼夜 · 轨道视角地球白昼与黑夜水平切分
- **剪辑时间**：`14.996s – 15.648s`（时长 `0.652s`，视频生成 `2s`）｜**屏幕文案**：`你所见的光亮，只是世界的一半`
- **Image Prompt（生图提示词）**：
```text
Authentic NASA International Space Station Cupola photograph (shot on real Nikon Z9 50mm lens from low Earth orbit, true space photography dynamic range and fine sensor grain) aligned so Earth's soft day-night terminator line runs strictly horizontally across exact vertical center y=50%. Upper 50%: real sunlit daylight hemisphere of swirling white marine stratocumulus clouds, muted turquoise coastal shelves, and pale atmospheric haze. Lower 50%: velvety dark night-side continents veined with delicate realistic warm amber-gold human city light clusters and faint coastal outlines. AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Smooth serene orbital drift from space along the dead-level y=50% day-night terminator, sunlit cloud decks gliding gently above while authentic warm-amber nocturnal city networks shimmer softly below. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

#### S24 · 星环 · 土星侧面刀锋冰环绝对水平横贯
- **剪辑时间**：`15.648s – 16.300s`（时长 `0.652s`，视频生成 `2s`）｜**屏幕文案**：`另一半，在静默的深处`
- **Image Prompt（生图提示词）**：
```text
Authentic NASA Cassini narrow-angle spacecraft photograph of Saturn viewed strictly edge-on, subtly toned with restrained cinematic film grain and soft warm ivory-cream planetary bands. Saturn's razor-thin luminous icy ring plane slices dead-horizontal across exact vertical center y=50% like a delicate silver needle of reflected sunlight, casting crisp dark hairline ring shadows symmetrically across the pale ochre-ivory cloud bands of the planet's upper and lower hemispheres against pitch-black deep space. AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Ultra-slow serene deep-space orbital drift keeping Saturn's razor-thin icy ring line pinned strictly at exact y=50%, delicate sunlight glinting subtly along the edge-on ring plane in silent black space. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

#### S25 · 望乡 · 宇航员金色面罩绝对水平线倒影
- **剪辑时间**：`16.300s – 16.952s`（时长 `0.652s`，视频生成 `2s`）｜**屏幕文案**：`另一半，在静默的深处`
- **Image Prompt（生图提示词）**：
```text
Authentic close-up documentary spacewalk portrait filling the 16:9 frame with an astronaut's curved gold-coated polycarbonate EVA helmet visor (real NASA Hasselblad 70mm film texture, faint genuine micro-scratches, subtle warm metallic tint and natural sun flare). A crisp straight planetary horizon reflection bisects the visor strictly horizontally at exact vertical center y=50%: upper 50% reflects pitch-black star-dusted deep space, lower 50% reflects Earth's glowing pale-sapphire atmospheric limb and soft sunlit white cloud bands below. AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Micro slow push-in toward the astronaut's real gold-tinted helmet visor as crisp deep space holds steady above exact y=50% and sunlit Earth clouds drift softly across the curved lower visor reflection. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

#### S26 · 空间 · 极简美术馆长廊与抛光黑大理石倒影
- **剪辑时间**：`16.952s – 17.604s`（时长 `0.652s`，视频生成 `2s`）｜**屏幕文案**：`另一半，在静默的深处`
- **Image Prompt（生图提示词）**：
```text
Authentic architectural fine-art photograph of a minimalist Tadao Ando / modern concrete museum colonnade in quiet afternoon light, shot on Hasselblad tilt-shift 24mm lens on Kodak Portra 400 film with subtle warm-cool shadow separation. Exact straight floor-reflection seam locked strictly at y=50%. Upper 50%: raw board-formed pale architectural concrete pillars with tie-rod holes and crisp diagonal afternoon sunbeams falling through minimalist skylight ribs. Lower 50%: calm shallow indoor reflecting pool / honed black basalt stone floor faithfully mirroring the concrete ribs and warm afternoon light with faint realistic surface micro-imperfections. AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Smooth symmetrical forward dolly glide along the center axis of the minimalist concrete museum gallery, real afternoon light geometry advancing identically above and below the locked y=50% floor seam. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

#### S27 · 凝视 · 人类虹膜水平分界：澄空与星海
- **剪辑时间**：`17.604s – 18.256s`（时长 `0.652s`，视频生成 `2s`）｜**屏幕文案**：`另一半，在静默的深处`
- **Image Prompt（生图提示词）**：
```text
Authentic theatrical 100mm macro cinema close-up of a real human eye filling the frame (ARRI Alexa 35, real fine skin pores, natural unretouched eyelashes, moist glossy tear meniscus, soft 35mm film grain). A crisp horizontal outdoor horizon reflection bisects the dark pupil and iris strictly at exact vertical center y=50%: upper 50% of the wet cornea cleanly reflects a bright pale overcast-blue sky and soft horizon cloud deck, while lower 50% reveals the deep, intricate real anatomical fibers of a dark hazel-amber and slate-blue human iris shimmering organically in shadow (100% real biological eye macro, NO photoshopped CGI galaxy inside the iris). AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Subtle living macro eye motion: tiny organic micro-dilation of the pupil and delicate light shimmer along the moist cornea while the crisp horizontal sky reflection stays locked strictly at exact y=50%. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

### 第五幕 · 光影由明归寂冲刺（极白 → 极夜八分音符快切）

#### S28 · 归寂 1 · 纯白盐碱地孤树绝对镜像
- **剪辑时间**：`18.256s – 18.582s`（时长 `0.326s`，视频生成 `2s`）
- **Image Prompt（生图提示词）**：
```text
Authentic minimalist high-key fine-art winter photograph (Michael Kenna / Hiroshi Sugimoto film aesthetic, medium format monochrome-leaning pale silver-white film stock) of a solitary bare dark windswept tree standing on a vast calm flooded white salt flat in thick white fog. Upper 50%: luminous pale milky-white mist and delicate dark bare branches. Lower 50%: exact soft inverted reflection of the branches in calm pale-white mirror water with subtle distant mist seam locked dead-level at exact y=50%. AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Whisper-quiet pale winter fog drifting gently across the stark white flooded salt flat and bare tree silhouette, exact horizontal mirror seam pinned dead-level at y=50%. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

#### S29 · 归寂 2 · 水墨山水孤舟淡墨水镜
- **剪辑时间**：`18.582s – 18.908s`（时长 `0.326s`，视频生成 `2s`）
- **Image Prompt（生图提示词）**：
```text
Authentic fine-art Chinese landscape film photograph of misty Li River Guilin karst peaks at quiet overcast dawn, shot on medium-format film with restrained silver-jade monochrome-leaning color grade. Upper 50%: layered real foggy limestone karst hills receding into soft pearl-grey mist with a tiny solitary wooden bamboo skiff resting directly on the calm river horizon at exact y=50%. Lower 50%: still pearl-silver river surface reflecting the hazy mountain silhouettes and tiny skiff like natural ink-wash photography. AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Tiny dark wooden skiff drifting almost imperceptibly along the dead-level y=50% misty river line while soft real dawn fog drifts slowly past the mirrored karst mountains. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

#### S30 · 归寂 3 · 海龟破水呼吸与水下丁达尔剖面
- **剪辑时间**：`18.908s – 19.234s`（时长 `0.326s`，视频生成 `2s`）
- **Image Prompt（生图提示词）**：
```text
Authentic National Geographic underwater dome-port split-shot photograph of a wild green sea turtle surfacing in calm clear sunlit tropical ocean (16mm rectilinear dome, natural Kodak Vision3 250D film grade). Slightly rippling translucent ocean surface meniscus cuts horizontally across exact y=50%. Upper 50%: the turtle's glistening wet patterned head breaking the calm surface to breathe under soft blue-grey marine sky. Lower 50%: natural clear deep-teal ocean water with real dappled sunlight shafts falling across the turtle's outstretched mottled flippers and faint suspended seawater particles. AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Wild green sea turtle lifting its head gently above the exact y=50% ocean meniscus while natural dappled underwater sunbeams sweep across its gliding flippers below. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

#### S31 · 归寂 4 · 深红丹霞峡谷溪流对称镜面
- **剪辑时间**：`19.234s – 19.560s`（时长 `0.326s`，视频生成 `2s`）
- **Image Prompt（生图提示词）**：
```text
Authentic documentary landscape photograph inside a dramatic red sandstone canyon in Utah/Danxia at late afternoon, shot on Hasselblad 35mm lens with warm Kodak Portra 400 film color grade. Upper 50%: towering weathered striated rust-terracotta and ochre sandstone cliff walls framing a strip of deep muted cobalt sky. Lower 50%: a calm glassy shallow canyon river pool mirroring the warm red sandstone walls symmetrically upside-down with subtle wet shoreline pebbles, exact horizontal waterline at y=50%. AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Slow serene forward glide down the red sandstone canyon while calm glassy river water mirrors the striated terracotta cliffs symmetrically across the locked y=50% waterline. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

#### S32 · 归寂 5 · 沙漠黑曜石水镜红日水平切分
- **剪辑时间**：`19.560s – 19.886s`（时长 `0.326s`，视频生成 `2s`）
- **Image Prompt（生图提示词）**：
```text
Authentic 400mm telephoto fine-art landscape photograph of a deep muted crimson-orange setting sun bisected dead-center on a vast flooded desert salt-mirror horizon at exact y=50%, shot on 35mm film with subtle dusty twilight haze and rich dark cinema shadows. Upper 50%: soft hazy burnt-crimson upper solar disc glowing in deep dusky burgundy-indigo desert twilight sky. Lower 50%: dark calm shallow water over wet dark salt flat mirroring the lower glowing semicircle cleanly with faint natural ripple shimmer. AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Subtle atmospheric desert twilight shimmer breathing gently around the setting red sun pinned dead-center on the exact y=50% dark mirror horizon. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

#### S33 · 归寂 6 · 火山熔岩入海水平蒸汽线剖面
- **剪辑时间**：`19.886s – 20.212s`（时长 `0.326s`，视频生成 `2s`）
- **Image Prompt（生图提示词）**：
```text
Authentic National Geographic extreme over-under split-shot photograph of real Hawaiian Kilauea basalt lava entering the dark Pacific Ocean at dusk (16mm rectilinear dome port, raw documentary Kodak 500T film grain and restrained exposure). Turbulent dark ocean surface cuts strictly horizontally at exact y=50%. Upper 50%: dark black lava rock shelf with genuine glowing molten orange-red lava rivulets meeting dense billowing twilight steam plumes. Lower 50%: murky dark slate-teal underwater zone showing incandescent red-orange cooling pillow lava crusted in black basalt with real rising trails of white boiling steam bubbles. AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Dense real steam plumes billowing above exact y=50% while glowing molten lava cools inside dark underwater ocean water with rising streams of bright real bubbles below. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

#### S34 · 归寂 7 · 暗夜紫电劈裂天穹与湖面镜像
- **剪辑时间**：`20.212s – 20.538s`（时长 `0.326s`，视频生成 `2s`）
- **Image Prompt（生图提示词）**：
```text
Authentic real-world storm-chaser night photograph of a crisp natural white-violet cloud-to-ground lightning bolt striking down to a distant dark mountain lake horizon, shot on 35mm full-frame camera with natural dark-storm exposure and fine night film grain. Upper 50%: brooding dark charcoal-indigo supercell storm clouds illuminated from within by a single jagged incandescent silver-violet lightning bolt descending vertically to exact y=50%. Lower 50%: calm ink-black mountain lake surface mirroring the bright lightning streak vertically downward with subtle wind-ruffled water sheen. AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Crisp natural silver-violet lightning flash pulsing dramatically down to the exact y=50% dark lake horizon and flaring identically in the black water reflection below. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

#### S35 · 归寂 8 · 极夜黑曜石镜湖一线冷银微光
- **剪辑时间**：`20.538s – 20.864s`（时长 `0.326s`，视频生成 `2s`）
- **Image Prompt（生图提示词）**：
```text
Authentic minimalist fine-art twilight seascape photograph (Hiroshi Sugimoto Seascape aesthetic on medium-format film with subtle cool slate-indigo cinema grade): pitch-dark velvet polar dusk sky in the upper 50% and ink-black calm glassy arctic sea in the lower 50%, divided solely by a delicate, natural narrow band of cool pale-silver twilight glow hugging the dead-level horizon at exact y=50%, profound quiet stillness and fine organic film grain. AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Deep meditative stillness with the faint natural silver twilight horizon breathing softly along exact y=50% between velvet dark night sky and calm ink-black arctic sea. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

### 终章 · 击碎虚像（石子落湖揉碎下半幅倒影）

#### S36 · 终章 · 小石子轻落镜湖揉碎下半幅世界
- **剪辑时间**：`20.864s – 25.364s`（时长 `4.500s`，视频生成 `6s`）｜**屏幕文案**：`望向深处`
- **Image Prompt（生图提示词）**：
```text
Poetic theatrical 35mm cinema still of a tranquil obsidian alpine mirror lake at late blue-hour dusk (ARRI Alexa 35, 35mm anamorphic prime, Kodak Vision3 500T film grade with delicate atmospheric mist and generous clean dark negative space above and below for editorial typography). Exact dead-level shoreline bisects vertical center y=50%: upper 50% shows crisp dark snow-dusted mountain ridges silhouetted against a serene deep midnight-indigo twilight sky with sparse faint natural stars; lower 50% shows their glass-still dark reflection in calm black alpine water, with ONE small wet smooth dark river pebble captured mid-fall just inches above the exact center of the mirror surface ready to break the stillness. AUTHENTIC REAL-CAMERA PHOTOGRAPHY WITH SUBTLE THEATRICAL FILM GRADE — NOT CGI, NOT 3D render, NOT digital art, NOT HDR wallpaper. Captured on real physical optics (ARRI Alexa 35 / Hasselblad medium format / Leica 35mm on Kodak Vision3 250D/500T or CineStill 800T film stock with a delicate 1/8 Black Pro-Mist optical diffusion filter): natural restrained exposure, poetic harmonic filmic color toning with rich shadow depth and luminous soft highlight roll-off, subtle organic film grain, real atmospheric haze and imperfect physical micro-textures. NO artificial neon glow, NO fantasy sparkles, NO oversaturated HDR colors, NO glossy plastic CGI surfaces. COMPOSITION LOCK: Dead-level horizontal dividing/mirror/waterline strictly at EXACT vertical center y=540px (50% of 1920x1080 16:9 frame), zero Dutch tilt, zero text, zero border, zero watermark.
```
- **Video Prompt（图生视频提示词）**：
```text
Poetic theatrical 24fps slow-motion finale: for the first beat the dark alpine mirror lake is completely glass-still along exact y=50%, then the single small smooth wet black pebble drops cleanly into the exact center of the mirror water, raising a crisp natural jewel-like water droplet crown and expanding delicate silver concentric ripples that gradually fracture and dissolve ONLY the reflected mountain and twilight sky in the lower half into shimmering organic liquid waves while the real dark mountains and starry blue-hour sky in the upper half remain untouched and completely still. Zero camera tilt, horizon strictly locked at y=50%. Keep the horizontal dividing/mirror/waterline STRICTLY locked at exact vertical midpoint y=50% with zero camera tilt or vertical drift. Preserve the exact real-camera 35mm film grain, muted cinematic film color grade, and natural lens physics of the first frame with subtle, physically authentic motion in both upper and lower halves. Real 24fps theatrical live-action cinematography, no CGI morphing, no neon artifacts, no text, no flicker.
```

---

希望这份教程和 36 镜提示词能帮你做出属于自己的「50/50 镜面世界」！欢迎替换成你身边的城市、四季、山海或微观世界，做出你的版本。

**关注「Asa的AI Lab」，一起用 AI 完成更多创意。**
