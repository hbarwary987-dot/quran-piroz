let initialized = false;

/**
 * Installs a lightweight, delegated pointerdown listener that renders a tactile
 * liquid-gold ripple ring over pressed buttons using a fixed clipped container
 * so React trees, layouts, and overflow contexts are never mutated.
 */
export function initLiquidGoldRipple(): void {
  if (initialized || typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }
  initialized = true;

  const prefersReduced =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) return;

  document.addEventListener(
    'pointerdown',
    (event: PointerEvent) => {
      if (event.button !== 0 && event.pointerType === 'mouse') return;

      const target = event.target as Element | null;
      if (!target) return;

      const button = target.closest('button, [role="button"]') as HTMLElement | null;
      if (!button) return;
      if (button.hasAttribute('disabled') || button.getAttribute('aria-disabled') === 'true') {
        return;
      }

      // Skip inline Quran words / verse spans so reading stays ultra-clean
      if (button.hasAttribute('data-word-id') || button.hasAttribute('data-verse-key')) {
        return;
      }

      const rect = button.getBoundingClientRect();
      if (rect.width < 22 || rect.height < 22) return;

      const computed = window.getComputedStyle(button);
      const container = document.createElement('span');
      container.className = 'liquid-gold-ripple-host';
      container.setAttribute('aria-hidden', 'true');
      container.style.left = `${rect.left}px`;
      container.style.top = `${rect.top}px`;
      container.style.width = `${rect.width}px`;
      container.style.height = `${rect.height}px`;
      container.style.borderRadius = computed.borderRadius || '12px';

      const diameter = Math.max(rect.width, rect.height) * 1.65;
      const localX = event.clientX - rect.left;
      const localY = event.clientY - rect.top;

      const ring = document.createElement('span');
      ring.className = 'liquid-gold-ripple-wave';
      ring.style.width = `${diameter}px`;
      ring.style.height = `${diameter}px`;
      ring.style.left = `${localX - diameter / 2}px`;
      ring.style.top = `${localY - diameter / 2}px`;

      container.appendChild(ring);
      document.body.appendChild(container);

      window.setTimeout(() => {
        container.remove();
      }, 600);
    },
    { passive: true, capture: true }
  );
}
