import React, { useEffect, useRef } from 'react';
import { ORDYNE_VORTEX_DOTS } from '../../data/ordyneVortexDots';

export interface DotSwirlObjectProps {
  size?: number;
  color?: string;
  interactive?: boolean;
  animated?: boolean;
  density?: number;
  speed?: number;
  className?: string;
}

export const DotSwirlObject: React.FC<DotSwirlObjectProps> = ({
  size = 320,
  color = '#000000',
  interactive = true,
  animated = true,
  density = 1,
  speed = 0.42,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!interactive && !animated) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const state = ORDYNE_VORTEX_DOTS.map(([x, y, r]) => ({
      x,
      y,
      r,
      dist: Math.hypot(x, y),
      ox: 0,
      oy: 0,
      vx: 0,
      vy: 0,
    }));
    const mouse = { x: -9999, y: -9999, active: false };
    let rafId = 0;
    let time = 0;

    const onMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.active = true;
    };
    const onLeave = () => {
      mouse.active = false;
    };

    if (interactive) {
      canvas.addEventListener('mousemove', onMove);
      canvas.addEventListener('mouseleave', onLeave);
    }

    const render = () => {
      time += 0.016;
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = color;

      const cx = size / 2;
      const cy = size / 2;
      const scale = size * 0.46;
      const angle = animated ? time * speed : 0;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      const interactionRadius = size * 0.22;

      for (const d of state) {
        const rx = d.x * cosA - d.y * sinA;
        const ry = d.x * sinA + d.y * cosA;
        let px = cx + rx * scale;
        let py = cy + ry * scale;

        if (interactive) {
          if (mouse.active) {
            const dx = px + d.ox - mouse.x;
            const dy = py + d.oy - mouse.y;
            const dist = Math.hypot(dx, dy);
            if (dist < interactionRadius && dist > 0.1) {
              const strength = 1 - dist / interactionRadius;
              const nx = dx / dist;
              const ny = dy / dist;
              // Combined radial push + tangential vortex swirl impulse
              const push = strength * 8.5;
              const swirl = strength * 5.0;
              d.vx += nx * push - ny * swirl;
              d.vy += ny * push + nx * swirl;
            }
          }
          d.vx = (d.vx - d.ox * 0.16) * 0.8;
          d.vy = (d.vy - d.oy * 0.16) * 0.8;
          d.ox += d.vx;
          d.oy += d.vy;
          px += d.ox;
          py += d.oy;
        }

        // Subtle inward-outward harmonic vortex pulse along the 8 blades
        const pulse = animated ? 1 + Math.sin(time * 2.2 - d.dist * 5.2) * 0.08 : 1;
        const dotRadius = Math.max(0.45, d.r * scale * density * pulse);

        ctx.beginPath();
        ctx.arc(px, py, dotRadius, 0, Math.PI * 2);
        ctx.fill();
      }
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      canvas.removeEventListener('mousemove', onMove);
      canvas.removeEventListener('mouseleave', onLeave);
    };
  }, [size, color, interactive, animated, density, speed]);

  if (!interactive && !animated) {
    const scale = size * 0.46;
    const half = size / 2;
    return (
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className={className}
      >
        <g fill={color}>
          {ORDYNE_VORTEX_DOTS.map(([x, y, r], i) => (
            <circle
              key={i}
              cx={half + x * scale}
              cy={half + y * scale}
              r={Math.max(0.45, r * scale * density)}
            />
          ))}
        </g>
      </svg>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className={className}
    />
  );
};
