/** PHONEUI: the phone on its own over a still picture. `?touch=1`. Driven by scripts/dev/phoneui-shoot.mjs. */
import { Hud } from '@/ui/Hud';
import { PhoneHud } from '@/ui/PhoneHud';
import { PanelManager } from '@/ui/PanelManager';
import { Phone } from '@/game/Phone';
import { SaveManager, SaveStore } from '@/ui/GameSave';

document.getElementById('ld-boot')?.remove(); // the hosted build's boot poster is injected into every page
const q = new URLSearchParams(location.search);
const overlay = document.createElement('div');
overlay.id = 'overlay';
document.getElementById('app')!.appendChild(overlay);
const hud = new Hud(overlay);
hud.hideSplash();
if (q.has('touch')) overlay.classList.add('touch');
const phone = new Phone();
phone.text('Auntie Dee', 'You ate today? Come by the deli before six, I saved you a plate.');
phone.text('Rico', 'Flyers. Sunday. Do not put them on the church again.');
phone.text('Ms. Odette', 'I need three records from The Wax Museum and I need them before my knees give out on those stairs.');
phone.pointer.title = 'The envelope';
phone.pointer.blurb = 'Ms. Odette has something for the man on the second floor.';
phone.pointer.hint = 'Offered all day';
phone.pointer.distance = 140; phone.pointer.x = 60; phone.pointer.z = -126;
const noop = (): void => undefined;
const phoneHud = new PhoneHud(overlay, phone, { saves: new SaveManager(new SaveStore(null)), apps: { map: noop, radio: noop, settings: noop } });
const panels = new PanelManager(document);
panels.register({ id: 'phone', isOpen: () => phoneHud.isOpen, close: () => { if (phoneHud.isOpen) phoneHud.toggle(); }, back: () => phoneHud.navigate('back') });
phoneHud.update('', { x: 0, z: 0 }, 0);
Object.assign(window, { __h: { phone, phoneHud, panels }, __ready: true });
