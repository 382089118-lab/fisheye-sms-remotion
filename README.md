# Fisheye SMS · Remotion 复刻

用 Remotion 复刻的一段动效：手机短信界面 + **鱼眼畸变（凹/凸两种）** + **内容驱动的运镜（推近/平移/聚焦）** + 暗角 + 摩尔纹 + 关键词「浙大」高亮 + 镜头呼吸。

原片是一段约 2 秒、1080×1102、30fps 的动效片段。本工程是**独立重写的 Remotion 组件**，不是原工程源码；通过 SVG `feDisplacementMap` 位移贴图实现鱼眼畸变，运镜和界面均为组件化实现。

## 画面对照

| 元素 | 实现 |
|---|---|
| 短信界面 | React/CSS 画的号码、头像、信号、气泡、文案 |
| 鱼眼畸变 | `public/disp-concave.png`（凹/桶形）/ `disp-convex.png`（凸/枕形）+ SVG `feDisplacementMap` |
| **内容驱动运镜** | `CONFIG.cues` 预设口播锚点，逐段推近/平移/聚焦， cubic 缓动插值 |
| 暗角 | 径向渐变 `radial-gradient` 叠层 |
| 摩尔纹 | 细密 `repeating-linear-gradient` 低透明度叠层 |
| 「浙大」高亮 | 由当前 cue 的 `hi` 强度驱动黄色底淡入淡出 |
| 呼吸 | 畸变 scale 周期起伏（±4），像真实镜头 |

## 运镜怎么跟内容走

`src/FisheyeSMS.tsx` 顶部的 `CONFIG.cues` 就是预设的口播脚本。每段 cue 指明「这一秒讲到什么、镜头该怎么动」：

```ts
cues: [
  {t: 0.00, zoom: 1.00, x: 0,   y: 0,    hi: 0,   cap: '先看清整条短信'},
  {t: 0.35, zoom: 1.16, x: 18,  y: -28,  hi: 0,   cap: '发件号码：10688037970779'},
  {t: 0.75, zoom: 1.30, x: 44,  y: -138, hi: 0,   cap: '正文在讲入校通行'},
  {t: 1.05, zoom: 1.48, x: 150, y: -322, hi: 1,   cap: '重点：浙大通行码'},  // 推近+聚焦高亮
  {t: 1.55, zoom: 1.48, x: 150, y: -322, hi: 1,   cap: '记住"浙大"两个字'},
  {t: 1.95, zoom: 1.18, x: 58,  y: -110, hi: 0.6, cap: '结尾收拢'},
]
```

- `t` 秒数锚点；`zoom` 放大倍数；`x/y` 平移像素（把焦点带向画面中央）。
- `hi` 关键词高亮强度（0–1）；`cap` 是底部「当前讲到哪」的小字。
- 换内容只改 `CONFIG.cues`，运镜引擎不用动。把 `showCaption: false` 可关掉小字。

## 凹 / 凸两种鱼眼

两个独立 Composition，渲染时点名即可：

| Composition | 效果 | 位移贴图 |
|---|---|---|
| `FisheyeSMS` | 凹（桶形，边缘向外鼓） | `public/disp-concave.png` (k=0.30) |
| `FisheyeSMSConvex` | 凸（枕形，边缘向内收） | `public/disp-convex.png` (k=-0.22) |

也可在 `CONFIG.fisheye` 改默认值，或给组件传 `fisheye="convex"`。

## 运行 / 渲染

需要 Node.js 18+。

```bash
npm install
npm start                      # 打开 Remotion Studio 预览（两个 composition）
npm run render:concave         # 渲染凹版 → out/fisheye-concave.mp4
npm run render:convex          # 渲染凸版 → out/fisheye-convex.mp4
npm run still                  # 渲染单帧 → out/frame.png
```

也可直接指定：

```bash
npx remotion render src/index.ts FisheyeSMS out/fisheye-concave.mp4
npx remotion render src/index.ts FisheyeSMSConvex out/fisheye-convex.mp4
```

## 目录

- `src/index.ts` —— 注册入口
- `src/Root.tsx` —— 注册凹/凸两个 Composition（1080×1102 / 30fps / 61 帧）
- `src/FisheyeSMS.tsx` —— 主组件（内容锚点 + 运镜引擎 + 界面 + 鱼眼滤镜 + 叠层）
- `public/disp-concave.png` / `disp-convex.png` —— 两种鱼眼位移贴图（R=x 位移，G=y 位移）
- `remotion.config.ts` / `tsconfig.json` —— 构建配置

## 重建位移贴图

```python
import numpy as np
from PIL import Image
W,H=1080,1102; MAX=200.0
y,x=np.mgrid[0:H,0:W].astype(np.float32)
cx,cy=W/2,H/2
nx=(x-cx)/(W/2); ny=(y-cy)/(H/2)
def make(k,name):
    f=1.0+k*(nx*nx+ny*ny)
    dx=(x-cx)/f-(x-cx); dy=(y-cy)/f-(y-cy)
    R=np.clip(128+dx/MAX*127,0,255).astype(np.uint8)
    G=np.clip(128+dy/MAX*127,0,255).astype(np.uint8)
    Image.fromarray(np.dstack([R,G,np.full((H,W),128,np.uint8)])).save(name)
make(0.30,'public/disp-concave.png')   # 凹
make(-0.22,'public/disp-convex.png')   # 凸
```

## 许可

本复刻工程可自由使用。原始动效片段权利归原作者所有；本工程为学习/演示用途的独立实现。
