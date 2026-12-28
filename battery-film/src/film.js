// The film: two sets, seventeen shots (cut times in cuts.json). seek(t) draws any moment from scratch, so frames can render in any order.
import * as THREE from 'three';
import { taper, boil, mesh, box, ball, pill, group, toon, matte, character, cat, cable, kidHair, oldHair, badge, ramp, ease, out, pop, mix, clamp } from './kit.js';

await document.fonts.load('900 40px Inter'); // bundled, so every computer draws the same numbers
const T = await (await fetch('../timeline.json')).json(), C = await (await fetch('../cuts.json')).json();
const CUTS = C.cuts.map(([id, start], i) => ({ id, start, dur: (C.cuts[i + 1]?.[1] ?? C.end) - start }));
const [W, H] = [1280, 720], Q = +(new URLSearchParams(location.search).get('q') ?? 1.5); // drawn on a 1280x720 layout, output at Q times that (1920x1080)
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Q); renderer.setSize(W, H); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
// what is seen (and exported) is this canvas: the render plus paper grain and a soft vignette
const view = document.createElement('canvas'); view.width = W * Q; view.height = H * Q; document.body.append(view); const pen = view.getContext('2d'); pen.scale(Q, Q);
const paper = document.createElement('canvas'); paper.width = W; paper.height = H;
{ const g = paper.getContext('2d'), im = g.createImageData(W, H); let q = 7; const rnd = () => (q = q * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < im.data.length; i += 4) { const v = 128 + (rnd() - .5) * 90; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); g.filter = 'blur(.7px)'; g.drawImage(paper, 0, 0); }
const vig = pen.createRadialGradient(W / 2, H * .46, H * .45, W / 2, H * .5, H * 1.08); vig.addColorStop(0, 'rgba(40,16,40,0)'); vig.addColorStop(1, 'rgba(40,16,40,.34)');
const cam = new THREE.PerspectiveCamera(35, W / H, .05, 120);
const shoot = (p, l, fov = 35) => { cam.position.set(...p); cam.fov = fov; cam.updateProjectionMatrix(); cam.lookAt(...l); };
const mix3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));

const KID = { skin: 0xd99a6c, top: 0xf6b21b, pants: 0x2f6f73, shoe: 0xf2efe6, brow: '#7a2f1c', cheek: '#e0653f', hair: kidHair(0xb5432a) };
const GRANDPA = { skin: 0xe3ae86, top: 0x8c3f4d, pants: 0x5a4a42, shoe: 0x4a3230, sole: 0x2e2024, brow: '#efe9df', cheek: '#dd7a5c', hair: oldHair(0xf3efe6), glasses: true };
const NEIGHBOR = { skin: 0x9a6243, top: 0x7a5bb0, pants: 0x3d3a55, shoe: 0xf2efe6, brow: '#2a1a18', cheek: '#b8543c',
  hair: h => { const m = toon(0x2c1d22); mesh(ball(.43), m, { line: .014, parent: h, at: [0, .1, -.1], scale: [1.08, .95, .95] }); mesh(ball(.17), m, { line: .014, parent: h, at: [0, .55, -.1] }); } };

function sun(scene, color, power, at, target, span, amb) {
  const s = new THREE.DirectionalLight(color, power); s.position.set(...at); s.target.position.set(...target); s.castShadow = true;
  s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -.0004; s.shadow.normalBias = .045; s.shadow.radius = 3;
  Object.assign(s.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: .1, far: 60 });
  const fill = new THREE.DirectionalLight(0xffe2c4, .75); fill.position.set(at[0] * -.3, 2, 8); scene.add(fill);
  const sky = new THREE.HemisphereLight(...amb); scene.add(s, s.target, sky); s.fill = fill; s.sky = sky; return s;
}
function drawing(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const morning = drawing(512, 512, g => {
  const s = g.createLinearGradient(0, 0, 0, 512); s.addColorStop(0, '#7cc3e6'); s.addColorStop(1, '#ffe3b0'); g.fillStyle = s; g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#fff'; [[110, 130, 46], [165, 120, 60], [225, 138, 42], [390, 80, 34], [430, 76, 42]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
  g.fillStyle = '#8fbf73'; g.beginPath(); g.ellipse(130, 520, 300, 170, 0, 0, 7); g.fill(); g.fillStyle = '#6fa95c'; g.beginPath(); g.ellipse(430, 540, 260, 150, 0, 0, 7); g.fill();
  g.lineWidth = 7; g.strokeStyle = '#3a1f2b'; g.fillStyle = '#e98f6d'; g.fillRect(300, 300, 120, 110); g.strokeRect(300, 300, 120, 110); g.fillStyle = '#a8483a'; g.beginPath(); g.moveTo(280, 304); g.lineTo(360, 226); g.lineTo(440, 304); g.closePath(); g.fill(); g.stroke();
});
const midnight = drawing(512, 512, g => {
  const s = g.createLinearGradient(0, 0, 0, 512); s.addColorStop(0, '#141a3c'); s.addColorStop(1, '#3a4a86'); g.fillStyle = s; g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#fff6d8'; for (let i = 0; i < 34; i++) { g.beginPath(); g.arc((i * 137) % 512, (i * 89) % 330, 1.5 + i % 3, 0, 7); g.fill(); }
  g.beginPath(); g.arc(150, 150, 62, 0, 7); g.fill(); g.fillStyle = '#1d2450'; g.beginPath(); g.arc(178, 134, 54, 0, 7); g.fill();
  g.fillStyle = '#26345e'; g.beginPath(); g.ellipse(130, 520, 300, 170, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(430, 540, 260, 150, 0, 0, 7); g.fill();
});
const planet = drawing(400, 520, (g, w, h) => {
  g.fillStyle = '#2b2a4c'; g.fillRect(0, 0, w, h); g.fillStyle = '#f6efe2'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc((i * 97) % w, (i * 151) % h, 1.5 + i % 3, 0, 7); g.fill(); }
  g.lineWidth = 9; g.strokeStyle = '#3a1f2b'; const ring = (a, b) => { g.save(); g.translate(200, 240); g.rotate(-.35); g.beginPath(); g.ellipse(0, 0, 160, 42, 0, a, b); g.lineWidth = 17; g.strokeStyle = '#f6efe2'; g.stroke(); g.restore(); };
  ring(Math.PI, Math.PI * 2); g.fillStyle = '#f6b21b'; g.beginPath(); g.arc(200, 240, 98, 0, 7); g.fill(); g.fillStyle = '#e2894c'; g.save(); g.clip(); g.fillRect(90, 262, 220, 20); g.fillRect(90, 205, 220, 13); g.restore(); ring(0, Math.PI);
  g.fillStyle = '#e2694c'; g.beginPath(); g.moveTo(290, 470); g.quadraticCurveTo(330, 370, 350, 440); g.fill();
});
function wood(a, b, rep) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? a : b; g.fillRect(0, i * 64, 512, 64); g.fillStyle = 'rgba(60,25,20,.35)'; g.fillRect(0, i * 64, 512, 3); g.fillRect((i * 197) % 512, i * 64, 3, 64); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// ---------- bedroom ----------
const room = new THREE.Scene(); room.background = new THREE.Color(0x243b55);
const sunR = sun(room, 0xffd9a0, 3.1, [5, 5.5, 4.5], [0, .5, 0], 5, [0xb9cdf5, 0x7a4a3a, 1.35]);
mesh(new THREE.PlaneGeometry(12, 12), matte(0xffffff, { map: wood('#b9764a', '#c58456', 3) }), { rot: [-Math.PI / 2, 0, 0], parent: room });
mesh(box(12, 5, .1, .01), matte(0x5f9c97), { at: [0, 2.5, -1.75], parent: room });
mesh(box(.1, 5, 12, .01), matte(0x4f8a88), { at: [-2.9, 2.5, 0], parent: room });
mesh(box(12, .18, .08, .02), matte(0xf3e7d3), { at: [0, .09, -1.67], parent: room });
mesh(box(.08, .18, 12, .02), matte(0xf3e7d3), { at: [-2.82, .09, 0], parent: room });
// window on the back wall
mesh(box(1.5, 1.5, .08, .03), toon(0xf3e7d3), { at: [1.75, 2.15, -1.68], line: .014, parent: room });
const pane = mesh(new THREE.PlaneGeometry(1.26, 1.26), new THREE.MeshBasicMaterial({ map: morning }), { at: [1.75, 2.15, -1.63], shadow: false, parent: room });
for (const r of [0, Math.PI / 2]) mesh(box(.06, 1.3, .05, .01), toon(0xf3e7d3), { at: [1.75, 2.15, -1.61], rot: [0, 0, r], parent: room });
for (const s of [-1, 1]) for (let i = 0; i < 3; i++) mesh(pill(.085, 1.7), toon(0xe2694c), { at: [1.75 + s * (.8 + i * .13), 2.1, -1.55 + (i % 2) * .05], parent: room });
// bed: head at the left wall, feet toward +x
mesh(box(2.7, .3, 1.35, .08), toon(0x8a4f38), { at: [-1.25, .3, -.75], line: .016, parent: room });
mesh(box(.14, 1.15, 1.45, .06), toon(0x8a4f38), { at: [-2.62, .6, -.75], line: .016, parent: room });
mesh(box(2.55, .22, 1.25, .1), toon(0xf6efe2), { at: [-1.25, .54, -.75], line: .014, parent: room });
mesh(box(.62, .2, .95, .1), toon(0xffffff), { at: [-2.2, .73, -.75], rot: [0, 0, .25], line: .014, parent: room });
// Blanket: a cloth sheet that is shaped by whoever lies under it, every frame.
const HIP = -1.14, MID = -.75;
const cloth = (nx, nz, mat, line) => { const g = new THREE.PlaneGeometry(1, 1, nx, nz); const m = mesh(g, mat, { line, parent: room }); m.frustumCulled = m.children[0].frustumCulled = false; return { g, nx, nz }; };
const gauss = (x, w) => Math.exp(-x * x / (w * w));
function clothY(x, z, up, breath) {
  const dz = z - MID, d = x - HIP;
  // lying: a low, round mound as wide as the body, easing down into the legs. sitting: just the lap
  const lying = (.42 + breath * .014 + Math.max(0, -d) * .2) * Math.exp(-Math.pow(dz / .37, 4)) * (1 - .55 * ramp(d, -.05, .5)) * (1 - ramp(d, .3, .75));
  const lap = .27 * gauss(dz, .3) * (1 - ramp(d, -.05, .34)), torso = mix(lying, lap, up);
  const legs = Math.max(gauss(dz - .13, .14), gauss(dz + .13, .14)) * .235 * ramp(d, -.05, .2) * (1 - ramp(d, .56, .72));
  const feet = Math.max(gauss(dz - .14, .115), gauss(dz + .14, .115)) * .31 * gauss(d - .56, .115);
  const folds = .013 * Math.sin(x * 9 + dz * 5 + Math.sin(dz * 7) * 1.4) + .009 * Math.sin(dz * 17 - x * 6);
  return .675 + Math.max(torso, legs, feet) + folds;
}
function drape(c, x0, x1, lift, up, breath) {
  const p = c.g.attributes.position; let n = 0;
  for (let j = 0; j <= c.nz; j++) for (let i = 0; i <= c.nx; i++, n++) {
    const u = i / c.nx, v = j / c.nz * 2 - 1, side = Math.abs(v), over = Math.max(0, side - .8) / .2, end = Math.max(0, u - .9) / .1;
    let x = mix(x0, x1, Math.min(u, .9) / .9), z = MID + Math.sign(v) * Math.min(side, .8) / .8 * .64;
    let y = clothY(x, z, up, breath) + lift;
    const hang = (.3 + .035 * Math.sin(x * 8 + v)) * over; z += Math.sign(v) * (.055 * Math.sin(Math.min(1, over * 2.5) * Math.PI / 2) + .02 * Math.sin(x * 14) * over); y -= hang;
    if (x1 > -.2) { x += .055 * Math.sin(Math.min(1, end * 2.5) * Math.PI / 2); y -= .26 * end * (1 - over); }
    const lip = Math.max(0, 1 - u * c.nx / 2); y -= lip * lip * .05;                                  // the leading edge rolls under
    p.setXYZ(n, x, y, z + Math.sign(v) * lift * Math.min(1, over * 3));
  }
  p.needsUpdate = true; c.g.computeVertexNormals();
}
const quilt = cloth(80, 72, toon(0x3f6fb5, { side: THREE.DoubleSide }), .016), sheet = cloth(12, 72, toon(0xffdf9a, { side: THREE.DoubleSide }), .014);
const setBlanket = (up, breath, tuck = 0) => { const e = mix(mix(-1.27, -1.56, tuck), -1.36, up); drape(quilt, e + .05, .02, 0, up, breath); drape(sheet, e, e + .24, .022, up, breath); };
// nightstand, lamp, poster, outlet
mesh(box(.6, .62, .55, .05), toon(0xa9603f), { at: [.62, .31, -1.35], line: .014, parent: room });
// plant on the chest of drawers
mesh(new THREE.CylinderGeometry(.13, .1, .2, 20), toon(0xf3e7d3), { at: [.62, .72, -1.35], line: .012, parent: room });
for (let i = 0; i < 7; i++) mesh(ball(.1), toon(i % 2 ? 0x5c9a4c : 0x6fae55), { at: [.62 + Math.cos(i * 2.1) * .1, .9 + (i % 3) * .09, -1.35 + Math.sin(i * 2.1) * .09], scale: [.8, 1.25, .8], line: .011, parent: room });
// bedside table at the head of the bed, with lamp and phone
const side = group(room, [-2.32, 0, .36]);
mesh(box(.7, .6, .56, .05), toon(0xa9603f), { at: [0, .3, 0], line: .014, parent: side });
mesh(box(.56, .2, .04, .03), toon(0xb96c48), { at: [0, .42, .28], line: .011, parent: side });
mesh(ball(.03), toon(0xf6b21b), { at: [0, .42, .32], line: .009, parent: side });
mesh(pill(.04, .16), toon(0xf3e7d3), { at: [-.19, .7, -.08], line: .012, parent: side });
const shade = mesh(new THREE.CylinderGeometry(.1, .18, .22, 28), toon(0xf6b21b, { emissive: 0x8a4a00, emissiveIntensity: .5 }), { at: [-.19, .93, -.08], line: .014, parent: side });
const phone = group(side, [.12, .6, .06]);
mesh(box(.24, .44, .035, .035), toon(0x2a2140), { at: [0, .22, 0], line: .012, parent: phone });
const phoneFace = (time, pct) => drawing(205, 400, g => {
  g.fillStyle = '#2f8f86'; g.fillRect(0, 0, 205, 400); g.fillStyle = '#58b8a6'; g.beginPath(); g.arc(150, 360, 130, 0, 7); g.fill();
  g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = '900 72px Inter, "DejaVu Sans", sans-serif'; g.font = `900 ${time.length > 4 ? 60 : 72}px Inter, "DejaVu Sans", sans-serif`; g.fillText(time, 102, 110);
  g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.roundRect(32, 190, 128, 70, 14); g.stroke(); g.fillRect(166, 212, 11, 26); g.fillStyle = '#9dffc4'; g.fillRect(42, 200, 108 * pct / 100, 50);
  g.fillStyle = '#fff'; g.font = '900 50px Inter, "DejaVu Sans", sans-serif'; g.fillText(pct + '%', 102, 322); }), phoneDay = phoneFace('7:00', 100), phoneNight = phoneFace('00:00', 62);
const phoneScreen = mesh(new THREE.PlaneGeometry(.205, .4), new THREE.MeshBasicMaterial({ toneMapped: false, map: phoneDay }), { at: [0, .22, .0195], shadow: false, parent: phone });
mesh(box(.85, 1.1, .03, .02), toon(0x2b2a4c), { at: [-1.25, 2.15, -1.68], line: .012, parent: room });
mesh(new THREE.PlaneGeometry(.77, 1.0), new THREE.MeshLambertMaterial({ map: planet }), { at: [-1.25, 2.15, -1.66], shadow: false, parent: room });
// drawer, books and slippers: signs that someone lives here
mesh(box(.48, .2, .04, .03), toon(0xb96c48), { at: [.62, .44, -1.07], line: .011, parent: room });
mesh(ball(.03), toon(0xf6b21b), { at: [.62, .44, -1.03], line: .009, parent: room });
[[0x3f8f8a, .05], [0xe2694c, .13], [0xf6efe2, .2]].forEach(([c, y], i) => mesh(box(.42 - i * .05, .07, .3, .015), toon(c), { at: [2.35, y, -1.25], rot: [0, .2 - i * .25, 0], line: .011, parent: room }));
mesh(box(3, .02, 1.7, .01), matte(0xe2694c), { at: [.8, .015, .95], parent: room });
mesh(box(2.7, .02, 1.4, .01), matte(0xf3d9b0), { at: [.8, .022, .95], parent: room });
mesh(box(.24, .3, .04, .03), toon(0xffffff), { at: [1.15, .42, -1.67], line: .01, parent: room });
const catCable = cable(room, [[1.15, .42, -1.62], [1.18, .4, -1.52], [1.24, .1, -1.38], [1.3, .035, -1], [1.0, .035, -.4], [.3, .035, .1], [-.05, .035, .7], [.05, .035, 1.35], [.4, .06, 1.55], [.68, .26, 1.4], [.9, .345, 1.18]]);
mesh(box(.12, .12, .1, .03), toon(0xf4f1ea), { at: [1.15, .42, -1.63], line: .01, parent: room });
const catPlug = mesh(box(.13, .085, .07, .025), toon(0xf6b21b), { at: [.955, .345, 1.165], rot: [0, .12, 0], line: .01, parent: room });

const kidBed = character(room, KID);
kidBed.root.position.set(HIP, .84, MID); kidBed.legs.forEach(l => l.hip.visible = false); // the blanket draws the legs
const kitty = cat(room); kitty.root.position.set(1.25, .02, .85); kitty.root.scale.setScalar(1.05);
// the same cat at midnight: only its head shows above the edge of the bed
const thief = cat(room); thief.root.children.forEach(c => c.visible = c === thief.head);
const thiefBody = group(thief.root); // stands on its hind legs, front paws on the mattress
mesh(pill(.2, .62), toon(0x6d6a86), { at: [0, -.52, -.02], line: .014, parent: thiefBody });
for (const q of [-1, 1]) { mesh(pill(.052, .2), toon(0x6d6a86), { at: [q * .15, -.24, -.16], rot: [-1.0, 0, 0], line: .012, parent: thiefBody }); mesh(ball(.062), toon(0xf3e6d8), { at: [q * .15, -.17, -.29], scale: [1, .75, 1.2], line: .011, parent: thiefBody }); }
const nightCable = mesh(new THREE.BufferGeometry(), toon(0xf4f1ea), { line: .009, parent: room }), nightPlug = mesh(box(.12, .08, .08, .025), toon(0xf6b21b), { line: .01, parent: room });
const bubble = group(kidBed.head);
mesh(ball(1), new THREE.MeshBasicMaterial({ color: 0xcdeefb, transparent: true, opacity: .85 }), { parent: bubble, shadow: false });
const rim = mesh(new THREE.TorusGeometry(1, .07, 10, 50), new THREE.MeshBasicMaterial({ color: 0x3a1f2b }), { parent: bubble, shadow: false });
mesh(ball(.2), new THREE.MeshBasicMaterial({ color: 0xffffff }), { parent: bubble, at: [.3, .45, .75], shadow: false });
const beads = Array.from({ length: 5 }, () => mesh(ball(.034), new THREE.MeshBasicMaterial({ color: 0x9dffc4, toneMapped: false }), { shadow: false, parent: room }));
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
const homeDoor = new THREE.Group(), trees = [];
/** landing, three steps and handrails, built against the wall with the door standing on the landing */
function frontSteps(g) {
  const stone = toon(0xd8c3a0), tread = toon(0xe9d8b8), rail = toon(0x3a3550);
  [[.64, 1.5, 2.2], [.48, 2.2, 2.52], [.32, 2.52, 2.84], [.16, 2.84, 3.16]].forEach(([y, a, b]) => {
    mesh(box(1.5, y - .04, b - a, .015), stone, { at: [-.9, (y - .04) / 2, (a + b) / 2], line: .011, parent: g });
    mesh(box(1.58, .05, b - a + .04, .02), tread, { at: [-.9, y - .025, (a + b) / 2 + .02], line: .011, parent: g });
  });
  for (const s of [-1, 1]) {
    const x = -.9 + s * .7;
    [[.64, 1.62], [.64, 2.12], [0, 3.1]].forEach(([y, z]) => { mesh(pill(.028, .72), rail, { at: [x, y + .38, z], line: .01, parent: g }); mesh(ball(.05), rail, { at: [x, y + .8, z], line: .01, parent: g }); });
    mesh(taper([[x, 1.4, 1.62], [x, 1.4, 2.12], [x, 1.08, 2.61], [x, .76, 3.1]], () => .03), rail, { line: .01, parent: g });
  }
  for (const q of [-1, 1]) mesh(box(.1, 2.16, .1, .03), toon(0xfbf4e6), { at: [-.9 + q * .52, 1.7, 1.5], line: .013, parent: g });
  mesh(box(1.14, .1, .1, .03), toon(0xfbf4e6), { at: [-.9, 2.74, 1.5], line: .013, parent: g });
  mesh(box(.96, 2.06, .06, .01), new THREE.MeshBasicMaterial({ color: 0x5a3340 }), { at: [-.9, 1.68, .33], scale: [1.05, 1, 1], shadow: false, parent: g });
  mesh(new THREE.PlaneGeometry(.5, .75), new THREE.MeshBasicMaterial({ color: 0xffc873 }), { at: [-1.0, 1.95, .37], shadow: false, parent: g });
  homeDoor.position.set(-1.38, .65, 1.57); g.add(homeDoor);
  mesh(box(.96, 2.04, .06, .02), toon(0xa8323f), { at: [.48, 1.02, 0], line: .013, parent: homeDoor });
  for (const y of [.52, 1.46]) mesh(box(.64, .66, .08, .03), toon(0xbf4550), { at: [.48, y, 0], line: .008, parent: homeDoor });
  mesh(ball(.045), toon(0xf6b21b), { at: [.84, .98, .06], line: .008, parent: homeDoor });
  mesh(box(.9, .1, .55, .04), toon(roofs[2]), { at: [-.9, 3.02, 1.75], rot: [.18, 0, 0], line: .013, parent: g });
  for (const s of [-1, 1]) { mesh(new THREE.CylinderGeometry(.13, .1, .22, 20), toon(0xc9653f), { at: [-.9 + s * 1.0, .11, 2.35], line: .012, parent: g }); for (let q = 0; q < 5; q++) mesh(ball(.09), toon(q % 2 ? 0xf6b21b : 0x5c9a4c), { at: [-.9 + s + Math.cos(q * 1.3) * .09, .27 + (q % 3) * .05, 2.35 + Math.sin(q * 1.3) * .08], line: .01, parent: g }); }
}
for (let i = 0; i < 9; i++) {
  const x = -15 + i * 4.3, k = i % 5, h = 2.9 + (i * 7 % 4) * .35, g = group(street, [x, 0, -5]);
  if (i === 2) { // home has a real hallway behind the door, so someone can walk out of it
    const m = toon(walls[k]), slab = (x0, x1, y0, y1, z0, z1, line) => { const q = box(x1 - x0, y1 - y0, z1 - z0, .012); q.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); mesh(q, m, { line, parent: g }); };
    slab(-1.75, 1.75, 0, h, -1.5, .3, .022); slab(-1.75, -1.38, 0, h, .28, 1.5, 0); slab(-.42, 1.75, 0, h, .28, 1.5, .012); slab(-1.4, -.4, 2.7, h, .28, 1.5, 0);
    mesh(box(1.0, .64, 1.24, .01), toon(0x8a5a48), { at: [-.9, .32, .9], parent: g });
  } else mesh(box(3.5, h, 3, .05), toon(walls[k]), { at: [0, h / 2, 0], line: .022, parent: g });
  const r = mesh(new THREE.CylinderGeometry(.02, 2.05, 1.5, 4), toon(roofs[k]), { at: [0, h + .72, 0], rot: [0, Math.PI / 4, 0], line: .022, parent: g }); r.scale.set(1.35, 1, 1.35);
  const home = i === 2, dy = home ? .64 : 0, hi = home ? 2.85 : 2.35;
  if (home) frontSteps(g); else {
    mesh(box(.8, 1.5, .08, .04), toon(roofs[(k + 2) % 5]), { at: [-.9, .75, 1.52], line: .014, parent: g });
    mesh(ball(.045), toon(0xf6b21b), { at: [-.62, .75, 1.6], parent: g });
    mesh(box(1.0, .1, .5, .03), toon(0xd8c3a0), { at: [-.9, .05, 1.75], line: .012, parent: g });
  }
  mesh(box(.9, .02, 2.3, .01), matte(0xe0cda8), { at: [-.9, -.012, 2.6], parent: g });
  for (const [wx, wy] of home ? [[.75, 1.15], [.75, hi]] : [[.75, 1.15], [.75, hi], [-.9, hi]]) { // the tall front door takes the third window's place
    mesh(box(.86, .8, .08, .03), toon(0xfbf4e6), { at: [wx, wy, 1.52], line: .012, parent: g });
    mesh(box(.68, .62, .08, .02), toon(0x6fa9cc), { at: [wx, wy, 1.54], parent: g });
    mesh(box(.05, .64, .03, .01), toon(0xfbf4e6), { at: [wx, wy, 1.59], parent: g });
    mesh(box(.9, .14, .2, .04), toon(0x8a4f38), { at: [wx, wy - .48, 1.62], line: .01, parent: g });
    for (let q = -2; q < 3; q++) mesh(ball(.075), toon(q % 2 ? 0xe2694c : 0x5c9a4c), { at: [wx + q * .16, wy - .38, 1.64], parent: g });
  }
}
function tree(x, z, s) {
  const g = group(street, [x, 0, z]); g.scale.setScalar(s); trees.push(g);
  mesh(new THREE.CylinderGeometry(.11, .16, 1.5, 14), toon(0x8a4f38), { at: [0, .75, 0], line: .016, parent: g });
  [[0, 2.1, 0, .72], [-.5, 1.8, .1, .5], [.52, 1.85, .05, .52], [.1, 2.6, -.1, .5]].forEach(([a, b, c, r], i) => mesh(ball(r), toon(i % 2 ? 0x5c9a4c : 0x6fae55), { at: [a, b, c], line: .018, parent: g }));
}
[[-10.2, -2.1, 1], [-4.1, -2.3, 1.05], [4.35, -2.5, .95], [9.6, -1.9, 1.1], [14, -2, 1]].forEach(a => tree(...a));
for (const x of [-20, -8, 4, 16, 27]) mesh(ball(4.5), matte(0x7fb069), { at: [x, -.4, -17], scale: [2, 1.05, 1], shadow: false, parent: street });
const clouds = [[-9, 9, -20], [3, 10.5, -22], [13, 8.6, -20]].map(p => { const g = group(street, p); [[0, 0, 1.3], [1.4, -.2, .95], [-1.3, -.25, .9]].forEach(([x, y, r]) => mesh(ball(r), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), { at: [x, y, 0], scale: [1.3, .72, .6], shadow: false, parent: g })); return g; });
// low fence the neighbour stands behind
for (let x = -2.6; x < 3.4; x += .28) mesh(box(.16, .75, .06, .05), toon(0xfbf4e6), { at: [x, .37, -1.55], line: .011, parent: street });
mesh(box(6.1, .09, .05, .02), toon(0xfbf4e6), { at: [.35, .5, -1.6], parent: street });
const neighbor = character(street, NEIGHBOR); neighbor.root.position.set(2.35, -.02, -1.95); neighbor.bat.set(88);
// grass tufts and daisies along the pavement edge
for (let i = 0; i < 70; i++) { const x = -14 + (i * 37 % 100) * .3, z = -1.42 - (i * 53 % 17) * .035; for (let q = -1; q < 2; q++) mesh(new THREE.ConeGeometry(.018, .16, 5), toon(0x6a9f48), { at: [x + q * .03, .05, z], rot: [0, 0, -q * .35], parent: street }); if (i % 4 === 0) mesh(ball(.032), toon(i % 8 ? 0xffffff : 0xf6b21b), { at: [x + .06, .15, z], line: .006, parent: street }); }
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

// leaves drifting through the street keep the air moving
const leaves = Array.from({ length: 9 }, (_, i) => mesh(ball(.05), toon([0x8fbf53, 0xf6b21b, 0x6fae55][i % 3]), { scale: [1, .16, .6], line: .008, parent: street }));

/** spring(t, at, dur): 0 before `at`, overshoots 1, settles. The basic move of the film. */
const spring = (t, at, dur = .5) => pop((t - at) / dur);
/** a small move the other way just before `at` */
const antic = (t, at, w = .16) => Math.sin(clamp((t - at + w) / w) * Math.PI);
/** squash and stretch: + is shorter and wider */
const squash = (c, k) => c.root.scale.set(1 + k * .5, 1 - k, 1 + k * .5);
/** damped wobble after a hit */
const wobble = (t, at, f = 26, damp = 7) => t < at ? 0 : Math.sin((t - at) * f) * Math.exp(-(t - at) * damp);
const blinkAt = (t, ...at) => { for (const a of at) { const k = (t - a) / .16; if (k > 0 && k < 1) return Math.abs(k - .5) * 2 * .8; } return 1; };
const chatter = t => [.75, .3, .9, 0, .55, .85, .2, .6][Math.floor(t * 12.5) % 8]; // mouth shapes change every second frame
const holds = (from, step, n, y = 0) => Array.from({ length: n }, (_, i) => ({ d: from + i * step, y }));
const DOWN = [[-3.45, .64], [-3.2, .64], [-2.95, .64], [-2.62, .48], [-2.3, .32], [-1.98, .16], [-1.62, 0], [-1.3, 0], [-.95, 0], [-.6, 0], [-.25, 0]].map(([d, y]) => ({ d, y }));
const OUT = [...holds(-4.4, .3, 5, .64), { d: -2.95, y: .64 }, { d: -2.95, y: .64 }, { d: -2.95, y: .64 }];
const FACE = -.55; // in the bedroom the kid sits facing +x; this turns the head to camera

/** tuck = 1: blanket up to the chin, arms and battery underneath */
function inBed(up, br, tuck = 0) {
  kidBed.body.position.set(0, 0, 0);
  kidBed.root.rotation.set(0, Math.PI / 2, 0); kidBed.body.rotation.set(mix(-1.35, -.06, up) - br * .008, 0, 0); kidBed.body.scale.set(1, 1, 1 + br * .02);
  for (const i of [0, 1]) kidBed.arm(i, mix(.03, .42, up), mix(.36, .16, up), mix(.02, .55, up));
  kidBed.head.rotation.set(mix(.1, .05, up), FACE, 0); setBlanket(clamp(up, 0, 1.15), br, tuck); kidBed.bat.set('zz'); kidBed.arms.forEach(a => a.sh.visible = !tuck); kidBed.bat.root.visible = !tuck;
}
function seated(c, x, turn) { c.root.position.set(x, 0, -.5); c.root.rotation.y = turn; c.body.position.set(0, .56, 0); for (const i of [0, 1]) c.leg(i, 1.5, 1.45); c.arm(0, .5, .1, .8); c.arm(1, .5, .1, .8); }
function onBench(t, reach, pct) {
  seated(kid, 5.49, .12); seated(grandpa, 6.61, -.16);
  grandpa.arm(0, mix(.35, .62, reach), mix(.1, .6, reach), .55); kid.arm(1, mix(.35, .62, reach), mix(.1, .6, reach), .55);
  const held = reach > .9; kid.arms[1].fingers.visible = !held; grandpa.arms[0].hand.scale.setScalar(mix(1, 1.22, clamp(reach))); grandpa.arms[0].hand.rotation.z = -.5 * reach;
  kid.bat.set(pct, pct < 5 ? .78 + .22 * Math.cos(t * 12) : 1); grandpa.bat.set(55 - pct); // what one gains the other loses
  kid.body.rotation.x = Math.sin(t * 2.6) * .012; grandpa.body.rotation.x = Math.sin(t * 2.1 + 1) * .012;
}
const flow = (t, on) => sparks.forEach((s, i) => { const k = (t * 1.6 + i / 7) % 1; s.visible = on; s.position.set(mix(6.42, 5.62, k), mix(.92, .9, k) + Math.sin(k * 9 + i) * .08 + .05, .08); s.scale.setScalar(Math.sin(k * Math.PI) * 1.4); });

/** One clear action per shot. t = seconds inside the shot, d = its length. The camera is locked unless the shot is about a push. */
const SHOTS = {
  sleep(t) {
    const br = Math.sin(t * 4.2 - 1.2), popAt = 1.28, r = .035 + .07 * clamp(br * .5 + .5) + .015 * t; inBed(0, br * 1.6, 1);
    kidBed.head.rotation.x = .1 + br * .03; kidBed.head.rotation.z = br * .02;
    const jolt = spring(t, popAt, .3); kidBed.face({ open: t > popAt ? 1.1 : 0, mouth: t > popAt ? -.2 : .5, talk: t > popAt ? .35 : Math.max(0, br) * .4, lift: jolt }); kidBed.hair.scale.y = 1 + wobble(t, popAt) * .1;
    bubble.visible = t < popAt; bubble.scale.setScalar(r); bubble.position.set(-.11 - r * .35, -.15 - r * .25, .33 + r * .6);
    shoot([-.25, 1.85, 1.95], [-1.5, .86, -.5], 36); bubble.rotation.set(0, 0, 0); rim.lookAt(cam.position);
  },
  phone(t) {
    inBed(0, 0, 1); const buzz = [[.05, .4], [.55, .9]].find(([a, b]) => t > a && t < b), hop = buzz ? Math.abs(Math.sin(t * 38)) : 0;
    phone.position.set(.12 + Math.floor(t * 9) * .008 * (t < .9 ? 1 : 0) + (t >= .9 ? .064 : 0), .6 + hop * .035, .06); phone.rotation.set(-.12, .3, buzz ? Math.sin(t * 76) * .09 : wobble(t, .9) * .05);
    const peek = spring(t, .62, .35); kidBed.head.rotation.set(.1 + peek * .28, FACE - .35 - peek * .2, 0); // rises off the pillow, eyes on the noise
    kidBed.face({ open: blinkAt(t, 1.1) * mix(.35, 1.05, peek), look: [-.5, -.5], mouth: -.3, brow: .5 - peek * .5, lift: peek }); kidBed.hair.scale.y = 1 + wobble(t, .62) * .08;
    shoot([-1.42, 1.28, 1.72], [-2.14, .9, .1], 34);
  },
  stretch(t) {
    const low = antic(t, .3, .26), rise = spring(t, .3, .45), fall = spring(t, 1.02, .4), k = rise * (1 - fall); inBed(1, 0);
    kidBed.body.rotation.x = .16 * low - .14 * k; squash(kidBed, .07 * low - .07 * k + wobble(t, 1.1) * .05);
    for (const i of [0, 1]) kidBed.arm(i, mix(.42, .1, k), mix(.16, 2.3 + Math.sin(t * 40) * .03, k), mix(.55, .2, k));
    kidBed.head.rotation.set(.12 * low - .22 * k, FACE + .1, .1 * k); kidBed.hair.scale.y = 1 + wobble(t, .5) * .1 + wobble(t, 1.12) * .1;
    kidBed.face(k > .3 ? { open: 0, mouth: 0, talk: 1.15 * clamp(k), lift: 1 } : { open: t < .5 ? .5 : blinkAt(t, 1.35) * 1.05, mouth: t < .5 ? .1 : 1, lift: t < .5 ? 0 : .7, look: [0, 0] });
    shoot([1.12, 1.62, .95], [-1.1, 1.42, -.72], 38);
  },
  nine(t) {
    const hit = .6, look = spring(t, .28, .3), k = out((t - hit) / .3), shock = spring(t, hit, .35); inBed(1, Math.sin(t * 3));
    kidBed.bat.set(t < hit ? 'zz' : 9, t < hit + .5 ? 1 : .78 + .22 * Math.cos((t - hit) * 13));
    kidBed.bat.root.scale.setScalar(t < hit ? 1 : 1 + .35 * (1 - out((t - hit) / .3)));
    kidBed.head.rotation.set(-.12 + .5 * look - .16 * shock, FACE + .25 * look, -.05 * wobble(t, hit)); squash(kidBed, -.05 * wobble(t, hit)); kidBed.hair.scale.y = 1 + .16 * wobble(t, hit);
    kidBed.face(t < .28 ? { open: 0, mouth: 1, lift: 1 } : { open: blinkAt(t, 1.12) * mix(.9, 1.3, clamp(shock)), look: [-.1, -.95], lift: clamp(shock), brow: -.8 * clamp(shock), mouth: mix(1, -.8, clamp(shock)), talk: t > hit && t < hit + .45 ? .5 : 0 });
    if (shock > .5) for (const i of [0, 1]) kidBed.arm(i, .3, .8, .25);
    shoot(mix3([1.0, 1.7, .55], [.28, 1.5, -.1], k), mix3([-1.1, 1.42, -.74], [-1.06, 1.36, -.74], k), 36);
  },
  night(t) {
    const pull = 1.0, br = Math.sin(t * 2.6), up = spring(t, .14, .35), drop = clamp((t - pull) / .2); inBed(0, br);
    kidBed.face({ open: 0, mouth: mix(.7, -.5, ramp(t, 1.2, 1.35)), brow: -.6 * ramp(t, 1.2, 1.35) }); kidBed.bat.set(9, t < pull ? .8 + .2 * Math.sin(t * 12) : .35);
    kidBed.body.rotation.z = wobble(t, pull) * .06;
    const at = new THREE.Vector3(0, .27, .3).applyMatrix4((kidBed.root.updateMatrixWorld(true), kidBed.body.matrixWorld)), px = at.x + .2, turn = spring(t, .66, .25);
    thief.head.position.set(-.62 - .1 * turn, mix(.42, .93, up) - drop * drop * .9 - .03 * antic(t, pull), .2); thief.head.rotation.set(.05, -1.0 * turn + (t < .66 ? Math.sin((t - .3) * 17) * .4 * clamp((t - .3) * 6) : 0), wobble(t, .66) * .08); thief.head.scale.setScalar(1.25); thiefBody.position.copy(thief.head.position); const muzzle = [thief.head.position.x - .24, thief.head.position.y - .07, thief.head.position.z + .15];
    thief.eyes(blinkAt(t, .52) * 1); thief.ears.forEach((e, i) => e.rotation.x = wobble(t, .3 + i * .06) * .3);
    const f = clamp((t - pull) / .24), plug = f ? [mix(px, -.35, f), at.y + .42 * Math.sin(f * Math.PI) - .8 * f * f, mix(at.z, .35, f)] : [px - .02 * turn, at.y + .01, at.z + .02];
    nightPlug.position.set(...plug); nightPlug.rotation.set(0, 0, -f * 5);
    nightCable.geometry.dispose(); const c = new THREE.CatmullRomCurve3([[plug[0] + .05, plug[1], plug[2]], mix3([-.9, 1.0, -.45], muzzle, clamp(turn)), mix3([-.4, .97, -.5], [muzzle[0] + .32, muzzle[1] - .16, muzzle[2] + .16], clamp(turn)), [.12, .45 - f * .3, .3], [.95, .2, -.9], [1.15, .42, -1.6]].map(p => new THREE.Vector3(...p)));
    nightCable.geometry = new THREE.TubeGeometry(c, 70, .018, 10); nightCable.children[0].geometry = nightCable.geometry;
    shoot([-.15, 2.05, 1.95], [-1.0, .86, -.4], 38);
  },
  thief(t) {
    const b = Math.sin(t * 3.4), open = spring(t, .72, .25) * (1 - ramp(t, 1.42, 1.55)); inBed(1, b);
    kidBed.bat.set(9); kidBed.head.rotation.set(.1, -.15 - .3 * spring(t, .3, .3), 0); kidBed.body.rotation.x = .12 * spring(t, .3, .4); kidBed.face({ open: 1.25, look: [.2, -.5], lift: 1, brow: -.6, mouth: -.3, talk: t > .3 ? .8 : 0 }); kidBed.hair.scale.y = 1 + wobble(t, .3) * .12;
    kitty.root.scale.set(1.05 + b * .012, 1.05 * (1 + b * .04), 1.05); kitty.eyes(open * .62); kitty.head.rotation.set(-.12 * open, .28 * open, b * .03 + .14 * open); kitty.head.position.y = .23 + .05 * open;
    kitty.ears.forEach((e, i) => e.rotation.x = wobble(t, .5 + i * .07, 34) * .45); kitty.bat.set(100, .85 + .15 * Math.sin(t * 9));
    const p = (t * 1.1) % 1; glow.visible = true; glow.scale.setScalar(.75 + p * .6); glow.material.opacity = .9 * (1 - p);
    beads.forEach((m, i) => { const k = (t * .55 + i / 5) % 1; m.visible = true; m.position.copy(catCurve.getPointAt(k)); m.position.y += .02; });
    shoot([2.3, .72, 2.95], [.62, .5, .25], 36);
  },
  door(t) {
    const swing = spring(t, .06, .5); homeDoor.rotation.y = -1.92 * swing; kid.root.visible = t > .1;
    const n = 1 + Math.max(0, t - .1) / .2, { d: z, y } = kid.steps(OUT, n, .5), stop = 1.15; kid.root.position.set(-7.3, y, z); kid.root.rotation.y = 0;
    if (t > stop) for (const i of [0, 1]) kid.arm(i, 0, mix(.35, .08, spring(t, stop, .4)), .1); // arms flop
    const sigh = Math.sin(clamp((t - stop) / .33) * Math.PI); squash(kid, wobble(t, stop) * .03 - sigh * .03); kid.body.rotation.x = .06 + .1 * ramp(t, 1.2, 1.4);
    kid.head.rotation.set(.05 + .22 * ramp(t, 1.18, 1.4), .1, .05 * wobble(t, stop)); kid.hair.scale.y = 1 + wobble(t, .5) * .08; kid.bat.set(9);
    kid.face({ open: t > .6 && t < 1.15 ? .3 : blinkAt(t, 1.22) * .75, look: [.1, -.3], brow: t < 1.15 ? .6 : -.6, mouth: -.6 });
    shoot([-6.35, 1.62, .55], [-7.2, 1.52, -3.2], 38);
  },
  steps(t) {
    const n = 2.7 + t / .25, { d: z, y } = kid.steps(DOWN, n, .55), f = n % 1, land = Math.exp(-f * 7), hit = .82; homeDoor.rotation.y = -1.92;
    kid.root.position.set(-7.3, y, z); kid.root.rotation.y = 0; kid.body.rotation.x = .1; squash(kid, land * .075 - Math.sin(f * Math.PI) * .02);
    kid.arm(0, 0, .75 + land * .35, .3); kid.arm(1, 0, .75 + land * .35, .3); // arms out for balance, dropping on every step
    if (n > 7) { const s = Math.cos(f * Math.PI) * (Math.floor(n) % 2 ? 1 : -1); kid.arm(0, -s * .5, .1, .3); kid.arm(1, s * .5, .1, .3); }
    kid.head.rotation.set(.2 + land * .1, .3, (Math.floor(n) % 2 ? 1 : -1) * .06 * Math.sin(f * Math.PI)); kid.hair.scale.y = 1 - land * .13 + .05 * Math.sin(f * Math.PI);
    kid.bat.set(t < hit ? 9 : 7); kid.bat.root.scale.setScalar(t < hit ? 1 : 1 + .4 * (1 - out((t - hit) / .35)));
    kid.face({ open: blinkAt(t, hit + .05) * .8, look: [0, -.7], brow: -.5, mouth: -.5, talk: t > hit && t < hit + .2 ? .5 : 0 });
    cost.show('-2%', [-6.55, y + 1.35, z + .15], (t - hit) / .9);
    shoot([-5.15, 1.05, .75], [-7.1, 1.18, -2.15], 40);
  },
  wave(t) {
    const { d: x } = kid.steps(holds(-1.2, .42, 12), 1 + t / .25, .5), up = spring(t, .36, .35), low = antic(t, .36, .2); kid.root.position.set(x, 0, .1); kid.root.rotation.y = Math.PI / 2 - .12; kid.body.rotation.x = .1;
    if (t > .2) kid.arm(0, .25 * up - .3 * low, mix(.1, 2.45 + Math.sin(t * 24) * .4, up), mix(.3, .1, up));
    squash(kid, low * .05 - up * .02); kid.head.rotation.set(.05, .35 * up, -.1 * up); kid.hair.scale.y = 1 + wobble(t, .4) * .1; kid.bat.set(7);
    kid.face({ open: blinkAt(t, .1) * mix(.7, 1.1, clamp(up)), look: [.6, 0], brow: -.2, mouth: mix(-.4, 1, clamp(up)), lift: up });
    const b = Math.abs(Math.sin(t * 11)); neighbor.root.position.y = b * .07 - .02; squash(neighbor, (1 - b) * .05); neighbor.root.rotation.y = -.35; neighbor.arm(0, 0, .5 + b * .3, .4); neighbor.arm(1, .1, 2.35 + Math.sin(t * 22) * .45, .15);
    neighbor.head.rotation.set(0, -.2, Math.sin(t * 11) * .09); neighbor.face({ open: 1.1, look: [-.6, 0], mouth: 1, lift: 1, talk: chatter(t) });
    shoot([3.6, 1.55, 3.6], [.95, 1.2, -.7], 34);
  },
  four(t) {
    const hit = .12, sag = spring(t, .34, .5); kid.root.position.set(.6, 0, .1); kid.root.rotation.y = .45; kid.body.position.set(0, .565, 0); for (const i of [0, 1]) kid.leg(i, 0, 0);
    kid.bat.set(t < hit ? 7 : 3, t < hit ? 1 : .78 + .22 * Math.cos((t - hit) * 15)); kid.bat.root.scale.setScalar(t < hit ? 1 : 1 + .45 * (1 - out((t - hit) / .3)));
    kid.arm(0, .2 * (1 - sag), mix(2.5, .06, sag), .1); kid.arm(1, .15 * sag, .06, .2 * (1 - sag)); kid.body.rotation.x = .2 * sag; kid.body.rotation.z = -.05 * wobble(t, hit);
    squash(kid, .05 * wobble(t, hit) + .03 * sag); kid.head.rotation.set(.34 * sag, .1, -.12 * (1 - sag) + .1 * sag); kid.hair.scale.y = 1 + wobble(t, hit) * .12 - wobble(t, .5) * .1;
    kid.face(t < hit + .04 ? { open: 1.1, mouth: 1, lift: 1, look: [.4, 0] } : { open: sag > .4 ? .42 : 1.3, look: [0, mix(-.2, -.9, clamp(sag))], brow: -.8, mouth: mix(-.2, -.8, clamp(sag)), talk: sag < .4 ? .5 : 0 });
    neighbor.root.position.x = 2.7; neighbor.root.rotation.y = -.5; neighbor.arm(1, .1, 2.35 + Math.sin(t * 22) * .4 * (1 - ramp(t, .5, .8)), .15); neighbor.face({ open: 1, mouth: mix(1, -.2, ramp(t, .55, .75)), look: [-.7, 0], lift: .8 }); // she notices too
    cost.show('-4%', [1.42, 1.5, .4], (t - hit) / 1.1);
    shoot([1.25, 1.42, 3.0], [.78, 1.27, 0], 36);
  },
  bench(t, d) {
    const reach = spring(t, .62, .4) * .72, turn = spring(t, .22, .4); onBench(t, reach, 3); kid.arm(1, .35, .1, .55);
    kid.body.rotation.x = .24 + Math.sin(t * 5) * .02; kid.head.rotation.set(.38, 0, .04 * Math.sin(t * 2)); kid.face({ open: blinkAt(t, .95) * .45, look: [0, -.9], brow: -.7, mouth: -.6 });
    kid.leg(0, 1.5, 1.45 + Math.sin(t * 7) * .22); kid.leg(1, 1.5, 1.45 - Math.sin(t * 7) * .22); // feet do not quite reach the ground: they swing
    grandpa.head.rotation.set(.1, -.55 * turn, -.06 * turn); grandpa.body.rotation.z = .05 * spring(t, .6, .45); grandpa.face({ open: blinkAt(t, .3), look: [mix(0, -.8, clamp(turn)), -.4 * turn], mouth: mix(.2, .9, clamp(turn)), lift: turn * .8, brow: -.4 * turn });
    shoot([6.05, 1.5, 3.75], [6.05, 1.16, -.4], 34);
  },
  clasp(t) {
    const land = .12, reach = mix(.72, 1, out(t / land)); onBench(t, t < land ? Math.min(reach, .89) : 1, 3); const sq = wobble(t, land, 24, 6);
    grandpa.arms[0].hand.scale.setScalar(1.22 + sq * .16); kid.arms[1].hand.scale.setScalar(1 - sq * .1); kid.body.rotation.x = .2; grandpa.body.rotation.z = .05 * (1 - out(t / .3));
    const r = clamp((t - land) / .45); ring.visible = t > land && r < 1; ring.position.copy(handsAt()); ring.scale.setScalar(.3 + out(r) * 1.1); ring.material.opacity = 1 - r;
    kid.head.rotation.x = .3; kid.face({ open: .5, look: [.5, -.9], mouth: -.4 }); grandpa.face({ mouth: .9, look: [-.8, -.5] }); const h = handsAt(); shoot([h.x + .15, h.y + .42, h.z + 1.1], [h.x, h.y + .03, h.z - .1], 34);
  },
  up(t) {
    const k = ramp(t, .1, 1.05), rise = spring(t, .16, .5), joy = spring(t, .78, .4); onBench(t, 1, mix(3, 25, k));
    kid.body.rotation.x = mix(.24, -.04, rise); squash(kid, -.05 * wobble(t, .2) - .06 * wobble(t, .8)); kid.head.rotation.set(mix(.36, -.06, rise), mix(.05, .42, joy), -.1 * joy); kid.hair.scale.y = mix(.92, 1, rise) + wobble(t, .2) * .15 + wobble(t, .82) * .14;
    kid.bat.root.scale.setScalar(1 + .07 * Math.abs(Math.sin(k * 33)) * (k < 1 ? 1 : 0));
    kid.face({ open: blinkAt(t, .72) * mix(.45, 1.3, clamp(rise)), look: joy > .3 ? [.8, .1] : [.1, -.8], brow: mix(-.6, -.1, clamp(rise)), lift: clamp(rise), mouth: mix(-.5, 1, clamp(joy)), talk: rise > .5 && joy < .4 ? .45 : joy >= .4 ? .8 : 0 });
    grandpa.head.rotation.set(.02, -.5, -.05); grandpa.face({ look: [-.8, -.1], mouth: 1, lift: .5 }); flow(t, k > 0 && k < 1);
    shoot([5.98, 1.42, 2.15], [5.72, 1.26, -.4], 36);
  },
  down(t) {
    const k = ramp(t, .32, 1.12), p = mix(30, 14, k), sink = spring(t, .45, .8); onBench(t, 1, 55 - p); flow(t, k > 0 && k < 1);
    grandpa.bat.set(p, p < 15.5 ? .78 + .22 * Math.cos((t - 1.12) * 13) : 1); grandpa.bat.root.scale.setScalar(1 + .07 * Math.abs(Math.sin(k * 25)) * (k < 1 ? 1 : 0) + (t > 1.12 ? .3 * (1 - out((t - 1.12) / .28)) : 0));
    grandpa.body.rotation.x = .1 * sink; squash(grandpa, .035 * sink); grandpa.head.rotation.set(.04 - .08 * sink, -.45 + .12 * sink, -.06 * sink); // tired, still smiling at the kid
    grandpa.face({ open: blinkAt(t, .2) * mix(1, .5, clamp(sink)), look: [-.8, 0], mouth: .9, brow: -.4 * sink, lift: .5 * (1 - sink) });
    kid.head.rotation.set(-.05, .4, -.08); kid.face({ open: 1.1, look: [.7, .2], mouth: 1, lift: .7 });
    shoot([6.15, 1.42, 2.15], [6.42, 1.24, -.4], 36);
  },
  notice(t) {
    const see = spring(t, .2, .3), fall = spring(t, .48, .5); onBench(t, 1, 41); grandpa.bat.set(14, .78 + .22 * Math.cos((t + .3) * 13));
    kid.head.rotation.set(mix(-.05, .16, see), mix(.4, .62, see), mix(-.08, .06, fall)); kid.body.rotation.z = -.07 * fall; kid.body.rotation.x = .03 + .05 * fall; squash(kid, .02 * wobble(t, .5)); kid.hair.scale.y = 1 + wobble(t, .22) * .08;
    kid.face({ open: blinkAt(t, .1, .95) * mix(1.05, 1.28, clamp(see)), look: [mix(.7, .9, see), mix(.2, -.7, clamp(see))], lift: clamp(fall), brow: -1 * clamp(fall), mouth: mix(1, -.7, clamp(fall)) });
    grandpa.body.rotation.x = .1; squash(grandpa, .035); grandpa.head.rotation.set(-.04, -.33, -.06); grandpa.face({ open: .52, look: [-.8, 0], mouth: .9, brow: -.4 });
    const k = ramp(t, .4, .95); shoot(mix3([6.05, 1.45, 2.25], [6.0, 1.45, 1.8], k), mix3([5.85, 1.26, -.4], [5.72, 1.33, -.4], k), 36);
  },
  smile(t) {
    const turn = spring(t, .1, .35), wink = t > .42 && t < .72, sq = wobble(t, .45, 20, 5); onBench(t, 1, 41); grandpa.bat.set(14, .78 + .22 * Math.cos((t + .5) * 13));
    grandpa.body.rotation.x = .12 - .06 * turn; grandpa.head.rotation.set(-.02, -.12 * turn - .33, -.06 + sq * .05); grandpa.face({ open: wink ? [.0, .75] : .75, look: [-.7, .1], mouth: 1, lift: .8 * turn, brow: -.2 });
    grandpa.arms[0].hand.scale.setScalar(1.22 + Math.max(0, sq) * .2); const w = ramp(t, .6, .95); kid.head.rotation.set(.14, .6, .06 + .16 * spring(t, .62, .5)); kid.body.rotation.z = -.07 - .05 * w;
    kid.face({ open: blinkAt(t, .5) * 1.1, look: [.85, .15], lift: 1, brow: -1, mouth: mix(-.7, .45, w) });
    shoot([6.08, 1.45, 2.95], [6.05, 1.2, -.4], 34);
  },
};
const handsAt = () => { kid.root.updateMatrixWorld(true); return kid.arms[1].hand.getWorldPosition(new THREE.Vector3()); };
const ring = mesh(new THREE.TorusGeometry(.2, .012, 8, 60), new THREE.MeshBasicMaterial({ color: 0x9dffc4, transparent: true, toneMapped: false }), { shadow: false, parent: street });
const catCurve = catCable.geometry.parameters.path;

/** Flat drawn insert: how the kid imagines it. Fills to 100, bounces, sparkles; the cloud edge says "this is a thought". */
const FLAT = {
  hundred(t, d) {
    const g = pen, hit = .74, k = out((t - .1) / (hit - .1)), n = Math.round(100 * k), s = spring(t, 0, .35), b = wobble(t, hit, 24, 7), bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#5cb6a0'); bg.addColorStop(1, '#2f8580'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2, H / 2); g.rotate(t * .12); g.fillStyle = 'rgba(255,255,255,.09)'; for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(1000, -120); g.lineTo(1000, 120); g.fill(); } g.restore();
    g.save(); g.translate(W / 2, H / 2 + 6); g.scale(s * (1 + b * .1), s * (1 - b * .12)); g.rotate(-.03 + b * .03); g.lineJoin = 'round'; g.strokeStyle = '#3a1f2b';
    g.fillStyle = 'rgba(30,60,60,.25)'; g.beginPath(); g.roundRect(-268, -138, 560, 310, 56); g.fill();
    g.lineWidth = 13; g.fillStyle = '#3a3550'; g.beginPath(); g.roundRect(262, -52, 52, 104, 20); g.fill(); g.stroke(); g.beginPath(); g.roundRect(-280, -155, 556, 310, 56); g.fill(); g.stroke();
    g.fillStyle = '#1c1530'; g.beginPath(); g.roundRect(-250, -125, 496, 250, 34); g.fill(); g.save(); g.clip();
    g.fillStyle = k < .16 ? '#ff4d4d' : k < .46 ? '#ffb52e' : '#37d67a'; const x = -250 + 496 * k; g.beginPath(); g.moveTo(-250, -125); for (let y = -125; y <= 125; y += 10) g.lineTo(x + Math.sin(y * .04 + t * 14) * 9 * (1 - ramp(t, hit, hit + .2)) + (k > .99 ? 12 : 0), y); g.lineTo(-250, 125); g.fill();
    g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(-250, -125, 496, 60); g.restore();
    g.font = '900 150px Inter, "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 22; g.strokeText(n + '%', 0, 10); g.fillStyle = '#fff'; g.fillText(n + '%', 0, 10); g.restore();
    const p = clamp((t - hit) / .5); if (p > 0 && p < 1) for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + .2, q = 330 + out(p) * 150, z = (i % 2 ? 26 : 38) * Math.sin(p * Math.PI); g.save(); g.translate(W / 2 + Math.cos(a) * q * 1.12, H / 2 + Math.sin(a) * q * .68); g.rotate(a + p * 2); g.fillStyle = '#ffe27a'; g.strokeStyle = '#3a1f2b'; g.lineWidth = 6; g.beginPath(); for (let j = 0; j < 8; j++) { const rr = j % 2 ? z * .38 : z; g.lineTo(Math.cos(j * Math.PI / 4) * rr, Math.sin(j * Math.PI / 4) * rr); } g.closePath(); g.stroke(); g.fill(); g.restore(); }
    for (const [grow, col] of [[8, '#3a1f2b'], [0, '#fffaf0']]) { g.fillStyle = col; for (let i = 0; i < 34; i++) { const u = i / 34 * Math.PI * 2, c = Math.cos(u), e = Math.sin(u), m = Math.max(Math.abs(c), Math.abs(e)), rr = 74 + (i * 29 % 5) * 9 + Math.sin(t * 5 + i) * 5; g.beginPath(); g.arc(W / 2 + c / m * (W / 2 + 22), H / 2 + e / m * (H / 2 + 22), rr + grow, 0, 7); g.fill(); } }
  },
};

window.seek = t => {
  t = clamp(t, 0, T.duration - .001);
  const s = [...CUTS].reverse().find(s => t >= s.start - 1e-6), inside = CUTS.indexOf(s) < 7, u = t - s.start;
  if (FLAT[s.id]) FLAT[s.id](u, s.dur);
  else {
    // reset everything a shot may touch, so shots stay independent of each other
    for (const m of [glow, cost.s, bubble, nightCable, nightPlug, thief.root, ring, ...sparks, ...beads]) m.visible = false;
    for (const c of [kid, grandpa, neighbor, kidBed]) { c.root.visible = true; c.root.scale.set(1, 1, 1); c.body.rotation.set(0, 0, 0); c.body.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.hair.scale.set(1, 1, 1); c.bat.root.scale.set(1, 1, 1); c.arms.forEach(a => { a.hand.scale.set(1, 1, 1); a.hand.rotation.set(0, 0, 0); a.fingers.visible = true; }); }
    neighbor.root.position.set(2.35, -.02, -1.95); neighbor.body.position.set(0, .56, 0); neighbor.arm(0); neighbor.arm(1); phone.position.set(.12, .6, .06); phone.rotation.set(-.12, .3, 0); homeDoor.rotation.y = 0; kitty.eyes(0); thief.eyes(1);
    const night = s.id === 'night'; kitty.root.visible = catCable.visible = catPlug.visible = s.id === 'thief'; for (const m of [bubble, nightCable, nightPlug, thief.root]) m.visible = night && m !== bubble;
    sunR.intensity = night ? 1.25 : 3.1; sunR.color.set(night ? 0xb4c8ff : 0xffd9a0); sunR.fill.intensity = night ? .3 : .75; sunR.fill.color.set(night ? 0x9ab4ff : 0xffe2c4); sunR.sky.intensity = night ? 1.0 : 1.35; sunR.sky.color.set(night ? 0x93a6f0 : 0xb9cdf5); sunR.sky.groundColor.set(night ? 0x46457e : 0x7a4a3a); pane.material.map = night ? midnight : morning; phoneScreen.material.map = night ? phoneNight : phoneDay; shade.material.emissiveIntensity = night ? 0 : .5;
    clouds.forEach((c, i) => c.position.x = [-9, 3, 13][i] + t * .25); trees.forEach((g, i) => g.rotation.z = Math.sin(t * 1.7 + i * 1.9) * .018);
    leaves.forEach((m, i) => { const k = (t * .16 + i * .113) % 1; m.position.set([-7, 1, 6][i % 3] + 2.6 - k * 5 + Math.sin(k * 20 + i) * .25, 2.7 - k * 2.7, -1.2 + (i * 7 % 5) * .3); m.rotation.set(k * 11 + i, k * 7, Math.sin(k * 24)); });
    const seat = CUTS.indexOf(s) >= 11; grandpa.root.visible = seat; neighbor.root.visible = s.id === 'wave' || s.id === 'four'; neighbor.bat.set(88); sunS.target.position.x = seat ? 6 : 0; sunS.position.x = seat ? 12 : 6;
    boil.value = Math.floor(t * 8) % 5;
    SHOTS[s.id](u, s.dur); renderer.render(inside ? room : street, cam);
    pen.globalCompositeOperation = 'source-over'; pen.drawImage(renderer.domElement, 0, 0, W, H);
  }
  pen.globalCompositeOperation = 'soft-light'; pen.globalAlpha = .3; pen.drawImage(paper, 0, 0); pen.globalAlpha = 1;
  pen.globalCompositeOperation = 'source-over'; pen.fillStyle = vig; pen.fillRect(0, 0, W, H);
};
window.duration = T.duration; window.fps = T.fps; window.ready = true; window.seek(0);
