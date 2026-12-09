<script lang="ts">
  import { onMount } from 'svelte';

  interface Props {
    theme: 'light' | 'dark';
  }

  let { theme }: Props = $props();

  let canvasEl: HTMLCanvasElement | null = null;

  onMount(() => {
    const canvas = canvasEl;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const SPACING = 18;
    const RADIUS = 135;
    const BASE_DOT_R = 1.05;
    const MAX_PUSH = 3.8;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId: number | null = null;

    let targetX = -9999;
    let targetY = -9999;
    let pointerX = -9999;
    let pointerY = -9999;
    let pointerActive = false;
    let glowStrength = 0;

    function getBaseRgb(): [number, number, number] {
      return theme === 'dark' ? [52, 49, 43] : [206, 201, 191];
    }

    function resize() {
      if (!canvas || !ctx) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawFrame();
    }

    function drawFrame() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);

      const [br, bg, bb] = getBaseRgb();
      const accentR = 232;
      const accentG = 76;
      const accentB = 20;

      if (glowStrength > 0.01 && pointerX > -500) {
        const aura = ctx.createRadialGradient(
          pointerX,
          pointerY,
          0,
          pointerX,
          pointerY,
          RADIUS * 1.1
        );
        aura.addColorStop(0, `rgba(${accentR}, ${accentG}, ${accentB}, ${0.07 * glowStrength})`);
        aura.addColorStop(1, `rgba(${accentR}, ${accentG}, ${accentB}, 0)`);
        ctx.fillStyle = aura;
        ctx.fillRect(
          pointerX - RADIUS * 1.1,
          pointerY - RADIUS * 1.1,
          RADIUS * 2.2,
          RADIUS * 2.2
        );
      }

      const cols = Math.ceil(width / SPACING) + 1;
      const rows = Math.ceil(height / SPACING) + 1;
      const offsetX = SPACING / 2;
      const offsetY = SPACING / 2;

      for (let row = 0; row < rows; row++) {
        const y0 = offsetY + row * SPACING;
        for (let col = 0; col < cols; col++) {
          const x0 = offsetX + col * SPACING;

          let drawX = x0;
          let drawY = y0;
          let dotR = BASE_DOT_R;
          let mix = 0;

          if (glowStrength > 0.01 && pointerX > -500) {
            const dx = x0 - pointerX;
            const dy = y0 - pointerY;
            const distSq = dx * dx + dy * dy;
            if (distSq < RADIUS * RADIUS) {
              const dist = Math.sqrt(distSq) || 0.001;
              const falloff = 1 - dist / RADIUS;
              const eased = falloff * falloff * glowStrength;
              const push = eased * MAX_PUSH;
              drawX = x0 + (dx / dist) * push;
              drawY = y0 + (dy / dist) * push;
              dotR = BASE_DOT_R + eased * 1.15;
              mix = Math.min(1, eased * 1.05);
            }
          }

          if (mix > 0.02) {
            const r = Math.round(br + (accentR - br) * mix);
            const g = Math.round(bg + (accentG - bg) * mix);
            const b = Math.round(bb + (accentB - bb) * mix);
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.85 + mix * 0.15})`;
          } else {
            ctx.fillStyle = `rgb(${br}, ${bg}, ${bb})`;
          }

          ctx.beginPath();
          ctx.arc(drawX, drawY, dotR, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    function tick() {
      const targetGlow = pointerActive && !prefersReducedMotion ? 1 : 0;
      glowStrength += (targetGlow - glowStrength) * 0.16;

      if (pointerActive && pointerX < -500) {
        pointerX = targetX;
        pointerY = targetY;
      } else {
        pointerX += (targetX - pointerX) * 0.22;
        pointerY += (targetY - pointerY) * 0.22;
      }

      drawFrame();

      const stillMoving =
        Math.abs(targetGlow - glowStrength) > 0.005 ||
        (pointerActive &&
          (Math.abs(targetX - pointerX) > 0.25 || Math.abs(targetY - pointerY) > 0.25));

      if (stillMoving) {
        rafId = requestAnimationFrame(tick);
      } else {
        glowStrength = targetGlow;
        if (!pointerActive) {
          pointerX = -9999;
          pointerY = -9999;
        }
        drawFrame();
        rafId = null;
      }
    }

    function scheduleTick() {
      if (rafId === null) {
        rafId = requestAnimationFrame(tick);
      }
    }

    function handlePointerMove(event: PointerEvent) {
      if (prefersReducedMotion) return;
      targetX = event.clientX;
      targetY = event.clientY;
      pointerActive = true;
      scheduleTick();
    }

    function handlePointerLeave() {
      pointerActive = false;
      scheduleTick();
    }

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerleave', handlePointerLeave);
    document.addEventListener('mouseleave', handlePointerLeave);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', handlePointerLeave);
      document.removeEventListener('mouseleave', handlePointerLeave);
    };
  });

  $effect(() => {
    void theme;
    if (canvasEl) {
      window.dispatchEvent(new Event('resize'));
    }
  });
</script>

<canvas
  bind:this={canvasEl}
  aria-hidden="true"
  class="no-print pointer-events-none fixed inset-0 z-0"
></canvas>
