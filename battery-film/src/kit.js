// Building blocks: outlined toon meshes, a jointed character with a drawn face, and the battery badge.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const INK = 0x3a1f2b;
/** ?look=calm: smaller heads and eyes, quieter color and captions */
export const CALM = new URLSearchParams(location.search).get('look') === 'calm', EYE = CALM ? .74 : 1;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const out = x => 1 - Math.pow(1 - clamp(x), 3);
export const ramp = (t, a, b) => ease((t - a) / (b - a));
export const mix = (a, b, k) => a + (b - a) * k;
export const pop = x => { x = clamp(x); return x === 1 ? 1 : 1 - Math.pow(2, -9 * x) * Math.cos(x * 9); };

const grad = new THREE.DataTexture(new Uint8Array([172, 226, 255, 255]), 4, 1, THREE.RedFormat);
grad.needsUpdate = true;

// Hand-painted look: soft brush mottling that sticks to the object, and ink lines that swell and thin.
const NOISE = `
float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
function painted(m, amount) {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float brush = n3(vObj * vec3(3., 1.6, 3.)) * .5 + n3(vObj * vec3(9., 4., 9.) + 7.) * .32 + n3(vObj * vec3(34., 9., 34.)) * .18;
        diffuseColor.rgb *= mix(vec3(1.), mix(vec3(.80, .78, .90), vec3(1.16, 1.13, 1.02), smoothstep(.2, .8, brush)), ${amount.toFixed(3)});`);
  };
  m.customProgramCacheKey = () => 'paint' + amount;
  return m;
}
export const toon = (color, { paint = .75, ...o } = {}) => painted(new THREE.MeshToonMaterial({ color, gradientMap: grad, ...o }), paint);
export const matte = (color, { paint = .8, ...o } = {}) => painted(new THREE.MeshStandardMaterial({ color, roughness: .92, ...o }), paint);
export const boil = { value: 0 }; // the ink line is redrawn a few times a second, like cel animation

const inkMats = new Map();
function ink(width) {
  if (!inkMats.has(width)) {
    const m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
    m.onBeforeCompile = s => {
      s.uniforms.boil = boil;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float boil;' + NOISE).replace('#include <begin_vertex>',
        `vec3 transformed = position + normalize(normal) * ${width.toFixed(4)} * (.62 + .62 * n3(position * 5. + 3.) + .22 * n3(position * 11. + boil * 5.3));`);
    };
    m.customProgramCacheKey = () => 'ink' + width;
    inkMats.set(width, m);
  }
  return inkMats.get(width);
}

export function mesh(geo, mat, { line = 0, at, rot, scale, shadow = true, parent } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = shadow; m.receiveShadow = true;
  if (at) m.position.set(...at);
  if (rot) m.rotation.set(...rot);
  if (scale) m.scale.set(...scale);
  if (line) m.add(new THREE.Mesh(geo, ink(line)));
  parent?.add(m);
  return m;
}
export const box = (w, h, d, r = .04) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const ball = r => new THREE.SphereGeometry(r, 40, 28);
export const pill = (r, l) => new THREE.CapsuleGeometry(r, l, 10, 24);
export const group = (parent, at = [0, 0, 0]) => { const g = new THREE.Group(); g.position.set(...at); parent?.add(g); return g; };

function canvasTex(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { g: c.getContext('2d'), tex, w, h };
}

export const levelColor = p => p <= 15 ? '#ff4d4d' : p <= 45 ? '#ffb52e' : '#37d67a';

/** Battery badge: level bar and number, redrawn only when what it shows changes. */
export function badge(parent, at, size = .3) {
  const c = canvasTex(512, 300), g = c.g;
  const root = group(parent, at);
  mesh(box(size * 1.16, size * .74, .05, .05), toon(0x2a2140), { line: .012, parent: root });
  mesh(box(.035, size * .26, .04, .01), toon(0x2a2140), { at: [size * .61, 0, 0], line: .01, parent: root });
  mesh(new THREE.PlaneGeometry(size * 1.04, size * .61), new THREE.MeshBasicMaterial({ map: c.tex, toneMapped: false }),
    { at: [0, 0, .031], shadow: false, parent: root });
  let last = '';
  return {
    root,
    set(p, blink = 1) {
      if (p === 'zz') { // standby: the number is not known yet
        if (last === 'zz') return; last = 'zz'; g.globalAlpha = 1; g.fillStyle = '#1c1530'; g.fillRect(0, 0, 512, 300);
        g.fillStyle = '#6a6396'; g.textAlign = 'center'; g.textBaseline = 'middle'; [[180, 190, 90], [262, 150, 120], [350, 100, 150]].forEach(([x, y, q]) => { g.font = `900 ${q}px Inter, "DejaVu Sans", sans-serif`; g.fillText('z', x, y); }); c.tex.needsUpdate = true; return;
      }
      const n = Math.max(0, Math.round(p)), key = n + '|' + blink.toFixed(2);
      if (key === last) return; last = key;
      const col = levelColor(n);
      g.fillStyle = '#1c1530'; g.fillRect(0, 0, 512, 300);
      g.globalAlpha = blink * .38; g.fillStyle = col; g.fillRect(0, 0, 512 * clamp(n / 100), 300);
      g.globalAlpha = blink; g.fillStyle = col; g.font = (n >= 100 ? '900 158px' : '900 190px') + ' Inter, "DejaVu Sans", sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n + '%', 256, 160);
      g.globalAlpha = 1; c.tex.needsUpdate = true;
    },
  };
}

/** Face drawn on a canvas and wrapped on the front of the head.
 *  open: eyelids 0..1, look: [-1..1, -1..1], brow: -1 worried .. 1 cross, mouth: smile -1..1, talk: 0..1 */
function drawFace(c, f, style) {
  const g = c.g; g.clearRect(0, 0, 512, 512);
  g.lineCap = g.lineJoin = 'round';
  const line = '#3a1f2b';
  for (const s of [-1, 1]) {
    const open = Array.isArray(f.open) ? f.open[(s + 1) / 2] : f.open; // [left, right] for a wink
    const x = 256 + s * 92, y = 236, ry = 62 * EYE * Math.max(.06, open);
    if (open < .28) {
      g.strokeStyle = line; g.lineWidth = 13; g.beginPath(); if (f.talk > .05 && f.mouth > .5) g.arc(x, y + 22, 40, Math.PI * 1.13, Math.PI * 1.87); else g.arc(x, y - 6, 38, .25 * Math.PI * .6, Math.PI * .87); g.stroke(); // laughing eyes curve up, resting eyes curve down
    } else {
      g.save(); g.beginPath(); g.ellipse(x, y, 44 * EYE, ry, 0, 0, 7); g.fillStyle = '#fff'; g.fill();
      g.lineWidth = 11; g.strokeStyle = line; g.stroke(); g.clip();
      g.fillStyle = line; g.beginPath(); g.ellipse(x + f.look[0] * 17 * EYE, y - f.look[1] * 20 * EYE, 24 * EYE, 31 * EYE, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x + (f.look[0] * 17 + 9) * EYE, y - (f.look[1] * 20 + 12) * EYE, 9 * EYE, 0, 7); g.fill();
      g.restore();
    }
    g.strokeStyle = style.brow; g.lineWidth = 19; g.beginPath();
    const by = 142 - f.lift * 22;
    g.moveTo(x - s * 40, by + f.brow * 24); g.quadraticCurveTo(x, by - 14, x + s * 44, by - f.brow * 16); g.stroke();
  }
  g.fillStyle = style.cheek; g.globalAlpha = CALM ? .15 : .5;
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(256 + s * 158, 318, 34, 22, 0, 0, 7); g.fill(); }
  g.globalAlpha = 1; g.strokeStyle = line; g.lineWidth = 12;
  if (f.talk > .05 && f.mouth > .5) { // a laugh: wide at the top, with a tongue
    const w = 50, h = 26 + 48 * Math.min(1, f.talk); g.save(); g.beginPath(); g.moveTo(256 - w, 342); g.quadraticCurveTo(256, 356, 256 + w, 342); g.bezierCurveTo(256 + w, 342 + h * 1.25, 256 - w, 342 + h * 1.25, 256 - w, 342); g.closePath(); g.fillStyle = '#7a2436'; g.fill(); g.clip(); g.fillStyle = '#e8737a'; g.beginPath(); g.ellipse(256, 342 + h * 1.02, 34, h * .42, 0, 0, 7); g.fill(); g.restore(); g.beginPath(); g.moveTo(256 - w, 342); g.quadraticCurveTo(256, 356, 256 + w, 342); g.bezierCurveTo(256 + w, 342 + h * 1.25, 256 - w, 342 + h * 1.25, 256 - w, 342); g.closePath(); g.stroke();
  } else if (f.talk > .05) {
    g.fillStyle = '#7a2436'; g.beginPath(); g.ellipse(256, 364, 30 + f.mouth * 8, 34 * f.talk, 0, 0, 7); g.fill(); g.stroke();
  } else {
    g.beginPath(); g.moveTo(212, 360 - f.mouth * 12); g.quadraticCurveTo(256, 360 + f.mouth * 38, 300, 360 - f.mouth * 12); g.stroke();
  }
  if (style.glasses) {
    g.lineWidth = 14; g.strokeStyle = '#4b6a88';
    for (const s of [-1, 1]) { g.beginPath(); g.roundRect(256 + s * 92 - 70, 164, 140, 140, 46); g.stroke(); }
    g.beginPath(); g.moveTo(234, 226); g.quadraticCurveTo(256, 212, 278, 226); g.stroke();
  }
  c.tex.needsUpdate = true;
}

const LINE = .016;

/** Tube whose radius follows r(u); used for tails and anything that must end in a rounded tip. */
export function taper(pts, r, seg = 70) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(c, seg, 1, 16), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) { const o = c.getPointAt(i / seg), k = Math.max(.0005, r(i / seg)); for (let j = 0; j <= 16; j++) { const n = i * 17 + j; v.fromBufferAttribute(p, n).sub(o).multiplyScalar(k).add(o); p.setXYZ(n, v.x, v.y, v.z); } }
  return g;
}

export function character(parent, o) {
  const root = group(parent), body = group(root, [0, o.leg ?? .62, 0]);
  const skin = toon(o.skin, { paint: .3 }), top = toon(o.top), pants = toon(o.pants), shoe = toon(o.shoe);
  // torso: a soft bean, wider at the hem
  mesh(new THREE.LatheGeometry([[0, 0], [.2, 0], [.27, .05], [.27, .2], [.23, .42], [.13, .56], [0, .58]]
    .map(p => new THREE.Vector2(...p)), 36), top, { line: LINE, parent: body, scale: [1, 1, .82] });
  mesh(new THREE.TorusGeometry(.135, .038, 12, 30), top, { line: .012, parent: body, at: [0, .53, 0], rot: [Math.PI / 2, 0, 0], scale: [1, .9, 1] });
  mesh(new THREE.TorusGeometry(.252, .032, 12, 40), top, { line: .012, parent: body, at: [0, .035, 0], rot: [Math.PI / 2, 0, 0], scale: [1, .82, 1] });
  const neck = group(body, [0, .53, 0]);
  const head = group(neck, [0, CALM ? .3 : .36, 0]); if (CALM) head.scale.setScalar(.78);
  mesh(ball(.4), skin, { line: LINE, parent: head, scale: [1.08, .96, .94] });
  for (const s of [-1, 1]) mesh(ball(.085), skin, { line: LINE, parent: head, at: [s * .43, -.03, 0], scale: [.7, 1, .8] });
  const face = canvasTex(512, 512);
  mesh(new THREE.SphereGeometry(.4, 40, 40, Math.PI * .19, Math.PI * .62, Math.PI * .2, Math.PI * .62),
    new THREE.MeshToonMaterial({ map: face.tex, transparent: true, gradientMap: grad }),
    { parent: head, scale: [1.09, .97, .95], shadow: false });
  const hair = group(head); o.hair?.(hair); // its own group, so it can lag behind the head
  const hem = group(body);
  const arms = [-1, 1].map(s => {
    const sh = group(body, [s * .21, .46, 0]);
    mesh(pill(.075, .2), top, { line: LINE, parent: sh, at: [0, -.13, 0] });
    const el = group(sh, [0, -.27, 0]);
    mesh(pill(.07, .17), top, { line: LINE, parent: el, at: [0, -.1, 0] });
    const hand = group(el, [0, -.27, 0]);
    mesh(new THREE.TorusGeometry(.066, .024, 10, 24), top, { line: .011, parent: el, at: [0, -.205, 0], rot: [Math.PI / 2, 0, 0] });
    mesh(ball(.078), skin, { line: LINE, parent: hand, scale: [.85, 1, 1] });
    const fingers = group(hand);
    for (const z of [-.045, 0, .045]) mesh(pill(.028, .05), skin, { line: .011, parent: fingers, at: [0, -.078, z], rot: [z * 4, 0, 0] });
    mesh(pill(.026, .045), skin, { line: .011, parent: fingers, at: [-s * .055, -.012, .055], rot: [.5, 0, s * .7] });
    return { sh, el, hand, fingers, s };
  });
  const legs = [-1, 1].map(s => {
    const hip = group(body, [s * .12, .04, 0]);
    mesh(pill(.09, .2), pants, { line: LINE, parent: hip, at: [0, -.14, 0] });
    const knee = group(hip, [0, -.29, 0]);
    mesh(pill(.08, .16), pants, { line: LINE, parent: knee, at: [0, -.1, 0] });
    const ankle = group(knee, [0, -.27, 0]);
    mesh(box(.17, .12, .29, .055), shoe, { line: LINE, parent: ankle, at: [0, 0, .05] });
    mesh(box(.178, .035, .3, .015), toon(o.sole ?? 0xb5432a), { line: .008, parent: ankle, at: [0, -.045, .05] });
    return { hip, knee, ankle };
  });
  const bat = badge(body, [0, .27, .245], .3);
  let key = '';
  return {
    root, body, neck, head, hair, arms, legs, hem, bat,
    face(f = {}) {
      const v = { open: 1, look: [0, 0], brow: 0, lift: 0, mouth: .5, talk: 0, ...f };
      const k = JSON.stringify(v, (_, x) => typeof x === 'number' ? +x.toFixed(2) : x);
      if (k !== key) { key = k; drawFace(face, v, o); }
    },
    /** arm(0|1, forward, out, elbow) in radians */
    arm(i, fwd, side = .12, elbow = .15) {
      const a = arms[i]; a.sh.rotation.set(-fwd, 0, a.s * side); a.el.rotation.x = -elbow;
    },
    leg(i, fwd, knee = 0) { legs[i].hip.rotation.x = -fwd; legs[i].knee.rotation.x = knee; legs[i].ankle.rotation.x = 0; },
    /** put foot i at (fwd, up) from the ground point under the body; the knee solves itself */
    foot(i, fwd, up, toe = 0) {
      const a = .29, b = .27, pitch = body.rotation.x, F = fwd, U = up + .062 - (body.position.y + .04);
      const D = clamp(Math.hypot(F, U), .08, a + b - .003), flex = Math.PI - Math.acos((a * a + b * b - D * D) / (2 * a * b));
      const phi = Math.atan2(F, -U) + Math.acos(clamp((a * a + D * D - b * b) / (2 * a * D), -1, 1)), l = legs[i];
      l.hip.rotation.x = -phi - pitch; l.knee.rotation.x = flex; l.ankle.rotation.x = phi - flex + toe;
    },
    /** walk over a list of footholds {d, y}: a planted foot never slides. Returns body distance and height. */
    steps(holds, n, armAmp = .4) {
      const k = clamp(Math.floor(n), 1, holds.length - 2), f = clamp(n - k), e = ease(f), P = holds;
      const d = mix((P[k - 1].d + P[k].d) / 2, (P[k].d + P[k + 1].d) / 2, f), y = mix((P[k - 1].y + P[k].y) / 2, (P[k].y + P[k + 1].y) / 2, e);
      body.position.y = .565 + Math.sin(f * Math.PI) * .035; body.position.x = (k % 2 ? 1 : -1) * Math.sin(f * Math.PI) * .018;
      const st = k % 2, sw = 1 - st;
      this.foot(st, P[k].d - d, P[k].y - y);
      this.foot(sw, mix(P[k - 1].d, P[k + 1].d, e) - d, mix(P[k - 1].y, P[k + 1].y, ease(f * 1.15)) + Math.sin(f * Math.PI) * .13 - y, Math.sin(f * Math.PI * 2) * .35);
      const s = Math.cos(f * Math.PI) * (st ? 1 : -1); this.arm(0, -s * armAmp, .1, .3); this.arm(1, s * armAmp, .1, .3);
      return { d, y };
    },
    walk(ph, amp = .6) {
      for (const i of [0, 1]) {
        const s = Math.sin(ph + i * Math.PI), c = Math.cos(ph + i * Math.PI);
        this.leg(i, s * amp, Math.max(0, c) * amp * 1.3 + .05); this.arm(1 - i, s * amp * .7, .1, .3);
      }
      body.position.y = (o.leg ?? .62) + Math.abs(Math.cos(ph)) * .035 * amp;
    },
  };
}

export function kidHair(color) {
  return head => {
    const m = toon(color);
    mesh(new THREE.SphereGeometry(.42, 36, 20, 0, 7, 0, Math.PI * .44), m, { line: .014, parent: head, scale: [1.1, 1, 1], at: [0, .03, -.05], rot: [-.32, 0, 0] });
    // curls around the rim hide the straight edge of the hair cap
    for (let i = 0; i < 17; i++) {
      const a = i / 17 * Math.PI * 2, front = Math.max(0, Math.cos(a));
      mesh(ball(.095 + (i % 3) * .012), m, { line: .013, parent: head, at: [Math.sin(a) * .41, .1 + front * .15 + (i % 2) * .03, Math.cos(a) * .36 - .03] });
    }
    [[0, .47, .02, .13], [-.17, .42, .1, .12], [.18, .42, .08, .12], [-.31, .3, .02, .11], [.32, .3, 0, .11], [0, .42, .2, .11], [-.1, .45, -.16, .13], [.14, .42, -.18, .13]]
      .forEach(([x, y, z, r]) => mesh(ball(r), m, { line: .014, parent: head, at: [x, y, z] }));
  };
}
const cap = (head, m, o = {}) => mesh(new THREE.SphereGeometry(.42, 36, 20, 0, 7, 0, Math.PI * (o.deep ?? .46)), m, { line: .014, parent: head, scale: [1.1, o.tall ?? 1, 1.03], at: [0, .04, -.04], rot: [o.tilt ?? -.34, 0, 0] });
/** short sides, a soft quiff; beard adds a trimmed one along the jaw */
export const shortHair = (color, beard) => head => {
  const m = toon(color); cap(head, m);
  for (let i = 0; i < 6; i++) mesh(ball(.105), m, { line: .013, parent: head, at: [-.25 + i * .1, .33 + Math.sin(i * .63) * .05, .2 - Math.abs(i - 2.5) * .02], scale: [1, .8, 1] });
  if (beard) for (let i = 0; i < 11; i++) { const a = -1.25 + i * .25; mesh(ball(.052 + .014 * Math.cos(a)), m, { line: .009, parent: head, at: [Math.sin(a) * .375, -.16 - Math.cos(a) * .165, Math.cos(a) * .24 + .05] }); }
};
export const bun = color => head => { const m = toon(color); cap(head, m); mesh(ball(.17), m, { line: .014, parent: head, at: [0, .55, -.1] }); mesh(new THREE.TorusGeometry(.12, .03, 10, 24), toon(0xf6b21b), { line: .01, parent: head, at: [0, .43, -.09], rot: [Math.PI / 2, 0, 0] }); };
export const bob = color => head => { const m = toon(color); cap(head, m); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) mesh(ball(.14 - i * .008), m, { line: .013, parent: head, at: [s * (.4 - i * .012), .16 - i * .13, -.05 - i * .01] }); for (let i = 0; i < 5; i++) mesh(ball(.09), m, { line: .012, parent: head, at: [-.22 + i * .11, .27, .27], scale: [1, .8, .7] }); };
export const puffs = color => head => { const m = toon(color); cap(head, m); for (const s of [-1, 1]) { mesh(ball(.19), m, { line: .014, parent: head, at: [s * .42, .33, -.06] }); mesh(new THREE.TorusGeometry(.09, .03, 10, 20), toon(0xe2694c), { line: .01, parent: head, at: [s * .32, .27, -.04], rot: [0, Math.PI / 2, s * .6] }); } };
export const beanie = (color, hair) => head => { const h = toon(hair), m = toon(color); for (let i = 0; i < 6; i++) mesh(ball(.08), h, { line: .012, parent: head, at: [-.25 + i * .1, .2, .27 - Math.abs(i - 2.5) * .015] }); mesh(new THREE.SphereGeometry(.43, 36, 18, 0, 7, 0, Math.PI * .5), m, { line: .014, parent: head, at: [0, .17, -.03], scale: [1.08, .95, 1.04] }); mesh(new THREE.TorusGeometry(.43, .055, 12, 44), m, { line: .012, parent: head, at: [0, .19, -.03], rot: [Math.PI / 2, 0, 0], scale: [1.06, 1.02, 1] }); mesh(ball(.1), toon(0xfbf4e6), { line: .012, parent: head, at: [0, .62, -.03] }); };
export const bowler = color => head => { const m = toon(color); mesh(new THREE.SphereGeometry(.36, 36, 18, 0, 7, 0, Math.PI * .55), m, { line: .014, parent: head, at: [0, .27, -.02], scale: [1.08, .95, 1] }); mesh(new THREE.TorusGeometry(.45, .04, 12, 48), m, { line: .012, parent: head, at: [0, .24, -.02], rot: [Math.PI / 2, 0, 0], scale: [1.05, 1, .7] }); mesh(new THREE.CylinderGeometry(.392, .4, .07, 40), toon(0xa8483a), { parent: head, at: [0, .3, -.02], scale: [1.02, 1, .97] }); };
export function oldHair(color) {
  return head => {
    const m = toon(color);
    for (const s of [-1, 1]) [[.4, .1, -.04, .12], [.38, .22, -.1, .11], [.4, -.02, -.12, .1]].forEach(([x, y, z, r]) => mesh(ball(r), m, { line: .014, parent: head, at: [s * x, y, z] }));
    // flat cap
    const cap = toon(0x5d7a5a);
    mesh(new THREE.SphereGeometry(.42, 36, 16, 0, 7, 0, Math.PI * .5), cap, { line: .014, parent: head, at: [0, .15, -.01], scale: [1.08, .68, 1.04] });
    mesh(new THREE.TorusGeometry(.405, .035, 12, 44), cap, { line: .012, parent: head, at: [0, .165, -.01], rot: [Math.PI / 2, 0, 0], scale: [1.08, 1.03, 1] });
    mesh(box(.52, .045, .26, .02), cap, { line: .012, parent: head, at: [0, .18, .4], rot: [.22, 0, 0] });
    // moustache, clear of the drawn mouth
    for (const s of [-1, 1]) mesh(pill(.04, .09), m, { line: .011, parent: head, at: [s * .075, -.125, .345], rot: [0, 0, s * 1.2], scale: [1, 1, .7] });
  };
}

/** A whole cat: torso, four legs, paws and a tail, reshaped every frame. It faces +z.
 *  pose: sit 0..1, walked = distance covered (planted paws never slide), leap 0..1, low = crouch, sway = tail tip, curl = tail tip lift */
export function cat(parent) {
  const root = group(parent), fur = toon(0x6d6a86), pale = toon(0xf3e6d8), soft = line => mesh(new THREE.BufferGeometry(), fur, { line, parent: root });
  const shape = (m, pts, r, seg) => { m.geometry.dispose(); m.geometry = m.children[0].geometry = taper(pts, r, seg); }, round = (u, p = 4) => Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(2 * u - 1), p)));
  const torso = soft(LINE), tail = soft(.012);
  const limbs = [0, 1, 2, 3].map(i => ({ s: i % 2 ? 1 : -1, front: i < 2, leg: soft(.012), paw: mesh(ball(.062), pale, { line: .011, parent: root, scale: [1, .72, 1.3] }) }));
  const thighs = [-1, 1].map(s => mesh(ball(.13), fur, { line: .012, parent: root })), bib = mesh(ball(.12), pale, { parent: root });
  const head = group(root);
  mesh(ball(.2), fur, { line: LINE, parent: head, scale: [1.12, .92, 1] });
  mesh(ball(.09), pale, { parent: head, at: [0, -.06, .14], scale: [1.2, .8, .8] });
  const ears = [], shut = [], eyes = [];
  for (const s of [-1, 1]) {
    const ear = group(head, [s * .13, .12, 0]); ear.rotation.z = -s * .28; ears.push(ear);
    mesh(new THREE.ConeGeometry(.075, .15, 20), fur, { line: .013, parent: ear, at: [0, .07, 0] });
    mesh(new THREE.ConeGeometry(.045, .09, 16), toon(0xe58a94), { parent: ear, at: [0, .062, .042], shadow: false });
    shut.push(mesh(new THREE.TorusGeometry(.038, .009, 8, 20, Math.PI), new THREE.MeshBasicMaterial({ color: INK }), { parent: head, at: [s * .085, .02, .19], rot: [0, s * .3, Math.PI], shadow: false }));
    const eye = group(head, [s * .088, .025, .172]); eye.rotation.y = s * .38; eyes.push(eye);
    mesh(ball(.05), new THREE.MeshBasicMaterial({ color: 0xffd95a }), { parent: eye, scale: [1, 1, .45], line: .009, shadow: false });
    mesh(ball(.026), new THREE.MeshBasicMaterial({ color: INK }), { parent: eye, at: [0, 0, .016], scale: [.8, 1.35, .5], shadow: false });
    for (const q of [-1, 0, 1]) mesh(new THREE.CylinderGeometry(.0035, .002, .2, 6), new THREE.MeshBasicMaterial({ color: INK }), { parent: head, at: [s * .2, -.05 + q * .025, .17], rot: [0, 0, Math.PI / 2 + s * q * .2], shadow: false });
  }
  mesh(ball(.02), toon(0xe58a94), { parent: head, at: [0, -.03, .215], shadow: false });
  const bat = badge(root, [0, .36, .24], .27);
  const m3 = (p, q, k) => p.map((v, i) => mix(v, q[i], k)), STRIDE = .26;
  return { root, head, bat, ears, /** 0 shut .. 1 wide */ eyes(k) { eyes.forEach(e => { e.visible = k > .08; e.scale.y = Math.max(.05, k); }); shut.forEach(e => e.visible = k <= .08); },
    pose({ sit = 0, walked = 0, leap = 0, low = 0, sway = 0, curl = 0, breath = 0 } = {}) {
      const dip = -.13 * low * (1 - sit), bob = Math.abs(Math.sin(walked / STRIDE * Math.PI)) * .015, Y = (p, k = 1) => [p[0], p[1] + (dip + bob) * k, p[2]];
      const spine = [[[0, .33, -.38], [0, .07, -.24]], [[0, .37, -.22], [0, .19, -.18]], [[0, .355, 0], [0, .31, -.07]], [[0, .37, .2], [0, .42, .03]], [[0, .43, .33], [0, .52, .08]]].map(([p, q], i) => Y(m3(p, q, sit), i / 4 * .6 + .4));
      shape(torso, spine, u => mix(.15, mix(.235, .13, u), sit) * (1 + breath * .025) * round(u, mix(4, 6, sit)), 48);
      head.position.set(...Y(m3([0, .56, .42], [0, .69, .12], sit), 1.3));
      bib.position.set(...Y(m3([0, .37, .31], [0, .42, .115], sit))); bib.scale.set(mix(.75, .8, sit), mix(.8, 1.25, sit), .55);
      thighs.forEach((m, i) => { const s = i * 2 - 1; m.position.set(...Y(m3([s * .075, .3, -.25], [s * .155, .15, -.05], sit), 1 - sit)); m.scale.set(mix(.75, .72, sit), mix(1.1, 1.12, sit), mix(1, 1.3, sit)); });
      for (const { s, front, leg, paw } of limbs) {
        const ph = ((walked / (2 * STRIDE) + ((s > 0) === front ? 0 : .5)) % 1 + 1) % 1, go = walked ? 1 : 0, dz = go * (ph < .5 ? STRIDE * (.5 - ph * 2) : STRIDE * (-.5 + (ph - .5) * 2)), up = go * (ph < .5 ? 0 : Math.sin((ph - .5) * 2 * Math.PI) * .07);
        const foot = front ? m3([s * .085, .045 + up + leap * .16, .24 + dz + leap * .24], [s * .075, .045, .2], sit) : m3([s * .09, .045 + up + leap * .1, -.27 + dz - leap * .26], [s * .165, .045, .15], sit);
        const top = Y(front ? m3([s * .075, .34, .22], [s * .08, .4, .1], sit) : m3([s * .08, .3, -.25], [s * .15, .14, 0], sit)), bend = front ? m3([s * .085, (top[1] + foot[1]) / 2, (top[2] + foot[2]) / 2 - .025], [s * .08, .22, .155], sit) : m3([s * .095, (top[1] + foot[1]) / 2 - .02, (top[2] + foot[2]) / 2 - .06], [s * .16, .09, .08], sit);
        shape(leg, [top, bend, foot], u => mix(.066, .047, u), 20); paw.position.set(foot[0], foot[1], foot[2] + .025);
      }
      const T = [[[0, .33, -.3], [.02, .1, -.28]], [[0, .43, -.56], [.2, .06, -.42]], [[sway * .1, .58, -.64], [.37, .06, -.24]], [[sway * .2, .76, -.62], [.42, .06 + curl * .03, 0]], [[sway * .28, .9, -.52], [.35 + sway * .05, .07 + curl * .13, .2]]].map(([p, q]) => Y(m3(p, q, sit), 1 - sit));
      shape(tail, T, u => (.045 + .03 * Math.sin(u * 2.6)) * (u > .8 ? Math.sqrt(1 - Math.pow((u - .8) / .2, 2)) : 1), 50);
      bat.root.position.set(...m3([0, .37, .42], [0, .37, .275], sit)); bat.root.rotation.x = -.12;
    } };
}

export function cable(parent, pts, color = 0xf4f1ea, r = .018) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)));
  return mesh(new THREE.TubeGeometry(c, 90, r, 10), toon(color), { line: .009, parent });
}
