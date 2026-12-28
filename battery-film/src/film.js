// The film: two sets, six shots. seek(t) draws any moment from scratch, so frames can render in any order.
import * as THREE from 'three';
import { mesh, box, ball, pill, group, toon, matte, character, cat, cable, kidHair, oldHair, badge, ramp, ease, out, pop, mix, clamp } from './kit.js';

const T = await (await fetch('../timeline.json')).json();
const [W, H] = [1280, 720];
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
document.body.append(renderer.domElement);
const cam = new THREE.PerspectiveCamera(35, W / H, .05, 120);
const shoot = (p, l, fov = 35) => { cam.position.set(...p); cam.fov = fov; cam.updateProjectionMatrix(); cam.lookAt(...l); };
const mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));

const KID = { skin: 0xd99a6c, top: 0xf6b21b, pants: 0x2f6f73, shoe: 0xf2efe6, brow: '#7a2f1c', cheek: '#e0653f', hair: kidHair(0xb5432a) };
const GRANDPA = { skin: 0xe3ae86, top: 0x8c3f4d, pants: 0x5a4a42, shoe: 0x4a3230, brow: '#efe9df', cheek: '#dd7a5c', hair: oldHair(0xf3efe6), glasses: true };
const NEIGHBOR = { skin: 0x9a6243, top: 0x7a5bb0, pants: 0x3d3a55, shoe: 0xf2efe6, brow: '#2a1a18', cheek: '#b8543c',
  hair: h => { const m = toon(0x2c1d22); mesh(ball(.43), m, { line: .014, parent: h, at: [0, .1, -.1], scale: [1.08, .95, .95] }); mesh(ball(.17), m, { line: .014, parent: h, at: [0, .55, -.1] }); } };

function sun(scene, color, power, at, target, span, amb) {
  const s = new THREE.DirectionalLight(color, power); s.position.set(...at); s.target.position.set(...target); s.castShadow = true;
  s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -.0004; s.shadow.normalBias = .02; s.shadow.radius = 3;
  Object.assign(s.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: .1, far: 60 });
  scene.add(s, s.target, new THREE.HemisphereLight(...amb)); return s;
}
function wood(a, b, rep) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(0, i * 64, 512, 64); g.fillStyle = 'rgba(60,25,20,.35)'; g.fillRect(0, i * 64, 512, 3); g.fillRect((i * 197) % 512, i * 64, 3, 64); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// ---------- bedroom ----------
const room = new THREE.Scene(); room.background = new THREE.Color(0x243b55);
sun(room, 0xffd9a0, 3.1, [5, 5.5, 4.5], [0, .5, 0], 5, [0xb9cdf5, 0x7a4a3a, 1.35]);
mesh(new THREE.PlaneGeometry(12, 12), matte(0xffffff, { map: wood('#b9764a', '#c58456', 3) }), { rot: [-Math.PI / 2, 0, 0], parent: room });
mesh(box(12, 5, .1, .01), matte(0x5f9c97), { at: [0, 2.5, -1.75], parent: room });
mesh(box(.1, 5, 12, .01), matte(0x4f8a88), { at: [-2.9, 2.5, 0], parent: room });
mesh(box(12, .18, .08, .02), matte(0xf3e7d3), { at: [0, .09, -1.67], parent: room });
mesh(box(.08, .18, 12, .02), matte(0xf3e7d3), { at: [-2.82, .09, 0], parent: room });
// window on the back wall
mesh(box(1.5, 1.5, .08, .03), toon(0xf3e7d3), { at: [1.75, 2.15, -1.68], line: .014, parent: room });
mesh(new THREE.PlaneGeometry(1.26, 1.26), new THREE.MeshBasicMaterial({ color: 0xffdf9e }), { at: [1.75, 2.15, -1.63], shadow: false, parent: room });
for (const r of [0, Math.PI / 2]) mesh(box(.06, 1.3, .05, .01), toon(0xf3e7d3), { at: [1.75, 2.15, -1.61], rot: [0, 0, r], parent: room });
for (const s of [-1, 1]) for (let i = 0; i < 3; i++) mesh(pill(.085, 1.7), toon(0xe2694c), { at: [1.75 + s * (.8 + i * .13), 2.1, -1.55 + (i % 2) * .05], parent: room });
// bed: head at the left wall, feet toward +x
mesh(box(2.7, .3, 1.35, .08), toon(0x8a4f38), { at: [-1.25, .3, -.75], line: .016, parent: room });
mesh(box(.14, 1.15, 1.45, .06), toon(0x8a4f38), { at: [-2.62, .6, -.75], line: .016, parent: room });
mesh(box(2.55, .22, 1.25, .1), toon(0xf6efe2), { at: [-1.25, .54, -.75], line: .014, parent: room });
mesh(box(.62, .2, .95, .1), toon(0xffffff), { at: [-2.2, .73, -.75], rot: [0, 0, .25], line: .014, parent: room });
mesh(box(1.45, .3, 1.36, .14), toon(0x3f6fb5), { at: [-.68, .66, -.75], line: .016, parent: room });
mesh(box(.24, .33, 1.38, .1), toon(0xf6efe2), { at: [-1.4, .67, -.75], line: .014, parent: room });
// nightstand, lamp, poster, outlet
mesh(box(.6, .62, .55, .05), toon(0xa9603f), { at: [.62, .31, -1.35], line: .014, parent: room });
mesh(pill(.05, .2), toon(0xf3e7d3), { at: [.62, .76, -1.35], line: .012, parent: room });
mesh(new THREE.CylinderGeometry(.13, .23, .28, 28), toon(0xf6b21b, { emissive: 0x8a4a00, emissiveIntensity: .5 }), { at: [.62, 1.02, -1.35], line: .014, parent: room });
mesh(box(.85, 1.1, .03, .02), toon(0x2b2a4c), { at: [-1.25, 2.15, -1.68], line: .012, parent: room });
mesh(ball(.27), toon(0xf6b21b), { at: [-1.25, 2.2, -1.66], scale: [1, 1, .06], shadow: false, parent: room });
mesh(new THREE.TorusGeometry(.38, .022, 8, 50), toon(0xf6efe2), { at: [-1.25, 2.2, -1.64], rot: [1.2, .35, 0], shadow: false, parent: room });
mesh(box(3, .02, 1.7, .01), matte(0xe2694c), { at: [.8, .015, .95], parent: room });
mesh(box(2.7, .02, 1.4, .01), matte(0xf3d9b0), { at: [.8, .022, .95], parent: room });
mesh(box(.24, .3, .04, .03), toon(0xffffff), { at: [1.15, .42, -1.67], line: .01, parent: room });
cable(room, [[1.15, .4, -1.6], [1.3, .1, -1.35], [1.35, .04, -.6], [.6, .05, -.02], [.95, .05, .45], [1.2, .06, .62], [1.2, .14, .8]]);

const kidBed = character(room, KID);
kidBed.root.position.set(-1.72, .72, -.75);
const kitty = cat(room); kitty.root.position.set(1.25, .02, .85); kitty.root.scale.setScalar(1.05);
// charging glow at the cat's end of the cable
const glow = mesh(new THREE.TorusGeometry(.6, .014, 8, 60), new THREE.MeshBasicMaterial({ color: 0x37d67a, transparent: true, toneMapped: false }), { rot: [-Math.PI / 2, 0, 0], at: [1.25, .05, .9], shadow: false, parent: room });

// ---------- street ----------
const street = new THREE.Scene(); street.background = new THREE.Color(0x8fd0ee); street.fog = new THREE.Fog(0xbfe3ee, 16, 48);
const sunS = sun(street, 0xfff0cf, 3.2, [6, 9, 7], [0, 0, 0], 9, [0xcfe6ff, 0x8a8a5a, 1.3]);
mesh(new THREE.PlaneGeometry(140, 60), matte(0x87b85a), { rot: [-Math.PI / 2, 0, 0], at: [0, -.03, 0], parent: street });
mesh(box(120, .1, 2.6, .02), matte(0xe9d8b8), { at: [0, -.05, 0], parent: street });
for (let x = -30; x < 40; x += 1.3) mesh(box(.03, .012, 2.6, .005), matte(0xc9b48e), { at: [x, .002, 0], shadow: false, parent: street });
mesh(box(120, .04, 5, .01), matte(0x5d6070), { at: [0, -.06, 4.2], parent: street });
for (let x = -30; x < 40; x += 2.6) mesh(box(1.2, .012, .1, .005), matte(0xf6efe2), { at: [x, -.035, 4.2], shadow: false, parent: street });
const walls = [0xf2c879, 0xe98f6d, 0x9cc5c0, 0xf0dfc0, 0xd9849a], roofs = [0xa8483a, 0x5b4a6d, 0x9a4a35, 0x3f6d78, 0x7d3c44];
for (let i = 0; i < 9; i++) {
  const x = -15 + i * 4.3, k = i % 5, h = 2.9 + (i * 7 % 4) * .35, g = group(street, [x, 0, -5]);
  mesh(box(3.5, h, 3, .05), toon(walls[k]), { at: [0, h / 2, 0], line: .022, parent: g });
  const r = mesh(new THREE.CylinderGeometry(.02, 2.05, 1.5, 4), toon(roofs[k]), { at: [0, h + .72, 0], rot: [0, Math.PI / 4, 0], line: .022, parent: g }); r.scale.set(1.35, 1, 1.35);
  mesh(box(.8, 1.5, .08, .04), toon(roofs[(k + 2) % 5]), { at: [-.9, .75, 1.52], line: .014, parent: g });
  mesh(ball(.045), toon(0xf6b21b), { at: [-.62, .75, 1.6], parent: g });
  for (const [wx, wy] of [[.75, 1.15], [.75, 2.35], [-.9, 2.35]]) {
    mesh(box(.86, .8, .08, .03), toon(0xfbf4e6), { at: [wx, wy, 1.52], line: .012, parent: g });
    mesh(box(.68, .62, .08, .02), toon(0x6fa9cc), { at: [wx, wy, 1.54], parent: g });
    mesh(box(.05, .64, .03, .01), toon(0xfbf4e6), { at: [wx, wy, 1.59], parent: g });
    mesh(box(.9, .14, .2, .04), toon(0x8a4f38), { at: [wx, wy - .48, 1.62], line: .01, parent: g });
    for (let q = -2; q < 3; q++) mesh(ball(.075), toon(q % 2 ? 0xe2694c : 0x5c9a4c), { at: [wx + q * .16, wy - .38, 1.64], parent: g });
  }
}
function tree(x, z, s) {
  const g = group(street, [x, 0, z]); g.scale.setScalar(s);
  mesh(new THREE.CylinderGeometry(.11, .16, 1.5, 14), toon(0x8a4f38), { at: [0, .75, 0], line: .016, parent: g });
  [[0, 2.1, 0, .72], [-.5, 1.8, .1, .5], [.52, 1.85, .05, .52], [.1, 2.6, -.1, .5]].forEach(([a, b, c, r], i) => mesh(ball(r), toon(i % 2 ? 0x5c9a4c : 0x6fae55), { at: [a, b, c], line: .018, parent: g }));
}
[[-9.5, -1.9, 1], [-3.2, -2, 1.1], [4, -2.3, .95], [9.6, -1.9, 1.1], [14, -2, 1]].forEach(a => tree(...a));
for (const x of [-20, -8, 4, 16, 27]) mesh(ball(4.5), matte(0x7fb069), { at: [x, -.4, -17], scale: [2, 1.05, 1], shadow: false, parent: street });
const clouds = [[-9, 9, -20], [3, 10.5, -22], [13, 8.6, -20]].map(p => { const g = group(street, p); [[0, 0, 1.3], [1.4, -.2, .95], [-1.3, -.25, .9]].forEach(([x, y, r]) => mesh(ball(r), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), { at: [x, y, 0], scale: [1.3, .72, .6], shadow: false, parent: g })); return g; });
// low fence the neighbour stands behind
for (let x = -2.4; x < 3; x += .28) mesh(box(.16, .75, .06, .05), toon(0xfbf4e6), { at: [x, .37, -1.55], line: .011, parent: street });
mesh(box(5.5, .09, .05, .02), toon(0xfbf4e6), { at: [.25, .5, -1.6], parent: street });
const neighbor = character(street, NEIGHBOR); neighbor.root.position.set(1.45, .08, -2.05); neighbor.bat.set(88);
// stairs up from the left
for (let i = 0; i < 4; i++) mesh(box(.5, .16 * (4 - i), 1.7, .03), toon(0xd8c3a0), { at: [-5.9 + i * .45, .08 * (4 - i), 0], line: .013, parent: street });
// bench
const bench = group(street, [6, 0, -.55]);
for (let i = 0; i < 3; i++) { mesh(box(2.3, .07, .16, .03), toon(0xb5673f), { at: [0, .5, -.2 + i * .19], line: .012, parent: bench }); if (i < 2) mesh(box(2.3, .16, .06, .03), toon(0xb5673f), { at: [0, .8 + i * .22, -.36], line: .012, parent: bench }); }
for (const s of [-1, 1]) { mesh(box(.09, .5, .55, .03), toon(0x3a3550), { at: [s * .95, .25, 0], line: .012, parent: bench }); mesh(box(.09, .75, .07, .03), toon(0x3a3550), { at: [s * .95, .8, -.4], line: .012, parent: bench }); }
const kid = character(street, KID), grandpa = character(street, GRANDPA);
const sparks = Array.from({ length: 7 }, () => mesh(ball(.035), new THREE.MeshBasicMaterial({ color: 0x9dffc4, toneMapped: false }), { shadow: false, parent: street }));

// floating cost label ("-2%")
function costLabel() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, toneMapped: false, fog: false })); s.scale.set(.95, .475, 1); street.add(s);
  let last; return { s, show(txt, p, k) { s.visible = k > 0 && k < 1; if (!s.visible) return; if (txt !== last) { last = txt; g.clearRect(0, 0, 512, 256); g.font = '900 170px Inter, "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 40; g.strokeStyle = '#3a1f2b'; g.strokeText(txt, 256, 132); g.fillStyle = '#ff6a5a'; g.fillText(txt, 256, 132); tex.needsUpdate = true; }
    s.position.set(p[0], p[1] + out(k) * .3, p[2]); const z = pop(k * 3); s.scale.set(.95 * z, .475 * z, 1); s.material.opacity = 1 - ramp(k, .75, 1); } };
}
const cost = costLabel();

const blinkAt = (t, ...at) => at.some(a => t > a && t < a + .13) ? .05 : 1;
/** talking and thinking poses are eased with ramps; t is seconds inside the shot, d its length */
const SHOTS = {
  bed(t, d) {
    kidBed.legs.forEach(l => l.hip.visible = false); // under the blanket
    const up = pop((t - d * .6) / .75), wake = t > d * .56;
    kidBed.root.rotation.set(0, Math.PI / 2, 0); kidBed.body.rotation.x = mix(-1.32, -.12, up); kidBed.body.position.y = mix(.1, .02, up);
    for (const i of [0, 1]) { kidBed.leg(i, 1.45 + kidBed.body.rotation.x, 0); kidBed.arm(i, mix(.1, .55, up), .25, .5); }
    kidBed.head.rotation.set(mix(.25, .05, up) + Math.sin(t * 2.2) * .02, mix(.35, .5, up), 0);
    kidBed.face(wake ? { open: blinkAt(t, d * .8) * mix(.4, 1.1, up), lift: up, mouth: -.1, look: [.3, 0] } : { open: 0, mouth: .5 });
    kidBed.bat.set(9, 1); kitty.bat.set(100);
    const k = ease(t / d); shoot(mix3([3.2, 2.15, 4.6], [1.5, 1.7, 3.2], k), mix3([-.5, .9, -.7], [-1.2, 1.1, -.75], k), 34);
  },
  badge(t, d) {
    this.bed(99, 100); const look = ramp(t, .3, .7), hit = d * .72;
    kidBed.root.rotation.y = Math.PI / 2; kidBed.head.rotation.set(mix(0, .42, look), mix(.4, .15, look), 0);
    const shock = pop((t - hit) / .45);
    kidBed.face({ open: blinkAt(t, 1.1, 2.7) * mix(.8, 1.25, clamp(shock)), look: [0, mix(-.9, -1, look)], brow: mix(0, -.8, clamp(shock)), lift: clamp(shock), mouth: mix(.3, -.7, ramp(t, 1.2, hit)) });
    kidBed.bat.set(9, t < hit ? 1 : .78 + .22 * Math.cos((t - hit) * 11));
    const k = ease(t / d), push = clamp(shock) * .22; shoot(mix3([1.05, 1.5, .5], [.62 - push, 1.38, .05 - push], k), [-1.5, 1.24, -.74], 33);
  },
  cat(t, d) {
    this.bed(99, 100); const b = Math.sin(t * 2.4); kitty.root.scale.set(1.05, 1.05 * (1 + b * .025), 1.05); kitty.head.rotation.z = b * .03;
    kidBed.face({ open: 1, look: [.6, -.6], brow: .7, mouth: -.6 }); kidBed.head.rotation.set(.12, .55, 0); kitty.bat.set(100);
    const p = (t * .8) % 1; glow.visible = true; glow.scale.setScalar(.75 + p * .6); glow.material.opacity = .9 * (1 - p);
    const k = ease(t / d); shoot(mix3([2.5, .62, 3.2], [2.2, .85, 2.75], k), mix3([.75, .42, .4], [.5, .55, .2], k), 36);
  },
  walk(t, d) {
    const x = mix(-5.7, 1.2, t / d), stairs = 1 - clamp((x + 6.1) / 2.0), y = Math.max(0, Math.ceil(stairs * 4 - .15)) * .16;
    kid.root.position.set(x, y, .15); kid.root.rotation.y = Math.PI / 2 - .35; kid.walk(t * 9.5, .55); kid.body.rotation.x = .16;
    const s1 = d * .42, s2 = d * .8, wave = ramp(t, s2 - .55, s2 - .2) * (1 - ramp(t, s2 + .75, s2 + 1.1));
    const p = t < s1 ? 9 : t < s2 ? 7 : 3; kid.bat.set(p, p < 5 ? .78 + .22 * Math.cos(t * 12) : 1);
    if (wave > 0) kid.arm(1, mix(.2, 2.6, wave), .5 + Math.sin(t * 16) * .22 * wave, .35);
    kid.head.rotation.set(.12 - wave * .1, wave * .9, 0);
    kid.face({ open: blinkAt(t, 1.4) * mix(.75, 1, wave), look: [wave * .8, -.2], brow: -.5, mouth: mix(-.5, .7, wave), lift: wave });
    neighbor.arm(0, 0, .12, .2); neighbor.arm(1, 2.7, .45 + Math.sin(t * 12) * .25, .3); neighbor.root.rotation.y = -.25 + ramp(t, 0, d) * .5; neighbor.face({ open: blinkAt(t, 2.2), look: [-.4, 0], mouth: 1, lift: .6 });
    const q = t < s2 - .1 ? (t - s1) / 1.1 : (t - s2) / 1.1; cost.show(t < s2 - .1 ? '-2%' : '-4%', [x + .1, y + 2.25, .3], q);
    shoot([x + 1.0 + t / d * .5, 1.55, 5.3], [x + .35, 1.12, -.2], 34);
  },
  seated(c, x) { c.root.position.set(x, 0, -.5); c.root.rotation.y = 0; c.body.position.y = .56; for (const i of [0, 1]) c.leg(i, 1.5, 1.45); },
  bench(t, d) {
    this.seated(kid, 5.53); this.seated(grandpa, 6.57); const reach = ramp(t, .25, .95), up = ramp(t, d * .5, d * .88);
    kid.root.rotation.y = .12; grandpa.root.rotation.y = -.16;
    kid.body.rotation.x = mix(.22, 0, up); kid.head.rotation.set(mix(.35, 0, up), mix(0, .5, ramp(t, d * .42, d * .6)), 0);
    grandpa.head.rotation.set(.12, -.32 * reach, 0); grandpa.arm(1, .5, .1, .8); kid.arm(0, .5, .1, .8);
    grandpa.arm(0, mix(.35, .62, reach), mix(.1, .52, reach), .55); kid.arm(1, mix(.35, .62, reach), mix(.1, .52, reach), .55);
    const pct = mix(3, 25, up); kid.bat.set(pct, pct < 5 ? .78 + .22 * Math.cos(t * 12) : 1); grandpa.bat.set(55 - pct);
    kid.face({ open: blinkAt(t, 1.2) * mix(.5, 1.12, up), look: [mix(0, .8, reach), mix(-.8, .1, up)], brow: mix(-.7, 0, up), lift: up, mouth: mix(-.6, 1, up) });
    grandpa.face({ open: blinkAt(t, 2.1) * .9, look: [-.8, -.1], mouth: .8, lift: .3 });
    sparks.forEach((s, i) => { const k = (t * 1.1 + i / 7) % 1; s.visible = up > 0 && up < 1; s.position.set(mix(6.42, 5.7, k), mix(.92, .84, k) + Math.sin(k * 9 + i) * .07 + .05, .05); s.scale.setScalar(Math.sin(k * Math.PI) * 1.3); });
    const k = ease(t / d); shoot(mix3([6.05, 1.5, 4.3], [6.02, 1.38, 3.35], k), [6.05, 1.13, -.4], 34);
  },
  grandpa(t, d) {
    this.bench(99, 100); sparks.forEach(s => s.visible = false); 
    const fall = ramp(t, .15, 1.35), p = mix(30, 14, fall); kid.bat.set(55 - p); grandpa.bat.set(p, p < 15.5 && t > 1.5 ? .78 + .22 * Math.cos((t - 1.5) * 7) : 1);
    const calm = ramp(t, 1.5, 2.1); grandpa.head.rotation.set(mix(.1, .16, calm), -.3, 0); grandpa.arm(1, .1, .3, .3);
    grandpa.face({ open: blinkAt(t, .9) * mix(.9, .55, calm), look: [-.8, -.1], mouth: .9, brow: -.25 });
    kid.face({ open: 1.1, look: [.7, .2], mouth: 1, lift: .6 });
    const k = ease(t / d); shoot(mix3([6.75, 1.3, 2.3], [6.72, 1.25, 1.75], k), mix3([6.42, 1.08, -.4], [6.46, 1.1, -.4], k), 34);
  },
};

window.seek = t => {
  t = clamp(t, 0, T.duration - .001);
  const s = [...T.shots].reverse().find(s => t >= s.start - 1e-6), scene = ['bed', 'badge', 'cat'].includes(s.id) ? room : street;
  glow.visible = false; cost.s.visible = false; sparks.forEach(p => p.visible = false);
  for (const c of [kid, grandpa, neighbor]) c.body.rotation.set(0, 0, 0);
  clouds.forEach((c, i) => c.position.x = [-9, 3, 13][i] + t * .12);
  const seat = s.id === 'bench' || s.id === 'grandpa'; grandpa.root.visible = seat; neighbor.root.visible = !seat;
  sunS.target.position.x = seat ? 6 : 0; sunS.position.x = seat ? 12 : 6;
  SHOTS[s.id](t - s.start, s.dur); renderer.render(scene, cam);
};
window.duration = T.duration; window.fps = T.fps; window.ready = true; window.seek(0);
