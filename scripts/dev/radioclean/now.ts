// RADIOCLEAN showcase: the game's own Menu (Radio tab) and RadioUi ("Radio library") rendered from their real classes, with a real RadioDirector
// (no game, no audio). ?view=menu | library. Nothing here ships.
import '@/ui/type.css';
import { RadioPage } from '@/radio/engine';
import { RadioUi } from '@/ui/RadioUi';
import { Menu } from '@/ui/Menu';
import { Library } from '@/audio/library/Library';
import { LibraryController } from '@/audio/library/LibraryController';
import { memoryHandleStore } from '@/audio/library/import';

const view = new URLSearchParams(location.search).get('view') ?? 'library';
const ov = document.getElementById('ov')!;
const page = new RadioPage({ speech: null, makeUtterance: () => ({}) as never, widgetHost: { el: document.createElement('div'), css: 'display:none' } });
const d = page.director;
const library = new Library(null);
const libraryController = new LibraryController(library, { handles: memoryHandleStore(), importDeps: { probe: async () => 90, createUrl: (f: File) => `blob:${f.name}` }, win: {} });
(window as unknown as Record<string, unknown>).__now = { page, d };
if (view === 'menu') {
  const menu = new Menu(ov, { onRadioLibrary: () => undefined }, { storage: null, info: () => ({ station: 'Boiler Room', hour: 18.5, cash: 240, street: 'Marcy Ave' }) });
  menu.open(); menu.showTab('radio', true);
} else {
  const src = {
    library, libraryController, scStations: d.scStations, sc: d.sc, radioStations: d.stations, radioCurrentId: 'bkhouse',
    mixer: { get: () => 0.8, set: () => undefined, onChange: () => () => undefined }, trackName: 'Rico | Boiler Room: Osaka', selectRadioStation: () => true, radioFailed: (id: string) => new URLSearchParams(location.search).get('fail') ? (new URLSearchParams(location.search).get('fail') as string).split(',').includes(id) : false, radioNowLink: () => ({ label: 'Boiler Room on SoundCloud', url: 'https://soundcloud.com/platform' }),
  };
  const ui = new RadioUi(ov, src as never, {});
  ui.open();
}
