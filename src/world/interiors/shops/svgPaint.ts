/**
 * WAXSHOP: puts a sleeve from `ui/sleeve.ts` on a canvas, so the sleeve on the shop wall is the very one the shop panel shows.
 * Draws only what that file writes (rect, circle, path, text, g with rotate or translate, one radial gradient). The page's fonts
 * are used, which an SVG loaded as a picture could not do.
 */
export function paintSvg(g: CanvasRenderingContext2D, svg: string, w: number, h: number): void {
  if (typeof DOMParser === 'undefined') return;
  const root = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement;
  const grads = new Map<string, CanvasGradient>();
  g.save(); g.scale(w / 200, h / 200);
  const walk = (el: Element): void => {
    const at = (name: string): number => Number(el.getAttribute(name) ?? 0);
    const tag = el.localName;
    if (tag === 'defs') {
      for (const gr of Array.from(el.children)) {
        const n = (name: string): number => Number(gr.getAttribute(name) ?? 0.5) * 200;
        const grad = g.createRadialGradient(n('cx'), n('cy'), 0, n('cx'), n('cy'), n('r'));
        for (const s of Array.from(gr.children)) grad.addColorStop(Number(s.getAttribute('offset') ?? 0), s.getAttribute('stop-color') ?? '#000');
        grads.set(`url(#${gr.getAttribute('id')})`, grad);
      }
      return;
    }
    g.save();
    for (const [, fn, args] of (el.getAttribute('transform') ?? '').matchAll(/(rotate|translate)\(([^)]*)\)/g)) {
      const [a, b = 0, c = 0] = args.trim().split(/[\s,]+/).map(Number);
      if (fn === 'translate') g.translate(a, b); else { g.translate(b, c); g.rotate((a * Math.PI) / 180); g.translate(-b, -c); }
    }
    const opacity = el.getAttribute('opacity'); if (opacity !== null) g.globalAlpha *= Number(opacity);
    const fill = el.getAttribute('fill'), stroke = el.getAttribute('stroke');
    let shape: Path2D | null = null;
    if (tag === 'rect') { shape = new Path2D(); shape.rect(at('x'), at('y'), at('width'), at('height')); }
    else if (tag === 'circle') { shape = new Path2D(); shape.arc(at('cx'), at('cy'), at('r'), 0, Math.PI * 2); }
    else if (tag === 'path') shape = new Path2D(el.getAttribute('d') ?? '');
    if (shape) {
      if (fill !== 'none') { g.fillStyle = (fill && grads.get(fill)) || fill || '#000'; g.fill(shape); }
      if (stroke) { g.strokeStyle = stroke; g.lineWidth = Number(el.getAttribute('stroke-width') ?? 1); g.stroke(shape); }
    } else if (tag === 'text') {
      g.font = `${el.getAttribute('font-weight') ?? 400} ${at('font-size')}px ${el.getAttribute('font-family') ?? 'sans-serif'}`;
      const anchor = el.getAttribute('text-anchor');
      g.textAlign = anchor === 'middle' ? 'center' : anchor === 'end' ? 'right' : 'left';
      g.textBaseline = 'alphabetic';
      (g as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${at('letter-spacing')}px`;
      g.fillStyle = fill ?? '#000'; g.fillText(el.textContent ?? '', at('x'), at('y'));
    } else for (const c of Array.from(el.children)) walk(c);
    g.restore();
  };
  for (const c of Array.from(root.children)) walk(c);
  g.restore();
}
