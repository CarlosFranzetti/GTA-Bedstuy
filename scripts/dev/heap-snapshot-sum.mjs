// STOPS6: sums a Chrome .heapsnapshot (any size: read in pieces, never one JSON.parse) by kind of object and by holder.
//   node --max-old-space-size=6000 scripts/dev/heap-snapshot-sum.mjs <file.heapsnapshot> [out.json] [--min 1.5]
// byKind: self bytes by constructor (objects), by internal kind (arrays, strings, numbers, code).
// holders: a breadth-first tree from the roots (weak links left out); a node's "under" is the self bytes of everything first
//   reached through it. Listed where the bytes fan out (no single child holds 80 percent). This is close to, not the same as,
//   the retained size the browser's own tool shows. `native` nodes (array buffer stores) are outside the script heap: listed apart.
import { openSync, readSync, fstatSync, writeFileSync } from 'node:fs';
const file = process.argv[2], outFile = process.argv[3] && !process.argv[3].startsWith('--') ? process.argv[3] : '';
const minMB = Number(process.argv.includes('--min') ? process.argv[process.argv.indexOf('--min') + 1] : 1.5);
const fd = openSync(file, 'r'), size = fstatSync(fd).size, CH = 32 << 20;
let pos = 0, buf = Buffer.alloc(0), off = 0;
const more = () => { if (pos >= size) return false; const b = Buffer.alloc(Math.min(CH, size - pos)); readSync(fd, b, 0, b.length, pos); pos += b.length; buf = off < buf.length ? Buffer.concat([buf.subarray(off), b]) : b; off = 0; return true; };
const seek = (needle) => { for (;;) { const i = buf.indexOf(needle, off); if (i >= 0) { const head = buf.subarray(off, i); off = i + needle.length; return head; } if (buf.length - off > needle.length) off = buf.length - needle.length; if (!more()) throw new Error('not found: ' + needle); } };
more();
// the header up to the node list
const headEnd = buf.indexOf('"nodes":['); const meta = JSON.parse(buf.subarray(0, headEnd).toString() + '"x":0}').snapshot; off = headEnd + 9;
const NF = meta.meta.node_fields, EF = meta.meta.edge_fields, nN = meta.node_count, nE = meta.edge_count;
const ints = (count) => { const o = new Uint32Array(count); let k = 0, v = 0, has = false; for (;;) { for (; off < buf.length; off++) { const c = buf[off]; if (c >= 48 && c <= 57) { v = v * 10 + (c - 48); has = true; } else { if (has) { o[k++] = v; v = 0; has = false; } if (c === 93) { off++; return o; } } } if (!more()) throw new Error('list cut short'); } };
const nodes = ints(nN * NF.length); seek('"edges":['); const edges = ints(nE * EF.length);
seek('"strings":[');
const strings = []; { let inStr = false, esc = false, parts = [], start = -1, len = 0;
  for (;;) { for (; off < buf.length; off++) { const c = buf[off]; if (!inStr) { if (c === 34) { inStr = true; start = off; len = 0; parts = []; } else if (c === 93) { off = buf.length; pos = size; break; } } else if (esc) esc = false; else if (c === 92) esc = true; else if (c === 34) { inStr = false; const piece = buf.subarray(start, off + 1); len += piece.length; if (len > 4096) strings.push('<long string, ' + len + ' bytes>'); else { parts.push(piece); try { strings.push(JSON.parse(Buffer.concat(parts).toString())); } catch { strings.push('?'); } } } }
    if (inStr) { const piece = buf.subarray(start); len += piece.length; if (len <= 4096) parts.push(Buffer.from(piece)); start = 0; }
    off = buf.length; if (!more()) break; if (inStr) start = 0; } }
const nf = NF.length, ef = EF.length, T = NF.indexOf('type'), NM = NF.indexOf('name'), SS = NF.indexOf('self_size'), EC = NF.indexOf('edge_count');
const nodeTypes = meta.meta.node_types[T], edgeTypes = meta.meta.edge_types[EF.indexOf('type')], ET = EF.indexOf('type'), EN = EF.indexOf('name_or_index'), TO = EF.indexOf('to_node');
const MB = (b) => +(b / 1048576).toFixed(2);
const typeOf = (i) => nodeTypes[nodes[i * nf + T]], nameOf = (i) => strings[nodes[i * nf + NM]] ?? '?', selfOf = (i) => nodes[i * nf + SS];
// 1. by kind
const kind = new Map(); let heap = 0, native = 0;
const kindOf = (i) => { const t = typeOf(i), n = nameOf(i); if (t === 'object') return n; if (t === 'native') return 'native: ' + n.slice(0, 40); if (t === 'string' || t === 'concatenated string' || t === 'sliced string') return '(string)'; if (t === 'number') return '(heap number)'; if (t === 'code') return '(code) ' + (n.startsWith('(') ? n : ''); if (t === 'closure') return '(closure)'; if (t === 'array' || t === 'hidden' || t === 'object shape' || t === 'synthetic') return `(${t}) ${n.startsWith('(') || n.startsWith('system') ? n.slice(0, 48) : ''}`; return `(${t})`; };
for (let i = 0; i < nN; i++) { const s = selfOf(i); if (typeOf(i) === 'native') native += s; else heap += s; const k = kindOf(i), e = kind.get(k) ?? [0, 0]; e[0] += s; e[1]++; kind.set(k, e); }
// 2. breadth-first tree
const first = new Uint32Array(nN + 1); for (let i = 0; i < nN; i++) first[i + 1] = first[i] + nodes[i * nf + EC];
const parent = new Int32Array(nN).fill(-1), pEdge = new Int32Array(nN).fill(-1), order = new Uint32Array(nN); let qh = 0, qt = 0;
parent[0] = 0; order[qt++] = 0;
const weak = edgeTypes.indexOf('weak'), shortcut = edgeTypes.indexOf('shortcut');
while (qh < qt) { const i = order[qh++]; for (let e = first[i]; e < first[i + 1]; e++) { const t = edges[e * ef + ET]; if (t === weak || t === shortcut) continue; const j = edges[e * ef + TO] / nf; if (parent[j] >= 0) continue; parent[j] = i; pEdge[j] = e; order[qt++] = j; } }
const under = new Float64Array(nN), big = new Float64Array(nN), underNative = new Float64Array(nN);
for (let k = qt - 1; k >= 0; k--) { const i = order[k]; if (typeOf(i) === 'native') underNative[i] += selfOf(i); else under[i] += selfOf(i); if (k === 0) break; const p = parent[i]; under[p] += under[i]; underNative[p] += underNative[i]; if (under[i] > big[p]) big[p] = under[i]; }
const edgeName = (e) => { const t = edgeTypes[edges[e * ef + ET]], v = edges[e * ef + EN]; if (t === 'element' || t === 'hidden') return '[]'; const s = strings[v] ?? '?'; return t === 'context' ? `{${s}}` : t === 'internal' ? `<${s}>` : '.' + s; };
const path = (i) => { const o = []; let last = ''; for (let x = i, n = 0; x !== 0 && n < 400; x = parent[x], n++) { const s = edgeName(pEdge[x]); if (s === '[]' && last === '[]') continue; if (/^<(elements|properties|table|map|context|code|shared|feedback_cell|extension|previous|scope_info|backing_store|script|data)\w*>$/.test(s)) continue; o.push(s); last = s; } return o.reverse().slice(-14).join(''); };
const min = minMB * 1048576, holders = [];
for (let k = 0; k < qt; k++) { const i = order[k]; if (under[i] < min) continue; if (big[i] > under[i] * 0.8) continue; holders.push([MB(under[i]), MB(underNative[i]), `${typeOf(i)} ${nameOf(i).slice(0, 40)}`, path(i)]); }
holders.sort((u, v) => v[0] - u[0]);
// 3. by nearest named owner on the tree: a class instance (not Object, Array, Map, Set) or a variable of a closure
const plain = new Set(['Object', 'Array', 'Map', 'Set', 'WeakMap', 'Float32Array', 'Uint16Array', 'Uint32Array', 'Uint8Array', 'Float64Array', 'Int16Array', 'Int8Array', 'Int32Array', 'ArrayBuffer', 'Uint8ClampedArray']);
const owner = new Array(nN), byOwner = new Map(), byVar = new Map(), varOf = new Array(nN);
for (let k = 0; k < qt; k++) { const i = order[k]; if (k === 0) { owner[i] = '(roots)'; varOf[i] = '(roots)'; continue; }
  const p = parent[i], t = typeOf(i), n = nameOf(i);
  owner[i] = t === 'object' && !plain.has(n) && !n.startsWith('system') ? n : owner[p];
  const et = edgeTypes[edges[pEdge[i] * ef + ET]];
  varOf[i] = et === 'context' ? `{${strings[edges[pEdge[i] * ef + EN]]}}` : varOf[p];
  if (t !== 'native') { const s = selfOf(i); byOwner.set(owner[i], (byOwner.get(owner[i]) ?? 0) + s); byVar.set(varOf[i], (byVar.get(varOf[i]) ?? 0) + s); } }
const topN = (m, n) => [...m.entries()].sort((u, v) => v[1] - u[1]).slice(0, n).map(([k, v]) => [MB(v), k]);
const report = { file, nodes: nN, edges: nE, heapMB: MB(heap), nativeMB: MB(native), unreachedMB: MB(heap - under[0]),
  byKind: [...kind.entries()].sort((u, v) => v[1][0] - u[1][0]).slice(0, 70).map(([k, v]) => [MB(v[0]), v[1], k]),
  byOwnerClass: topN(byOwner, 60), byClosureVariable: topN(byVar, 70), holders: holders.slice(0, 140) };
if (outFile) writeFileSync(outFile, JSON.stringify(report));
// --under <end of a holder's path> [--depth 3]: what is under that one node, by kind and by the first links below it
if (process.argv.includes('--under')) {
  const want = process.argv[process.argv.indexOf('--under') + 1], depth = Number(process.argv.includes('--depth') ? process.argv[process.argv.indexOf('--depth') + 1] : 3);
  let root = -1; for (let k = 0; k < qt && root < 0; k++) { const i = order[k]; if (under[i] > 65536 && path(i).endsWith(want)) root = i; }
  if (root < 0) { console.log('no node with a path ending in ' + want); process.exit(1); }
  const rel = new Array(nN), dep = new Int32Array(nN).fill(-1), kinds = new Map(), paths = new Map(); dep[root] = 0; rel[root] = '';
  for (let k = 0; k < qt; k++) { const i = order[k]; if (i !== root) { const p = parent[i]; if (dep[p] < 0) continue; dep[i] = dep[p] + 1; const s = edgeName(pEdge[i]); rel[i] = dep[i] <= depth ? (s === '[]' && rel[p].endsWith('[]') ? rel[p] : rel[p] + s) : rel[p]; }
    const s = selfOf(i), nat = typeOf(i) === 'native'; const kk = kindOf(i), e = kinds.get(kk) ?? [0, 0]; e[0] += s; e[1]++; kinds.set(kk, e);
    const pe = paths.get(rel[i]) ?? [0, 0, 0]; if (nat) pe[1] += s; else pe[0] += s; pe[2]++; paths.set(rel[i], pe); }
  console.log(`UNDER ${path(root)}: ${MB(under[root])} MB, native ${MB(underNative[root])} MB`);
  for (const [k, v] of [...kinds].sort((u, v) => v[1][0] - u[1][0]).slice(0, 30)) console.log(MB(v[0]) + '\t' + v[1] + '\t' + k);
  console.log('by the first links below it (MB, MB native, nodes, links)');
  for (const [k, v] of [...paths].sort((u, v) => v[1][0] + v[1][1] - u[1][0] - u[1][1]).slice(0, 60)) console.log(MB(v[0]) + '\t' + MB(v[1]) + '\t' + v[2] + '\t' + k);
  process.exit(0);
}
console.log(`heap ${report.heapMB} MB in ${nN} nodes; native (outside the script heap) ${report.nativeMB} MB`);
console.log('\nBY KIND (MB, count, kind)'); for (const r of report.byKind.slice(0, 45)) console.log(r.join('\t'));
console.log('\nBY NEAREST CLASS INSTANCE ABOVE (MB)'); for (const r of report.byOwnerClass.slice(0, 40)) console.log(r.join('\t'));
console.log('\nBY NEAREST CLOSURE VARIABLE ABOVE (MB)'); for (const r of report.byClosureVariable.slice(0, 50)) console.log(r.join('\t'));
console.log('\nHOLDERS (MB under, MB native under, node, path)'); for (const r of report.holders.slice(0, 90)) console.log(r.join('\t'));
