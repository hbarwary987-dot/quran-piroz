import React, { useEffect, useRef, useState } from 'react';

export interface Tasbih3DHeroCardProps {
  arabicText: string;
  meaningText?: string;
  virtueText?: string;
  count: number;
  target: number;
  rounds: number;
  tapSignal: number;
  tapLabel: string;
  autoAdvance: boolean;
  isAdvancing: boolean;
  isCustom: boolean;
  onToggleAutoAdvance: () => void;
  onTap: () => void;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface DustParticle {
  x: number;
  y: number;
  z: number;
  vy: number;
  vx: number;
  size: number;
  alpha: number;
  phase: number;
}

interface SparkParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  isGold: boolean;
}

interface ShockwaveRing {
  progress: number;
  speed: number;
  isGold: boolean;
}

interface ProjectedPoint {
  sx: number;
  sy: number;
  scale: number;
  z: number;
}

interface RenderableItem {
  z: number;
  draw: () => void;
}

const BEAD_COUNT = 33;
const DUST_COUNT = 38;
const FOV = 560;

function rotate3D(p: Vec3, rx: number, ry: number, rz: number): Vec3 {
  let { x, y, z } = p;

  if (rz !== 0) {
    const cz = Math.cos(rz);
    const sz = Math.sin(rz);
    const nx = x * cz - y * sz;
    const ny = x * sz + y * cz;
    x = nx;
    y = ny;
  }

  if (rx !== 0) {
    const cx = Math.cos(rx);
    const sx = Math.sin(rx);
    const ny = y * cx - z * sx;
    const nz = y * sx + z * cx;
    y = ny;
    z = nz;
  }

  if (ry !== 0) {
    const cy = Math.cos(ry);
    const sy = Math.sin(ry);
    const nx = x * cy + z * sy;
    const nz = -x * sy + z * cy;
    x = nx;
    z = nz;
  }

  return { x, y, z };
}

function project3D(p: Vec3, cx: number, cy: number): ProjectedPoint {
  const depth = Math.max(-FOV * 0.65, p.z);
  const scale = FOV / (FOV + depth);
  return {
    sx: cx + p.x * scale,
    sy: cy + p.y * scale,
    scale,
    z: p.z,
  };
}

function createSquareVertices(radius: number, angleOffset: number, zOffset: number): Vec3[] {
  const verts: Vec3[] = [];
  for (let i = 0; i < 4; i += 1) {
    const angle = angleOffset + (i * Math.PI) / 2;
    verts.push({
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
      z: zOffset,
    });
  }
  return verts;
}

function createOctagonVertices(radius: number): Vec3[] {
  const verts: Vec3[] = [];
  for (let i = 0; i < 8; i += 1) {
    const angle = (i * Math.PI) / 4 + Math.PI / 8;
    verts.push({
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
      z: 0,
    });
  }
  return verts;
}

export const Tasbih3DHeroCard: React.FC<Tasbih3DHeroCardProps> = ({
  arabicText,
  meaningText,
  virtueText,
  count,
  target,
  rounds,
  tapSignal,
  tapLabel,
  autoAdvance,
  isAdvancing,
  isCustom,
  onToggleAutoAdvance,
  onTap,
}) => {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bounceTimeoutRef = useRef<number | null>(null);

  const [tilt, setTilt] = useState({ rx: 0, ry: 0, sheenX: 50, sheenY: 35 });
  const [isPressed, setIsPressed] = useState(false);

  const safeTarget = Math.max(1, target);
  const clampedCount = Math.min(count, safeTarget);
  const progress = Math.min(100, Math.round((clampedCount / safeTarget) * 100));
  const completedBeads =
    count >= safeTarget ? BEAD_COUNT : Math.floor((clampedCount / safeTarget) * BEAD_COUNT);

  const stateRef = useRef({
    completedBeads,
    targetRingAngle: 0,
    currentRingAngle: 0,
    tiltRx: 0,
    tiltRy: 0,
    lastTapSignal: tapSignal,
    reducedMotion: false,
  });

  const particlesRef = useRef<{
    dust: DustParticle[];
    sparks: SparkParticle[];
    shockwaves: ShockwaveRing[];
  }>({
    dust: Array.from({ length: DUST_COUNT }, (_, i) => ({
      x: (Math.sin(i * 19.37) * 0.5 + (Math.random() - 0.5) * 0.4) * 340,
      y: (Math.cos(i * 11.13) * 0.5 + (Math.random() - 0.5) * 0.4) * 340,
      z: (Math.random() - 0.5) * 260,
      vy: -(0.14 + Math.random() * 0.24),
      vx: (Math.random() - 0.5) * 0.12,
      size: 0.9 + Math.random() * 1.9,
      alpha: 0.22 + Math.random() * 0.48,
      phase: Math.random() * Math.PI * 2,
    })),
    sparks: [],
    shockwaves: [],
  });

  stateRef.current.completedBeads = completedBeads;
  stateRef.current.tiltRx = tilt.rx;
  stateRef.current.tiltRy = tilt.ry;

  useEffect(() => {
    if (tapSignal === stateRef.current.lastTapSignal) return;
    stateRef.current.lastTapSignal = tapSignal;
    stateRef.current.targetRingAngle += (Math.PI * 2) / BEAD_COUNT;

    if (stateRef.current.reducedMotion) return;

    const isCompletionTap = completedBeads >= BEAD_COUNT || count >= safeTarget;
    particlesRef.current.shockwaves.push({
      progress: 0,
      speed: isCompletionTap ? 0.028 : 0.038,
      isGold: true,
    });
    if (isCompletionTap) {
      particlesRef.current.shockwaves.push({
        progress: -0.18,
        speed: 0.024,
        isGold: false,
      });
    }

    const sparkCount = isCompletionTap ? 24 : 14;
    for (let i = 0; i < sparkCount; i += 1) {
      const theta = (i / sparkCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const phi = (Math.random() - 0.5) * 0.9;
      const speed = (isCompletionTap ? 4.4 : 3.1) + Math.random() * 2.6;
      particlesRef.current.sparks.push({
        x: Math.cos(theta) * 42,
        y: Math.sin(theta) * 42,
        z: (Math.random() - 0.5) * 20,
        vx: Math.cos(theta) * Math.cos(phi) * speed,
        vy: Math.sin(theta) * Math.cos(phi) * speed,
        vz: Math.sin(phi) * speed * 0.9,
        life: 0,
        maxLife: 24 + Math.random() * 16,
        size: (isCompletionTap ? 2.6 : 1.9) + Math.random() * 1.6,
        isGold: isCompletionTap || i % 3 !== 0,
      });
    }
  }, [tapSignal, completedBeads, count, safeTarget]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery =
      typeof window !== 'undefined' && 'matchMedia' in window
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    const updateReducedMotion = () => {
      stateRef.current.reducedMotion = Boolean(motionQuery?.matches);
    };
    updateReducedMotion();
    motionQuery?.addEventListener?.('change', updateReducedMotion);

    let width = 0;
    let height = 0;
    let dpr = 1;

    const updateSize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    updateSize();
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateSize) : null;
    resizeObserver?.observe(canvas);

    let rafId = 0;
    let startTime = performance.now();

    const drawFrame = (now: number) => {
      const elapsed = (now - startTime) * 0.001;
      const st = stateRef.current;
      const { dust, sparks, shockwaves } = particlesRef.current;

      if (width > 0 && height > 0) {
        ctx.clearRect(0, 0, width, height);

        const cx = width * 0.5;
        const cy = height * 0.58;
        const unit = Math.min(width, height) * 0.41;

        // Smooth spring interpolation for the 33-bead orbital ring
        st.currentRingAngle += (st.targetRingAngle - st.currentRingAngle) * 0.16;

        const pointerRx = (st.tiltRx * Math.PI) / 180;
        const pointerRy = (st.tiltRy * Math.PI) / 180;

        // 1. Slowly rotating 3D Islamic 8-pointed star (Rub el Hizb) in the background
        const starR = unit * 0.98;
        const starPitch = (st.reducedMotion ? 0.35 : 0.38 + Math.sin(elapsed * 0.4) * 0.08) + pointerRx * 0.6;
        const starYaw = (st.reducedMotion ? 0.25 : elapsed * 0.22) + pointerRy * 0.7;
        const starRoll = st.reducedMotion ? 0 : Math.cos(elapsed * 0.3) * 0.06;

        const sq1Front = createSquareVertices(starR, 0, -6).map((v) =>
          project3D(rotate3D(v, starPitch, starYaw, starRoll), cx, cy)
        );
        const sq1Back = createSquareVertices(starR, 0, 6).map((v) =>
          project3D(rotate3D(v, starPitch, starYaw, starRoll), cx, cy)
        );
        const sq2Front = createSquareVertices(starR, Math.PI / 4, -6).map((v) =>
          project3D(rotate3D(v, starPitch, starYaw, starRoll), cx, cy)
        );
        const sq2Back = createSquareVertices(starR, Math.PI / 4, 6).map((v) =>
          project3D(rotate3D(v, starPitch, starYaw, starRoll), cx, cy)
        );
        const innerOct = createOctagonVertices(starR * 0.54).map((v) =>
          project3D(rotate3D(v, starPitch, starYaw, starRoll), cx, cy)
        );

        const drawPolygon = (pts: ProjectedPoint[], stroke: string, lineWidth: number, fill?: string) => {
          ctx.beginPath();
          pts.forEach((p, idx) => {
            if (idx === 0) ctx.moveTo(p.sx, p.sy);
            else ctx.lineTo(p.sx, p.sy);
          });
          ctx.closePath();
          if (fill) {
            ctx.fillStyle = fill;
            ctx.fill();
          }
          ctx.strokeStyle = stroke;
          ctx.lineWidth = lineWidth;
          ctx.stroke();
        };

        // Extruded back edges of Rub el Hizb
        drawPolygon(sq1Back, 'rgba(200, 169, 81, 0.14)', 1);
        drawPolygon(sq2Back, 'rgba(200, 169, 81, 0.14)', 1);
        ctx.strokeStyle = 'rgba(239, 208, 119, 0.14)';
        ctx.lineWidth = 0.9;
        for (let i = 0; i < 4; i += 1) {
          ctx.beginPath();
          ctx.moveTo(sq1Front[i].sx, sq1Front[i].sy);
          ctx.lineTo(sq1Back[i].sx, sq1Back[i].sy);
          ctx.moveTo(sq2Front[i].sx, sq2Front[i].sy);
          ctx.lineTo(sq2Back[i].sx, sq2Back[i].sy);
          ctx.stroke();
        }
        drawPolygon(sq1Front, 'rgba(242, 210, 137, 0.28)', 1.35, 'rgba(242, 210, 137, 0.022)');
        drawPolygon(sq2Front, 'rgba(242, 210, 137, 0.28)', 1.35, 'rgba(16, 85, 62, 0.05)');
        drawPolygon(innerOct, 'rgba(242, 210, 137, 0.2)', 1);

        // 2. Subtle ambient golden radial aura behind sphere
        const aura = ctx.createRadialGradient(cx, cy, unit * 0.12, cx, cy, unit * 1.15);
        aura.addColorStop(0, 'rgba(242, 210, 137, 0.14)');
        aura.addColorStop(0.45, 'rgba(16, 85, 62, 0.11)');
        aura.addColorStop(1, 'rgba(4, 17, 14, 0)');
        ctx.fillStyle = aura;
        ctx.fillRect(0, 0, width, height);

        // 3. Expanding 3D shockwave rings on tap
        const ringTiltX = 0.56 + pointerRx * 0.65;
        const ringTiltZ = -0.1 + pointerRy * 0.55;

        for (let i = shockwaves.length - 1; i >= 0; i -= 1) {
          const sw = shockwaves[i];
          sw.progress += sw.speed;
          if (sw.progress >= 1) {
            shockwaves.splice(i, 1);
            continue;
          }
          if (sw.progress < 0) continue;

          const easeOut = 1 - Math.pow(1 - sw.progress, 3);
          const swRadius = unit * (0.48 + easeOut * 0.88);
          const swAlpha = (1 - sw.progress) * 0.68;

          ctx.beginPath();
          const segments = 48;
          for (let s = 0; s <= segments; s += 1) {
            const ang = (s / segments) * Math.PI * 2;
            const pt = project3D(
              rotate3D(
                { x: Math.cos(ang) * swRadius, y: Math.sin(ang) * swRadius, z: 0 },
                ringTiltX,
                pointerRy * 0.35,
                ringTiltZ
              ),
              cx,
              cy
            );
            if (s === 0) ctx.moveTo(pt.sx, pt.sy);
            else ctx.lineTo(pt.sx, pt.sy);
          }
          ctx.closePath();
          ctx.strokeStyle = sw.isGold
            ? `rgba(250, 224, 136, ${swAlpha.toFixed(3)})`
            : `rgba(52, 211, 153, ${swAlpha.toFixed(3)})`;
          ctx.lineWidth = 2.2 * (1 - sw.progress * 0.6);
          ctx.stroke();
        }

        // 4. Compute 33 Z-sorted Tasbeeh beads + golden cord
        const beadOrbitR = unit * 0.96;
        const beadNodes: {
          idx: number;
          proj: ProjectedPoint;
          isCompleted: boolean;
          isLead: boolean;
        }[] = [];

        for (let i = 0; i < BEAD_COUNT; i += 1) {
          const angle = (i / BEAD_COUNT) * Math.PI * 2 - Math.PI / 2 + st.currentRingAngle;
          const pos3d = rotate3D(
            { x: Math.cos(angle) * beadOrbitR, y: Math.sin(angle) * beadOrbitR, z: 0 },
            ringTiltX,
            pointerRy * 0.45,
            ringTiltZ
          );
          const proj = project3D(pos3d, cx, cy);
          const isCompleted = i < st.completedBeads;
          const isLead =
            st.completedBeads > 0
              ? i === Math.min(BEAD_COUNT - 1, st.completedBeads - 1)
              : i === 0;
          beadNodes.push({ idx: i, proj, isCompleted, isLead });
        }

        // Subtle tasbeeh silk-gold string connecting consecutive beads
        for (let i = 0; i < BEAD_COUNT; i += 1) {
          const a = beadNodes[i];
          const b = beadNodes[(i + 1) % BEAD_COUNT];
          const avgZ = (a.proj.z + b.proj.z) * 0.5;
          const cordAlpha = Math.max(0.1, Math.min(0.42, 0.28 - avgZ / 620));
          ctx.beginPath();
          ctx.moveTo(a.proj.sx, a.proj.sy);
          ctx.lineTo(b.proj.sx, b.proj.sy);
          ctx.strokeStyle =
            a.isCompleted && b.isCompleted
              ? `rgba(244, 212, 124, ${cordAlpha.toFixed(3)})`
              : `rgba(110, 185, 154, ${(cordAlpha * 0.7).toFixed(3)})`;
          ctx.lineWidth = 1.15;
          ctx.stroke();
        }

        // Collect all Z-sorted renderables (beads, floating 3D dust, tap sparks)
        const renderables: RenderableItem[] = [];

        // Dust particles
        for (let i = 0; i < dust.length; i += 1) {
          const d = dust[i];
          if (!st.reducedMotion) {
            d.y += d.vy;
            d.x += d.vx + Math.sin(elapsed * 0.9 + d.phase) * 0.08;
            if (d.y < -190) d.y = 190;
            if (d.x < -220) d.x = 220;
            if (d.x > 220) d.x = -220;
          }
          const rotated = rotate3D({ x: d.x, y: d.y, z: d.z }, pointerRx * 0.3, pointerRy * 0.3, 0);
          const proj = project3D(rotated, cx, cy);
          const twinkle = 0.65 + 0.35 * Math.sin(elapsed * 2.1 + d.phase);
          const finalAlpha = Math.max(0.06, d.alpha * twinkle * Math.min(1.15, proj.scale));
          const radius = Math.max(0.6, d.size * proj.scale);

          renderables.push({
            z: proj.z,
            draw: () => {
              ctx.beginPath();
              ctx.arc(proj.sx, proj.sy, radius, 0, Math.PI * 2);
              ctx.fillStyle = `rgba(250, 224, 145, ${finalAlpha.toFixed(3)})`;
              ctx.fill();
            },
          });
        }

        // Tap burst sparks
        for (let i = sparks.length - 1; i >= 0; i -= 1) {
          const sp = sparks[i];
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.z += sp.vz;
          sp.vx *= 0.94;
          sp.vy = sp.vy * 0.94 + 0.035;
          sp.vz *= 0.94;
          sp.life += 1;
          if (sp.life >= sp.maxLife) {
            sparks.splice(i, 1);
            continue;
          }

          const proj = project3D({ x: sp.x, y: sp.y, z: sp.z }, cx, cy);
          const lifeRatio = 1 - sp.life / sp.maxLife;
          const r = Math.max(0.8, sp.size * proj.scale * lifeRatio);
          renderables.push({
            z: proj.z,
            draw: () => {
              ctx.beginPath();
              ctx.arc(proj.sx, proj.sy, r * 2.1, 0, Math.PI * 2);
              ctx.fillStyle = sp.isGold
                ? `rgba(250, 224, 145, ${(lifeRatio * 0.25).toFixed(3)})`
                : `rgba(52, 211, 153, ${(lifeRatio * 0.22).toFixed(3)})`;
              ctx.fill();

              ctx.beginPath();
              ctx.arc(proj.sx, proj.sy, r, 0, Math.PI * 2);
              ctx.fillStyle = sp.isGold
                ? `rgba(255, 244, 198, ${(lifeRatio * 0.95).toFixed(3)})`
                : `rgba(110, 231, 183, ${(lifeRatio * 0.9).toFixed(3)})`;
              ctx.fill();
            },
          });
        }

        // 33 3D Tasbeeh beads
        const baseBeadR = Math.max(5.2, unit * 0.068);
        for (let i = 0; i < beadNodes.length; i += 1) {
          const node = beadNodes[i];
          const { proj, isCompleted, isLead } = node;
          const depthDim = Math.max(0.42, Math.min(1, 0.85 - proj.z / 540));
          const r = baseBeadR * proj.scale * (isLead ? 1.16 : 1);

          renderables.push({
            z: proj.z,
            draw: () => {
              if (isCompleted) {
                const halo = ctx.createRadialGradient(proj.sx, proj.sy, r * 0.2, proj.sx, proj.sy, r * 2.15);
                halo.addColorStop(0, `rgba(250, 224, 136, ${(0.34 * depthDim).toFixed(3)})`);
                halo.addColorStop(1, 'rgba(250, 224, 136, 0)');
                ctx.fillStyle = halo;
                ctx.beginPath();
                ctx.arc(proj.sx, proj.sy, r * 2.15, 0, Math.PI * 2);
                ctx.fill();
              }

              const grad = ctx.createRadialGradient(
                proj.sx - r * 0.34,
                proj.sy - r * 0.34,
                r * 0.12,
                proj.sx,
                proj.sy,
                r
              );
              if (isCompleted) {
                grad.addColorStop(0, '#fff9df');
                grad.addColorStop(0.32, '#f5d276');
                grad.addColorStop(0.76, '#c78c28');
                grad.addColorStop(1, '#5d3e0d');
              } else {
                grad.addColorStop(0, '#72f0be');
                grad.addColorStop(0.3, '#1b7a58');
                grad.addColorStop(0.78, '#0b3827');
                grad.addColorStop(1, '#04140e');
              }

              ctx.save();
              ctx.globalAlpha = depthDim;
              ctx.beginPath();
              ctx.arc(proj.sx, proj.sy, r, 0, Math.PI * 2);
              ctx.fillStyle = grad;
              ctx.fill();

              // Crisp rim highlight
              ctx.strokeStyle = isCompleted
                ? 'rgba(255, 245, 200, 0.6)'
                : 'rgba(110, 231, 183, 0.34)';
              ctx.lineWidth = 0.85;
              ctx.stroke();

              // Specular jewel glint
              ctx.beginPath();
              ctx.arc(proj.sx - r * 0.3, proj.sy - r * 0.3, Math.max(1, r * 0.22), 0, Math.PI * 2);
              ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
              ctx.fill();
              ctx.restore();
            },
          });
        }

        // Back-to-front painter's sort (largest z drawn first)
        renderables.sort((a, b) => b.z - a.z);
        for (let i = 0; i < renderables.length; i += 1) {
          renderables[i].draw();
        }
      }

      rafId = window.requestAnimationFrame(drawFrame);
    };

    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      if (bounceTimeoutRef.current !== null) {
        window.clearTimeout(bounceTimeoutRef.current);
      }
      resizeObserver?.disconnect();
      motionQuery?.removeEventListener?.('change', updateReducedMotion);
    };
  }, []);

  const updateTiltFromClientPoint = (clientX: number, clientY: number) => {
    const el = cardRef.current;
    if (!el || stateRef.current.reducedMotion) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const nx = (clientX - rect.left) / rect.width;
    const ny = (clientY - rect.top) / rect.height;
    const clampedX = Math.max(0, Math.min(1, nx));
    const clampedY = Math.max(0, Math.min(1, ny));
    setTilt({
      rx: (0.5 - clampedY) * 11,
      ry: (clampedX - 0.5) * 11,
      sheenX: Math.round(clampedX * 100),
      sheenY: Math.round(clampedY * 100),
    });
  };

  const resetTilt = () => {
    setTilt({ rx: 0, ry: 0, sheenX: 50, sheenY: 35 });
    setIsPressed(false);
  };

  const triggerBounceAndTap = () => {
    setIsPressed(true);
    if (bounceTimeoutRef.current !== null) {
      window.clearTimeout(bounceTimeoutRef.current);
    }
    bounceTimeoutRef.current = window.setTimeout(() => {
      bounceTimeoutRef.current = null;
      setIsPressed(false);
    }, 125);
    onTap();
  };

  const ringRadius = 100;
  const ringCirc = 2 * Math.PI * ringRadius;
  const strokeDashoffset = ringCirc - (progress / 100) * ringCirc;
  const liquidOffsetPercent = 100 - progress;

  return (
    <div style={{ perspective: '1200px' }} className="w-full">
      <div
        ref={cardRef}
        role="button"
        tabIndex={0}
        aria-label={tapLabel}
        onClick={triggerBounceAndTap}
        onKeyDown={(e) => {
          if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            triggerBounceAndTap();
          }
        }}
        onPointerMove={(e) => updateTiltFromClientPoint(e.clientX, e.clientY)}
        onPointerLeave={resetTilt}
        onPointerCancel={resetTilt}
        onTouchMove={(e) => {
          if (e.touches[0]) {
            updateTiltFromClientPoint(e.touches[0].clientX, e.touches[0].clientY);
          }
        }}
        onTouchEnd={resetTilt}
        style={{
          touchAction: 'manipulation',
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${isPressed ? 0.988 : 1})`,
          transition:
            tilt.rx === 0 && tilt.ry === 0
              ? 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)'
              : 'transform 90ms ease-out',
          transformStyle: 'preserve-3d',
        }}
        className="emerald-card-featured rounded-3xl p-5 sm:p-7 relative overflow-hidden cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-[#f2d289] touch-manipulation"
      >
        {/* Crisp 3D Canvas Engine behind card content */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none"
        />

        {/* Specular pointer sheen */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none transition-opacity duration-200"
          style={{
            background: `radial-gradient(circle at ${tilt.sheenX}% ${tilt.sheenY}%, rgba(250, 230, 162, 0.14) 0%, rgba(16, 85, 62, 0.05) 38%, transparent 65%)`,
          }}
        />

        {/* Foreground Content */}
        <div className="relative z-10 flex flex-col items-center text-center space-y-4">
          {/* Top Utility Row: Auto-Advance Toggle + Clean Unboxed Metrics */}
          <div className="w-full flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleAutoAdvance();
              }}
              onPointerDown={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
              aria-pressed={autoAdvance}
              className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors border ${
                autoAdvance
                  ? 'gold-cta border-[#fae6a2]'
                  : 'bg-[#061812]/90 border-[#c8a951]/35 text-[#b7c8be] hover:text-white hover:border-[#efd077]/60'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <span>⚡ ئۆتۆ-دیڤدا</span>
                <span className="opacity-80 text-[11px]">
                  ({autoAdvance ? 'چالاک' : 'نەچالاک'})
                </span>
              </span>
            </button>

            <p className="text-xs font-semibold text-[#d7e2db] tabular-nums">
              <span>ڕێژە: {progress}%</span>
              <span aria-hidden="true" className="mx-1.5 text-[#c8a951]/60">
                ·
              </span>
              <span className="text-[#f4d787]">گەڕ: {rounds}</span>
            </p>
          </div>

          {/* High-Contrast Zikr Display */}
          <div className="w-full rounded-2xl bg-[#05140f]/80 backdrop-blur-sm border border-[#c8a951]/25 px-4 py-3.5 space-y-1.5 shadow-lg">
            <p
              dir="rtl"
              className="font-quran text-2xl sm:text-[30px] text-[#f7df94] leading-[1.9] drop-shadow-[0_1px_6px_rgba(0,0,0,0.75)]"
            >
              {arabicText}
            </p>
            {meaningText && (
              <p className="text-xs sm:text-sm text-[#e4ece7] leading-relaxed">{meaningText}</p>
            )}
            {virtueText && (
              <p className="text-[11px] text-[#efd077]/90 leading-relaxed">{virtueText}</p>
            )}
          </div>

          {/* Centered 3D Glassmorphic Tap Sphere + Outer SVG Progress Ring */}
          <div className="relative w-56 h-56 sm:w-64 sm:h-64 flex items-center justify-center my-1">
            {/* Outer SVG Progress Ring */}
            <svg
              viewBox="0 0 220 220"
              aria-hidden="true"
              className="w-full h-full -rotate-90 pointer-events-none drop-shadow-[0_0_16px_rgba(242,210,137,0.22)]"
            >
              <defs>
                <linearGradient id="tasbihRingGold" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fff3c4" />
                  <stop offset="50%" stopColor="#f2d289" />
                  <stop offset="100%" stopColor="#c78c28" />
                </linearGradient>
              </defs>
              <circle
                cx="110"
                cy="110"
                r={ringRadius}
                fill="none"
                stroke="rgba(16, 48, 35, 0.72)"
                strokeWidth="8"
              />
              <circle
                cx="110"
                cy="110"
                r={ringRadius}
                fill="none"
                stroke="url(#tasbihRingGold)"
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={strokeDashoffset}
                style={{ transition: 'stroke-dashoffset 200ms cubic-bezier(0.16, 1, 0.3, 1)' }}
              />
            </svg>

            {/* 3D Glassmorphic Tap Sphere */}
            <div
              style={{
                transform: isPressed ? 'scale(0.955)' : 'scale(1)',
                transition: 'transform 130ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
              className="absolute inset-4 rounded-full overflow-hidden border border-[#f2d289]/55 bg-[#061c14]/70 backdrop-blur-md shadow-[inset_0_2px_20px_rgba(255,244,200,0.22),inset_0_-14px_26px_rgba(0,0,0,0.65),0_18px_36px_rgba(0,0,0,0.65)] flex flex-col items-center justify-center"
            >
              {/* Rising Liquid-Energy Fill (0% -> 100%) */}
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  transform: `translate3d(0, ${liquidOffsetPercent}%, 0)`,
                  transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                {/* Undulating Wave Crests */}
                <div className="absolute -top-3.5 left-0 w-[200%] h-5 overflow-hidden tasbih-wave-track opacity-90">
                  <svg viewBox="0 0 200 20" preserveAspectRatio="none" className="w-full h-full">
                    <path
                      d="M0,10 Q25,2 50,10 T100,10 T150,10 T200,10 L200,20 L0,20 Z"
                      fill="rgba(242, 210, 137, 0.52)"
                    />
                  </svg>
                </div>
                <div className="absolute -top-2.5 left-0 w-[200%] h-4 overflow-hidden tasbih-wave-track-slow opacity-95">
                  <svg viewBox="0 0 200 20" preserveAspectRatio="none" className="w-full h-full">
                    <path
                      d="M0,10 Q25,17 50,10 T100,10 T150,10 T200,10 L200,20 L0,20 Z"
                      fill="rgba(20, 140, 96, 0.85)"
                    />
                  </svg>
                </div>

                {/* Liquid Body */}
                <div
                  className="w-full h-full relative"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(242,210,137,0.34) 0%, rgba(16,130,89,0.82) 22%, rgba(8,64,45,0.94) 68%, rgba(4,28,20,0.98) 100%)',
                  }}
                >
                  {progress > 8 && (
                    <>
                      <span
                        className="tasbih-bubble absolute bottom-2 left-[24%] w-1.5 h-1.5 rounded-full bg-[#fae6a2]/70"
                        style={{ animationDelay: '0s' }}
                      />
                      <span
                        className="tasbih-bubble absolute bottom-4 left-[56%] w-2 h-2 rounded-full bg-[#a7f3d0]/60"
                        style={{ animationDelay: '0.9s' }}
                      />
                      <span
                        className="tasbih-bubble absolute bottom-3 left-[74%] w-1.5 h-1.5 rounded-full bg-[#fae6a2]/65"
                        style={{ animationDelay: '1.7s' }}
                      />
                    </>
                  )}
                </div>
              </div>

              {/* Glassmorphic top specular dome */}
              <div
                aria-hidden="true"
                className="absolute inset-x-4 top-1.5 h-16 rounded-full bg-gradient-to-b from-white/25 via-white/5 to-transparent pointer-events-none"
              />

              {/* Sphere Counter Readout */}
              <div className="relative z-10 flex flex-col items-center justify-center px-3">
                <span className="font-mono-num text-5xl sm:text-[54px] font-bold tabular-nums text-[#fff6dc] drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)] leading-none">
                  {count}
                </span>
                <span className="font-mono-num text-sm font-bold text-[#f4d787] mt-2 tabular-nums drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]">
                  / {safeTarget}
                </span>
                <span className="text-[11px] font-medium text-[#e0ece5] mt-1.5 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
                  {tapLabel}
                </span>
              </div>
            </div>

            {/* Golden Completion / Auto-Advance Badge (~500ms) */}
            {isAdvancing && (
              <div
                role="status"
                aria-live="polite"
                className="absolute -bottom-2 z-20 inline-flex items-center px-4 py-1.5 rounded-full gold-cta border border-[#fff4cc] text-xs font-bold shadow-xl whitespace-nowrap"
              >
                <span>{isCustom ? '✓ تەمام بوو!' : '✓ تەمام بوو! یا دیڤدا...'}</span>
              </div>
            )}
          </div>

          {/* Tap-Anywhere Guidance */}
          <p className="text-[11px] text-[#c8d8cf]/90 font-medium">
            ل هەر جهەکێ ڤێ کارتا 3D لێبدە بۆ هژمارتنا تەسبیحێ
          </p>
        </div>
      </div>
    </div>
  );
};
