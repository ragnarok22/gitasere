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
import { colors, fonts, safe } from './theme';

export function useEnter(delay = 0) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping: 16, stiffness: 140 } });
}

/** Entrada de cartel: sube y aparece. */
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

/** Fondo de tinta plana con grano de papel y una entrada de franjas. */
export function Poster({
  background,
  accent,
  decoration,
  children,
}: {
  background: string;
  accent: string;
  decoration?: ReactNode;
  children: ReactNode;
}) {
  const frame = useCurrentFrame();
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
          justifyContent: 'center',
          gap: 48,
        }}
      >
        {children}
      </div>
      <Img
        src={staticFile('textures/grain.png')}
        style={{ position: 'absolute', width: '100%', height: '100%' }}
      />
      {[0, 1, 2, 3].map((stripe) => {
        const progress = interpolate(frame, [stripe * 1.5, 9 + stripe * 1.5], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
          easing: Easing.inOut(Easing.cubic),
        });
        return progress >= 1 ? null : (
          <div
            key={stripe}
            style={{
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: stripe * 270,
              width: 271,
              backgroundColor: stripe % 2 === 0 ? accent : colors.ink,
              transform: `translateY(${-progress * 100}%)`,
            }}
          />
        );
      })}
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
  delay = 6,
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
