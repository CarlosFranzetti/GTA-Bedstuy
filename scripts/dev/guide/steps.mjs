// PDF 1, the words and the drawings. Every drawing is our own sketch: no screenshot, no logo.
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const R = (x, y, w, h, f = '#fff', r = 4) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="#161318" stroke-width="1.5"/>`;
const T = (x, y, s, z = 11, a = 'start', f = '#161318', w = 700) => `<text x="${x}" y="${y}" font-family="Barlow" font-weight="${w}" font-size="${z}" text-anchor="${a}" fill="${f}">${esc(s)}</text>`;
const HI = '#ffd257';
const arrow = (x1, y1, x2, y2) => { const a = Math.atan2(y2 - y1, x2 - x1), p = (d) => `${x2 - 9 * Math.cos(a + d)},${y2 - 9 * Math.sin(a + d)}`;
  return `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#c4261d" stroke-width="3" fill="none"/><polygon points="${x2},${y2} ${p(.45)} ${p(-.45)}" fill="#c4261d"/>`; };
const svg = (s) => `<svg viewBox="0 0 260 130">${s}</svg>`;
// a computer window: a title bar and labelled boxes, one of them lit, with an arrow on it
const win = (title, rows, hi = 0) => { const h = Math.min(24, 92 / rows.length);
  return svg(R(2, 4, 256, 122, '#f4f2f5') + R(2, 4, 256, 22, '#161318') + T(12, 19, title, 11.5, 'start', '#fff') +
    rows.map((r, i) => R(14, 33 + i * h, 190, h - 5, i === hi ? HI : '#fff', 3) + T(22, 33 + i * h + (h - 5) / 2 + 4, r, 11)).join('') +
    arrow(248, 33 + hi * h + (h - 5) / 2, 209, 33 + hi * h + (h - 5) / 2)); };
const phone = (rows, hi = 0) => svg(R(34, 8, 192, 114, '#161318', 16) + R(52, 15, 156, 100, '#f4f2f5', 3) +
  rows.map((r, i) => R(58, 24 + i * 27, 144, 21, i === hi ? HI : '#fff', 3) + T(130, 38 + i * 27, r, 10.5, 'middle')).join('') + arrow(6, 34 + hi * 27, 55, 34 + hi * 27));
const addr = (a, b, under) => svg(R(2, 18, 256, 94, '#f4f2f5') + R(10, 28, 240, 30, '#fff', 15) + T(130, 41, a, 10.5, 'middle') + T(130, 53, b, 10.5, 'middle', '#8a4d00') + arrow(130, 100, 130, 64) + T(10, 124, under, 10.5));
const say = (l1, l2 = '') => svg(R(14, 14, 232, 78, '#fff', 14) + `<polygon points="60,91 52,120 92,91" fill="#fff" stroke="#161318" stroke-width="1.5"/>` + T(130, l2 ? 48 : 58, l1, 13, 'middle') + (l2 ? T(130, 68, l2, 13, 'middle') : ''));
const flow = (a, b, c) => svg([a, b, c].map((s, i) => R(2 + i * 90, 42, 76, 44, i === 2 ? HI : '#fff') + T(40 + i * 90, 68, s, 10.5, 'middle')).join('') + arrow(78, 64, 91, 64) + arrow(168, 64, 181, 64));
const house = (label) => svg(R(70, 30, 120, 82, '#e9d9c6', 0) + [0, 1, 2].map((i) => R(82 + i * 36, 40, 24, 24, '#9fc3dd', 1)).join('') + R(118, 78, 24, 34, '#6b4a33', 1) + R(82, 70, 98, 6, '#c4261d', 0) + T(130, 126, label, 10.5, 'middle') + T(130, 18, 'whole front in the picture', 10.5, 'middle') + arrow(40, 30, 68, 30) + arrow(220, 112, 192, 112));

const meta = (give, cost, time) => `<div class="meta"><div><b>What the game gets</b>${give}</div><div><b>Cost</b>${cost}</div><div><b>Your time (a guess)</b>${time}</div></div>`;
function thing(title, m, steps, note = '') {
  const pages = [];
  for (let i = 0; i < steps.length; i += 5) {
    const last = i + 5 >= steps.length;
    pages.push(`<h2>${title}${i ? ' (continued)' : ''}</h2>${i ? '' : meta(...m)}${steps.slice(i, i + 5).map(([t, pic], k) => `<div class="step"><div class="n">${i + k + 1}</div><div class="t">${t}</div>${pic}</div>`).join('')}${last && note ? `<p class="dim" style="margin-top:2mm">${note}</p>` : ''}`);
  }
  return pages;
}
const CHECK = 'Check the price on their page.';

export function guidePages() {
  const cover = `<h1 style="margin-top:22mm">What I still need from you</h1><p style="margin-top:5mm;font-size:16pt">GTA Bed-Stuy. Step by step, with pictures. 31 December 2026.</p>
  <h3 style="margin-top:10mm">The order, most useful first</h3><table>${[['A', 'Try the game on your phone', '5 minutes'], ['B', 'Send the speed text from your Mac', '5 minutes'], ['C', 'Reconnect the voice service (ElevenLabs)', '5 minutes'], ['D', 'Vote on the two review pages', 'when you like'], ['E', 'Send photos (maps at the back)', 'a walk'], ['F', 'Let the assistant into one folder on your Mac', '20 minutes'], ['G', 'Blender, for 3D models', '30 minutes'], ['H', 'Switch on visitor counting', '5 minutes'], ['I', 'Download the Mac app', '10 minutes'], ['J', 'Picture credits, and short answers we are waiting for', '5 minutes']].map((r) => `<tr><td style="width:10mm"><b>${r[0]}</b></td><td>${r[1]}</td><td style="width:34mm">${r[2]}</td></tr>`).join('')}</table>
  <p class="dim" style="margin-top:6mm">Screens drawn here are sketches, not photographs. Buttons on the real sites may have moved or been renamed. If a step does not match what you see, stop and ask the assistant to walk you through it. Never type a password or a secret key into the chat.</p>`;
  const node = (x, y, w, a, b, f) => R(x, y, w, 54, f, 8) + T(x + w / 2, y + 23, a, 16, 'middle') + T(x + w / 2, y + 42, b, 12, 'middle', '#161318', 500);
  const G = '#cfe8c4', N = '#ffd7a8';
  const line = (x1, y1, x2, y2, ok, label, lx, ly) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#161318" stroke-width="3" ${ok ? '' : 'stroke-dasharray="7 7"'}/>` + T(lx, ly, label, 13, 'middle', ok ? '#2c6b1f' : '#a35200');
  const connected = `<h2>1. What is connected today</h2><p>A solid line works now. A broken line does not work yet, or has not been tried.</p>
  <svg viewBox="0 0 520 560" style="width:100%">${line(260, 254, 260, 90, true, 'saves the work', 205, 180)}${line(260, 90, 440, 250, true, 'builds it', 392, 160)}${line(440, 304, 280, 420, true, 'puts it online', 400, 375)}
  ${line(240, 420, 100, 307, false, '', 0, 0)}${T(128, 385, 'not tested', 13, 'middle', '#a35200')}${line(260, 254, 100, 130, false, 'reconnect (C)', 130, 210)}${line(300, 308, 380, 520, false, 'F, G', 372, 450)}
  ${node(180, 36, 160, 'GitHub', 'keeps the code', G)}${node(180, 254, 160, 'The assistant', 'runs in the cloud', G)}${node(380, 250, 120, 'Vercel', 'the web host', G)}${node(170, 420, 180, 'The game', 'gta-bedstuy.vercel.app', G)}${node(10, 254, 120, 'Your phone', 'test wanted', N)}${node(10, 80, 150, 'ElevenLabs', 'voices', N)}${node(300, 500, 160, 'Your Mac', 'and Blender', N)}</svg>
  <p>Also connected: Hugging Face (small free AI jobs). Picture generator (Higgsfield): see J.</p>`;
  const things = [
    ...thing('A. Try the game on your phone', ['Proof that real people and streets run on a phone. Then they can be switched on for phones.', 'No charge to open your own game.', '5 minutes'], [
      ['On your phone, open the browser and type this address: <b>gta-bedstuy.vercel.app/?rocket=1&amp;debug=mem</b>', phone(['gta-bedstuy.vercel.app', '/?rocket=1&debug=mem'], 0)],
      ['Turn the phone on its side. Tap to start.', phone(['(phone held sideways)', 'TAP TO START'], 1)],
      ['Walk and drive for about five minutes. Small numbers show at the top left.', phone(['numbers: top left', 'the street'], 0)],
      ['Take a screenshot with the numbers in it.', phone(['screenshot', 'numbers in the picture'], 0)],
      ['Send it in the chat. Say your phone model, and whether the page froze, reloaded or got hot.', say('"iPhone ..., it ran fine"', '(or what went wrong)')]]),
    ...thing('B. Send the speed text from your Mac', ['The first real speed numbers from a real graphics chip. Fixes then aim at the right thing.', 'No charge.', '5 minutes'], [
      ['On your Mac, open the game with <b>?debug=perf</b> on the end of the address.', addr('gta-bedstuy.vercel.app/', '?debug=perf', 'the address bar of your browser')],
      ['Start the game and drive around for 2 minutes. A small box of numbers is on the screen.', win('The game', ['drive 2 minutes', 'box of numbers', 'Copy'], 1)],
      ['Press <b>Copy</b> on that box.', win('The game', ['box of numbers', 'Copy'], 1)],
      ['Paste it into the chat and send it.', say('Paste here:', 'Command and V, then Enter')]]),
    ...thing('C. Reconnect the voice service', ['Voices that sound far better than the robot ones.', 'Free plan only, no paid credits. It has a monthly limit, asks us to credit them, and bars commercial use (the game is free).', '5 minutes'], [
      ['It now answers "requires additional permissions". In your browser open <b>claude.ai/customize/connectors</b>.', addr('claude.ai', '/customize/connectors', 'sign in as you usually do')],
      ['Find <b>ElevenLabs</b> in the list.', win('Connectors', ['GitHub', 'ElevenLabs', 'Vercel'], 1)],
      ['Choose to connect it again. If there is no such button, disconnect it, then connect it. Not sure? Ask the assistant to walk you through it.', win('ElevenLabs', ['Disconnect', 'Connect again'], 1)],
      ['Sign in on their page and allow what it asks. Stay on the free plan.', win('ElevenLabs sign in', ['Stay on the free plan', 'Allow'], 1)],
      ['Back in the chat, write: "Try ElevenLabs again." You get voice samples first. Your ears decide.', say('"Try ElevenLabs again."')]]),
    ...thing('D. Vote on the two review pages', ['We keep what you like and redo what you do not.', 'No charge.', '30 minutes or more, in pieces'], [
      ['Open the review deck (people, cars, buildings): <b>claude.ai/artifact/ 5vP4FubzfjnYKatx6YNdBA</b>', addr('claude.ai/artifact/', '5vP4FubzfjnYKatx6YNdBA', 'the review deck')],
      ['Open the radio review (stations, shows, voices): <b>claude.ai/artifact/ 1E949jgsj5ebvtHaYrHwxZ</b>', addr('claude.ai/artifact/', '1E949jgsj5ebvtHaYrHwxZ', 'the radio review')],
      ['Press yes or no, and type a note if you like. It saves as you go.', win('A card', ['the picture or sound', 'Yes      Note      No'], 1)],
      ['Prefer paper? Print the second PDF, "review notes", and send photos of your pages.', flow('print', 'write', 'photo it')],
      ['Tell the assistant: "Read my votes."', say('"Read my votes."')]]),
    ...thing('E. Send photos', ['Real buildings, with the right colours and windows. The maps at the back show where.', 'No charge.', 'one walk per map'], [
      ['Go in daylight. Stand across the street.', svg(R(6, 20, 248, 30, '#e9d9c6', 0) + T(130, 40, 'the building', 11, 'middle') + R(6, 62, 248, 34, '#bbb', 0) + T(130, 83, 'street', 11, 'middle') + T(130, 122, 'you', 12, 'middle') + `<circle cx="130" cy="103" r="6" fill="#161318"/>` + arrow(160, 108, 160, 56))],
      ['Hold the phone straight, not tilted. Get the whole front, roof to sidewalk. Move along and shoot every 2 or 3 buildings.', house('sidewalk in the picture')],
      ['At each corner, take one at an angle so the side wall shows.', svg(`<polygon points="60,40 130,25 130,110 60,100" fill="#e9d9c6" stroke="#161318"/><polygon points="130,25 205,45 205,100 130,110" fill="#cdb89f" stroke="#161318"/>` + T(130, 126, 'front and side together', 11, 'middle'))],
      ['Take one close one of each shop sign and one of each front door.', svg(R(20, 20, 110, 40, '#c4261d') + T(75, 45, 'THE SIGN', 13, 'middle', '#fff') + R(165, 15, 60, 100, '#6b4a33') + T(195, 126, 'the door', 11, 'middle') + T(75, 82, 'the sign', 11, 'middle'))],
      ['Send them in the chat. Say the street and the corner.', say('"Throop and Van Buren,', 'east side."')]], 'People, faces and number plates are never copied into the game.'),
    ...thing('F. Let the assistant into one folder on your Mac', ['Real pictures and speed tests on your Mac, and a place for Blender and photo files.', 'Needs a Claude Pro, Max, Team or Enterprise plan. ' + CHECK, 'about 20 minutes'], [
      ['Install the Claude desktop app on the Mac and sign in.', win('Claude for Mac', ['Download and open', 'Sign in'], 1)],
      ['Make a new folder, for example "GTA". Put a copy of the project in it. Not your whole home folder. Ask the assistant how to copy it.', flow('GitHub', 'copy', 'GTA folder')],
      ['In the app open <b>Settings</b>.', win('Claude', ['Chat', 'Projects', 'Settings'], 2)],
      ['Choose <b>Claude Code</b>, then <b>Remote Control</b>.', win('Settings', ['General', 'Claude Code', 'Remote Control'], 2)],
      ['Set the drop-down to "Continue and start new sessions" or "Only start new sessions".', win('Remote Control', ['Off', 'Continue and start new sessions', 'Folders'], 1)],
      ['Add your "GTA" folder to the <b>Folders</b> list.', win('Remote Control', ['Folders', '+ add: GTA'], 1)],
      ['Leave the app open and the Mac awake.', win('Your Mac', ['app open', 'not asleep'], 0)],
      ['In the chat write "Connect to my Mac folder". Approve the question that appears.', say('"Connect to my', 'Mac folder."')]], 'Read permission questions before you approve them. To stop, turn it off in the same Remote Control settings.'),
    ...thing('G. Blender, for 3D models', ['Better cars, buildings and people. You only need to save a model as one file ending in .glb.', 'Blender: ' + CHECK, 'about 30 minutes, after F'], [
      ['Install Blender from <b>blender.org</b> on the Mac.', addr('blender.org', '(Download)', 'the official site')],
      ['Open your model in it (or one you downloaded that you are allowed to use). Note where it came from.', win('Blender', ['File', 'Open', 'your model'], 1)],
      ['Open the <b>File</b> menu, then <b>Export</b>, then <b>glTF 2.0 (.glb/.gltf)</b>. Save it.', win('Blender: File, Export', ['Other formats', 'glTF 2.0 (.glb/.gltf)'], 1)],
      ['Put the .glb file in your "GTA" folder, or send it in the chat. Say where it came from.', flow('Blender', 'model.glb', 'GTA folder')],
      ['Optional: the official Blender connector lets the assistant work inside Blender. Ask it to walk you through it. It runs code on your Mac, so save your work first.', win('claude.ai/directory', ['search: Blender', 'Add'], 1)]], '<b>You do not need to learn:</b> modelling, sculpting, rigging, materials, lighting, animation or rendering.'),
    ...thing('H. Switch on visitor counting', ['You see how many people open the game.', CHECK, '5 minutes'], [
      ['Sign in to Vercel and open the game project.', win('Vercel', ['your projects', 'gta-bedstuy'], 1)],
      ['Open the <b>Analytics</b> tab.', win('gta-bedstuy', ['Overview', 'Deployments', 'Analytics'], 2)],
      ['Switch <b>Web Analytics</b> on. Numbers appear after people visit.', win('Analytics', ['Web Analytics: ON'], 0)]]),
    ...thing('I. Download the Mac app', ['A full-screen version to play and to try. It holds the game as it was on the day it was built.', 'No charge for the download. The app is not signed by Apple.', '10 minutes'], [
      ['Sign in to GitHub. Open the project, then <b>Actions</b>.', win('GitHub: GTA-Bedstuy', ['Code', 'Pull requests', 'Actions'], 2)],
      ['Choose <b>native</b>, then the newest run.', win('Actions', ['native', 'newest run'], 1)],
      ['Under <b>Artifacts</b> at the bottom, download the file starting <b>gta-bedstuy-mac-arm64</b> (M1 Mac or newer). Unzip it.', win('Run', ['Artifacts', 'gta-bedstuy-mac-arm64'], 1)],
      ['Open the .dmg and drag the game to Applications. Double-click it. Mac says it cannot check it: click <b>Done</b>.', win('Warning', ['Move to Bin', 'Done'], 1)],
      ['Open the Apple menu, <b>System Settings</b>, <b>Privacy &amp; Security</b>. Click <b>Open Anyway</b>, then <b>Open</b>.', win('Privacy & Security', ['GTA Bed-Stuy was blocked', 'Open Anyway'], 1)]], 'Kept for 30 days. If there is no recent run, ask the assistant to start one.'),
    ...thing('J. Picture credits, and short answers', ['Picture credits: new loading art. Answers: we stop guessing.', 'Credits: ' + CHECK + ' Nothing is spent without your yes.', '5 minutes'], [
      ['Picture generator (Higgsfield): say yes or no to buying credits. If yes, say your limit.', say('"Yes, up to ...', 'or "No."')],
      ['Taco truck: its name reached us cut off, as "TACO FOR". Send the full name.', say('"The truck is called', '..."')],
      ['Buck and Flip voices: say which version you like.', say('"I like version ..."')],
      ['Clothes: whole outfits from other realistic bodies under the same head (our advice), yes or no.', say('"Outfits: yes."')],
      ['Your LinkedIn address for the credits, if you want it there.', say('"Add this link:', '..."')]]),
  ];
  const skills = [`<h2>3. "Skills" in plain words</h2>
  <p><b>A connector</b> lets the assistant use an outside service, such as your web host. <b>A skill</b> is a written set of instructions for one kind of job. <b>A plugin</b> is a bundle of both.</p>
  <svg viewBox="0 0 520 90" style="width:100%">${[['Skill', 'how to do a job'], ['Connector', 'a door to a service'], ['Plugin', 'a box of both']].map(([a, b], i) => R(6 + i * 175, 10, 158, 66, i === 2 ? HI : '#fff', 8) + T(85 + i * 175, 39, a, 17, 'middle') + T(85 + i * 175, 61, b, 12, 'middle')).join('')}</svg>
  <h3>This project uses now</h3><table><tr><th>What</th><th>For</th></tr><tr><td>GitHub</td><td>keeps the code, builds the Mac and PC apps</td></tr><tr><td>Vercel</td><td>puts the game online</td></tr><tr><td>"release-check" and "deploy" (our own skills)</td><td>test everything, then go live</td></tr><tr><td>Hugging Face</td><td>short free jobs on a graphics card</td></tr><tr><td>Context7</td><td>up-to-date manuals for the code</td></tr><tr><td>3D viewer</td><td>"Turn it around" on the review deck</td></tr></table>
  <h3>What would help next</h3><table><tr><th>What</th><th>Why</th><th>The catch</th></tr>
  <tr><td>Blender connector</td><td>shape models and see them</td><td>runs code on your Mac; needs F first</td></tr>
  <tr><td>Image generation (Higgsfield, or free Hugging Face)</td><td>loading art, posters</td><td>Higgsfield uses credits; the free one gives only minutes a day</td></tr>
  <tr><td>Voice service (ElevenLabs)</td><td>human-sounding radio and street voices</td><td>free plan: monthly limit, credit, no commercial use, invented voices only</td></tr>
  <tr><td>Model viewer</td><td>you judge a model before it goes in</td><td>already on the review deck; new models are added when asked</td></tr></table>
  <p class="dim" style="margin-top:3mm">To add one: claude.ai/customize/connectors, or claude.ai/customize/plugins. Read what it can do before you allow it. You do not have to add anything for the game to keep going.</p>`];
  return [cover, connected, ...things, ...skills];
}
