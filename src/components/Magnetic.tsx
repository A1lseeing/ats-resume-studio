import React, { useRef, useState } from 'react';

interface MagneticButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  strength?: number;
  children: React.ReactNode;
}

/** Magnetic pointer-pull button wrapper with smooth spring reset */
export const MagneticButton: React.FC<MagneticButtonProps> = ({
  strength = 0.26,
  className = '',
  style,
  children,
  onPointerMove,
  onPointerLeave,
  ...rest
}) => {
  const ref = useRef<HTMLButtonElement | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerMove?.(e);
    if (rest.disabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    setOffset({ x: dx, y: dy });
  };

  const handleLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerLeave?.(e);
    setOffset({ x: 0, y: 0 });
  };

  return (
    <button
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`magnetic-pull ${className}`}
      style={{
        ...style,
        transform: `translate3d(${offset.x.toFixed(1)}px, ${offset.y.toFixed(1)}px, 0)`,
      }}
      {...rest}
    >
      {children}
    </button>
  );
};

interface MagneticGlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  tiltStrength?: number;
  glowColor?: string;
  children: React.ReactNode;
}

/** Translucent glass container with subtle magnetic 3D tilt + pointer radial spotlight */
export const MagneticGlassCard: React.FC<MagneticGlassCardProps> = ({
  tiltStrength = 4,
  glowColor = 'rgba(15, 118, 110, 0.14)',
  className = '',
  style,
  children,
  onPointerMove,
  onPointerLeave,
  ...rest
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [state, setState] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, hovering: false });

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(e);
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const ry = (px - 0.5) * tiltStrength * 2;
    const rx = (0.5 - py) * tiltStrength * 2;
    setState({ rx, ry, gx: px * 100, gy: py * 100, hovering: true });
  };

  const handleLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerLeave?.(e);
    setState((s) => ({ ...s, rx: 0, ry: 0, hovering: false }));
  };

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`studio-card magnetic-pull relative overflow-hidden ${className}`}
      style={{
        ...style,
        transform: `perspective(1100px) rotateX(${state.rx.toFixed(2)}deg) rotateY(${state.ry.toFixed(2)}deg)`,
      }}
      {...rest}
    >
      {/* Transparent radial magnetic spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: state.hovering ? 1 : 0,
          background: `radial-gradient(360px circle at ${state.gx}% ${state.gy}%, ${glowColor}, transparent 70%)`,
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
};
