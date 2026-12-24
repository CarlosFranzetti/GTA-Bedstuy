import { describe, expect, it } from 'vitest';

interface Entry { source: string; text?: string; url?: string }
// scripts/smokeFilter.mjs is plain ESM JavaScript used by the boot smoke test.
async function load() {
  return (await import(/* @vite-ignore */ '../scripts/smokeFilter.mjs')) as {
    outsideLogEntry(e: Entry): boolean;
    outsideException(d: { url?: string; stackTrace?: { callFrames: { url: string }[] } }): boolean;
  };
}
const gateway = 'Failed to load resource: the server responded with a status of 502 (Bad Gateway)';

describe('smoke filter', () => {
  it('lets an outside host fail: the 502 of 24 Dec, and an outside API that is down', async () => {
    const f = await load();
    expect(f.outsideLogEntry({ source: 'network', text: gateway, url: 'https://kexp.streamguys1.com/kexp128.mp3' })).toBe(true);
    expect(f.outsideLogEntry({ source: 'javascript', text: "Access to fetch at 'https://api.kexp.org/v2/plays/' from origin 'app://bedstuy' has been blocked by CORS policy: no header." })).toBe(true);
  });
  it('still fails on an error in our own files', async () => {
    const f = await load();
    expect(f.outsideLogEntry({ source: 'network', text: gateway, url: 'app://bedstuy/assets/main-abc.js' })).toBe(false);
    expect(f.outsideLogEntry({ source: 'network', text: '404 (Not Found)', url: 'app://bedstuy/art/' })).toBe(false);
    expect(f.outsideLogEntry({ source: 'network', text: gateway })).toBe(false);
    expect(f.outsideLogEntry({ source: 'javascript', text: 'Uncaught TypeError: x is not a function', url: 'app://bedstuy/assets/main-abc.js' })).toBe(false);
    expect(f.outsideException({ url: 'app://bedstuy/assets/main-abc.js' })).toBe(false);
    expect(f.outsideException({})).toBe(false);
  });
  it('still fails on a block by our own content security policy', async () => {
    const f = await load();
    expect(f.outsideLogEntry({ source: 'security', text: "Loading the script 'https://x.example/a.js' violates the following Content Security Policy directive", url: 'https://x.example/a.js' })).toBe(false);
  });
  it('judges an exception by the file on top of its stack', async () => {
    const f = await load();
    expect(f.outsideException({ stackTrace: { callFrames: [{ url: 'https://widget.sndcdn.com/widget-0.js' }] } })).toBe(true);
    expect(f.outsideException({ url: 'https://widget.sndcdn.com/w.js', stackTrace: { callFrames: [{ url: 'app://bedstuy/assets/main-abc.js' }] } })).toBe(false);
  });
});
