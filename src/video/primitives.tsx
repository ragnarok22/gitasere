import type { CSSProperties, ReactNode } from 'react';
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { formatNumber } from '../shared/format';
import { CUES } from './scene-plan';
import { colors, fonts, safe } from './theme';

export function useEnter(delay = 0) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping: 16, stiffness: 140 } });
}

/** Poster entrance: rises and fades in. */
export function Rise({
  delay = 0,
  distance = 90,
  style,
  children,
}: {
  delay?: number;
  distance?: number;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const enter = useEnter(delay);
  return (
    <div
      style={{
        opacity: Math.min(1, enter * 1.4),
        transform: `translateY(${(1 - enter) * distance}px)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export type Transition = 'stripes' | 'sweep' | 'iris' | 'split' | 'blocks' | 'diagonal';

const wipe = (frame: number, delay = 0, length = 10) =>
  interpolate(frame, [delay, delay + length], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.inOut(Easing.cubic),
  });

/** Shapes that cover the frame when a scene starts and get out of the way. */
function Curtain({ kind, accent }: { kind: Transition; accent: string }) {
  const frame = useCurrentFrame();
  if (frame > 20) return null;
  const block = (key: string, style: CSSProperties) => (
    <div key={key} style={{ position: 'absolute', ...style }} />
  );
  switch (kind) {
    case 'stripes':
      return [0, 1, 2, 3].map((index) =>
        block(`stripe-${index}`, {
          top: 0,
          bottom: 0,
          left: index * 270,
          width: 271,
          backgroundColor: index % 2 === 0 ? accent : colors.ink,
          transform: `translateY(${-wipe(frame, index * 1.5) * 101}%)`,
        }),
      );
    case 'sweep':
      return [colors.ink, accent].map((color, index) =>
        block(`sweep-${color}`, {
          top: 0,
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: color,
          transform: `translateX(${wipe(frame, 3 - index * 3, 12) * 101}%)`,
        }),
      );
    case 'iris':
      return block('iris', {
        left: -660,
        top: -240,
        width: 2400,
        height: 2400,
        borderRadius: 1200,
        backgroundColor: accent,
        transform: `scale(${1 - wipe(frame, 0, 14)})`,
      });
    case 'split':
      return [-1, 1].map((side) =>
        block(`split-${side}`, {
          left: 0,
          right: 0,
          top: side < 0 ? 0 : 960,
          height: 961,
          backgroundColor: side < 0 ? accent : colors.ink,
          transform: `translateY(${side * wipe(frame, 0, 12) * 101}%)`,
        }),
      );
    case 'blocks':
      return Array.from({ length: 28 }, (_, index) => {
        const column = index % 4;
        const row = Math.floor(index / 4);
        return block(`block-${index}`, {
          left: column * 270,
          top: row * 275,
          width: 271,
          height: 276,
          backgroundColor: (column + row) % 2 === 0 ? accent : colors.ink,
          transform: `scale(${1 - wipe(frame, (column + row) * 0.8, 8)})`,
        });
      });
    case 'diagonal':
      return block('diagonal', {
        left: -700,
        top: -300,
        width: 2500,
        height: 2500,
        backgroundColor: accent,
        transform: `translateY(${wipe(frame, 0, 14) * 2700}px) rotate(-18deg)`,
      });
  }
}

/** Flat ink background with paper grain and a transition curtain. */
export function Poster({
  background,
  accent,
  transition = 'stripes',
  justify = 'center',
  decoration,
  children,
}: {
  background: string;
  accent: string;
  transition?: Transition;
  justify?: CSSProperties['justifyContent'];
  decoration?: ReactNode;
  children: ReactNode;
}) {
  return (
    <AbsoluteFill style={{ backgroundColor: background, overflow: 'hidden' }}>
      {decoration}
      <div
        style={{
          position: 'absolute',
          top: safe.top,
          bottom: safe.bottom,
          left: safe.side,
          right: safe.side,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: justify,
          gap: 48,
        }}
      >
        {children}
      </div>
      <Img
        src={staticFile('textures/grain.png')}
        style={{ position: 'absolute', width: '100%', height: '100%' }}
      />
      <Curtain kind={transition} accent={accent} />
    </AbsoluteFill>
  );
}

/** Poster headline with the misregistration offset of screen printing. */
export function Headline({
  children,
  size,
  color = colors.ink,
  shadow,
  style,
}: {
  children: ReactNode;
  size: number;
  color?: string;
  shadow?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      style={{
        fontFamily: fonts.slab,
        fontSize: size,
        lineHeight: 1.08,
        color,
        textShadow: shadow
          ? `${Math.ceil(size / 18)}px ${Math.ceil(size / 18)}px 0 ${shadow}`
          : 'none',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function Label({
  children,
  color = colors.ink,
  size = 58,
  style,
}: {
  children: ReactNode;
  color?: string;
  size?: number;
  style?: CSSProperties;
}) {
  return (
    <div
      style={{
        fontFamily: fonts.poster,
        fontWeight: 700,
        fontSize: size,
        lineHeight: 1.12,
        letterSpacing: 1,
        color,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function Counter({
  value,
  size,
  color,
  shadow,
  delay = CUES.count,
}: {
  value: number;
  size: number;
  color: string;
  shadow?: string;
  delay?: number;
}) {
  const frame = useCurrentFrame();
  const current = interpolate(frame, [delay, delay + 48], [0, value], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
  return (
    <div
      style={{
        fontFamily: fonts.poster,
        fontWeight: 900,
        fontSize: size,
        lineHeight: 1,
        color,
        textShadow: shadow ? `14px 14px 0 ${shadow}` : 'none',
      }}
    >
      {formatNumber(Math.round(current))}
    </div>
  );
}

/** Slowly spinning poster sunburst. */
export function Sunburst({
  color,
  x,
  y,
  size,
}: {
  color: string;
  x: number;
  y: number;
  size: number;
}) {
  const frame = useCurrentFrame();
  const rays = Array.from({ length: 18 }, (_, index) => {
    const from = (index * Math.PI) / 9;
    const to = from + Math.PI / 18;
    const point = (angle: number) => `${50 + 50 * Math.cos(angle)},${50 + 50 * Math.sin(angle)}`;
    return `M50,50 L${point(from)} L${point(to)} Z`;
  });
  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      aria-hidden="true"
      style={{
        position: 'absolute',
        left: x - size / 2,
        top: y - size / 2,
        transform: `rotate(${frame * 0.25}deg)`,
      }}
    >
      <path d={rays.join(' ')} fill={color} />
    </svg>
  );
}

export function Brand({ color }: { color: string }) {
  return (
    <div
      style={{
        position: 'absolute',
        left: safe.side,
        bottom: safe.bottom - 80,
        fontFamily: fonts.slab,
        fontSize: 34,
        color,
      }}
    >
      GitAsere
    </div>
  );
}
