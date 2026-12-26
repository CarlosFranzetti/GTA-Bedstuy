import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * BUGS26: the "flat black oval over Throop at night" was the player's own head. The shot tools teleport him to where the free
 * camera stands. A tool that does both must take him out of the lens before it draws.
 */
describe('shot tools keep the player out of the lens', () => {
  const dir = resolve(process.cwd(), 'scripts/dev');
  const tools = readdirSync(dir).filter((f) => f.endsWith('.mjs'))
    .map((f) => ({ f, src: readFileSync(join(dir, f), 'utf8') }))
    .filter((t) => t.src.includes('d.teleport(px, pz)') && t.src.includes('d.setFreeCam(px, py, pz'));
  it('finds the tools', () => { expect(tools.length).toBeGreaterThanOrEqual(4); });
  it.each(tools)('$f hides him when the camera is in him', ({ src }) => {
    const after = src.slice(src.indexOf('d.setFreeCam(px, py, pz'));
    const hide = after.indexOf('me.visible = false'), draw = after.indexOf('d.renderOnce(');
    expect(hide).toBeGreaterThan(-1);
    expect(hide).toBeLessThan(draw);
  });
});
