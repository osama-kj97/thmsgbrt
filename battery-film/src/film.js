// The film: two sets, six shots. seek(t) draws any moment from scratch, so frames can render in any order.
import * as THREE from 'three';
import { taper, boil, mesh, box, ball, pill, group, toon, matte, character, cat, cable, kidHair, oldHair, badge, ramp, ease, out, pop, mix, clamp } from './kit.js';

const T = await (await fetch('../timeline.json')).json();
const [W, H] = [1280, 720], Q = 1.5; // drawn on a 1280x720 layout, output at Q times that (1920x1080)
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
  scene.add(s, s.target, new THREE.HemisphereLight(...amb)); return s;
}
function drawing(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const morning = drawing(512, 512, g => {
  const s = g.createLinearGradient(0, 0, 0, 512); s.addColorStop(0, '#7cc3e6'); s.addColorStop(1, '#ffe3b0'); g.fillStyle = s; g.fillRect(0, 0, 512, 512);
  g.fillStyle = '#fff'; [[110, 130, 46], [165, 120, 60], [225, 138, 42], [390, 80, 34], [430, 76, 42]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
  g.fillStyle = '#8fbf73'; g.beginPath(); g.ellipse(130, 520, 300, 170, 0, 0, 7); g.fill(); g.fillStyle = '#6fa95c'; g.beginPath(); g.ellipse(430, 540, 260, 150, 0, 0, 7); g.fill();
  g.lineWidth = 7; g.strokeStyle = '#3a1f2b'; g.fillStyle = '#e98f6d'; g.fillRect(300, 300, 120, 110); g.strokeRect(300, 300, 120, 110); g.fillStyle = '#a8483a'; g.beginPath(); g.moveTo(280, 304); g.lineTo(360, 226); g.lineTo(440, 304); g.closePath(); g.fill(); g.stroke();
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
sun(room, 0xffd9a0, 3.1, [5, 5.5, 4.5], [0, .5, 0], 5, [0xb9cdf5, 0x7a4a3a, 1.35]);
mesh(new THREE.PlaneGeometry(12, 12), matte(0xffffff, { map: wood('#b9764a', '#c58456', 3) }), { rot: [-Math.PI / 2, 0, 0], parent: room });
mesh(box(12, 5, .1, .01), matte(0x5f9c97), { at: [0, 2.5, -1.75], parent: room });
mesh(box(.1, 5, 12, .01), matte(0x4f8a88), { at: [-2.9, 2.5, 0], parent: room });
mesh(box(12, .18, .08, .02), matte(0xf3e7d3), { at: [0, .09, -1.67], parent: room });
mesh(box(.08, .18, 12, .02), matte(0xf3e7d3), { at: [-2.82, .09, 0], parent: room });
// window on the back wall
mesh(box(1.5, 1.5, .08, .03), toon(0xf3e7d3), { at: [1.75, 2.15, -1.68], line: .014, parent: room });
mesh(new THREE.PlaneGeometry(1.26, 1.26), new THREE.MeshBasicMaterial({ map: morning }), { at: [1.75, 2.15, -1.63], shadow: false, parent: room });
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
  const torso = mix(.56 + breath * .02 + Math.max(0, -d) * .3, .27, up) * gauss(dz, mix(.33, .3, up)) * (1 - ramp(d, -.05, .34));        // belly, or lap when sitting
  const legs = Math.max(gauss(dz - .13, .125), gauss(dz + .13, .125)) * .235 * ramp(d, -.05, .2) * (1 - ramp(d, .56, .72));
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
const setBlanket = (up, breath) => { const e = mix(-1.25, -1.36, up); drape(quilt, e + .05, .02, 0, up, breath); drape(sheet, e, e + .24, .022, up, breath); };
// nightstand, lamp, poster, outlet
mesh(box(.6, .62, .55, .05), toon(0xa9603f), { at: [.62, .31, -1.35], line: .014, parent: room });
mesh(pill(.05, .2), toon(0xf3e7d3), { at: [.62, .76, -1.35], line: .012, parent: room });
mesh(new THREE.CylinderGeometry(.13, .23, .28, 28), toon(0xf6b21b, { emissive: 0x8a4a00, emissiveIntensity: .5 }), { at: [.62, 1.02, -1.35], line: .014, parent: room });
mesh(box(.85, 1.1, .03, .02), toon(0x2b2a4c), { at: [-1.25, 2.15, -1.68], line: .012, parent: room });
mesh(new THREE.PlaneGeometry(.77, 1.0), new THREE.MeshLambertMaterial({ map: planet }), { at: [-1.25, 2.15, -1.66], shadow: false, parent: room });
// drawer, books and slippers: signs that someone lives here
mesh(box(.48, .2, .04, .03), toon(0xb96c48), { at: [.62, .44, -1.07], line: .011, parent: room });
mesh(ball(.03), toon(0xf6b21b), { at: [.62, .44, -1.03], line: .009, parent: room });
[[0x3f8f8a, .05], [0xe2694c, .13], [0xf6efe2, .2]].forEach(([c, y], i) => mesh(box(.42 - i * .05, .07, .3, .015), toon(c), { at: [2.35, y, -1.25], rot: [0, .2 - i * .25, 0], line: .011, parent: room }));
mesh(box(3, .02, 1.7, .01), matte(0xe2694c), { at: [.8, .015, .95], parent: room });
mesh(box(2.7, .02, 1.4, .01), matte(0xf3d9b0), { at: [.8, .022, .95], parent: room });
mesh(box(.24, .3, .04, .03), toon(0xffffff), { at: [1.15, .42, -1.67], line: .01, parent: room });
cable(room, [[1.15, .42, -1.62], [1.18, .4, -1.52], [1.24, .1, -1.38], [1.3, .035, -1], [1.0, .035, -.4], [.3, .035, .1], [-.05, .035, .7], [.05, .035, 1.35], [.4, .06, 1.55], [.68, .26, 1.4], [.9, .345, 1.18]]);
mesh(box(.12, .12, .1, .03), toon(0xf4f1ea), { at: [1.15, .42, -1.63], line: .01, parent: room });
mesh(box(.13, .085, .07, .025), toon(0xf6b21b), { at: [.955, .345, 1.165], rot: [0, .12, 0], line: .01, parent: room });

const kidBed = character(room, KID);
kidBed.root.position.set(HIP, .84, MID); kidBed.legs.forEach(l => l.hip.visible = false); // the blanket draws the legs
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
const homeDoor = new THREE.Group();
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
  mesh(box(1.0, 1.72, .1, .03), toon(0xfbf4e6), { at: [-.9, 1.5, 1.5], line: .013, parent: g });
  mesh(box(.8, 1.56, .06, .01), new THREE.MeshBasicMaterial({ color: 0x5a3340 }), { at: [-.9, 1.43, 1.535], shadow: false, parent: g });
  mesh(new THREE.PlaneGeometry(.5, .75), new THREE.MeshBasicMaterial({ color: 0xffc873 }), { at: [-.98, 1.72, 1.57], shadow: false, parent: g });
  homeDoor.position.set(-1.3, .65, 1.57); g.add(homeDoor);
  mesh(box(.8, 1.54, .06, .02), toon(0xa8323f), { at: [.4, .77, 0], line: .013, parent: homeDoor });
  for (const y of [.42, 1.1]) mesh(box(.52, .46, .08, .03), toon(0xbf4550), { at: [.4, y, 0], line: .008, parent: homeDoor });
  mesh(ball(.045), toon(0xf6b21b), { at: [.7, .76, .06], line: .008, parent: homeDoor });
  mesh(box(.9, .1, .55, .04), toon(roofs[2]), { at: [-.9, 2.45, 1.75], rot: [.18, 0, 0], line: .013, parent: g });
  for (const s of [-1, 1]) { mesh(new THREE.CylinderGeometry(.13, .1, .22, 20), toon(0xc9653f), { at: [-.9 + s * 1.0, .11, 2.35], line: .012, parent: g }); for (let q = 0; q < 5; q++) mesh(ball(.09), toon(q % 2 ? 0xf6b21b : 0x5c9a4c), { at: [-.9 + s + Math.cos(q * 1.3) * .09, .27 + (q % 3) * .05, 2.35 + Math.sin(q * 1.3) * .08], line: .01, parent: g }); }
}
for (let i = 0; i < 9; i++) {
  const x = -15 + i * 4.3, k = i % 5, h = 2.9 + (i * 7 % 4) * .35, g = group(street, [x, 0, -5]);
  mesh(box(3.5, h, 3, .05), toon(walls[k]), { at: [0, h / 2, 0], line: .022, parent: g });
  const r = mesh(new THREE.CylinderGeometry(.02, 2.05, 1.5, 4), toon(roofs[k]), { at: [0, h + .72, 0], rot: [0, Math.PI / 4, 0], line: .022, parent: g }); r.scale.set(1.35, 1, 1.35);
  const home = i === 2, dy = home ? .64 : 0, hi = home ? 2.85 : 2.35;
  if (home) frontSteps(g); else {
    mesh(box(.8, 1.5, .08, .04), toon(roofs[(k + 2) % 5]), { at: [-.9, .75, 1.52], line: .014, parent: g });
    mesh(ball(.045), toon(0xf6b21b), { at: [-.62, .75, 1.6], parent: g });
    mesh(box(1.0, .1, .5, .03), toon(0xd8c3a0), { at: [-.9, .05, 1.75], line: .012, parent: g });
  }
  mesh(box(.9, .02, 2.3, .01), matte(0xe0cda8), { at: [-.9, -.012, 2.6], parent: g });
  for (const [wx, wy] of [[.75, 1.15], [.75, hi], [-.9, hi]]) {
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

// footholds: d is distance along the path, y the height of the step
const STAIRS_END = 3.04;
const DOWN = [[-3.45, .64], [-3.2, .64], [-2.95, .64], [-2.62, .48], [-2.3, .32], [-1.98, .16], [-1.62, 0], [-1.3, 0], [-.92, 0], [-.55, 0], [-.18, 0], [.2, 0]].map(([d, y]) => ({ d, y }));
const FLAT = Array.from({ length: 12 }, (_, i) => ({ d: -.9 + i * .4, y: 0 }));
const blinkAt = (t, ...at) => at.some(a => t > a && t < a + .13) ? .05 : 1;
/** talking and thinking poses are eased with ramps; t is seconds inside the shot, d its length */
const SHOTS = {
  bed(t, d) {
    const up = pop((t - d * .6) / .8), wake = t > d * .56, br = Math.sin(t * 2.4);
    kidBed.root.rotation.set(0, Math.PI / 2, 0); kidBed.body.rotation.set(mix(-1.27, -.1, up) - br * .008, 0, 0); kidBed.body.position.set(0, 0, 0); kidBed.body.scale.set(1, 1, 1 + br * .02);
    // asleep: hands rest on the belly, on top of the blanket. awake: hands press into the lap
    for (const i of [0, 1]) kidBed.arm(i, mix(.03, .42, up), mix(.36, .16, up), mix(.02, .55, up));
    kidBed.head.rotation.set(mix(.12, .05, up) + br * .015, mix(.5, .5, up), mix(-.06, 0, up));
    kidBed.face(wake ? { open: blinkAt(t, d * .82) * mix(.4, 1.1, clamp(up)), lift: clamp(up), mouth: -.1, look: [.3, 0] } : { open: 0, mouth: .5, talk: Math.max(0, br) * .28 });
    setBlanket(clamp(up, 0, 1.15), br);
    kidBed.bat.set(9, 1); kitty.bat.set(100); homeDoor.rotation.y = 0;
    const k = ease(t / d); shoot(mix3([2.35, 2.35, 3.5], [1.2, 1.75, 2.75], k), mix3([-.72, .78, -.6], [-1.05, 1.08, -.75], k), 34);
  },
  badge(t, d) {
    this.bed(99, 100); const look = ramp(t, .3, .7), hit = 3.0, br = Math.sin(t * 2.4);
    kidBed.root.rotation.y = Math.PI / 2; kidBed.head.rotation.set(mix(0, .42, look), mix(.4, .15, look), 0); kidBed.body.rotation.x = -.1 + br * .012; setBlanket(1, br);
    const shock = pop((t - hit) / .45);
    kidBed.face({ open: blinkAt(t, 1.1, 3.75) * mix(.8, 1.25, clamp(shock)), look: [0, mix(-.9, -1, look)], brow: mix(0, -.8, clamp(shock)), lift: clamp(shock), mouth: mix(.3, -.7, ramp(t, 1.2, hit)) });
    kidBed.bat.set(9, t < hit ? 1 : .78 + .22 * Math.cos((t - hit) * 11));
    if (t < hit) { const k = ease(t / hit); shoot(mix3([1.35, 1.75, .75], [1.05, 1.62, .4], k), mix3([-1.1, 1.36, -.74], [-1.1, 1.38, -.74], k), 33); }
    else { const k = out((t - hit) / .5) * .8 + (t - hit) / (d - hit) * .2; shoot(mix3([.45, 1.42, -.25], [.08, 1.36, -.42], k), [-.92, 1.16, -.76], 30); }
  },
  cat(t, d) {
    this.bed(99, 100); const b = Math.sin(t * 2.4); setBlanket(1, b); kitty.root.scale.set(1.05, 1.05 * (1 + b * .025), 1.05); kitty.head.rotation.z = b * .03;
    kidBed.face({ open: 1, look: [.6, -.6], brow: .7, mouth: -.6 }); kidBed.head.rotation.set(.12, .55, 0); kitty.bat.set(100);
    const p = (t * .8) % 1; glow.visible = true; glow.scale.setScalar(.75 + p * .6); glow.material.opacity = .9 * (1 - p);
    const k = ease(t / d); shoot(mix3([2.5, .62, 3.2], [2.2, .85, 2.75], k), mix3([.75, .42, .4], [.5, .55, .2], k), 36);
  },
  walk(t, d) { if (t < STAIRS_END) this.stairs(t, STAIRS_END); else this.wave(t - STAIRS_END, d - STAIRS_END); },
  stairs(t, d) {
    neighbor.root.visible = false; homeDoor.rotation.y = -mix(1.1, 1.95, ramp(t, 0, .5));
    kid.root.rotation.y = 0; kid.body.rotation.x = .1;
    const { d: z, y } = kid.steps(DOWN, 1 + t / .37, .28); kid.root.position.set(-7.3, y, z); kid.bat.set(t < 1.95 ? 9 : 7, 1);
    kid.head.rotation.set(.2 + Math.sin(t * 8.5) * .025, .22, Math.sin(t * 8.5) * .03);
    kid.face({ open: blinkAt(t, .5, 2.1) * .72, look: [.1, -.7], brow: -.55, mouth: -.5 });
    cost.show('-2%', [-6.45, y + 1.25, z + .1], (t - 1.95) / 1);
    const k = ease(t / d); shoot(mix3([-5.0, 1.75, 1.75], [-5.25, 1.6, 2.35], k), mix3([-7.2, 1.42, -3.0], [-7.15, .98, -1.75], k), 36);
  },
  wave(t, d) {
    const { d: x } = kid.steps(FLAT, 1 + t / .37, .35); kid.root.position.set(x, 0, .1); kid.root.rotation.y = Math.PI / 2 - .12; kid.body.rotation.x = .1;
    const hit = .95, up = ramp(t, .12, .5); kid.bat.set(t < hit ? 7 : 3, t < hit ? 1 : .78 + .22 * Math.cos(t * 12));
    if (up > 0) kid.arm(0, .25 * up, mix(.1, 2.6 + Math.sin(t * 15) * .22, up), mix(.3, .1, up));
    kid.head.rotation.set(.05, .3 * up, 0);
    kid.face({ open: blinkAt(t, 1.5) * mix(.75, 1, up), look: [.6 * up, 0], brow: -.3, mouth: mix(-.4, .8, up), lift: up });
    neighbor.root.rotation.y = .1; neighbor.body.rotation.z = Math.sin(t * 5) * .02; neighbor.arm(0, 0, .16, .2); neighbor.arm(1, .1, 2.7 + Math.sin(t * 13) * .26, .15);
    neighbor.head.rotation.set(0, -.4, 0); neighbor.face({ open: blinkAt(t, .8), look: [-.6, 0], mouth: 1, lift: .6, talk: Math.max(0, Math.sin(t * 11)) * .7 });
    cost.show('-4%', [x + .75, 1.75, .35], (t - hit) / 1);
    const k = t / d; shoot([4.1 + k * .25, 1.62, 3.55], [1.05 + k * .35, 1.12, -.7], 34);
  },
  seated(c, x) { c.root.position.set(x, 0, -.5); c.root.rotation.y = 0; c.body.position.set(0, .56, 0); for (const i of [0, 1]) c.leg(i, 1.5, 1.45); },
  bench(t, d) {
    this.seated(kid, 5.53); this.seated(grandpa, 6.57); const reach = ramp(t, .25, .95), up = ramp(t, d * .5, d * .88);
    kid.root.rotation.y = .12; grandpa.root.rotation.y = -.16;
    kid.body.rotation.x = mix(.22, 0, up); kid.head.rotation.set(mix(.35, 0, up), mix(0, .5, ramp(t, d * .42, d * .6)), 0);
    grandpa.head.rotation.set(.12, -.32 * reach, 0); grandpa.arm(1, .5, .1, .8); kid.arm(0, .5, .1, .8);
    grandpa.arm(0, mix(.35, .62, reach), mix(.1, .52, reach), .55); kid.arm(1, mix(.35, .62, reach), mix(.1, .52, reach), .55);
    kid.arms[1].fingers.visible = reach < .9; // his small fist disappears inside Grandpa's hand
    grandpa.arms[0].hand.scale.setScalar(mix(1, 1.22, reach)); grandpa.arms[0].hand.rotation.z = -.5 * reach;
    const pct = mix(3, 25, up); kid.bat.set(pct, pct < 5 ? .78 + .22 * Math.cos(t * 12) : 1); grandpa.bat.set(55 - pct);
    kid.face({ open: blinkAt(t, 1.2) * mix(.5, 1.12, up), look: [mix(0, .8, reach), mix(-.8, .1, up)], brow: mix(-.7, 0, up), lift: up, mouth: mix(-.6, 1, up) });
    grandpa.face({ open: blinkAt(t, 2.1) * .9, look: [-.8, -.1], mouth: .8, lift: .3 });
    sparks.forEach((s, i) => { const k = (t * 1.1 + i / 7) % 1; s.visible = up > 0 && up < 1; s.position.set(mix(6.42, 5.7, k), mix(.92, .84, k) + Math.sin(k * 9 + i) * .07 + .05, .05); s.scale.setScalar(Math.sin(k * Math.PI) * 1.3); });
    const b1 = Math.sin(t * 2.6) * .012, b2 = Math.sin(t * 2.1 + 1) * .012; kid.body.rotation.x += b1; grandpa.body.rotation.x = b2; // both keep breathing
    if (t < 1.42) { const k = t / 1.42; shoot(mix3([6.05, 1.5, 4.3], [6.05, 1.42, 3.8], ease(k)), [6.05, 1.13, -.4], 34); }
    else { const k = (t - 1.42) / 2.2; shoot(mix3([6.75, 1.42, 2.15], [6.6, 1.36, 1.85], k), mix3([5.8, 1.12, -.4], [5.75, 1.16, -.4], k), 34); }
  },
  grandpa(t, d) {
    this.bench(99, 100); kid.body.rotation.x = Math.sin(t * 2.6) * .012; grandpa.body.rotation.x = Math.sin(t * 2.1) * .012 + ramp(t, 1.4, 2.4) * .06; sparks.forEach(s => s.visible = false); 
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
  boil.value = Math.floor(t * 8) % 5;
  SHOTS[s.id](t - s.start, s.dur); renderer.render(scene, cam);
  pen.globalCompositeOperation = 'source-over'; pen.drawImage(renderer.domElement, 0, 0, W, H);
  pen.globalCompositeOperation = 'soft-light'; pen.globalAlpha = .3; pen.drawImage(paper, 0, 0); pen.globalAlpha = 1;
  pen.globalCompositeOperation = 'source-over'; pen.fillStyle = vig; pen.fillRect(0, 0, W, H);
};
window.duration = T.duration; window.fps = T.fps; window.ready = true; window.seek(0);
