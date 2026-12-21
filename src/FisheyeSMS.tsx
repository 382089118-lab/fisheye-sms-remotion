import React from 'react';
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  Easing,
  staticFile,
} from 'remotion';

export const W = 1080;
export const H = 1102;
export const FPS = 30;
export const DURATION = 61; // 约 2.03 秒，对齐原片 60 帧

/**
 * 预设内容脚本（口播锚点）——运镜跟着"讲的内容"走。
 * 每段 cue：t 秒 / zoom 放大 / x,y 平移(px) / hi 关键词高亮强度 / cap 画面小字
 * 想换内容只改这里，不用动下面的运镜引擎。
 */
export const CONFIG = {
  fisheye: 'concave' as 'concave' | 'convex', // 凹(桶形) / 凸(枕形)
  fisheyeScale: 165, // 畸变强度
  showCaption: true, // 是否显示底部"当前讲到哪"的小字
  cues: [
    {t: 0.00, zoom: 1.00, x: 0,   y: 0,    hi: 0,   cap: '先看清整条短信'},
    {t: 0.35, zoom: 1.16, x: 18,  y: -28,  hi: 0,   cap: '发件号码：10688037970779'},
    {t: 0.75, zoom: 1.30, x: 44,  y: -138, hi: 0,   cap: '正文在讲入校通行'},
    {t: 1.05, zoom: 1.48, x: 150, y: -322, hi: 1,   cap: '重点：浙大通行码'},
    {t: 1.55, zoom: 1.48, x: 150, y: -322, hi: 1,   cap: '记住"浙大"两个字'},
    {t: 1.95, zoom: 1.18, x: 58,  y: -110, hi: 0.6, cap: '结尾收拢'},
  ],
};

type Cue = (typeof CONFIG.cues)[number];

// 按帧求当前运镜状态（在相邻 cue 之间平滑插值）
const cameraAt = (frame: number, fps: number) => {
  const t = frame / fps;
  const cues: Cue[] = CONFIG.cues;
  if (t <= cues[0].t) return {...cues[0]};
  if (t >= cues[cues.length - 1].t) return {...cues[cues.length - 1]};
  let i = 0;
  while (i < cues.length - 1 && t > cues[i + 1].t) i++;
  const a = cues[i], b = cues[i + 1];
  const p = interpolate(t, [a.t, b.t], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });
  return {
    t,
    zoom: interpolate(p, [0, 1], [a.zoom, b.zoom]),
    x: interpolate(p, [0, 1], [a.x, b.x]),
    y: interpolate(p, [0, 1], [a.y, b.y]),
    hi: interpolate(p, [0, 1], [a.hi, b.hi]),
    cap: p < 0.5 ? a.cap : b.cap,
  };
};

const StatusBar: React.FC = () => (
  <div style={styles.statusBar}>
    <div style={styles.badge}>52</div>
    <div style={styles.avatar}>
      <svg width="70" height="70" viewBox="0 0 70 70">
        <circle cx="35" cy="26" r="14" fill="#8a8a8e" />
        <path d="M12 62 C12 46, 58 46, 58 62 Z" fill="#8a8a8e" />
      </svg>
    </div>
    <div style={styles.statusRight}>
      <span style={styles.signal}>▮▮▮▮</span>
      <span style={styles.wifi}>◕</span>
      <span style={styles.battery}>34</span>
    </div>
  </div>
);

const MessageBubble: React.FC<{highlight: number}> = ({highlight}) => (
  <div style={styles.bubble}>
    <div style={styles.number}>10688037970779 <span style={styles.chevron}>›</span></div>
    <div style={styles.subline}>信息 · 短信　前天 21:07</div>
    <div style={styles.body}>
      <span style={styles.dim}>【</span>浙江大学<span style={styles.dim}>】</span>欢迎您在 2026年09月04日~2026年09月04日访问紫金港校区。支付宝“
      <span
        style={{
          ...styles.zheda,
          background: `rgba(255, 214, 51, ${highlight})`,
          color: highlight > 0.4 ? '#1a1a1a' : '#f2f2f7',
        }}
      >
        浙大
      </span>
      <span style={styles.dim}>通</span>”小程序通行码或本人身份证进入校园。
    </div>
  </div>
);

export const FisheyeSMS: React.FC<{fisheye?: 'concave' | 'convex'}> = ({fisheye}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const cam = cameraAt(frame, fps);
  const kind = fisheye ?? CONFIG.fisheye;

  // 鱼眼镜头呼吸：让畸变有极轻微的起伏，像真实镜头
  const breath = Math.sin((frame / fps) * Math.PI * 2 * 0.8) * 4;
  const scale = CONFIG.fisheyeScale + breath;
  const disp = kind === 'concave' ? 'disp-concave.png' : 'disp-convex.png';

  // 运镜：推近 + 平移（focus 用中心点，translate 把焦点带向画面中央）
  const camTransform = `translate(${cam.x}px, ${cam.y}px) scale(${cam.zoom})`;

  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      {/* SVG 鱼眼滤镜定义（凹/凸由 CONFIG 切换位移贴图） */}
      <svg width="0" height="0" style={{position: 'absolute'}}>
        <defs>
          <filter id="fisheye" x="-30%" y="-30%" width="160%" height="160%">
            <feImage href={staticFile(disp)} result="disp" x="0" y="0" width={W} height={H} />
            <feDisplacementMap
              in="SourceGraphic"
              in2="disp"
              scale={scale}
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      {/* 被鱼眼畸变的短信界面：内容收在居中手机屏内，运镜在屏内做推近/平移 */}
      <AbsoluteFill style={{filter: 'url(#fisheye)'}}>
        <div style={styles.phoneWrap}>
          <div style={{...styles.screen, transform: camTransform}}>
            <StatusBar />
            <MessageBubble highlight={cam.hi} />
          </div>
        </div>
      </AbsoluteFill>

      {/* 暗角 vignette */}
      <AbsoluteFill style={styles.vignette} />
      {/* 摩尔纹：极细密斜纹，低透明度 */}
      <AbsoluteFill style={styles.moire} />
      {/* 底部内容锚点提示：显示当前讲到哪一段，运镜随它变化 */}
      {CONFIG.showCaption && (
        <div style={styles.caption}>{cam.cap}</div>
      )}
    </AbsoluteFill>
  );
};

const styles: Record<string, React.CSSProperties> = {
  phoneWrap: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: 880,
    height: 900,
    transform: 'translate(-50%, -50%)',
    backgroundColor: '#1c1c1e',
    borderRadius: 8,
    overflow: 'hidden',
  },
  screen: {
    position: 'absolute',
    inset: 0,
    backgroundColor: '#1c1c1e',
    padding: '30px 30px',
    boxSizing: 'border-box',
    transformOrigin: 'center center',
    fontFamily: '-apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
  },
  statusBar: {
    position: 'relative',
    height: 120,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badge: {
    background: '#0a84ff',
    color: '#fff',
    fontWeight: 800,
    fontSize: 30,
    padding: '4px 14px',
    borderRadius: 20,
    transform: 'rotate(-12deg)',
  },
  avatar: {
    position: 'absolute',
    left: '50%',
    top: -6,
    transform: 'translateX(-50%)',
    width: 84,
    height: 84,
    borderRadius: '50%',
    background: '#3a3a3c',
    overflow: 'hidden',
    display: 'flex',
    justifyContent: 'center',
  },
  statusRight: {display: 'flex', gap: 10, alignItems: 'center', color: '#d5d5da', fontSize: 26},
  signal: {letterSpacing: -3},
  wifi: {fontSize: 30},
  battery: {fontWeight: 700},
  bubble: {
    marginTop: 130,
    background: '#2c2c2e',
    borderRadius: 30,
    padding: '28px 32px 34px',
  },
  number: {color: '#e5e5ea', fontSize: 28, fontWeight: 600, letterSpacing: 1},
  chevron: {color: '#8a8a8e', fontSize: 34},
  subline: {color: '#8a8a8e', fontSize: 23, marginTop: 14, marginBottom: 26},
  body: {
    color: '#f2f2f7',
    fontSize: 36,
    lineHeight: 1.45,
    fontWeight: 500,
    letterSpacing: 0.5,
  },
  dim: {color: '#f2f2f7'},
  zheda: {padding: '0 4px', borderRadius: 6, transition: 'none'},
  vignette: {
    background:
      'radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 38%, rgba(0,0,0,0.35) 68%, rgba(0,0,0,0.92) 100%)',
    pointerEvents: 'none',
  },
  moire: {
    backgroundImage:
      'repeating-linear-gradient(0deg, rgba(255,255,255,0.025) 0px, rgba(255,255,255,0.025) 1px, transparent 1px, transparent 3px)',
    opacity: 0.5,
    pointerEvents: 'none',
  },
  caption: {
    position: 'absolute',
    left: '50%',
    bottom: 46,
    transform: 'translateX(-50%)',
    color: '#ffd633',
    fontSize: 30,
    fontWeight: 600,
    letterSpacing: 1,
    textShadow: '0 2px 12px rgba(0,0,0,.9)',
    whiteSpace: 'nowrap',
    pointerEvents: 'none',
  },
};
