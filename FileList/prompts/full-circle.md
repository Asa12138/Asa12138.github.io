# 《Full Circle》制作流程与提示词

**Asa的AI Lab · AI创意 003**

片头是一只眼睛。下一秒，它变成了黑洞，再下一秒切到海里的大蓝洞。三个画面差得很远，圆的轮廓却落在差不多的位置。视线留在画面中央，就能接着看到下一个圆。这支 **22.50 秒**的短片用了 **38 个独立生成的镜头**，配上音乐、短字幕和最后两声水滴，全片无旁白。

## 1. 先做四个镜头，看看圆能不能接起来

我先试了 **人眼 → 黑洞 → 大蓝洞 → 水滴涟漪**，做成一段 8.6 秒的小样。前三镜各 1.2 秒，最后留 5 秒给水纹，先看圆心会不会跳、内部的动作是否自然、长短镜头接起来是什么感觉。人眼取的是虹膜外缘，黑洞取的是亮环，大蓝洞取的是洞口。每镜先认准哪一圈负责接到下个画面，再写主体细节。

这一套构图从一张参考图开始。建一个 **1920 × 1080** 的深色画布，在正中 **(960, 540)** 画一个直径约 **605 像素**的细白圆，占画面高度约 **56%**。我在圆心加了淡十字，周围加了几道很淡的同心辅助线。用任意能画圆的软件就能做，导出成 PNG，作为每一镜的构图参考图上传。

## 2. Gemini 出首帧，再校准圆心

在 Gemini 网页版用同一张参考图生成 16:9 静帧。下方原始模板的前三行每镜通用，把 `[SUBJECT]` 换成文末对应镜头的「首帧主体」。我会在主体段里再写一次要对齐的边缘和观看角度，比如人眼要正视镜头，海面要垂直俯拍。这样模型更容易把圆画圆。选图时先看主圆是否完整、圆心是否接近中央，以及构图辅助线有没有被画进场景。

```text
Ultra-realistic cinematic National Geographic 8K full-bleed 16:9 widescreen photograph.
Use the uploaded dark template ONLY as an invisible spatial and scale composition blueprint: place the primary circular subject as a PERFECT circle dead-center at x=50%, y=50% with its outer diameter matching the bright circle (~56% of frame height), symmetrical and razor-sharp.
COMPLETELY REMOVE and DO NOT render any dark template background, white wireframe circle, concentric guide rings, crosshair plus-sign, borders, frames, text, letters, or watermarks—every pixel must be pure photorealistic scene content with natural micro-textures and dramatic volumetric lighting.
Subject: [SUBJECT]
```

确认静帧后，用 OpenCV 把素材裁到 16:9，再等比缩放和平移，让圆心对准 **(960, 540)**。这一步的圆直径目标是 **658.8 像素**，约占画面高度 **61%**。**56% 用于生图，61% 用于后期统一构图。** 裁框需要覆盖整个画面，因此实际缩放也要看主体偏离了多少。

手动做也可以。在剪辑器或修图软件中先叠上中心十字和圆形辅助线，调整素材的缩放和位置，对齐后把辅助层关掉。像玫瑰花窗 S30，原图的窗心在 `(960, 462)`，实际校准时约放大 **1.40 倍**，再把窗心移到画面中心。烟花、漩涡这类边界不太规则的素材，也适合手动指定圆心。

## 3. 用 Grok Imagine 或 Veo 3.1 让首帧动起来

上传**校准后的静帧**作为视频第一帧，每条只写一个主要动作。虹膜可以有瞳孔轻微缩放，黑洞可以让金色气体沿环转动，花窗可以只动光影。机位锁在中央，最多沿圆心微微推近。收回视频后对比首帧、中间帧和实际要剪的结束帧。若圆心持续滑动，先换一个稳定的片段，或者用同一张首帧重新生成。

把文末对应镜头的「镜头动作」填进 `[MOTION]`。下面是本期 Grok 的完整模板。

```text
Generate a 6-second 16:9 photorealistic video directly animating this uploaded image as the exact first frame. Silent video, no text, no watermark.
[MOTION]
Keep the circular subject strictly locked at dead center (x=50%, y=50%) with NO pan, NO tilt, NO camera wobble; only subtle slow centered micro push-in and natural realistic internal physics motion. Cinematic 8K realism, no text, no artifacts.
```

用 Gemini Veo 3.1 时，把第一行换成下面这句，其余两行用同一套词。

```text
Animate this exact uploaded 16:9 image as the opening frame. Silent video, no text, no watermark.
```

这次在 Edge 里用 Grok Imagine 得到 **21 段**，在 Safari 里用 Gemini Veo 3.1 得到 **17 段**。两组源视频都是 24 fps，分别约 6 秒和 10 秒，尺寸分别是 1920 × 1088 和 1280 × 720。合成时居中填满 16:9 画面，按剪辑点取其中需要的一小段，片段自带声音统一静音。

### 可以直接复制的人眼示例 · S01

先带着圆形参考图发下面这段给 Gemini。

```text
Ultra-realistic cinematic National Geographic 8K full-bleed 16:9 widescreen photograph.
Use the uploaded dark template ONLY as an invisible spatial and scale composition blueprint: place the primary circular subject as a PERFECT circle dead-center at x=50%, y=50% with its outer diameter matching the bright circle (~56% of frame height), symmetrical and razor-sharp.
COMPLETELY REMOVE and DO NOT render any dark template background, white wireframe circle, concentric guide rings, crosshair plus-sign, borders, frames, text, letters, or watermarks—every pixel must be pure photorealistic scene content with natural micro-textures and dramatic volumetric lighting.
Subject: Extreme macro close-up of a single human eye looking straight into the lens: the outer circular boundary of the glowing amber-gold and hazel iris matches the exact 56%H centered circle dead center, with the jet-black circular pupil centered inside the inner ring, intricate radial iris fibers catching soft warm light, wet corneal highlight, framed smoothly by soft-focus ivory sclera and natural skin/eyelid corners filling the 16:9 widescreen frame.
```

再把调好圆心的人眼图传给 Grok，贴这段动效词。

```text
Generate a 6-second 16:9 photorealistic video directly animating this uploaded image as the exact first frame. Silent video, no text, no watermark.
Extreme macro human amber iris: the jet-black central pupil subtly contracts and dilates while delicate light reflections shimmer softly across the moist cornea.
Keep the circular subject strictly locked at dead center (x=50%, y=50%) with NO pan, NO tilt, NO camera wobble; only subtle slow centered micro push-in and natural realistic internal physics motion. Cinematic 8K realism, no text, no artifacts.
```

## 4. 换配乐之后，按拍点重新剪

8.6 秒小样用的是 Gemini 的 Lyria 配乐。初版全片剪到 21.5 秒时，选用的音乐段还没走到高潮，尾声又截在了乐句中间。后来我换上自己用 Suno 做的 **《A Minor Resolve》**，原曲约 **120.1 BPM、A 小调**。剪掉开头 **0.150 秒**的前导，从第一拍开始排时间线。成片按 **120 BPM** 的拍点剪，**1 拍约 0.50 秒**。画面的大切点落在 **0、4、8、12、16、18 秒**。

| 成片时间 | 镜头怎么剪 | 屏幕文字 |
|---|---|---|
| 0–4 秒 | 人眼、黑洞、蓝洞各 1 秒，年轮和气泡环各 0.50 秒 | |
| 4–8 秒 | 重拍切到台风眼，接下来每拍 1 镜，共 8 镜 | |
| 8–10 秒 | 从向日葵开始，每拍 1 镜，共 4 镜 | Everything |
| 10–12 秒 | 从海洋漩涡开始，每拍 1 镜，共 4 镜 | comes |
| 12–16 秒 | 从怀表摆轮开始，每拍 1 镜，共 8 镜 | full circle. |
| 16–18 秒 | 熔环到肥皂泡，半拍 1 镜，共 8 镜 | |
| 18–22.50 秒 | 最后一记和弦切到水滴，给涟漪留足 4.50 秒 | Full Circle / Everything comes full circle. |

初剪在高潮段回用了几条素材。后来补做星云、蒲公英、温泉、花窗等 **12 个新镜头**，换掉 14–18 秒的重复画面。16 秒收掉字幕，让 8 个圆形每半拍切一次。到 18 秒切进一个慢镜，音乐落在和弦上，画面停留在水纹上。

Remotion 将**每个切点的绝对秒数乘 30，再四舍五入成帧号**。0.25 秒在 30 fps 下是 7.5 帧，所以冲刺段用 **8 帧、7 帧交替**，正好 60 帧。用普通剪辑器时可以先标出 16 秒和 18 秒，再按这个规律填入 8 镜。

### Suno 复做提示词

下面是按成片节奏写的复做词。生成好新曲后，听一遍开头、渐强和最后一击，按实际波形标拍点。

```text
Cinematic minimalist neoclassical score for a 22.5-second visual montage. A minor, 4/4, steady 120 BPM. Start immediately with a clear rhythmic pulse and short staccato strings. Build in steps with strong accents around 4, 8, 12, and 16 seconds. Bring in a wordless airy choir around 8 seconds, growing through the 12-second accent. Increase the eighth-note energy from 16 to 18 seconds. Land a clear resolved A-minor chord at 18 seconds, then let it decay in a spacious hall. No lyrics, no spoken words, no additional hits after the final chord.
```

## 5. 最后一滴水怎么落

**18.00 秒**切入暗蓝水面，保留原曲从这一下开始的尾奏和弦，用这段声音做立体声大厅混响。混响延伸到 **22.50 秒**，水纹、标题和尾音一起淡下去。两声水滴跟着画面里的两次动作走。

- **18.04 秒**，第一圈水纹出来时加轻一点的水珠声。Water Click · Mafon2 · CC0。[Freesound 原音](https://freesound.org/people/Mafon2/sounds/371274/?page=2)
- **19.45 秒**，水面中心再次弹起水珠时，加一声更有余韵的水滴。Water Drop Dark · Ev-Dawg · CC0。[Freesound 原音](https://freesound.org/people/Ev-Dawg/sounds/337525/)

4、8、12、16、18 秒的重拍底下叠了轻微的冲击音效，通过 **125 Hz 低通滤波**只补一点低频。混音输出为 48 kHz 立体声，成片实测 **−14.6 LUFS**，真峰值 **−1.9 dBTP**。

文字是在 Remotion 里叠的，主标题用 Didot 优先的衬线字体。中段文字放上缘，白色楼梯那样的亮画面切换为深色字。水纹落版时主标题在上，斜体副标和小号署名在下，圆心留给水滴。Remotion 渲染画面，FFmpeg 合入混音，输出 **1920 × 1080、30 fps、H.264 / AAC** 的 MP4。导出后检查所有切点和末尾淡出。成片 675 帧解码成功，自动逐帧筛查检出 0 个孤立闪帧。封面用了结尾的水纹画面，排成 **1080 × 1440（3:4）**和 **1440 × 1080（4:3）**两版。

## 附录 · 38 镜原始提示词与切点

按成片播放顺序排列。每镜第一段填入 Gemini 模板的 `[SUBJECT]`，第二段填入 Grok 或 Veo 模板的 `[MOTION]`。英文沿用本期分镜记录，通用句放在上面的模板里，主体和动作留在这里。S26 是最早制作的四个镜头之一，成片用它收尾。

### 0–4 秒 · 开场

#### S01 · 0.00–1.00 秒 · 人类琥珀虹膜与深黑瞳孔

**首帧主体**

```text
Extreme macro close-up of a single human eye looking straight into the lens: the outer circular boundary of the glowing amber-gold and hazel iris matches the exact 56%H centered circle dead center, with the jet-black circular pupil centered inside the inner ring, intricate radial iris fibers catching soft warm light, wet corneal highlight, framed smoothly by soft-focus ivory sclera and natural skin/eyelid corners filling the 16:9 widescreen frame.
```

**镜头动作**

```text
Extreme macro human amber iris: the jet-black central pupil subtly contracts and dilates while delicate light reflections shimmer softly across the moist cornea.
```

#### S02 · 1.00–2.00 秒 · 星际黑洞事件视界与吸积盘

**首帧主体**

```text
Photorealistic space telescope view of a supermassive black hole viewed face-on: the blazing incandescent gold-and-white circular relativistic photon ring matches the exact 56%H centered circle dead center around the solid pitch-black spherical shadow, surrounded by softly swirling luminous golden accretion plasma fading smoothly into deep velvety starless black space toward the 16:9 edges.
```

**镜头动作**

```text
Glowing relativistic plasma and fiery golden gas swirl smoothly clockwise around the pitch-black central black hole event horizon, intense radiant shimmer.
```

#### S03 · 2.00–3.00 秒 · 大蓝洞垂直航拍

**首帧主体**

```text
Top-down vertical aerial drone photograph of the Great Blue Hole in Belize: the crisp circular outer rim of the deep abyssal cobalt-blue sinkhole matches the exact 56%H centered circle dead center, cleanly ringed by delicate white surf foam and expansive glowing turquoise coral reef flats filling the entire 16:9 frame.
```

**镜头动作**

```text
Aerial ocean water gently ripples and thin white wave foam breathes inward along the turquoise coral rim around the dark cobalt circular sinkhole.
```

#### S04 · 3.00–3.50 秒 · 古树截面同心年轮

**首帧主体**

```text
Top-down macro photograph of an ancient redwood tree trunk cross-section: hypnotic golden-brown concentric annual growth rings radiating from the exact center pith, fine organic wood grain cracks catching raking warm golden-hour sunlight.
```

**镜头动作**

```text
Warm golden sunlight slowly sweeps across the concentric tree rings, illuminating fine floating dust motes above the carved wood grain.
```

#### S05 · 3.50–4.00 秒 · 深海银色水下气泡环

**首帧主体**

```text
Underwater wildlife photograph in deep indigo ocean water: a pristine luminous silver toroidal vortex bubble ring floating dead center, tiny sparkling micro-bubbles trailing its spinning rim, faint shafts of sunlight piercing from above.
```

**镜头动作**

```text
The luminous silver underwater vortex bubble ring gently undulates and drifts smoothly toward the camera while tiny sparkling bubbles shimmer off its spinning surface.
```

### 4–8 秒 · 每拍一切

#### S06 · 4.00–4.50 秒 · 超级台风眼卫星俯拍

**首帧主体**

```text
High-resolution orbital satellite photograph looking straight down into the eye of a massive Category-5 hurricane: a crisp dark-blue ocean circular eye dead center framed by towering sunlit pure-white spiraling eyewall clouds.
```

**镜头动作**

```text
Towering white hurricane eyewall clouds rotate smoothly counterclockwise around the calm dark circular eye in fast orbital timelapse motion.
```

#### S07 · 4.50–5.00 秒 · 精密机械镜头金属光圈

**首帧主体**

```text
Macro studio photograph looking straight into a vintage precision cinema camera lens: matte black anodized steel aperture iris blades forming a crisp geometric circular opening dead center, subtle cyan and amber anti-reflective optical glass coating glints.
```

**镜头动作**

```text
Precision matte-black metal camera aperture blades smoothly iris slightly tighter and release, catching subtle cool cyan specular reflections on the glass lens.
```

#### S08 · 5.00–5.50 秒 · 极简白瓷黑咖啡涟漪

**首帧主体**

```text
Minimalist overhead studio photograph on pure soft alabaster-white matte surface: a round matte-white porcelain cup dead center filled with glossy jet-black espresso, a crisp concentric ring of silky cream-white milk expanding inside the dark coffee surface.
```

**镜头动作**

```text
Silky concentric milk ripples gently expand and swirl in slow motion inside the glossy black coffee inside the centered white porcelain cup.
```

#### S09 · 5.50–6.00 秒 · 日全食珍珠白日冕

**首帧主体**

```text
Astrophotography masterpiece of a total solar eclipse: a solid velvety jet-black lunar disc dead center surrounded by a blazing pearlescent white solar corona with delicate radiating magnetic plasma streamers and a tiny crimson prominence at the rim against pitch-black sky.
```

**镜头动作**

```text
Luminous pearlescent white solar corona rays subtly pulse and shimmer radially around the pitch-black eclipsed sun disc.
```

#### S10 · 6.00–6.50 秒 · 显微视野翠绿团藻细胞

**首帧主体**

```text
Darkfield optical microscope photograph of a translucent emerald-green Volvox colonial algae sphere dead center: glowing jade-green cellular ring filled with smaller luminous daughter spheres suspended in crisp dark teal water, delicate scientific optical glow.
```

**镜头动作**

```text
The translucent emerald-green Volvox algae sphere slowly rotates in place under the microscope while internal glowing daughter spheres gently drift.
```

#### S11 · 6.50–7.00 秒 · 俯拍活跃环形火山口熔岩湖

**首帧主体**

```text
Top-down vertical drone photograph of an active volcanic caldera crater: a glowing circular lava lake dead center veined with incandescent orange-red magma cracks inside rugged dark basaltic volcanic rim, wispy sunlit sulfur steam rising.
```

**镜头动作**

```text
Incandescent molten orange magma cracks slowly shift and bubble inside the circular dark basalt crater while wispy steam drifts upward.
```

#### S12 · 7.00–7.50 秒 · 万神殿穹顶正圆天窗仰拍

**首帧主体**

```text
Straight-up symmetrical architectural photograph of the Roman Pantheon coffered concrete dome: the bright circular open oculus dead center framing pale azure sky with a soft sunlit volumetric shaft streaming downward, concentric geometric coffers radiating outward.
```

**镜头动作**

```text
Soft wispy clouds drift gently across the bright blue sky visible through the centered Pantheon circular oculus while golden dust floats in the sunbeam.
```

#### S13 · 7.50–8.00 秒 · 黑胶唱片高速旋转俯拍

**首帧主体**

```text
Top-down macro studio photograph of a spinning glossy jet-black vinyl record filling the frame, its fine concentric micro-grooves catching sleek diagonal silver light reflections around a rich crimson-and-gold circular center label dead center.
```

**镜头动作**

```text
The black vinyl record spins steadily clockwise as sleek silver highlights shimmer along the fine concentric grooves.
```

### 8–16 秒 · 逐段出现的字幕

#### S14 · 8.00–8.50 秒 · 向日葵花盘斐波那契圆心

**首帧主体**

```text
Straight-on macro nature photograph of a blooming golden sunflower dead center: intricate dark-amber Fibonacci spiral seed disc forming the exact central circle, framed radially by vibrant sunlit yellow petals and warm bright sky glow.
```

**镜头动作**

```text
Golden sunflower petals gently quiver in a soft warm summer breeze while sunlit pollen glints across the spiral seed disc.
```

#### S15 · 8.50–9.00 秒 · 深海发光冰蓝水母顶视

**首帧主体**

```text
Top-down underwater macro photograph of a bioluminescent translucent moon jellyfish dead center against pure abyssal black water: glowing electric cyan and sapphire-blue circular bell with delicate radial luminescent veins pulsing gently.
```

**镜头动作**

```text
The glowing electric-blue circular jellyfish bell rhythmically pulses and expands gently against pure black deep-sea water.
```

#### S16 · 9.00–9.50 秒 · 沙漏俯拍金色细沙漩涡

**首帧主体**

```text
Overhead macro photograph looking straight down into a smooth conical funnel of luminous golden desert sand: silky sand grains cascading in a perfectly circular vortex into a crisp dark round aperture dead center, warm directional sunlight.
```

**镜头动作**

```text
Fine golden sand grains continuously slide and funnel smoothly inward toward the dark circular center opening.
```

#### S17 · 9.50–10.00 秒 · 北极星同心圆星轨延时

**首帧主体**

```text
Long-exposure astrophotography of dramatic circular star trails centered precisely on Polaris dead center: hundreds of crisp glowing blue, gold, and white concentric celestial arcs wheeling across a deep midnight-indigo night sky.
```

**镜头动作**

```text
Concentric luminous celestial star trails rotate smoothly clockwise around the dead-center pole star in glowing timelapse motion.
```

#### S18 · 10.00–10.50 秒 · 深绿海洋天然漩涡俯拍

**首帧主体**

```text
Vertical top-down aerial photograph of a dramatic natural ocean whirlpool: emerald-teal seawater spiraling smoothly with crisp white foam ribbons into a deep circular dark-teal vortex core dead center.
```

**镜头动作**

```text
Emerald ocean water and white foam ribbons whirl steadily counterclockwise into the deep circular center vortex.
```

#### S19 · 10.50–11.00 秒 · 极简纯白旋转楼梯垂直俯拍

**首帧主体**

```text
Minimalist straight-down architectural photograph of a sculptural pure-white spiral staircase curving symmetrically into a glowing warm circular atrium well dead center, soft diffused museum skylight and crisp architectural shadows.
```

**镜头动作**

```text
Subtle smooth centered downward descent parallax along the pure white spiral staircase toward the glowing circular center well.
```

#### S20 · 11.00–11.50 秒 · 暗夜旋转金火环（打铁花/钢丝绒）

**首帧主体**

```text
High-speed night photograph against pure pitch-black void: a blazing circular ring of molten white-gold sparks spinning dead center, showering fine incandescent golden spark trails tangentially outward while keeping the central dark circle crisp.
```

**镜头动作**

```text
Blazing molten gold sparks whip around the centered ring and spray tangentially outward in dynamic slow-motion ember streaks.
```

#### S21 · 11.50–12.00 秒 · 无人机俯拍环形迷雾森林圆湖

**首帧主体**

```text
Top-down vertical drone photograph of a perfectly circular glassy emerald-green alpine lake dead center, completely encircled by dense dark-pine forest veiled in soft glowing morning mist.
```

**镜头动作**

```text
Delicate wisps of silvery morning mist drift gently across the dark pine treetops encircling the calm circular emerald lake.
```

#### S22 · 12.00–12.50 秒 · 古董怀表精密金色摆轮齿轮

**首帧主体**

```text
Extreme macro photograph of an exposed luxury Swiss mechanical watch movement: a gleaming golden circular balance wheel dead center with ruby jewel bearing and concentric brass gears, rich warm studio rim light.
```

**镜头动作**

```text
The golden circular watch balance wheel oscillates crisply back and forth while delicate metallic gears tick smoothly in macro focus.
```

#### S23 · 12.50–13.00 秒 · 冰河中旋转的完美天然圆冰盘

**首帧主体**

```text
Top-down vertical drone photograph of a rare natural perfectly circular snow-white ice disc dead center rotating inside a dark slate-black winter river, subtle frost patterns and dark water channel rim.
```

**镜头动作**

```text
The pristine circular snow-white ice disc rotates slowly and smoothly in place inside the dark flowing winter river.
```

#### S24 · 13.00–13.50 秒 · 夜空完美正圆金色菊花烟花

**首帧主体**

```text
Crisp night photograph of a symmetrical spherical chrysanthemum firework burst dead center against pure black sky: delicate trails of champagne-gold and warm amber sparks blooming evenly outward into a luminous circular crown.
```

**镜头动作**

```text
Champagne-gold firework light trails bloom evenly outward in graceful spherical slow motion against the pitch-black night sky.
```

#### S25 · 13.50–14.00 秒 · 猫头鹰金色锐利正圆瞳孔微距

**首帧主体**

```text
Extreme macro wildlife portrait of a great horned owl's single fierce luminous golden-orange circular eye dead center, surrounded by softly detailed dark-brown feathered facial disc, sharp catchlight gleaming in the black pupil.
```

**镜头动作**

```text
The owl's intense golden circular eye stays locked dead center while subtle dark feathers around it breathe softly and the pupil sharpens.
```

#### S27 · 14.00–14.50 秒 · 深空螺旋星云上帝之眼

**首帧主体**

```text
Deep-space telescope photograph of the Helix Nebula viewed dead-on: a blazing luminous circular cosmic ring of glowing turquoise-cyan gas rimmed with fiery crimson and amber hydrogen filaments matching the exact 56%H centered circle dead center around a deep velvety indigo central eye with a pinpoint white dwarf star, surrounded by crisp dark starry deep space.
```

**镜头动作**

```text
Luminous turquoise and crimson nebula gas filaments gently shimmer and expand radially around the dead-center glowing cosmic eye while faint starlight twinkles.
```

#### S28 · 14.50–15.00 秒 · 逆光晶莹蒲公英正圆绒球微距

**首帧主体**

```text
Extreme backlit macro nature photograph against deep moody forest-twilight dark emerald bokeh: a pristine, perfectly spherical translucent silver-white dandelion seed head dead center catching rim golden sunlight, delicate radial geometric seed filaments glowing crisply like a lacework mandala.
```

**镜头动作**

```text
Delicate sunlit silver dandelion seed filaments gently tremble in a soft breeze while tiny glowing golden light motes float softly off the rim.
```

#### S29 · 15.00–15.50 秒 · 大棱镜彩虹地热温泉垂直航拍

**首帧主体**

```text
Vertical top-down aerial drone photograph of a pristine circular geothermal prismatic hot spring: a deep luminous cobalt-sapphire circular pool dead center ringed symmetrically by glowing bands of turquoise, emerald-gold, and fiery rust-orange mineral terraces, delicate wisps of sunlit white steam drifting upward.
```

**镜头动作**

```text
Silky wisps of sunlit geothermal steam drift smoothly upward across the vibrant turquoise, gold, and orange concentric mineral rings around the sapphire pool.
```

#### S30 · 15.50–16.00 秒 · 哥特大教堂彩绘玫瑰花窗正拍

**首帧主体**

```text
Symmetrical straight-on architectural photograph inside a grand dark stone cathedral: a monumental circular Gothic stained-glass rose window dead center blazing with jewel-toned cobalt blue, ruby crimson, and molten gold radial tracery patterns, volumetric shafts of dusty sunlight streaming inward against shadowy carved stone.
```

**镜头动作**

```text
Dramatic volumetric shafts of jewel-toned colored sunlight slowly shift and shimmer across the intricate circular stained-glass rose window with drifting golden dust motes.
```

### 16–18 秒 · 半拍快切

#### S31 · 16.00–16.25 秒 · 暗夜炽热熔融玻璃/红热铁环特写

**首帧主体**

```text
Extreme macro studio photograph against pitch-black blacksmith workshop shadows: a blazing incandescent molten white-orange circular ring of freshly heated liquid glass and glowing steel suspended dead center, shimmering heat waves and delicate glowing ember texture radiating intense warm light.
```

**镜头动作**

```text
Incandescent molten white-gold heat waves ripple and pulse smoothly around the blazing glowing circular ring against dark forge shadows.
```

#### S32 · 16.25–16.50 秒 · 极简枯山水纯白砂石同心圆波纹俯拍

**首帧主体**

```text
Minimalist straight-down overhead architectural photograph of a serene Japanese Zen garden: crisp geometric concentric rings meticulously raked into pristine sunlit alabaster-white fine gravel sand filling the entire 16:9 frame around a single smooth circular dark-charcoal river stone dead center, crisp raking morning shadows.
```

**镜头动作**

```text
Soft golden morning sunlight glides smoothly across the crisp raked concentric white Zen sand rings around the dark circular center stone.
```

#### S33 · 16.50–16.75 秒 · 暗场声波共振克拉尼同心沙纹微距

**首帧主体**

```text
Overhead macro scientific studio photograph against pure matte jet-black acoustic resonance plate: fine luminous silver-white quartz sand grains self-organized by sound waves into razor-sharp, hypnotic symmetrical concentric circular cymatic wave rings dead center, dramatic crisp studio rim lighting.
```

**镜头动作**

```text
Fine glowing white quartz sand grains subtly vibrate and shimmer in standing acoustic resonance waves along the razor-sharp concentric circular cymatic rings.
```

#### S34 · 16.75–17.00 秒 · 逆光晶莹血橙正圆切片微距

**首帧主体**

```text
Extreme backlit macro food-art photograph on luminous bright alabaster-white light-table background: a razor-thin translucent circular slice of ruby-crimson and golden-amber blood orange placed dead center, glowing like jewel stained glass with intricate radial citrus pulp vesicles and tiny gleaming juice droplets.
```

**镜头动作**

```text
Warm luminous backlight softly intensifies through the translucent ruby-amber circular blood orange slice as tiny glistening juice beads catch crisp highlights.
```

#### S35 · 17.00–17.25 秒 · 月球巨型正圆环形陨石坑垂直轨道俯拍

**首帧主体**

```text
High-resolution orbital spacecraft photograph looking straight down onto a razor-sharp circular lunar impact crater dead center across stark silver-gray moon regolith: crisp raised circular crater rim sculpted by dramatic raking white solar light on one side and pitch-black crisp crescent shadow inside, ultra-detailed geological micro-craters.
```

**镜头动作**

```text
Raking silver solar light slowly glides across the crisp raised circular lunar crater rim in dramatic orbital timelapse illumination.
```

#### S36 · 17.25–17.50 秒 · 高空垂直俯拍完美正圆白沙珊瑚环礁岛

**首帧主体**

```text
Vertical top-down aerial drone photograph over the South Pacific: a pristine circular white-sand coral atoll ring dead center brushed with lush emerald palm fringe, enclosing a radiant pale-turquoise crystalline shallow lagoon inside and surrounded by expansive deep sapphire ocean waves.
```

**镜头动作**

```text
Crisp white ocean surf gently rolls inward against the circular white-sand coral atoll while turquoise water inside the central lagoon shimmers softly.
```

#### S37 · 17.50–17.75 秒 · 暗室高压电弧等离子正圆光环微距

**首帧主体**

```text
High-speed macro physics photograph against pure abyssal black laboratory void: a razor-sharp luminous circular ring of crackling electric violet-cyan and pure-white plasma energy glowing dead center inside sleek dark brushed-titanium electromagnetic ring coils, intense optical brilliance.
```

**镜头动作**

```text
Crackling electric violet-blue and white plasma filaments arc and swirl rapidly along the centered circular energy ring against pitch-black darkness.
```

#### S38 · 17.75–18.00 秒 · 暗幕单枚虹彩衍射肥皂泡正圆微距

**首帧主体**

```text
Ultra-sharp macro studio photograph against velvety pitch-black background: a single pristine, perfectly spherical translucent soap bubble floating dead center, its ultra-thin curved liquid membrane swirling with hypnotic luminous iridescent rainbow interference colors—electric cyan, magenta, gold, and pearl.
```

**镜头动作**

```text
Luminous iridescent rainbow liquid interference colors swirl and flow smoothly across the glossy curved surface of the centered floating soap bubble.
```

### 18–22.50 秒 · 水纹落版

#### S26 · 18.00–22.50 秒 · 静谧暗镜水面一滴水荡开银色同心涟漪（落版长镜）

**首帧主体**

```text
Serene minimalist overhead studio photograph of a vast mirror-still midnight-blue obsidian water surface filling the entire 16:9 frame: a single luminous, razor-clean silver-white circular water ripple expands at the exact 56%H centered circle dead center around a tiny glistening crystal droplet crown at the exact center point, poetic soft skylight reflection, deep tranquil negative space for a calm ending.
```

**镜头动作**

```text
Ultra-calm slow-motion overhead view: a single crystal water droplet touches dead center of the mirror-still dark midnight-blue water, sending concentric luminous silver ripples smoothly and serenely expanding outward until the surface breathes calm again.
```
