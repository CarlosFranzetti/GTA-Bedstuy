/** ARCADEIN: a classic script or a font, once, by URL (the desktop apps' rules allow no inline or evaluated script). */
export function loadScript(doc: Document, url: string): Promise<void> {
  return new Promise((ok, no) => { const s = doc.createElement('script'); s.src = url; s.async = false; s.onload = () => ok(); s.onerror = () => no(new Error(`arcade script ${url}`)); doc.head.appendChild(s); });
}
