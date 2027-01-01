/**
 * Credits of the game, as plain data (the screen in Credits.ts only lays it out). People come from docs/swarm/ORG.md:
 * the chosen full name where the Names table has one, the first name alone otherwise (no last names are invented).
 * Third-party thanks are a short summary of docs/CREDITS.md and name nothing that is not in that file.
 */
export interface CreditPerson { name: string; role: string; emblem: Emblem }
/** The owner's block: the name he is credited as, the name in small type under it, and his links. An empty link is not shown. */
export interface CreditOwner extends CreditPerson { realName: string; github: string; linkedin: string }
export interface CreditTeam { id: string; title: string; note: string; people: readonly CreditPerson[] }

import type { Emblem } from './creditsBadges';

export const DISCLAIMER = 'a fan tribute · not affiliated with Rockstar Games or Take-Two';
export const OWNER: CreditOwner = {
  name: 'Los Fiesta Los', realName: 'Carlos Franzetti', role: 'Created and directed by', emblem: 'stoop',
  github: 'https://github.com/CarlosFranzetti',
  linkedin: '', // the address is not known yet: the link shows once it is filled in. No email here.
};
export const STUDIO_LEAD: CreditPerson = { name: 'Fable Hart', role: 'Studio lead', emblem: 'switchboard' };
export const AI_NOTE = 'Fable Hart and the studio team are AI agents working under Carlos Franzetti’s direction.';

export const DIRECTORS: readonly CreditPerson[] = [
  { name: 'Imani Adeyemi', role: 'Streetscape: world', emblem: 'compass' },
  { name: 'Tomas Inkwell', role: 'Inkwell: art', emblem: 'inkwell' },
  { name: 'Nia', role: 'Airwaves: sound', emblem: 'antenna' },
  { name: 'Greta Voss', role: 'Foundry: engine', emblem: 'gear' },
];

export const TEAMS: readonly CreditTeam[] = [
  { id: 'streetscape', title: 'Streetscape', note: 'map, streets, buildings, environment', people: [
    { name: 'Rafael Stoop', role: 'Buildings and photo textures', emblem: 'brick' },
    { name: 'Chidi Okafor', role: 'Real-map switch and intersections', emblem: 'crossroads' },
    { name: 'Gus Calloway', role: 'Lot and signal data', emblem: 'lots' },
    { name: 'Noor', role: 'Per-lot colourways and detail atlas', emblem: 'swatches' },
    { name: 'Bea', role: 'Street materials, trees, bags', emblem: 'tree' },
    { name: 'Ivy', role: 'The shops of DeKalb', emblem: 'awning' },
    { name: 'Marta Velez', role: 'Kosciuszko Street, north side', emblem: 'window' },
    { name: 'Odette', role: 'Kosciuszko Street, south side and the school', emblem: 'bell' },
    { name: 'Iris', role: 'Car doors and more real places', emblem: 'door' },
    { name: 'Rowan', role: 'More real places', emblem: 'hydrant' },
  ] },
  { id: 'inkwell', title: 'Inkwell', note: 'characters, cars, interface, controls', people: [
    { name: 'Leila Seamstress', role: 'Characters and clothing', emblem: 'needle' },
    { name: 'Priya Ink', role: 'Menus, HUD, loading posters, credits', emblem: 'nib' },
    { name: 'Kenji Okafor-Lyle', role: 'Car fixes', emblem: 'wrench' },
    { name: 'Dmitri Volkov', role: 'Sports cars and handling', emblem: 'wheel' },
    { name: 'Sam', role: 'Touch and gamepad controls', emblem: 'gamepad' },
    { name: 'Zadie Okafor', role: 'Map and phone', emblem: 'pin' },
    { name: 'Ines', role: 'People: bodies, garments, faces', emblem: 'shirt' },
    { name: 'Rocco', role: 'Eighteen vehicle types and liveries', emblem: 'car' },
    { name: 'Nadia Okafor', role: 'Story and trees', emblem: 'leaf' },
    { name: 'Tobias Lind', role: 'Posters and title screen', emblem: 'poster' },
    { name: 'Nell', role: 'Car fire', emblem: 'flame' },
    { name: 'Ward', role: 'Street fighting', emblem: 'glove' },
    { name: 'Lou Marchbank', role: 'This credits roll', emblem: 'reel' },
  ] },
  { id: 'airwaves', title: 'Airwaves', note: 'radio, voices, effects, music', people: [
    { name: 'Jules Okonkwo-Reyes', role: 'Radio stations', emblem: 'radio' },
    { name: 'Andre', role: 'Sound effects', emblem: 'speaker' },
    { name: 'Mei Vance', role: 'Neural voices and the DJ cast', emblem: 'bubble' },
    { name: 'Cal', role: 'SoundCloud playback', emblem: 'cloud' },
    { name: 'Otis "Crate" Digger', role: 'Title and loading music', emblem: 'record' },
    { name: 'Ada', role: 'Street levels and car horns', emblem: 'horn' },
    { name: 'Dario Venn', role: 'Title theme', emblem: 'note' },
    { name: 'Dot Mazursky', role: 'Writers’ room', emblem: 'pencil' },
    { name: 'Ida Kowalczyk', role: 'Voice casting', emblem: 'mask' },
    { name: 'Imani Okafor', role: 'Radio dial', emblem: 'dial' },
    { name: 'Ines Baptiste', role: 'Radio voice lab', emblem: 'headphones' },
    { name: 'Priya Raman', role: 'Street talk and story scenes', emblem: 'chat' },
  ] },
  { id: 'engine', title: 'Foundry', note: 'stability, performance, platforms, QA', people: [
    { name: 'Omar Quill', role: 'Sim and traffic tests', emblem: 'trafficlight' },
    { name: 'Lena "Hashmark"', role: 'Performance and levels of detail', emblem: 'mesh' },
    { name: 'Hana', role: 'Flicker hunting', emblem: 'bulb' },
    { name: 'Viktor', role: 'Mac and Windows builds', emblem: 'laptop' },
    { name: 'Ash', role: 'Playtests and defect tables', emblem: 'checklist' },
    { name: 'Theo Greenwave', role: 'Exit, unstick and traffic AI', emblem: 'uturn' },
    { name: 'June Crosswalk', role: 'Crowds and crosswalks', emblem: 'crosswalk' },
    { name: 'Wren', role: 'Story: Air Rights', emblem: 'book' },
    { name: 'Jonah', role: 'Smoother play', emblem: 'wave' },
    { name: 'Nadia Ferreira', role: 'Desktop packages', emblem: 'box' },
    { name: 'Quinn', role: 'Night light', emblem: 'moon' },
    { name: 'Remy', role: 'Graphics checks', emblem: 'eye' },
    { name: 'June Okafor', role: 'Research', emblem: 'magnifier' },
    { name: 'Nadia Ferrell', role: 'Menu and crowd research', emblem: 'menu' },
  ] },
];

/** Third-party sources, short, in the order of docs/CREDITS.md. */
export const THANKS: ReadonlyArray<{ title: string; text: string }> = [
  { title: 'Textures', text: 'CC0 texture sets from ambientCG and Poly Haven' },
  { title: 'Models', text: 'Kenney Car Kit and Quaternius characters (CC0)' },
  { title: 'People', text: 'Microsoft Rocketbox avatars, Copyright (c) 2020 Microsoft, MIT License; MakeHuman base mesh and rig data (CC0)' },
  { title: 'Open car (the ITALO saloon, and ?opencars=1)', text: '“80s Generic midsize sedan - Low poly model” (Fairheaven LT ’80) by Daniel Zhabotinsky, sketchfab.com/DanielZhabotinsky, CC BY 4.0 (creativecommons.org/licenses/by/4.0), modified: geometry only, reduced and refitted' },
  { title: 'Street cars', text: '“Fairheaven LT ’80”, “Canyon ’75 Taxi”, “Fairheaven LT ’80 Cop Cruiser”, “Urban ’10”, “Conquer ’89 Pickup”, “Ace ’11”, “Shvan ’92”, “Fairheaven SW ’84”, “Riverside ’88”, “Kiri ’10”, “Phoenix 455 ’71”, “Tiara GT ’83 Tuned”, “Negotiator ’80”, “Doutrive ’78” by Daniel Zhabotinsky, sketchfab.com/DanielZhabotinsky, CC BY 4.0 (creativecommons.org/licenses/by/4.0), modified: geometry only, badges and plates removed, reduced, refitted and repainted' },
  { title: 'Loading pictures: people', text: 'Microsoft Rocketbox avatars, as above' },
  { title: 'Loading pictures: cars', text: '“Fairheaven LT ’80”, “Conquer ’89 Pickup”, “Sigil ’07”, “Ace ’11” and “Exterminator ’00” low poly models by Daniel Zhabotinsky, sketchfab.com/DanielZhabotinsky, CC BY 4.0 (creativecommons.org/licenses/by/4.0), modified: badges and plates removed, repainted' },
  { title: 'Map data', text: 'NYC Open Data: MapPLUTO and Building Footprints' },
  { title: 'Voices', text: 'Kokoro-82M on-device neural voices' },
  { title: 'Cutscene voices', text: 'Cutscene voices generated with ElevenLabs (elevenlabs.io)' },
  { title: 'Radio', text: 'Boiler Room, Dekmantel, Resident Advisor, Mixmag, FACT, Rinse FM, Soulection, The Lot Radio, dublab, KEXP 90.3, Radio Paradise, WFMU 91.1, SomaFM and WNYC 93.9 FM: the DJs and stations whose own public streams the radio plays' },
];

/** Every person, in roll order. */
export function allPeople(): CreditPerson[] {
  return [OWNER, STUDIO_LEAD, ...DIRECTORS, ...TEAMS.flatMap((t) => t.people)];
}
