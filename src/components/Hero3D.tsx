import { useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import heroProduct from "@/assets/hero-product.png";

function useIsMobile() {
  const [m, setM] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 768px), (pointer: coarse)");
    const update = () => setM(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return m;
}

export function Hero3D() {
  const isMobile = useIsMobile();
  const wrapRef = useRef<HTMLDivElement>(null);

  // raw pointer position normalized -0.5..0.5
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  // glow position in %
  const gx = useMotionValue(50);
  const gy = useMotionValue(50);
  const [hover, setHover] = useState(false);

  const spring = { stiffness: 120, damping: 18, mass: 0.6 };
  const sx = useSpring(px, spring);
  const sy = useSpring(py, spring);

  const rotateY = useTransform(sx, (v) => v * 22);
  const rotateX = useTransform(sy, (v) => -v * 18);
  const translateX = useTransform(sx, (v) => v * 30);
  const translateY = useTransform(sy, (v) => v * 20);

  // Auto motion on mobile
  useEffect(() => {
    if (!isMobile) return;
    let raf = 0;
    const start = performance.now();
    const loop = (t: number) => {
      const e = (t - start) / 1000;
      px.set(Math.sin(e * 0.6) * 0.25);
      py.set(Math.cos(e * 0.5) * 0.18);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [isMobile, px, py]);

  useEffect(() => {
    if (isMobile) return;
    const el = wrapRef.current;
    if (!el) return;
    let raf = 0;
    let nextX = 0,
      nextY = 0,
      nextGX = 50,
      nextGY = 50;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      nextX = x - 0.5;
      nextY = y - 0.5;
      nextGX = x * 100;
      nextGY = y * 100;
      if (!raf) {
        raf = requestAnimationFrame(() => {
          px.set(nextX);
          py.set(nextY);
          gx.set(nextGX);
          gy.set(nextGY);
          raf = 0;
        });
      }
    };
    const onLeave = () => {
      px.set(0);
      py.set(0);
    };
    window.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [isMobile, px, py, gx, gy]);

  const scale = useSpring(1, { stiffness: 200, damping: 20 });
  useEffect(() => {
    scale.set(hover && !isMobile ? 1.05 : 1);
  }, [hover, isMobile, scale]);

  // Drag-to-rotate around Y with inertia + spring
  const dragRotYRaw = useMotionValue(0);
  const dragRotY = useSpring(dragRotYRaw, { stiffness: 140, damping: 20, mass: 0.5 });
  const dragState = useRef({
    active: false,
    startX: 0,
    startRot: 0,
    lastX: 0,
    lastT: 0,
    velocity: 0,
    moved: 0,
    pointerId: 0 as number,
  });

  const onProductPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const t = performance.now();
    dragState.current = {
      active: true,
      startX: e.clientX,
      startRot: dragRotYRaw.get(),
      lastX: e.clientX,
      lastT: t,
      velocity: 0,
      moved: 0,
      pointerId: e.pointerId,
    };
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
    dragRotYRaw.stop();
  };
  const onProductPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = dragState.current;
    if (!s.active) return;
    const dx = e.clientX - s.startX;
    s.moved = Math.max(s.moved, Math.abs(dx));
    // 0.6°/px feels responsive without being twitchy
    dragRotYRaw.set(s.startRot + dx * 0.6);
    const now = performance.now();
    const dt = Math.max(1, now - s.lastT);
    // px/ms → deg/s
    s.velocity = ((e.clientX - s.lastX) / dt) * 1000 * 0.6;
    s.lastX = e.clientX;
    s.lastT = now;
  };
  const onProductPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = dragState.current;
    if (!s.active) return;
    s.active = false;
    try {
      (e.currentTarget as HTMLDivElement).releasePointerCapture(s.pointerId);
    } catch {}
    if (s.moved < 6) {
      // treat as tap → full 360° spin from current position
      animate(dragRotYRaw, dragRotYRaw.get() + 360, {
        duration: 1.4,
        ease: [0.22, 1, 0.36, 1],
      });
    } else {
      // inertial glide then settle via the spring wrapper
      animate(dragRotYRaw, dragRotYRaw.get(), {
        type: "inertia",
        velocity: s.velocity,
        power: 0.7,
        timeConstant: 350,
        restDelta: 0.5,
      });
    }
  };

  return (
    <section
      ref={wrapRef}
      className="relative min-h-screen w-full overflow-hidden"
      style={{ background: "var(--gradient-hero)" }}
    >
      {/* Particles */}
      <div className="pointer-events-none absolute inset-0">
        {Array.from({ length: 28 }).map((_, i) => {
          const size = 2 + ((i * 13) % 7);
          const left = (i * 37) % 100;
          const top = (i * 53) % 100;
          const delay = (i % 9) * 0.6;
          const dur = 8 + (i % 6);
          return (
            <span
              key={i}
              className="absolute rounded-full"
              style={{
                width: size,
                height: size,
                left: `${left}%`,
                top: `${top}%`,
                background:
                  i % 3 === 0
                    ? "color-mix(in oklab, var(--glow-1) 70%, transparent)"
                    : i % 3 === 1
                      ? "color-mix(in oklab, var(--glow-2) 70%, transparent)"
                      : "color-mix(in oklab, var(--glow-3) 70%, transparent)",
                filter: "blur(6px)",
                opacity: 0.7,
                animation: `drift ${dur}s ease-in-out ${delay}s infinite`,
              }}
            />
          );
        })}
      </div>

      {/* Grid overlay */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            "linear-gradient(var(--foreground) 1px, transparent 1px), linear-gradient(90deg, var(--foreground) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          maskImage:
            "radial-gradient(ellipse at center, black 30%, transparent 75%)",
        }}
      />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-7xl flex-col items-center justify-center px-6 py-24">
        {/* Eyebrow */}
        <div
          className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-white/5 px-4 py-1.5 text-xs tracking-widest text-muted-foreground backdrop-blur-md"
          style={{ animation: "hero-fade-up 0.8s ease-out both" }}
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: "var(--glow-1)", boxShadow: "0 0 12px var(--glow-1)" }}
          />
          NOVO · GERAÇÃO 03
        </div>

        <h1
          className="max-w-4xl text-center text-5xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-6xl md:text-7xl lg:text-8xl"
          style={{ animation: "hero-fade-up 1s 0.1s ease-out both" }}
        >
          Engenharia para{" "}
          <span
            className="bg-clip-text text-transparent"
            style={{
              backgroundImage:
                "linear-gradient(110deg, var(--glow-3), var(--glow-1), var(--glow-2))",
            }}
          >
            o futuro
          </span>
        </h1>

        <p
          className="mt-6 max-w-xl text-center text-base text-muted-foreground sm:text-lg"
          style={{ animation: "hero-fade-up 1s 0.25s ease-out both" }}
        >
          Um dispositivo que se funde à experiência. Feito de uma única peça
          de alumínio aeroespacial e iluminado por uma tela que parece seda.
        </p>

        {/* Product stage */}
        <div
          className="relative mt-16 flex w-full items-center justify-center"
          style={{ perspective: 1400, animation: "hero-fade-up 1.2s 0.35s ease-out both" }}
        >
          {/* ambient halo behind product */}
          <motion.div
            aria-hidden
            className="pointer-events-none absolute h-[480px] w-[480px] rounded-full"
            style={{
              background:
                "radial-gradient(circle, color-mix(in oklab, var(--glow-1) 55%, transparent) 0%, transparent 65%)",
              filter: "blur(60px)",
              x: translateX,
              y: translateY,
            }}
          />

          <motion.div
            onPointerEnter={() => setHover(true)}
            onPointerLeave={() => setHover(false)}
            onPointerDown={onProductPointerDown}
            onPointerMove={onProductPointerMove}
            onPointerUp={onProductPointerUp}
            onPointerCancel={onProductPointerUp}
            className="relative cursor-grab touch-none active:cursor-grabbing"
            style={{
              rotateX,
              rotateY,
              scale,
              transformStyle: "preserve-3d",
              willChange: "transform",
            }}
          >
            <motion.div
              style={{ transformStyle: "preserve-3d", rotateY: dragRotY }}
            >
            <motion.img
              src={heroProduct}
              alt="Produto de tecnologia premium flutuando em espaço 3D"
              width={1024}
              height={1280}
              draggable={false}
              className="relative h-auto w-[280px] select-none sm:w-[360px] md:w-[440px] lg:w-[500px]"
              style={{
                filter: "drop-shadow(var(--shadow-product))",
                animation: isMobile ? "float-slow 8s ease-in-out infinite" : undefined,
              }}
            />
            </motion.div>

            {/* Glass reflection sweep */}
            <motion.div
              aria-hidden
              className="pointer-events-none absolute inset-0 mix-blend-screen"
              style={{
                background: useTransform(
                  [gx, gy] as never,
                  ([x, y]: number[]) =>
                    `radial-gradient(circle at ${x}% ${y}%, rgba(255,255,255,0.35) 0%, rgba(255,255,255,0.05) 18%, transparent 40%)`,
                ),
                opacity: hover ? 1 : 0.55,
                transition: "opacity 400ms ease",
                borderRadius: 32,
              }}
            />

            {/* Cursor-following glow */}
            <motion.div
              aria-hidden
              className="pointer-events-none absolute -inset-10"
              style={{
                background: useTransform(
                  [gx, gy] as never,
                  ([x, y]: number[]) =>
                    `radial-gradient(circle at ${x}% ${y}%, color-mix(in oklab, var(--glow-1) 70%, transparent) 0%, transparent 45%)`,
                ),
                filter: "blur(40px)",
                opacity: hover ? 0.9 : 0.4,
                transition: "opacity 500ms ease",
                zIndex: -1,
              }}
            />
          </motion.div>
        </div>

        {/* CTA */}
        <div
          className="mt-14 flex flex-wrap items-center justify-center gap-4"
          style={{ animation: "hero-fade-up 1s 0.55s ease-out both" }}
        >
          <button
            className="group relative overflow-hidden rounded-full px-7 py-3 text-sm font-medium text-primary-foreground transition-transform hover:scale-[1.03] active:scale-[0.98]"
            style={{
              background:
                "linear-gradient(110deg, var(--glow-3), var(--glow-1), var(--glow-2))",
              boxShadow: "0 10px 40px -10px color-mix(in oklab, var(--glow-1) 70%, transparent)",
            }}
          >
            Reservar agora
          </button>
          <button className="rounded-full border border-border bg-white/5 px-7 py-3 text-sm font-medium text-foreground backdrop-blur-md transition-colors hover:bg-white/10">
            Assistir ao filme →
          </button>
        </div>

        {/* spec strip */}
        <div
          className="mt-20 grid w-full max-w-3xl grid-cols-3 gap-4 border-t border-border pt-8 text-center"
          style={{ animation: "hero-fade-up 1s 0.7s ease-out both" }}
        >
          {[
            { k: "0.6", l: "mm de borda" },
            { k: "120", l: "Hz ProMotion" },
            { k: "48h", l: "de bateria" },
          ].map((s) => (
            <div key={s.l}>
              <div className="text-3xl font-semibold text-foreground">{s.k}</div>
              <div className="mt-1 text-xs tracking-widest text-muted-foreground uppercase">
                {s.l}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}