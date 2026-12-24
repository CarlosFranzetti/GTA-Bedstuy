/** MENUS: the title and the pause menu on their own (no 3D game), a still picture standing in for the game behind. `?touch=1` `?title=1`. */
import { Menu } from '@/ui/Menu';
import { Hud } from '@/ui/Hud';
import { PanelManager } from '@/ui/PanelManager';
import { MapScreen } from '@/ui/MapScreen';
import { Mixer } from '@/audio/Mixer';
import { SaveManager, SaveStore } from '@/ui/GameSave';
import { loadBedstuyData } from '@/world/Grid';
import { buildGridModelOnly } from '@/world/WorldBuilder';
import { tutorialRows } from '@/ui/tutorial/rows';

document.getElementById('ld-boot')?.remove(); // the hosted build's boot poster is injected into every page
const q = new URLSearchParams(location.search);
const app = document.getElementById('app')!;
const overlay = document.createElement('div');
overlay.id = 'overlay';
app.appendChild(overlay);
const hud = new Hud(overlay);
const panels = new PanelManager(document);
const world = buildGridModelOnly(loadBedstuyData());
const map = new MapScreen(overlay, world.grid, {});
let mapGo = '';
const menu = new Menu(overlay, { onMods: () => undefined, onCredits: () => undefined, onRadioLibrary: () => undefined }, {
  touch: q.has('touch'), openOnPointerUnlock: false, initialQuality: q.has('touch') ? 'phone' : 'medium', storage: null, saves: new SaveManager(new SaveStore(null)), map, mixer: new Mixer(null),
  hdVoices: { get: () => false, set: () => undefined, label: () => '' }, installable: true,
  mapSwitch: { available: true, current: 'real', go: (u) => { mapGo = u; } },
  info: () => ({ cash: 1240, hour: 17.6, day: 2, street: 'Kosciuszko Street', station: 'Throop Funk 101', stats: [['Missions done', '2 / 14'], ['Records owned', '6'], ['Wanted level', '0']] }),
  missionLog: () => [{ id: 'a', title: 'The envelope', state: 'done', act: 1 }, { id: 'b', title: 'Flyers for Sunday', state: 'active', act: 1, objective: 'Put up the last three flyers.' }, { id: 'c', title: 'The horn', state: 'locked', act: 2 }],
  gameRows: [...tutorialRows({ replay: () => undefined, hintsOn: true, setHints: () => undefined }, () => menu.close()), { id: 'blood', label: 'Blood', kind: 'toggle', def: () => true, desc: 'A few dark drops on a hard hit and marks that fade.', get: () => true, set: (() => undefined) as never }],
});
panels.register({ id: 'menu', isOpen: () => menu.isOpen, close: () => menu.close(), back: () => menu.back(), keepsEscape: () => menu.keepsEscape });
panels.register({ id: 'map', isOpen: () => map.isOpen, close: () => map.close(), insideOf: 'menu' });
if (q.has('title')) { document.body.classList.add('title-up'); hud.showSplash(); document.getElementById('game')!.style.display = 'none'; }
else hud.hideSplash();
Object.assign(window, { __h: { menu, hud, panels, mapGo: () => mapGo }, __ready: true });
