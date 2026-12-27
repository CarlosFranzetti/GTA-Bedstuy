/** LOSFIESTA, for the picture scripts: his body, made by the game's own code from cameo/losfiesta. */
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { adoptRocket, buildRocketPerson, readBakedHands, rocketCount, rocketTemplate, type RocketEntry } from '@/entities/models/rocketPeople';
import { AnimController } from '@/entities/anim/controller';
import { PLAYER_GAIT } from '@/entities/anim/gait';
import { groundAt } from '@/world/Ground';
import * as THREE from 'three';
import type { HumanModel } from '@/entities/models/humanModel';
import { gearCart, holdOn } from './berserker-cart';
/** Berserker Berkshire on the move with his cart behind him */
export async function berserkerPulling(x: number, z: number, yaw: number, frames = 7) {
  const b = await losFiesta(x, z, yaw, 1.5, 'berserker'), cart = gearCart(); for (let k = 0; k < frames; k++) b.anim.update(1 / 60, { speed: 1.1 });
  const g = new THREE.Group(), y = groundAt(x, z); cart.position.set(-0.27, 0, 0.3); g.add(cart); g.position.set(x, y, z); g.rotation.y = yaw; g.updateMatrixWorld(true);
  const at = (v: THREE.Vector3): THREE.Vector3 => v.applyMatrix4(g.matrixWorld), dir = (v: THREE.Vector3): THREE.Vector3 => v.applyQuaternion(g.quaternion);
  holdOn(b.model as unknown as HumanModel, 1, at(new THREE.Vector3(-0.12, 0.95, 0.4)), dir(new THREE.Vector3(0.6, 0, 0.8))); const all = new THREE.Group(); all.add(b.group, g); return { group: all };
}
export async function losFiesta(x: number, z: number, yaw: number, seconds = 1.5, who = 'losfiesta') {
  const entry = (await (await fetch(`/cameo/${who}/index.json`)).json())[0] as RocketEntry; let at = -1;
  for (let i = 0; i < rocketCount(); i++) if (rocketTemplate(i).entry.name === entry.name) at = i;
  if (at < 0) { const l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder); const g = await l.loadAsync(`/cameo/${who}/` + entry.file); adoptRocket(entry, g.scene, await readBakedHands(g)); at = rocketCount() - 1; }
  const m = buildRocketPerson(at)!, a = new AnimController(m, PLAYER_GAIT); for (let k = 0; k < seconds * 60; k++) a.update(1 / 60, { speed: 0 });
  m.group.position.set(x, groundAt(x, z), z); m.group.rotation.y = yaw; m.group.updateMatrixWorld(true); return { group: m.group, anim: a, model: m };
}
