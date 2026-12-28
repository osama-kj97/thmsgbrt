// The world: every set, prop and person. Nothing here knows about time; shots.js moves it.
import * as THREE from 'three';
import { taper, boil, mesh, box, ball, pill, group, toon, matte, character, cat, cable, kidHair, oldHair, shortHair, bowler, bun, bob, puffs, beanie, badge, ramp, ease, out, pop, mix, clamp } from './kit.js';

await document.fonts.load('900 40px Inter'); // bundled, so every computer draws the same numbers
export const [W, H] = [720, 1280], Q = +(new URLSearchParams(location.search).get('q') ?? 1.5); // drawn on a 720x1280 layout, output at Q times that (1080x1920)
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
const NEIGHBOR = { skin: 0x9a6243, top: 0x7a5bb0, pants: 0x3d3a55, shoe: 0xf2efe6, brow: '#2a1a18', cheek: '#b8543c', hair: shortHair(0x2c1d22, true) };
const BUSMAN = { skin: 0xe0b08c, top: 0x6b7280, pants: 0x3a4050, shoe: 0x2b2a30, sole: 0x1d1c22, brow: '#4a3a30', cheek: '#c98a70', hair: bowler(0x3a3f4c) };
// twelve classmates: no two share a hairstyle and shirt, and none wears the hero's yellow
const SKINS = [0xd99a6c, 0x9a6243, 0xf0c6a0, 0x7a4a34, 0xe3ae86, 0xb97a55];
const CLASS = [[2, 0xe2694c, bun(0x2c1d22)], [0, 0x4f8fc0, shortHair(0x5a3a28)], [3, 0x6fae55, puffs(0x2a1a18)], [4, 0xd9849a, bob(0xc98a3a)], [1, 0x3f8f8a, shortHair(0x201618)], [5, 0x9a78c0, beanie(0xe2694c, 0x3a2a24)],
  [2, 0x5b6fb5, bob(0x8a4a2a)], [3, 0xf0efe6, bun(0x1d1416)], [0, 0xa8483a, beanie(0x3f8f8a, 0x7a4a2a)], [4, 0x58a08c, puffs(0xb5632a)], [5, 0xe58a4c, shortHair(0x8a5a34)], [1, 0x7fb0d8, bob(0x231718)]]
  .map(([k, top, hair], i) => ({ skin: SKINS[k], top, hair, pants: [0x3d4a66, 0x5a4a42, 0x2f6f73, 0x54456a][i % 4], shoe: [0xf2efe6, 0xe2694c, 0x3a3550][i % 3], brow: k === 1 || k === 3 ? '#2a1a18' : '#5a3a28', cheek: '#dd7a5c' }));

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
const kitty = cat(room); kitty.pose({ sit: 1 });
const nightCable = mesh(new THREE.BufferGeometry(), toon(0xf4f1ea), { line: .009, parent: room }), nightPlug = mesh(box(.12, .08, .08, .025), toon(0xf6b21b), { line: .01, parent: room });
const bubble = group(kidBed.head);
mesh(ball(1), new THREE.MeshBasicMaterial({ color: 0xcdeefb, transparent: true, opacity: .85 }), { parent: bubble, shadow: false });
const rim = mesh(new THREE.TorusGeometry(1, .07, 10, 50), new THREE.MeshBasicMaterial({ color: 0x3a1f2b }), { parent: bubble, shadow: false });
mesh(ball(.2), new THREE.MeshBasicMaterial({ color: 0xffffff }), { parent: bubble, at: [.3, .45, .75], shadow: false });
const beads = Array.from({ length: 5 }, () => mesh(ball(.034), new THREE.MeshBasicMaterial({ color: 0x9dffc4, toneMapped: false }), { shadow: false, parent: room }));
// what is left of the cable: hanging from the cat's mouth, and a frayed stump at the wall
const noodle = mesh(new THREE.BufferGeometry(), toon(0xf4f1ea), { line: .009, parent: room }), stump = cable(room, [[1.15, .42, -1.62], [1.18, .4, -1.52], [1.24, .1, -1.38], [1.32, .035, -1.05], [1.5, .035, -.75]]);
for (const a of [-.5, 0, .5]) mesh(pill(.006, .07), toon([0xe2694c, 0xf6b21b, 0x3f8f8a][Math.round(a * 2 + 1)]), { at: [1.54, .04, -.7], rot: [Math.PI / 2, 0, a - .5], parent: stump });
const gulpBall = mesh(ball(.07), toon(0x6d6a86), { line: .01, parent: kitty.root });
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
const neighbor = character(street, NEIGHBOR); neighbor.root.position.set(1.7, -.02, -1.95); neighbor.bat.set(88);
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
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, toneMapped: false, fog: false })); street.add(s);
  let last; return { s, show(txt, p, k, size = .8) { s.visible = k > 0 && k < 1; if (!s.visible) return; if (txt !== last) { last = txt; g.clearRect(0, 0, 512, 256); g.font = '900 170px Inter, "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 40; g.strokeStyle = '#3a1f2b'; g.strokeText(txt, 256, 132); g.fillStyle = '#ff6a5a'; g.fillText(txt, 256, 132); tex.needsUpdate = true; }
    s.position.set(p[0], p[1] + out(k) * .3, p[2]); const z = pop(k * 3); s.scale.set(size * z, size * z / 2, 1); s.material.opacity = 1 - ramp(k, .75, 1); } };
}
const cost = costLabel();

// leaves drifting through the street keep the air moving
const leaves = Array.from({ length: 9 }, (_, i) => mesh(ball(.05), toon([0x8fbf53, 0xf6b21b, 0x6fae55][i % 3]), { scale: [1, .16, .6], line: .008, parent: street }));


// ---------- bus stop, with the man who ran out ----------
const stopAt = group(street, [-3.0, 0, .75]);
mesh(pill(.035, 2.3), toon(0x3a3550), { at: [0, 1.2, 0], line: .012, parent: stopAt }); mesh(box(.6, .42, .06, .08), toon(0x3f6fb5), { at: [0, 2.35, .02], line: .014, parent: stopAt }); mesh(box(.36, .2, .02, .04), toon(0xf6efe2), { at: [0, 2.37, .055], parent: stopAt });
for (const x of [-.09, .09]) mesh(ball(.035), toon(0x3a3550), { at: [x, 2.27, .06], parent: stopAt });
const busman = character(street, BUSMAN); busman.root.position.set(-3.65, 0, .4);
const pigeon = group(street), pigeonHead = group(pigeon, [.1, .17, 0]);
mesh(ball(.12), toon(0x9aa3b8), { scale: [1.3, .9, .85], line: .011, at: [0, .09, 0], parent: pigeon }); mesh(pill(.03, .12), toon(0x7d86a0), { at: [-.17, .11, 0], rot: [0, 0, 1.25], line: .01, parent: pigeon });
mesh(ball(.062), toon(0x6f8f9a), { line: .01, parent: pigeonHead }); mesh(new THREE.ConeGeometry(.018, .06, 10), toon(0xf6b21b), { at: [.075, 0, 0], rot: [0, 0, -Math.PI / 2], parent: pigeonHead });
for (const z of [-1, 1]) { mesh(ball(.013), new THREE.MeshBasicMaterial({ color: 0x2a1a18 }), { at: [.03, .015, z * .05], shadow: false, parent: pigeonHead }); }
const wings = [-1, 1].map(z => { const g = group(pigeon, [0, .12, z * .07]); mesh(ball(.1), toon(0x858ea8), { at: [-.03, 0, z * .07], scale: [1.2, .22, .8], line: .009, parent: g }); return g; });

// ---------- school front ----------
const school = new THREE.Scene(); school.background = new THREE.Color(0x8fd0ee); school.fog = new THREE.Fog(0xbfe3ee, 18, 50);
const sunC = sun(school, 0xfff0cf, 3.1, [6, 9, 8], [0, 0, -3], 8, [0xcfe6ff, 0x8a8a5a, 1.3]);
mesh(new THREE.PlaneGeometry(80, 60), matte(0xd9c3a0), { rot: [-Math.PI / 2, 0, 0], parent: school }); mesh(box(80, .06, 5, .01), matte(0x87b85a), { at: [0, 0, -5.6], parent: school });
mesh(box(16, 6, 3, .05), toon(0xd98a62), { at: [0, 3, -7.5], line: .022, parent: school }); mesh(box(16.4, .3, 3.3, .05), toon(0xf3e7d3), { at: [0, 6.05, -7.5], line: .018, parent: school }); mesh(box(16.1, .7, .1, .03), toon(0xb5673f), { at: [0, .35, -5.97], line: .012, parent: school });
for (const x of [-6.4, -4.4, -2.4, 2.4, 4.4, 6.4]) for (const y of [1.75, 4.2]) { mesh(box(1.3, 1.5, .1, .03), toon(0xfbf4e6), { at: [x, y, -5.97], line: .012, parent: school }); mesh(box(1.08, 1.28, .1, .02), toon(0x6fa9cc), { at: [x, y, -5.95], parent: school }); mesh(box(.06, 1.3, .04, .01), toon(0xfbf4e6), { at: [x, y, -5.88], parent: school }); mesh(box(1.1, .06, .04, .01), toon(0xfbf4e6), { at: [x, y, -5.88], parent: school }); }
mesh(box(2.3, 2.7, .12, .04), toon(0xfbf4e6), { at: [0, 1.8, -5.96], line: .014, parent: school }); mesh(box(1.96, 2.4, .1, .02), toon(0x4a2f3c), { at: [0, 1.7, -5.92], parent: school });
const schoolDoors = [-1, 1].map(q => { const g = group(school, [q * .96, .5, -5.84]); mesh(box(.94, 2.36, .07, .03), toon(0x3f8f8a), { at: [-q * .47, 1.2, 0], line: .013, parent: g }); mesh(box(.6, .8, .09, .03), toon(0x9cc5c0), { at: [-q * .47, 1.7, 0], line: .008, parent: g }); mesh(pill(.022, .3), toon(0xf6b21b), { at: [-q * .82, 1.05, .07], line: .008, parent: g }); return g; });
mesh(box(3.0, .62, .14, .06), toon(0x3a3550), { at: [0, 3.62, -5.92], line: .014, parent: school });
mesh(new THREE.PlaneGeometry(2.8, .5), new THREE.MeshBasicMaterial({ transparent: true, map: drawing(840, 150, g => { g.font = '900 116px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff3d6'; g.fillText('SCHOOL', 420, 82); }) }), { at: [0, 3.62, -5.84], shadow: false, parent: school });
[[.48, -5.9, -4.7], [.32, -4.7, -4.38], [.16, -4.38, -4.06]].forEach(([y, a, b]) => { mesh(box(3.2, y, b - a, .015), toon(0xd8c3a0), { at: [0, y / 2, (a + b) / 2], line: .011, parent: school }); mesh(box(3.3, .05, b - a + .04, .02), toon(0xf0e0c0), { at: [0, y - .02, (a + b) / 2 + .02], line: .011, parent: school }); });
for (const x of [-5.4, 5.2]) { mesh(new THREE.CylinderGeometry(.13, .2, 2, 14), toon(0x8a4f38), { at: [x, 1, -3.9], line: .016, parent: school }); [[0, 2.7, .95], [-.6, 2.3, .65], [.65, 2.35, .7], [.1, 3.4, .65]].forEach(([a, y, q], i) => mesh(ball(q), toon(i % 2 ? 0x5c9a4c : 0x6fae55), { at: [x + a, y, -3.9], line: .018, parent: school })); }

// the clock over the door says which end of the school day this is
const clock = group(school, [0, 4.5, -5.9]); mesh(new THREE.CylinderGeometry(.42, .42, .1, 40), toon(0x3a3550), { rot: [Math.PI / 2, 0, 0], line: .014, parent: clock }); mesh(new THREE.CircleGeometry(.35, 40), new THREE.MeshBasicMaterial({ color: 0xfff6e2 }), { at: [0, 0, .056], shadow: false, parent: clock });
for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; mesh(box(.025, i % 3 ? .04 : .075, .01, .004), new THREE.MeshBasicMaterial({ color: 0x3a1f2b }), { at: [Math.sin(a) * .29, Math.cos(a) * .29, .062], rot: [0, 0, -a], shadow: false, parent: clock }); }
const hands = [[.17, .045], [.26, .03]].map(([l, r]) => { const g = group(clock, [0, 0, .07]); mesh(box(r, l, .012, .005), new THREE.MeshBasicMaterial({ color: 0x3a1f2b }), { at: [0, l / 2 - .02, 0], shadow: false, parent: g }); return g; });
const setClock = (h, m) => { hands[0].rotation.z = -(h + m / 60) / 12 * Math.PI * 2; hands[1].rotation.z = -m / 60 * Math.PI * 2; };

// ---------- school hall ----------
const hall = new THREE.Scene(); hall.background = new THREE.Color(0xf0dfc0);
sun(hall, 0xfff0d8, 2.5, [3, 7, 7], [0, 0, -.5], 8, [0xf0f0ff, 0xb08a6a, 1.6]);
const tiles = drawing(512, 512, g => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#e9d6b4' : '#d8bd94'; g.fillRect(i * 128, j * 128, 128, 128); } }); tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping; tiles.repeat.set(14, 5);
mesh(new THREE.PlaneGeometry(36, 13), matte(0xffffff, { map: tiles }), { rot: [-Math.PI / 2, 0, 0], at: [0, 0, 4], parent: hall });
mesh(box(36, 5.4, .1, .01), matte(0xf3dcb4), { at: [0, 2.7, -1.95], parent: hall }); mesh(box(36, .16, .12, .02), toon(0x3f8f8a), { at: [0, 2.62, -1.88], line: .01, parent: hall });
for (let i = 0; i < 26; i++) { const x = -9.4 + i * .75; mesh(box(.72, 2.2, .5, .03), toon([0x4f8fc0, 0x58a0c8, 0x4886b4][i % 3]), { at: [x, 1.1, -1.65], line: .012, parent: hall }); for (const q of [0, 1, 2]) mesh(box(.36, .03, .02, .008), toon(0x2f5f86), { at: [x, 1.86 - q * .09, -1.39], shadow: false, parent: hall }); mesh(box(.05, .16, .04, .015), toon(0xf6b21b), { at: [x + .24, 1.1, -1.38], parent: hall }); }
[[-6, '#e2694c'], [-2.6, '#f6b21b'], [.9, '#6fae55'], [4.4, '#9a78c0'], [7.6, '#4f8fc0']].forEach(([x, c], i) => { mesh(box(1.25, .95, .05, .03), toon(0x8a4f38), { at: [x, 3.5, -1.87], rot: [0, 0, (i % 2 ? 1 : -1) * .02], line: .012, parent: hall }); mesh(new THREE.PlaneGeometry(1.1, .8), new THREE.MeshLambertMaterial({ map: drawing(330, 240, g => { g.fillStyle = '#fbf4e6'; g.fillRect(0, 0, 330, 240); g.fillStyle = c; if (i % 2) { g.beginPath(); g.arc(110, 120, 62, 0, 7); g.fill(); } else g.fillRect(46, 60, 124, 124); g.strokeStyle = '#3a1f2b'; g.lineWidth = 9; g.lineCap = 'round'; for (let q = 0; q < 4; q++) { g.beginPath(); g.moveTo(200, 66 + q * 36); g.lineTo(290 - q * 14, 66 + q * 36); g.stroke(); } }) }), { at: [x, 3.5, -1.83], shadow: false, parent: hall }); });
const friends = CLASS.map(o => character(hall, o));

// midnight charger, held tight
const holdCable = mesh(new THREE.BufferGeometry(), toon(0xe2694c), { line: .009, parent: room });
const ring = mesh(new THREE.TorusGeometry(.2, .012, 8, 60), new THREE.MeshBasicMaterial({ color: 0x9dffc4, transparent: true, toneMapped: false }), { shadow: false, parent: street });
const catCurve = catCable.geometry.parameters.path;
const burst = Array.from({ length: 14 }, (_, i) => mesh(box(.07, .1, .02, .008), new THREE.MeshBasicMaterial({ color: [0x9dffc4, 0xffe27a, 0xff8a70, 0x8fd0ff][i % 4] }), { shadow: false, parent: hall }));
/** The sun crosses the sky once: high and clear on the right in the morning, low and gold on the left after school, orange at dusk. */
const LIGHT = {
  morning: { sky: 0x8fd0ee, haze: 0xbfe3ee, sun: 0xfff0cf, power: 3.2, from: [6, 9, 7], fill: 0xffe2c4, dome: 0xcfe6ff, ground: 0x8a8a5a },
  afternoon: { sky: 0xb9d3d2, haze: 0xf6dfb4, sun: 0xffca7d, power: 3.5, from: [-9, 5.6, 6.5], fill: 0xffd0a0, dome: 0xe4d9d4, ground: 0x9a7f50 },
  dusk: { sky: 0xf3a97c, haze: 0xf7c493, sun: 0xffa867, power: 2.9, from: [-9, 4.2, 7], fill: 0xff9f8a, dome: 0xd7b0d8, ground: 0x8a5a5a },
};
/** x: the part of the street the shadows are drawn for */
function daylight(when, x = 0) {
  const L = LIGHT[when]; for (const [scene, s] of [[street, sunS], [school, sunC]]) { scene.background.set(L.sky); scene.fog.color.set(L.haze); s.color.set(L.sun); s.intensity = L.power; s.fill.color.set(L.fill); s.sky.color.set(L.dome); s.sky.groundColor.set(L.ground); const cx = scene === street ? x : 0; s.target.position.x = cx; s.position.set(cx + L.from[0], L.from[1], L.from[2]); }
  clouds.forEach(g => g.children.forEach(m => m.material.color.set(when === 'morning' ? 0xffffff : when === 'dusk' ? 0xffd2b8 : 0xfff0d2)));
}

export { noodle, stump, gulpBall, THREE, renderer, pen, paper, vig, cam, shoot, mix3, room, street, school, hall, sunR, sunS, setBlanket, HIP, MID, phone, phoneScreen, phoneDay, phoneNight, pane, morning, midnight, shade, kidBed, kitty, catCable, catPlug, catCurve, nightCable, nightPlug, holdCable, bubble, rim, beads, glow, homeDoor, trees, clouds, leaves, neighbor, kid, grandpa, sparks, cost, busman, pigeon, pigeonHead, wings, schoolDoors, friends, ring, burst, daylight, setClock };
