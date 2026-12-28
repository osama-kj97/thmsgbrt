// The film: 46 shots, 1080x1920. seek(t) draws any moment from scratch, so frames can render in any order.
// Cut times come from timeline.json, which is made from the narration.
import { CALM, mix, clamp, ramp, ease, out, pop, boil, badge } from './kit.js';
import { noodle, stump, gulpBall, THREE, renderer, pen, paper, vig, cam, shoot, mix3, W, H, room, street, school, hall, sunR, setBlanket, HIP, MID, phone, phoneScreen, phoneDay, phoneNight, pane, morning, midnight, shade, kidBed, kitty, catCable, catPlug, catCurve, nightCable, nightPlug, holdCable, bubble, rim, beads, glow, homeDoor, trees, clouds, leaves, neighbor, kid, grandpa, sparks, cost, busman, pigeon, pigeonHead, wings, schoolDoors, friends, ring, burst, daylight, setClock } from './world.js';

const T = await (await fetch('../timeline.json')).json(), CUTS = T.shots;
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
const OUT = [...holds(-4.4, .3, 5, .64), ...holds(-2.95, 0, 4, .64)];
const FACE = -.55; // in the bedroom the kid sits facing +x; this turns the head to camera

/** tuck = 1: blanket up to the chin, arms and battery underneath */
function inBed(up, br, tuck = 0) {
  kidBed.body.position.set(0, 0, 0);
  kidBed.root.rotation.set(0, Math.PI / 2, 0); kidBed.body.rotation.set(mix(-1.35, -.06, up) - br * .008, 0, 0); kidBed.body.scale.set(1, 1, 1 + br * .02);
  for (const i of [0, 1]) kidBed.arm(i, mix(.03, .42, up), mix(.36, .16, up), mix(.02, .55, up));
  kidBed.head.rotation.set(mix(.1, .05, up), FACE, 0); setBlanket(clamp(up, 0, 1.15), br, tuck); kidBed.bat.set('zz'); kidBed.arms.forEach(a => a.sh.visible = !tuck); kidBed.bat.root.visible = !tuck;
}
function seated(c, x, turn) { c.root.position.set(x, 0, -.5); c.root.rotation.y = turn; c.body.position.set(0, .56, 0); for (const i of [0, 1]) c.leg(i, 1.5, 1.45); c.arm(0, .5, .1, .8); c.arm(1, .5, .1, .8); }
const pulse = (t, f = 13) => .78 + .22 * Math.cos(t * f);
const hop = (c, t, at, k = .3) => c.bat.root.scale.setScalar(t < at ? 1 : 1 + k * (1 - out((t - at) / .3))); // the number jumps when it changes
function stand(c, x, z, turn = 0, y = 0) { c.root.position.set(x, y, z); c.root.rotation.y = turn; c.body.position.set(0, .565, 0); for (const i of [0, 1]) { c.leg(i, 0, 0); c.arm(i, .05, .12, .2); } }
const breathe = (c, t, k = 1) => { c.body.scale.set(1, 1 + Math.sin(t * 3) * .008 * k, 1); };
/** Both on the bench. giver 1: Grandpa squeezes, -1: the kid squeezes */
function onBench(t, reach, pct, total, giver = 1) {
  seated(kid, 5.49, .12); seated(grandpa, 6.61, -.16);
  grandpa.arm(0, mix(.35, .62, reach), mix(.1, .6, reach), .55); kid.arm(1, mix(.35, .62, reach), mix(.1, .6, reach), .55);
  const held = reach > .9, big = giver > 0 ? grandpa.arms[0] : kid.arms[1], small = giver > 0 ? kid.arms[1] : grandpa.arms[0];
  small.fingers.visible = !held; if (held) { big.hand.scale.setScalar(1.22); big.hand.rotation.z = -.5 * giver; }
  kid.bat.set(pct, pct < 5 ? pulse(t, 12) : 1); grandpa.bat.set(total - pct, total - pct < 5 ? pulse(t, 12) : 1); // what one gains the other loses
  kid.body.rotation.x = Math.sin(t * 2.6) * .012; grandpa.body.rotation.x = Math.sin(t * 2.1 + 1) * .012; grandpa.head.rotation.set(-.02, -.35, -.05); grandpa.face({ look: [-.8, -.1], mouth: .9, lift: .3 });
}
const flow = (t, on, dir = 1) => sparks.forEach((s, i) => { const k = (t * 1.6 + i / 7) % 1, q = dir > 0 ? k : 1 - k; s.visible = on; s.position.set(mix(6.46, 5.58, q), mix(.92, .9, q) + Math.sin(k * 9 + i) * .08 + .05, .08); s.scale.setScalar(Math.sin(k * Math.PI) * 1.4); });
const handsAt = () => { kid.root.updateMatrixWorld(true); return kid.arms[1].hand.getWorldPosition(new THREE.Vector3()); };
const confetti = (t, at, x, y, z) => burst.forEach((m, i) => { const k = t - at, a = i / 14 * Math.PI * 2; m.visible = k > 0 && k < 1.1; m.position.set(x + Math.cos(a) * out(k / .7) * (.55 + i % 3 * .16), y + Math.sin(a) * out(k / .7) * .8 + .3 * k - 1.7 * k * k, z + (i % 2) * .15); m.rotation.set(k * 9 + i, k * 7, i); m.scale.setScalar(1 - ramp(k, .7, 1.1)); });
/** The queue in the hall: twelve friends by the lockers, .85 apart */
const spot = i => -4.675 + i * .85;
const queue = () => friends.forEach((c, i) => { stand(c, spot(i), -.62); c.bat.set(38 + (i * 17) % 41); c.face({ mouth: .6 }); });
/** After school the same twelve are out on the street, past the bench */
const OUTSIDE = 14, spotOut = i => spot(i) + OUTSIDE, lane = i => -.62 + ((i * 5) % 4) * .09;
const outside = () => friends.forEach((c, i) => { stand(c, spotOut(i), lane(i), ((i * 7) % 5 - 2) * .07); c.bat.set(38 + (i * 17) % 41); c.face({ mouth: .6 }); });
/** The line of held hands on the pavement: slot 0 is the kid */
const SLOT = .85, LINE = new Map([[0, kid], [1, grandpa], [-1, neighbor], [-5, busman]]); { let i = 0; for (const k of [-7, -6, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8]) LINE.set(k, friends[i++]); }
const lineX = k => .6 + k * SLOT;
function chain(t, squeeze = 0) { for (const [k, c] of LINE) { stand(c, lineX(k), .3); for (const i of [0, 1]) { c.arm(i, .04, .43 + squeeze * .03, .08); c.arms[i].fingers.visible = false; c.arms[i].hand.scale.setScalar(1.12 + squeeze * .14); } breathe(c, t + k); c.face({ mouth: .4, open: ((t * .7 + k * .37) % 1) < .05 ? 0 : 1 }); } }
const frozen = c => c.face({ open: 1.05, mouth: 1, lift: .7, look: [.45, 0] });
function perch(t, x, y, z) { pigeon.position.set(x, y - (CALM ? .2 : 0), z); pigeon.rotation.set(0, .5, 0); pigeonHead.rotation.set(0, Math.floor(t * 2.3) % 2 ? .7 : -.5, 0); pigeonHead.position.y = .17 + Math.abs(Math.sin(t * 9)) * .012; wings.forEach((w, i) => w.rotation.x = (i ? 1 : -1) * 1.2); }
function statue(t) { stand(busman, -3.65, .4, .15); busman.arm(0, 1.25, -.25, 1.15); busman.arm(1, .1, .1, .1); busman.head.rotation.set(.3, -.25, 0); busman.leg(1, .25, .1); busman.bat.set(0, .5); busman.face({ open: .8, look: [-.3, -.7], mouth: -.1 }); perch(t, -3.64, 2.09, .38); }

/** One clear action per shot. t = seconds inside the shot, d = its length. The camera is locked unless the shot is about a push. */
const SHOTS = {
  sleep(t, d) {
    const br = Math.sin(t * 4.2 - 1.2), popAt = d - .22, r = .035 + .07 * clamp(br * .5 + .5) + .015 * t; inBed(0, br * 1.4, 1);
    kidBed.head.rotation.x = .1 + br * .03; const jolt = spring(t, popAt, .3); kidBed.face({ open: t > popAt ? 1.1 : 0, mouth: t > popAt ? -.2 : .5, talk: t > popAt ? .35 : Math.max(0, br) * .4, lift: jolt }); kidBed.hair.scale.y = 1 + wobble(t, popAt) * .1;
    bubble.visible = t < popAt; bubble.scale.setScalar(r); bubble.position.set(-.1 - r * .2, -.2 - r * .55, .37 + r * .5);
    shoot([-.6, 2.35, 2.55], [-1.58, .72, -.3], 42); rim.lookAt(cam.position);
  },
  phone(t) {
    inBed(0, 0, 1); const buzz = [[.03, .36], [.48, .84]].find(([a, b]) => t > a && t < b), h = buzz ? Math.abs(Math.sin(t * 38)) : 0;
    phone.position.set(.12 + Math.min(8, Math.floor(t * 9)) * .008, .6 + h * .035, .06); phone.rotation.set(-.12, .15, buzz ? Math.sin(t * 76) * .09 : wobble(t, .84) * .05);
    const peek = spring(t, .5, .35); kidBed.head.rotation.set(.1 + peek * .28, FACE - .35 - peek * .2, 0);
    kidBed.face({ open: blinkAt(t, .95) * mix(.35, 1.05, peek), look: [-.5, -.5], mouth: -.3, brow: .5 - peek * .5, lift: peek }); kidBed.hair.scale.y = 1 + wobble(t, .5) * .08;
    shoot([-1.75, 1.3, 2.35], [-2.02, .98, .0], 40);
  },
  stretch(t) {
    const low = antic(t, .24, .22), rise = spring(t, .24, .42), fall = spring(t, .86, .36), k = rise * (1 - fall); inBed(1, 0);
    kidBed.body.rotation.x = .16 * low - .14 * k; squash(kidBed, .07 * low - .07 * k + wobble(t, .94) * .05);
    for (const i of [0, 1]) kidBed.arm(i, mix(.42, .1, k), mix(.16, 2.5 + Math.sin(t * 40) * .03, k), mix(.55, .2, k));
    kidBed.head.rotation.set(.12 * low - .22 * k, FACE + .1, .1 * k); kidBed.hair.scale.y = 1 + wobble(t, .4) * .1 + wobble(t, .95) * .1;
    kidBed.face(k > .3 ? { open: 0, mouth: 0, talk: 1.15 * clamp(k), lift: 1 } : { open: t < .4 ? .5 : 1.05, mouth: t < .4 ? .1 : 1, lift: t < .4 ? 0 : .7 });
    shoot([1.55, 1.62, 1.35], [-1.12, 1.18, -.72], 42);
  },
  nine(t, d) {
    const hit = Math.min(.42, d * .32), look = spring(t, .12, .28), k = out((t - hit) / .3), shock = spring(t, hit, .35); inBed(1, Math.sin(t * 3));
    kidBed.bat.set(t < hit ? 'zz' : 9, t < hit + .5 ? 1 : pulse(t - hit)); hop(kidBed, t, hit, .4);
    kidBed.head.rotation.set(-.12 + .5 * look - .16 * shock, FACE + .25 * look, -.05 * wobble(t, hit)); squash(kidBed, -.05 * wobble(t, hit)); kidBed.hair.scale.y = 1 + .16 * wobble(t, hit);
    kidBed.face(t < .12 ? { open: 0, mouth: 1, lift: 1 } : { open: blinkAt(t, 1.05) * mix(.9, 1.3, clamp(shock)), look: [-.1, -.95], lift: clamp(shock), brow: -.8 * clamp(shock), mouth: mix(1, -.8, clamp(shock)), talk: t > hit && t < hit + .45 ? .5 : 0 });
    if (shock > .5) for (const i of [0, 1]) kidBed.arm(i, .3, .8, .25);
    shoot(mix3([1.35, 1.75, .95], [.72, 1.55, .3], k), mix3([-1.1, 1.3, -.74], [-1.06, 1.22, -.74], k), 42);
  },
  /** the cat walks up the bed, bites the plug, turns round and jumps off with it */
  night(t, d) {
    const pull = d - .8, br = Math.sin(t * 2.6), go = ramp(t, -.35, 1.0), bite = spring(t, pull - .34, .28), turn = ease((t - pull) / .24), run = Math.max(0, t - pull - .16), hopOff = clamp((run - .16) / .5); inBed(0, br);
    kidBed.face({ open: 0, mouth: mix(.7, -.5, ramp(t, pull, pull + .15)), brow: -.6 * ramp(t, pull, pull + .15) }); kidBed.bat.set(9, t < pull ? .8 + .2 * Math.sin(t * 12) : .35); kidBed.body.rotation.z = wobble(t, pull) * .06;
    const at = new THREE.Vector3(0, .27, .3).applyMatrix4((kidBed.root.updateMatrixWorld(true), kidBed.body.matrixWorld)), px = at.x + .2, x0 = px + .66, walked = .001 + go * .95, x = x0 + .95 * (1 - go) + run * 1.5;
    kitty.pose({ walked: t < 1.0 ? walked : run > 0 ? run * 1.5 : 0, low: .3 * bite * (1 - turn) + .6 * antic(run, .16, .16), leap: Math.sin(hopOff * Math.PI * .8), sway: Math.sin(t * 5) }); kitty.root.scale.setScalar(1.08);
    kitty.root.position.set(x, .69 + .5 * Math.sin(hopOff * Math.PI) * .7 - .5 * hopOff * hopOff, mix(-.3, -.4, clamp(bite) * (1 - turn))); kitty.root.rotation.set(0, -Math.PI / 2 + .12 + turn * (Math.PI - .5), 0);
    const wary = t < pull - .34 ? Math.max(0, 1 - bite) : 0; kitty.head.rotation.set(.35 * bite * (1 - turn), .75 * wary * (1 - .8 * ramp(t, .85, 1.1)) + .3 * (1 - turn) - .5 * turn, 0); if (bite > 0) { kitty.head.position.z += .07 * bite * (1 - turn); kitty.head.position.y -= .1 * bite * (1 - turn); }
    kitty.eyes(blinkAt(t, .62)); kitty.ears.forEach((e, i) => e.rotation.x = wobble(t, .3 + i * .06) * .3 + wobble(t, pull) * .3);
    kitty.root.updateMatrixWorld(true); const m = new THREE.Vector3(0, -.09, .23).applyMatrix4(kitty.head.matrixWorld), held = clamp((t - pull + .03) / .06), plug = mix3([px, at.y + .01, at.z + .02], [m.x, m.y, m.z], held);
    nightPlug.position.set(...plug); nightPlug.rotation.set(0, kitty.root.rotation.y * held, 0);
    nightCable.geometry.dispose(); const c = new THREE.CatmullRomCurve3([[plug[0] + .05, plug[1], plug[2]], [plug[0] + .2, plug[1] + .02 - .1 * held, plug[2] - .2], [mix(-.75, plug[0] + .1, held), mix(.98, .82, held), -.62], [Math.max(-.2, plug[0] - .1), .8, -.85], [.6, .35, -.95], [.95, .1, -1.1], [1.15, .42, -1.6]].map(p => new THREE.Vector3(...p)));
    nightCable.geometry = new THREE.TubeGeometry(c, 70, .018, 10); nightCable.children[0].geometry = nightCable.geometry;
    shoot([-.6, 2.05, 3.1], [-1.05, .97, -.4], 48);
  },
  ate(t, d) {
    const b = Math.sin(t * 3.4), end = .62, k = clamp(t / end), chew = t < end ? Math.sin(t * 42) : 0, gulp = clamp((t - end - .04) / .26), smug = spring(t, end + .22, .25); inBed(0, b); // still midnight: the owner sleeps through all of it
    kidBed.bat.set(9, .35); kidBed.face({ open: 0, mouth: -.3 });
    kitty.pose({ sit: 1, breath: b, sway: Math.sin(t * 5), curl: .5 + .5 * Math.sin(t * 7) }); kitty.root.position.set(1.12, .025, .75); kitty.root.rotation.set(0, .3, 0); kitty.root.scale.set(1.15, 1.15 * (1 + .05 * wobble(t, end + .1)), 1.15); kitty.eyes(t < end ? 1 : mix(1, .5, clamp(smug)));
    kitty.head.position.y += chew * .006; kitty.head.rotation.set(-.02 - .16 * Math.sin(gulp * Math.PI), .08, .1 * smug); kitty.bat.set(100, .9); kitty.ears.forEach((e, i) => e.rotation.x = chew * .06 + wobble(t, end + .1 + i * .05, 34) * .4); stump.visible = true;
    // the last of the cable goes in like spaghetti: down from the mouth, then along the rug, whipping as it shortens
    kitty.root.updateMatrixWorld(true); const m = new THREE.Vector3(0, -.09, .215).applyMatrix4(kitty.head.matrixWorld), L = 1.5 * (1 - k * k), fl = .05, drop = Math.min(L, m.y - fl), lie = L - drop, w = Math.sin(t * 30) * .07 * (.4 + k);
    if (L > .03) { const c = new THREE.CatmullRomCurve3([[m.x, m.y, m.z], [m.x - .16 + w * .3, m.y - drop * .3, m.z + .1], [m.x - .3 - w, m.y - drop * .7, m.z + .1], [m.x - .3 + w, m.y - drop, m.z + .16], ...(lie > .04 ? [[m.x - .32 - lie * .5, fl, m.z + .24 + w], [m.x - .32 - lie, fl, m.z + .1]] : [])].map(p => new THREE.Vector3(...p))); noodle.visible = true; noodle.geometry.dispose(); noodle.geometry = new THREE.TubeGeometry(c, 60, .02, 10); noodle.children[0].geometry = noodle.geometry; }
    gulpBall.visible = gulp > 0 && gulp < 1; gulpBall.position.set(0, mix(.58, .44, gulp), mix(.17, .19, gulp));
    shoot([1.75, 1.0, 3.35], [1.08, .56, .5], 38);
  },
  door(t) {
    const swing = spring(t, .04, .5), stop = .92; homeDoor.rotation.y = -1.92 * swing; kid.root.visible = t > .06;
    const { d: z, y } = kid.steps(OUT, 1.4 + Math.max(0, t - .06) / .19, .5); kid.root.position.set(-7.3, y, z); if (t > stop) for (const i of [0, 1]) kid.arm(i, 0, mix(.35, .08, spring(t, stop, .4)), .1);
    squash(kid, wobble(t, stop) * .03); kid.body.rotation.x = .06; kid.head.rotation.set(.05 + .1 * ramp(t, .9, 1.1), .1, .05 * wobble(t, stop)); kid.hair.scale.y = 1 + wobble(t, .5) * .08; kid.bat.set(9);
    kid.face({ open: t > .5 && t < .95 ? .3 : .8, look: [.1, -.3], brow: t < .95 ? .6 : -.6, mouth: -.6 });
    shoot([-6.7, 1.75, 1.15], [-7.25, 1.42, -3.2], 40);
  },
  steps(t) {
    const n = 2.7 + t / .25, { d: z, y } = kid.steps(DOWN, n, .55), f = n % 1, land = Math.exp(-f * 7), hit = .82; homeDoor.rotation.y = -1.92;
    kid.root.position.set(-7.3, y, z); kid.root.rotation.y = 0; kid.body.rotation.x = .1; squash(kid, land * .075 - Math.sin(f * Math.PI) * .02);
    kid.arm(0, 0, .75 + land * .35, .3); kid.arm(1, 0, .75 + land * .35, .3);
    if (n > 7) { const s = Math.cos(f * Math.PI) * (Math.floor(n) % 2 ? 1 : -1); kid.arm(0, -s * .5, .1, .3); kid.arm(1, s * .5, .1, .3); }
    kid.head.rotation.set(.2 + land * .1, .2, (Math.floor(n) % 2 ? 1 : -1) * .06 * Math.sin(f * Math.PI)); kid.hair.scale.y = 1 - land * .13 + .05 * Math.sin(f * Math.PI);
    kid.bat.set(t < hit ? 9 : 7); hop(kid, t, hit, .4); kid.face({ open: blinkAt(t, hit + .05) * .8, look: [0, -.7], brow: -.5, mouth: -.5, talk: t > hit && t < hit + .2 ? .5 : 0 });
    cost.show('-2%', [-6.85, y + 1.95, z + .1], (t - hit) / .9);
    shoot([-6.55, 1.45, 2.35], [-7.25, 1.2, -2.0], 42);
  },
  wave(t) {
    const { d: x } = kid.steps(holds(-.95, .36, 12), 1.5 + t / .25, .5), up = spring(t, .24, .35), low = antic(t, .24, .18); kid.root.position.set(x, 0, .1); kid.root.rotation.y = Math.PI / 2 - .35; kid.body.rotation.x = .1;
    if (t > .08) kid.arm(0, .25 * up - .3 * low, mix(.1, 2.45 + Math.sin(t * 24) * .4, up), mix(.3, .1, up));
    squash(kid, low * .05 - up * .02); kid.head.rotation.set(.05, .12 * up, -.1 * up); kid.hair.scale.y = 1 + wobble(t, .3) * .1; kid.bat.set(7);
    kid.face({ open: mix(.7, 1.1, clamp(up)), look: [.6, 0], brow: -.2, mouth: mix(-.4, 1, clamp(up)), lift: up }); this.hello(t, 0);
    shoot([1.85, 1.7, 5.3], [.87, 1.22, -.2], 44);
  },
  /** the neighbour, waving with his whole body */
  hello(t, turn = 0) {
    stand(neighbor, 1.7, -1.95, turn, -.02); const b = Math.abs(Math.sin(t * 11)); neighbor.root.position.y = b * .07 - .02; squash(neighbor, (1 - b) * .05); neighbor.arm(0, 0, .5 + b * .3, .4); neighbor.arm(1, .1, 2.35 + Math.sin(t * 22) * .45, .15);
    neighbor.head.rotation.set(0, -.15, Math.sin(t * 11) * .09); neighbor.face({ open: 1.1, look: [-.4, 0], mouth: 1, lift: 1, talk: chatter(t) });
  },
  four(t) {
    const hit = .08, sag = spring(t, .28, .45); stand(kid, .55, .1, .25);
    kid.bat.set(t < hit ? 7 : 3, t < hit ? 1 : pulse(t - hit, 15)); hop(kid, t, hit, .45);
    kid.arm(0, .2 * (1 - sag), mix(2.5, .06, sag), .1); kid.arm(1, .15 * sag, .06, .2 * (1 - sag)); kid.body.rotation.x = .2 * sag; kid.body.rotation.z = -.05 * wobble(t, hit);
    squash(kid, .05 * wobble(t, hit) + .03 * sag); kid.head.rotation.set(.34 * sag, .1, -.12 * (1 - sag) + .1 * sag); kid.hair.scale.y = 1 + wobble(t, hit) * .12 - wobble(t, .45) * .1;
    kid.face(t < hit + .04 ? { open: 1.1, mouth: 1, lift: 1, look: [.4, 0] } : { open: sag > .4 ? .42 : 1.3, look: [0, mix(-.2, -.9, clamp(sag))], brow: -.8, mouth: mix(-.2, -.8, clamp(sag)), talk: sag < .4 ? .5 : 0 });
    this.hello(t, -.1); cost.show('-4%', [.95, 2.02, .4], (t - hit) / 1.1, .75);
    shoot([.85, 1.5, 4.0], [.58, 1.15, 0], 40);
  },
  zero(t) {
    statue(t); const land = spring(t, .1, .4); pigeon.position.y += (1 - clamp(t / .12)) * .5; wings.forEach((w, i) => w.rotation.x = (i ? 1 : -1) * (t < .14 ? Math.sin(t * 90) : 1.2)); busman.hair.scale.y = 1 - .06 * wobble(t, .12);
    shoot([-3.05, 1.6, 4.0], [-3.55, 1.33, .4], 42);
  },
  tiptoe(t) {
    statue(t); const n = 1.2 + t / .3, { d: x } = kid.steps(holds(.42, .11, 14), n, .1), look = spring(t, .1, .35) * (1 - ramp(t, .75, .95)), gulp = antic(t, 1.0, .3); kid.root.position.set(x, 0, .75); kid.root.rotation.y = Math.PI / 2 - .1; kid.body.position.y += .03; kid.body.rotation.x = .16;
    for (const i of [0, 1]) kid.arm(i, .5, .35, 1.5); kid.head.rotation.set(.05 - gulp * .12, -.95 * look, .06 * Math.sin(n * Math.PI)); squash(kid, gulp * .03); kid.bat.set(3, pulse(t));
    kid.face({ open: blinkAt(t, .95) * 1.2, look: [mix(.1, -.9, clamp(look)), 0], brow: -1, lift: .6, mouth: -.55, talk: gulp * .4 });
    shoot([4.25, 1.6, 2.0], [.4, 1.02, .9], 33);
  },
  bench(t) {
    const reach = spring(t, .55, .4) * .72, turn = spring(t, .16, .4); onBench(t, reach, 3, 55); kid.arm(1, .35, .1, .55);
    kid.body.rotation.x = .24 + Math.sin(t * 5) * .02; kid.head.rotation.set(.38, 0, .04 * Math.sin(t * 2)); kid.face({ open: blinkAt(t, .95) * .45, look: [0, -.9], brow: -.7, mouth: -.6 });
    kid.leg(0, 1.5, 1.45 + Math.sin(t * 7) * .22); kid.leg(1, 1.5, 1.45 - Math.sin(t * 7) * .22);
    grandpa.head.rotation.set(.05, -.55 * turn, -.06 * turn); grandpa.body.rotation.z = .05 * spring(t, .55, .45); grandpa.face({ open: blinkAt(t, .3), look: [mix(0, -.8, clamp(turn)), -.4 * turn], mouth: mix(.2, .9, clamp(turn)), lift: turn * .8, brow: -.4 * turn });
    shoot([6.05, 1.75, 4.9], [6.05, 1.3, -.4], 40);
  },
  clasp(t) {
    const land = .1, sqz = .52; onBench(t, t < land ? mix(.72, .89, t / land) : 1, 3, 55); const a = wobble(t, land, 24, 6), b = spring(t, sqz, .3); // lands, then squeezes
    if (t > land) { grandpa.arms[0].hand.scale.setScalar(1.22 + a * .12 + .12 * b); kid.arms[1].hand.scale.setScalar(1 - .12 * b); } kid.body.rotation.x = .2; kid.head.rotation.x = .3; kid.face({ open: .5, look: [.5, -.9], mouth: -.4 });
    const r = clamp((t - sqz) / .5); ring.visible = t > sqz && r < 1; ring.position.copy(handsAt()); ring.scale.setScalar(.3 + out(r) * 1.1); ring.material.opacity = 1 - r; flow(t, t > sqz + .1);
    const h = handsAt(); shoot([h.x + .1, h.y + .55, h.z + 1.75], [h.x, h.y + .12, h.z - .1], 40);
  },
  up(t, d) {
    const k = ramp(t, .05, d * .72), rise = spring(t, .1, .5), joy = spring(t, d * .55, .4); onBench(t, 1, mix(3, 42, k), 55);
    kid.body.rotation.x = mix(.24, -.04, rise); squash(kid, -.05 * wobble(t, .14) - .06 * wobble(t, d * .58)); kid.head.rotation.set(mix(.36, -.06, rise), mix(.05, .3, joy), -.1 * joy); kid.hair.scale.y = mix(.92, 1, rise) + wobble(t, .14) * .15 + wobble(t, d * .6) * .14;
    kid.bat.root.scale.setScalar(1 + .07 * Math.abs(Math.sin(k * 33)) * (k < 1 ? 1 : 0));
    kid.face({ open: mix(.45, 1.3, clamp(rise)), look: joy > .3 ? [.8, .1] : [.1, -.8], brow: mix(-.6, -.1, clamp(rise)), lift: clamp(rise), mouth: mix(-.5, 1, clamp(joy)), talk: rise > .5 && joy < .4 ? .45 : joy >= .4 ? .8 : 0 }); flow(t, k < 1);
    shoot([5.85, 1.5, 2.75], [5.6, 1.28, -.4], 40);
  },
  down(t) {
    const k = ramp(t, .1, .9), sink = spring(t, .3, .8); kid.body.rotation.z = 0; onBench(t, 1, mix(42, 42, k), 55); const p = mix(52, 13, k); flow(t, k < 1);
    grandpa.bat.set(p, p < 15.5 ? pulse(t - .9) : 1); grandpa.bat.root.scale.setScalar(1 + .07 * Math.abs(Math.sin(k * 25)) * (k < 1 ? 1 : 0) + (t > .9 ? .3 * (1 - out((t - .9) / .28)) : 0));
    grandpa.body.rotation.x = .1 * sink; squash(grandpa, .035 * sink); grandpa.head.rotation.set(-.04 * sink, -.4 + .12 * sink, -.06 * sink); grandpa.face({ open: blinkAt(t, .2, 1.25) * mix(1, .5, clamp(sink)), look: [-.8, 0], mouth: .9, brow: -.4 * sink, lift: .5 * (1 - sink) });
    kid.head.rotation.set(-.05, .4, -.08); kid.face({ open: 1.1, look: [.7, .2], mouth: 1, lift: .7 });
    shoot([6.3, 1.5, 2.75], [6.48, 1.26, -.4], 40);
  },
  school(t) {
    const n = 1 + t / .24, { d: q, y } = kid.steps([[.2, 0], [.5, 0], [.8, 0], [1.1, .16], [1.42, .32], [1.75, .48], [2.0, .48], [2.0, .48], [2.0, .48], [2.0, .48]].map(([d, y]) => ({ d, y })), n, .5), hit = .46; kid.root.position.set(.05, y, -3.1 - q); kid.root.rotation.y = Math.PI - .2;
    kid.body.rotation.x = .12; kid.bat.set(t < hit ? 42 : 40); kid.hair.scale.y = 1 + .05 * Math.sin(n * Math.PI * 2); kid.head.rotation.set(.05, .3, 0); kid.face({}); schoolDoors.forEach((g, i) => g.rotation.y = (i ? 1 : -1) * 1.5 * spring(t, .5, .5));
    cost.show('-2%', [.75, y + 2.05, -3.0 - q], (t - hit) / .9, .85);
    shoot([1.5, 1.5, .9], [.1, 1.75, -5.2], 44);
  },
  loose(t) {
    stand(kid, .05, -5.0, .1, .48); schoolDoors.forEach((g, i) => g.rotation.y = (i ? 1 : -1) * 1.5); kid.bat.set(40); const limp = spring(t, .34, .5), sly = spring(t, .5, .3);
    kid.arm(0, 1.0, .5, 1.25 - .5 * limp); kid.arms[0].hand.rotation.x = -1.3 * limp + .5 * wobble(t, .36, 18, 3) + .12 * Math.sin(t * 14) * limp; kid.arms[0].hand.rotation.z = .3 * wobble(t, .4, 15, 3); // the hand goes soft as a noodle
    kid.head.rotation.set(.1, -.25 + .3 * sly, .12 * sly); kid.hair.scale.y = 1 + wobble(t, .5) * .08; kid.face({ open: mix(1, .55, clamp(sly)), look: [mix(-.7, .5, clamp(sly)), mix(-.5, 0, clamp(sly))], brow: mix(-.2, .9, clamp(sly)), mouth: mix(0, 1, clamp(sly)), lift: .3 * sly });
    shoot([.15, 2.05, -1.6], [.0, 1.68, -5], 40);
  },
  fives(t, d) {
    queue(); const a = .12, step = (d - .35) / 12, x = spot(0) - .35 + Math.max(0, (t - a) / step) * .85, n = clamp(Math.floor((t - a) / step + .15), 0, 12), run = kid.steps(holds(-6.6, .52, 40), 2 + (x + 5.7) / .52, .2);
    kid.root.position.set(x, 0, .28); kid.root.rotation.y = Math.PI / 2 - .3; kid.body.rotation.x = .16; const f = ((t - a) / step + .15) % 1, slap = Math.exp(-f * 6) * (n > 0 && n <= 12 ? 1 : 0);
    kid.arm(1, .55 + .3 * slap, 1.75 - .35 * slap, .35 + .5 * Math.sin(t * 30)); kid.arm(0, -.4 + .5 * Math.sin(t * 16), .3, .8); kid.head.rotation.set(0, -.55, .06 * Math.sin(t * 16)); kid.hair.scale.y = 1 - .08 * slap;
    kid.bat.set(40 + n * 5); kid.bat.root.scale.setScalar(1 + .25 * slap); kid.face({ open: 1.1, look: [.3, 0], mouth: 1, lift: .6, brow: .4, talk: .55 });
    friends.forEach((c, i) => { const hitAt = a + (i + .85) * step, up = ramp(t, hitAt - .35, hitAt - .08) * (1 - ramp(t, hitAt + .18, hitAt + .5)); if (up > 0) c.arm(0, 1.25 * up, .55 * up, .5 * (1 - up)); const after = t - hitAt; c.bat.set(38 + (i * 17) % 41 - (after > 0 ? 5 : 0)); c.bat.root.scale.setScalar(after > 0 && after < .3 ? 1.2 - after * .6 : 1); c.root.position.y = after > 0 && after < .25 ? Math.sin(after / .25 * Math.PI) * .06 : 0; c.head.rotation.y = -clamp((spot(i) - x) * .5, -.6, .6); c.face({ mouth: after > .4 ? 0 : 1, open: after > .5 ? .6 : 1.05, lift: after > .4 ? 0 : .6, talk: after < .3 && after > -.3 ? .6 : 0, look: [clamp((x - spot(i)), -1, 1) * .7, 0] }); });
    shoot([x + .75, 1.75, 4.35], [x + .28, 1.28, -.3], 42);
  },
  yawns(t) {
    queue(); friends.forEach((c, i) => { const at = .1 + (11 - i) * .22, y = Math.sin(clamp((t - at) / .7) * Math.PI), tired = ramp(t, at + .3, at + .7); c.bat.set(33 + (i * 17) % 41); c.head.rotation.set(-.25 * y + .2 * tired, .35, .12 * y); c.body.rotation.x = .12 * tired; squash(c, -.04 * y + .03 * tired); if (y > .1) c.arm(1, 1.9 * y, .1, 1.5 * y); c.face({ open: y > .3 ? 0 : mix(.95, .45, tired), mouth: -.2, talk: y * 1.1, look: [.2, -.3 * tired] }); });
    shoot([5.55, 1.6, 1.6], [2.7, .9, -.75], 42);
  },
  full(t, d) {
    const hit = .34, x = 5.9, j = clamp((t - hit) / .5), up = Math.sin(j * Math.PI), land = wobble(t, hit + .5); stand(kid, x, .1, -.05); kid.root.position.y = up * .42; const low = antic(t, hit, .2), glee = spring(t, hit, .3);
    squash(kid, .1 * low - .07 * up + .07 * land); for (const i of [0, 1]) { kid.arm(i, .1, mix(.3 + low * .3, 2.45 + Math.sin(t * 26) * .08, glee), .15); kid.leg(i, up * .5 * (i ? 1 : -.4), up * .9); }
    kid.bat.set(100, t < hit ? .6 : 1); hop(kid, t, hit, .5); kid.head.rotation.set(-.15 * glee, 0, .08 * Math.sin(t * 9)); kid.hair.scale.y = 1 + .22 * up - .15 * land; kid.face({ open: glee > .4 ? 0 : 1.2, mouth: 1, lift: 1, talk: glee > .4 ? .9 : 0 }); confetti(t, hit, x, 1.75, -.3);
    friends.forEach((c, i) => { stand(c, spot(i) - .4, -.75); c.bat.set(33 + (i * 17) % 41); c.head.rotation.set(.2, .3, 0); c.face({ open: .4, mouth: -.2 }); });
    shoot([x + .3, 1.55, 4.0], [x, 1.3, 0], 42);
  },
  rundown(t) {
    const n = 1 + t / .14, { d: q, y } = kid.steps([[0, .48], [.3, .48], [.6, .48], [.95, .32], [1.27, .16], [1.7, 0], [2.2, 0], [2.7, 0], [3.2, 0], [3.7, 0], [4.2, 0], [4.7, 0], [5.2, 0], [5.7, 0], [6.2, 0], [6.7, 0], [7.2, 0]].map(([d, y]) => ({ d, y })), n, .9), hit = .62, f = n % 1; kid.root.position.set(0, y + Math.sin(f * Math.PI) * .1, -5.6 + q); kid.root.rotation.y = 0; schoolDoors.forEach((g, i) => g.rotation.y = (i ? 1 : -1) * (1.5 + .25 * wobble(t, .05, 20, 4)));
    kid.body.rotation.x = .2; for (const i of [0, 1]) kid.arm(i, -.6, 1.15 + .25 * Math.sin(t * 20 + i), .1); kid.head.rotation.set(-.15, 0, .08 * Math.sin(n * Math.PI)); kid.hair.scale.set(1, 1 + .1 * Math.sin(f * Math.PI), 1.06); kid.bat.set(t < hit ? 100 : 98); hop(kid, t, hit); kid.face({ open: 0, mouth: 1, lift: 1, talk: .85 });
    cost.show('-2%', [.95, 2.15, -4.0], (t - hit) / .9, .85);
    shoot([.25, 1.4, 4.2], [0, 1.3, -5], 40);
  },
  /** the best run of his life, straight past the man who ran out */
  lasts(t, d) {
    statue(t); const x = -5.0 + t * 2.75, n = 2 + (x + 5) / .42, f = n % 1; kid.steps(holds(0, .42, 40), n, .9); kid.root.position.set(x, Math.sin(f * Math.PI) * .09, 1.12); kid.root.rotation.y = Math.PI / 2 - .5; kid.body.rotation.x = .16;
    for (const i of [0, 1]) kid.arm(i, -.5, 1.2 + .25 * Math.sin(t * 20 + i), .1); kid.head.rotation.set(-.12, .1, .09 * Math.sin(n * Math.PI)); kid.hair.scale.y = 1 + .1 * Math.sin(f * Math.PI); kid.bat.set(98); kid.face({ open: 0, mouth: 1, lift: 1, talk: .85 });
    shoot([x + 1.25, 1.75, 5.7], [x + .35, 1.25, 0], 42);
  },
  stop(t, d) {
    const halt = .62, go = clamp(t / halt), x = mix(2.5, 4.45, go), n = 2 + (x - 1.5) / .42, see = spring(t, halt + .12, .35), sad = spring(t, halt + .5, .5); if (t < halt) { kid.steps(holds(1.1, .42, 16), n, .9); kid.root.position.set(x, Math.sin(n % 1 * Math.PI) * .07, .35); } else stand(kid, x + .12 * (1 - out((t - halt) / .3)) - .06, .35);
    kid.root.rotation.y = Math.PI / 2 - .55; kid.body.rotation.x = t < halt ? .22 : -.18 * wobble(t, halt, 14, 5) + .06 * sad; squash(kid, .05 * wobble(t, halt) + .02 * sad); kid.bat.set(98); kid.hair.scale.y = 1 + wobble(t, halt) * .16;
    kid.head.rotation.set(.04 * sad, .12 * see, 0); kid.face(t < halt ? { open: 0, mouth: 1, lift: 1, talk: .8 } : { open: blinkAt(t, halt + .4) * 1.2, look: [.8, 0], mouth: mix(.8, -.7, clamp(sad)), lift: see, brow: -.9 * sad, talk: see > .4 && sad < .3 ? .4 : 0 });
    shoot([5.85, 1.6, 3.55], [4.3, 1.2, .1], 40);
  },
  /** three people pass, each their own way: right, left, then right again. It is one unbroken moment, so nobody restarts and Grandpa's eyes follow. */
  waves(t, d) {
    onBench(t, 0, 98, 111); kid.root.visible = false; const seg = d / 3, i = Math.min(2, Math.floor(t / seg)), u = t - i * seg, hit = .92, n = [0, 1, 2].filter(q => t > q * seg + hit).length, p = 13 - 4 * n, weak = ease(t / d);
    const PASS = [[neighbor, 1, .42, 1.7, .8], [friends[4], -1, 1.8, 1.9, .6], [friends[5], 1, 3.2, 1.7, .95]]; // who, direction, when they cross the middle, speed, lane: they are past him before he waves, so the wave and the number stay in view
    let up = 0, look = 0, sum = 1e-3; for (const [c, dir, mid, v, z] of PASS) {
      const x = 6.62 + dir * v * (t - mid), len = .42 + v * .07, q = c.steps(holds(0, len, 40), 20.5 + dir * (x - 6.62) / len, .45), near = Math.exp(-Math.pow((t - mid - .2) / .6, 2)), away = Math.abs(x - 6.62) < 3.4; c.root.visible = away;
      c.root.position.set(x, 0, z); c.root.rotation.y = dir * Math.PI / 2; const hi = ramp(t, mid + .15, mid + .4) * (1 - ramp(t, mid + 1.0, mid + 1.2)), a = dir > 0 ? 1 : 0; // the arm on the bench side does the waving
      if (hi > 0) c.arm(a, .15, mix(.12, 2.2 + Math.sin(t * 17 + mid) * .28, hi), .25); c.head.rotation.set(0, dir * 1.1 * hi, 0); c.bat.set([84, 60, 57][PASS.findIndex(q => q[0] === c)]); c.face({ mouth: 1, lift: .5 * hi, open: blinkAt(t, mid + .3) });
      up = Math.max(up, ramp(t, mid + .05, mid + .3) * (1 - ramp(t, mid + .72, mid + 1.0))); look += near * clamp((x - 6.62) / 1.3, -1, 1); sum += near;
    }
    look /= sum; const tired = 1 - .22 * weak; grandpa.arm(1, .15, mix(.1, 2.35 * tired + Math.sin(t * (19 - 7 * weak)) * .3, up), .2); grandpa.arm(0, .5, .1, .8); grandpa.bat.set(p, p < 5 ? pulse(t) : 1); const since = t - ((n - 1) * seg + hit); grandpa.bat.root.scale.setScalar(n ? 1 + .35 * (1 - out(since / .3)) : 1);
    grandpa.body.rotation.x = .05 + .1 * weak; squash(grandpa, .04 * weak); grandpa.head.rotation.set(.08 * weak, .5 * look, .08 * weak); grandpa.face({ open: blinkAt(t, 1.5, 2.95) * (1 - .3 * weak), look: [.85 * look, 0], mouth: 1, lift: .8 - .5 * weak, talk: up > .6 ? chatter(t) * .5 : 0 });
    cost.show('-4%', [7.05, 2.05, -.2], (u - hit) / .75, .7);
    shoot([6.7, 2.2, 6.4], [6.62, 1.18, -.4], 35);
  },
  one(t) {
    onBench(t, 0, 98, 99); kid.root.visible = false; const nod = Math.sin(t * 1.6) * .05; grandpa.arm(0, .3, .08, .4); grandpa.arm(1, .3, .08, .4); grandpa.bat.set(1, .72 + .28 * Math.cos(t * 9)); grandpa.body.rotation.x = .16; squash(grandpa, .05); grandpa.head.rotation.set(.1 + nod, -.12, -.12 - nod);
    grandpa.face({ open: blinkAt(t, .55) * .42, look: [-.2, -.2], mouth: .5, brow: -.6 }); const k = ease(t / 1.2); shoot(mix3([6.7, 1.45, 2.9], [6.68, 1.4, 2.4], k), mix3([6.62, 1.1, -.4], [6.62, 1.08, -.4], k), 38);
  },
  guilt(t) {
    onBench(t, 0, 98, 99); grandpa.body.rotation.x = .16; grandpa.head.rotation.set(.1, -.3, -.1); grandpa.face({ open: .42, look: [-.6, 0], mouth: .5, brow: -.6 }); const down = spring(t, .15, .4), droop = spring(t, 1.5, .7);
    stand(kid, 5.35, .75, .12); kid.bat.set(98); kid.bat.root.scale.setScalar(1 + .12 * Math.exp(-Math.pow((t - .6) / .2, 2))); kid.head.rotation.set(.42 * down, 0, .06 * droop); kid.body.rotation.x = .1 * droop; squash(kid, .03 * droop); kid.arm(0, .7 * down * (1 - droop), .25, 1.35 * down * (1 - droop) + .1); kid.arm(1, .05, .08, .15);
    kid.face({ open: blinkAt(t, .9, 2.1) * .95, look: [0, -.95], brow: -.9, mouth: mix(-.2, -.8, clamp(droop)), lift: .4 }); shoot([5.65, 1.55, 4.1], [5.55, 1.03, .2], 38);
  },
  refuse(t) {
    onBench(t, spring(t, .05, .35), 98, 99, -1); const no = Math.sin(clamp((t - .35) / 1.1) * Math.PI * 4) * .28 * (t > .35 && t < 1.45 ? 1 : 0); kid.body.rotation.x = .05; kid.body.rotation.z = -.05; kid.head.rotation.set(.02, .5, -.04); kid.face({ open: blinkAt(t, 1.0) * 1.15, look: [.8, -.1], brow: -1, lift: .6, mouth: -.6, talk: t < .35 ? .4 : 0 });
    grandpa.body.rotation.x = .1; grandpa.head.rotation.set(.0, -.4 + no, -.08); grandpa.face({ open: blinkAt(t, .8) * .55, look: [-.7, 0], mouth: .7, brow: -.5, talk: t > .1 && t < 1.7 ? chatter(t) * .6 : 0 });
    shoot([6.05, 1.65, 4.6], [6.05, 1.3, -.4], 38);
  },
  pull(t) {
    const tug = Math.max(0, Math.sin((t - .15) * 9)) * (t > .15 && t < 1.7 ? 1 : 0) * .5, grip = spring(t, .95, .35); onBench(t, 1, 98, 99, -1); kid.root.position.x += tug * .06; kid.body.rotation.z = -.1 * tug - .08 * grip; grandpa.body.rotation.z = -.12 * tug; grandpa.arm(0, .62 + .1 * tug, .6 - .06 * tug, .55 + .3 * tug); kid.arm(1, .62, .6 + .1 * tug, .55);
    kid.arm(0, mix(.5, .85, grip), mix(.1, -.5, grip), mix(.8, .75, grip)); kid.head.rotation.set(.05, .5, -.05 - .05 * grip); kid.face({ open: 1.1, look: [.8, -.2], brow: mix(-.8, .5, clamp(grip)), mouth: -.5, lift: .3 }); // second hand joins: he is not letting go
    grandpa.head.rotation.set(0, -.35 - .1 * tug, -.05); grandpa.face({ open: .6, look: [-.8, -.3], mouth: -.1, brow: -.7 }); shoot([6.05, 1.6, 4.1], [6.0, 1.22, -.4], 38);
  },
  squeeze(t) {
    onBench(t, 1, 98, 99, -1); const sq = .42, b = spring(t, sq, .3), h = handsAt(), r = clamp((t - sq) / .55); kid.arms[1].hand.scale.setScalar(1.2 + .16 * b + .05 * wobble(t, sq)); grandpa.arms[0].hand.scale.setScalar(1 - .12 * b); kid.face({ look: [.5, -.8] }); grandpa.bat.set(t > sq + .15 ? 1 + (t - sq) * 6 : 1);
    ring.visible = t > sq && r < 1; ring.position.copy(h); ring.scale.setScalar(.3 + out(r) * 1.3); ring.material.opacity = 1 - r; flow(t, t > sq + .1, -1);
    shoot([h.x + .1, h.y + .55, h.z + 1.75], [h.x, h.y + .12, h.z - .1], 40);
  },
  refill(t, d) {
    const k = ramp(t, .05, Math.min(1, d * .7)), wake = spring(t, .3, .5), joy = spring(t, .85, .4), g = mix(1, 36, k); onBench(t, 1, 99 - g, 99, -1); flow(t, k < 1, -1);
    grandpa.body.rotation.x = mix(.12, -.02, wake); squash(grandpa, .04 * (1 - wake) - .03 * wobble(t, .35)); grandpa.head.rotation.set(-.03, -.4, -.04); grandpa.face({ open: blinkAt(t, 1.1) * mix(.5, 1.15, clamp(wake)), look: [-.8, 0], mouth: mix(.2, 1, clamp(joy)), lift: wake, brow: -.4, talk: wake > .4 && joy < .4 ? .4 : 0 });
    grandpa.bat.root.scale.setScalar(1 + .07 * Math.abs(Math.sin(k * 30)) * (k < 1 ? 1 : 0)); kid.body.rotation.x = 0; kid.body.rotation.z = -.05 * joy; kid.head.rotation.set(0, .48, .08 * joy); kid.face({ open: joy > .6 ? 0 : 1.1, look: [.8, .1], mouth: mix(-.2, 1, clamp(joy)), lift: .6, brow: -.4 });
    shoot([6.05, 1.65, 4.45], [6.05, 1.3, -.4], 38);
  },
  giveback(t, d) {
    outside(); const a = .1, step = (d + .55) / 12, x = spotOut(11) + .35 - Math.max(0, (t - a) / step) * .85, f = ((t - a) / step + .15) % 1, n = clamp(Math.floor((t - a) / step + .15), 0, 12), slap = Math.exp(-f * 5) * (n > 0 ? 1 : 0); kid.steps(holds(-6.6, .52, 40), 2 + (9 + OUTSIDE - x) / .52, .2); kid.root.position.set(x, 0, .28); kid.root.rotation.y = -Math.PI / 2 + .3;
    kid.body.rotation.x = .14; kid.arm(0, .6 + .2 * slap, 1.65 - .2 * slap, .1); kid.arm(1, -.3 + .4 * Math.sin(t * 16), .3, .8); kid.arms[0].hand.scale.setScalar(1 + .3 * slap); kid.head.rotation.set(0, .55, 0); kid.bat.set(63 - n * 5); kid.bat.root.scale.setScalar(1 + .2 * slap); kid.face({ open: 1, look: [-.3, 0], mouth: .9, lift: .5 });
    friends.forEach((c, i) => { const at = a + (11 - i + .85) * step, up = ramp(t, at - .4, at - .08) * (1 - ramp(t, at + .2, at + .5)), on = spring(t, at, .4), after = t - at; if (up > 0) c.arm(1, 1.25 * up, .55 * up, .5 * (1 - up)); c.bat.set(33 + (i * 17) % 41 + (after > 0 ? 5 : 0)); c.bat.root.scale.setScalar(after > 0 && after < .3 ? 1.3 - after : 1); c.root.position.y = after > .05 && after < .4 ? Math.sin((after - .05) / .35 * Math.PI) * .2 : 0; c.head.rotation.set(.18 * (1 - on), -clamp((spotOut(i) - x) * .5, -.6, .6), 0); c.body.rotation.x = .1 * (1 - on); c.face({ open: mix(.45, 1.15, clamp(on)), mouth: mix(-.2, 1, clamp(on)), lift: on, look: [clamp(x - spotOut(i), -1, 1) * .7, 0], talk: after > 0 && after < .5 ? .7 : 0 }); });
    shoot([x - .75, 1.75, 4.35], [x - .28, 1.28, -.3], 42);
  },
  empty(t) {
    outside(); friends.forEach((c, i) => { c.bat.set(38 + (i * 17) % 41); const j = Math.abs(Math.sin(t * 7 + i)); c.root.position.y = j * .07; c.head.rotation.y = -.4; c.face({ mouth: 1, lift: .6, open: 1.05, look: [-.6, 0] }); }); const x = OUTSIDE - 5.65, out3 = spring(t, .45, .5); stand(kid, x, .2, .15);
    const n = t < .12 ? 8 : 3; kid.bat.set(n, t < .12 ? 1 : pulse(t)); hop(kid, t, .12, .4); squash(kid, .03 * out3 + .04 * wobble(t, .5)); kid.body.rotation.x = .1 * out3; kid.head.rotation.set(.08 * out3, .1, .08 * out3); kid.arm(0, .05, .1, .1); kid.arm(1, .05, mix(.6, .1, out3), .1); kid.face({ open: blinkAt(t, .9) * mix(1, .6, clamp(out3)), look: [.2, -.1], mouth: .9, brow: -.4, lift: .3, talk: t > .5 && t < .8 ? .35 : 0 });
    shoot([x + .45, 1.55, 3.7], [x + .2, 1.18, 0], 40);
  },
  dusk(t) {
    const { d: x } = kid.steps(holds(-.45, .13, 18), 1 + t / .36, .15); kid.root.position.set(x, 0, .1); kid.root.rotation.y = Math.PI / 2 - .35; kid.body.rotation.x = .24; for (const i of [0, 1]) kid.arm(i, .12, .06, .1); kid.head.rotation.set(.3 - .35 * spring(t, 1.5, .4), .4 * spring(t, 1.5, .4), .04 * Math.sin(t * 5)); kid.bat.set(3, pulse(t)); kid.face({ open: blinkAt(t, .8) * mix(.42, 1, ramp(t, 1.5, 1.8)), look: [.4, -.4 + .5 * ramp(t, 1.5, 1.8)], brow: -.5, mouth: -.1 });
    if (t > 1.15) this.hello(t, -.05); else { stand(neighbor, 1.7, -1.95, .3, -.02); neighbor.face({ look: [-.2, 0], mouth: .3 }); neighbor.head.rotation.y = mix(.4, -.3, ramp(t, .7, 1.1)); }
    shoot([1.85, 1.7, 5.3], [.87, 1.22, -.2], 44);
  },
  look3(t) {
    const up = spring(t, .72, .4); stand(kid, .55, .1, .2); kid.bat.set(3, pulse(t)); kid.bat.root.scale.setScalar(1 + .15 * Math.exp(-Math.pow((t - .35) / .15, 2))); kid.body.rotation.x = .1 - .05 * up; kid.head.rotation.set(.38 - .4 * up, .12 * up, 0); breathe(kid, t);
    kid.face({ open: blinkAt(t, .62) * 1, look: [.5 * up, mix(-.95, .1, clamp(up))], brow: -.7 + .4 * up, mouth: mix(-.4, .15, clamp(up)), lift: .5 * up }); this.hello(t, -.1); neighbor.root.position.x = 1.5; shoot([.7, 1.5, 4.15], [.5, 1.2, 0], 40);
  },
  waveback(t, d) {
    const go = .1, up = spring(t, go, .5), off = go + .62, zero = t > off; stand(kid, .55, .1, .2); const low = antic(t, go, .1), s = Math.min(t, off); // at zero, everything about him stops, smile and all
    kid.arm(0, .15, mix(.1, 2.6 + Math.sin((s - go) * 17) * .3, up), .15); kid.arm(1, .05, .12, .15); kid.head.rotation.set(-.02, .12, -.1 * up); kid.hair.scale.y = zero ? 1 : 1 + wobble(t, .2) * .08; squash(kid, .04 * low);
    kid.bat.set(zero ? 0 : 3, zero ? (t < off + .5 ? pulse(t - off, 30) : .4) : pulse(t)); hop(kid, t, off, .4); kid.face(zero ? { open: 1.05, mouth: 1, lift: .7, look: [.45, 0] } : { open: 1.05, mouth: mix(.1, 1, clamp(up)), lift: .7 * up, look: [.45, 0], brow: -.2 }); if (zero) frozen(kid);
    const see = ramp(t, off + .35, off + .7); stand(neighbor, 1.5, -1.95, -.1, -.02); neighbor.arm(1, .1, mix(2.35 + Math.sin(t * 22) * .45 * (1 - see), .3, ramp(t, off + .8, off + 1.3)), .15); neighbor.head.rotation.set(.06 * see, -.2, 0); neighbor.face({ open: 1.1 + .15 * see, look: [-.5, -.1], mouth: mix(1, -.6, see), brow: -.9 * see, lift: 1 });
    const k = ease((t - off) / 2.4); shoot(mix3([.7, 1.5, 4.15], [.52, 1.55, 3.5], k), mix3([.5, 1.2, 0], [.42, 1.27, 0], k), 40);
  },
  /** he stands where he stopped, one hand still up */
  stuck() { stand(kid, .6, .3, .0); kid.arm(0, .15, 2.6 + Math.sin(.62 * 17) * .3, .15); kid.arm(1, .05, .12, .15); kid.head.rotation.set(-.02, .1, -.1); kid.bat.set(0, .4); frozen(kid); },
  hand1(t) {
    this.stuck(); const k = out(t / .55), take = spring(t, .6, .4), x = mix(2.7, 1.5, k); if (t < .6) grandpa.steps(holds(-3, .3, 20), 3 + (2.7 - x) / .3, .3); else stand(grandpa, x, .3, 0); grandpa.root.position.set(x, 0, .3); grandpa.root.rotation.y = mix(-1.2, -.25, k); grandpa.bat.set(36);
    kid.arm(1, .05, mix(.12, .45, take), .1); grandpa.arm(0, .05, mix(.2, .5, take), .1); grandpa.head.rotation.set(.06, -.5, -.05); grandpa.face({ open: blinkAt(t, .5), look: [-.8, 0], mouth: .4, brow: -.8, lift: .4 }); if (take > .5) kid.arms[1].fingers.visible = false;
    shoot([1.05, 1.6, 4.9], [.85, 1.22, .2], 38);
  },
  hand2(t) {
    this.stuck(); stand(grandpa, 1.45, .3); grandpa.arm(0, .04, .43, .08); kid.arm(1, .04, .43, .08); grandpa.bat.set(36); grandpa.face({ look: [-.7, 0], mouth: .5, brow: -.4 }); const k = out(t / .5), take = spring(t, .5, .35), x = mix(-1.5, -.25, k); if (t < .5) neighbor.steps(holds(-3, .3, 20), 3 + (x + 1.5) / .3, .3); else stand(neighbor, x, .3); neighbor.root.position.set(x, 0, .3); neighbor.root.rotation.y = mix(1.2, .15, k); neighbor.bat.set(80);
    const low = spring(t, .72, .5); neighbor.arm(1, .1, mix(mix(.3, 2.0, take), .43, low), .1); kid.arm(0, .15 * (1 - low), mix(2.35, .43, low), .1); neighbor.head.rotation.set(0, .5, 0); neighbor.face({ open: 1.05, look: [.8, 0], mouth: .5, brow: -.6, lift: .4 }); // he takes the raised hand and brings it down gently
    shoot([.3, 1.6, 4.35], [.35, 1.28, .2], 38);
  },
  chain(t, d) {
    chain(t); this.levels(0); for (const [k, c] of LINE) if (friends.includes(c)) { const at = Math.abs(k) * .1, j = clamp((t - at) / .4); c.root.position.z = mix(1.6, .3, out(j)); c.root.position.y = Math.sin(j * Math.PI) * .18; for (const i of [0, 1]) c.arm(i, .04, mix(1.0, .43, out(j)), .1); } frozen(kid); kid.bat.set(0, .4); busman.bat.set(0, .4); busman.face({ open: .8, look: [-.3, -.7], mouth: -.1 }); busman.head.rotation.set(.2, 0, 0); perch(t, lineX(-5), 2.09, .28);
    const k = ease(t / d); shoot(mix3([8.9, 3.6, 3.7], [10.2, 4.6, 4.4], k), mix3([1.4, .8, .1], [1.0, .6, .1], k), 36);
  },
  /** badges in the line: e 0 = each their own, 1 = all even */
  levels(e) { for (const [k, c] of LINE) { const own = c === kid || c === busman ? 0 : c === grandpa ? 36 : c === neighbor ? 80 : 22 + (k * k * 7) % 13; c.bat.set(mix(own, 28, e)); } },
  pulse(t, d) {
    const p = mix(-7.6, .15, ramp(t, .12, d - .25)), sq = spring(t, .1, .3); chain(t, sq); for (const [k, c] of LINE) { const e = k <= p && k !== 0 ? 1 : 0, near = Math.exp(-Math.pow((k - p) / .55, 2)); const own = c === kid || c === busman ? 0 : c === grandpa ? 36 : c === neighbor ? 80 : 22 + (k * k * 7) % 13; c.bat.set(mix(own, 28, e), 1); c.bat.root.scale.setScalar(1 + .4 * near); squash(c, -.05 * near); c.head.rotation.x = -.12 * near; c.face({ mouth: e ? 1 : .3, lift: near + e * .4, open: 1.05 }); }
    const bp = -5; if (p < bp) { busman.face({ open: .8, look: [-.3, -.7], mouth: -.1 }); busman.head.rotation.set(.2, 0, 0); perch(t, lineX(bp), 2.09, .28); } else { const f = t - .5; busman.face({ open: 1.3, mouth: .2, lift: 1, talk: .7 }); pigeon.position.set(lineX(bp) + f * 1.2, 2.25 + f * 2.2, .5 + f * .8); wings.forEach((w, i) => w.rotation.x = (i ? 1 : -1) * Math.sin(t * 60) * 1.1); } if (p < 0) frozen(kid);
    beads.forEach((m, i) => { street.add(m); m.visible = true; const q = lineX(p - i * .13); m.position.set(q, .56 + Math.abs(Math.sin((p - i * .13) * Math.PI)) * .1, .42); m.scale.setScalar(2.2 - i * .3); });
    const x = lineX(Math.max(p, -6.2)) + .1; shoot([x + .9, 1.6, 4.5], [x + .25, 1.22, .2], 40);
  },
  even(t, d) {
    const at = .22, w = spring(t, at, .4), wide = ease((t - 1.15) / .55), cheer = spring(t, 1.55, .45); chain(t, 1); this.levels(1); kid.bat.set(28 * ramp(t, .02, .4)); hop(kid, t, .3, .5);
    for (const [k, c] of LINE) { const j = Math.max(0, Math.sin((t - 1.55 - Math.abs(k) * .05) * 9)) * cheer * .3 * (t < 3.05 ? 1 : 0); c.root.position.y = j; for (const i of [0, 1]) c.arm(i, .05, mix(.46, .5 - j * .4, cheer), .08); c.face({ mouth: 1, lift: .6 + .4 * cheer, open: cheer > .5 && (t * 1.3 + k * .37) % 1 < .6 ? 0 : 1.05, talk: cheer > .5 ? .75 : 0 }); }
    if (cheer < .3) kid.face(t < at ? { open: 1.05, mouth: 1, lift: .7, look: [.45, 0] } : { open: blinkAt(t, at, at + .25) * 1.2, look: [mix(.45, -.6 * Math.sin((t - at) * 5), clamp(w)), 0], mouth: t < at + .4 ? .1 : 1, lift: 1, talk: t < at + .45 ? .6 : 0 }); squash(kid, -.06 * wobble(t, at)); kid.hair.scale.y = 1 + .16 * wobble(t, at); if (cheer < .3) { kid.head.rotation.y = .35 * Math.sin((t - at) * 5) * clamp(w) * (1 - wide); grandpa.face({ look: [-.8, 0], mouth: 1, lift: .6 }); neighbor.face({ look: [.8, 0], mouth: 1, lift: .6 }); grandpa.head.rotation.y = -.4; neighbor.head.rotation.y = .4; }
    shoot(mix3([.75, 1.55, 3.5], [.85, 2.05, 6.7], wide), mix3([.62, 1.3, .2], [.6, 1.32, 0], wide), 40);
  },
  newcharger(t) {
    const br = Math.sin(t * 2.6); inBed(0, br); kidBed.bat.set(28 + Math.floor(t * 1.4), .85 + .15 * Math.sin(t * 7)); kidBed.face({ open: 0, mouth: .5, talk: Math.max(0, br) * .3 }); kidBed.head.rotation.x = .1 + br * .02; for (const i of [0, 1]) kidBed.arm(i, .5, -.3, 2.25); // both hands around the cable
    this.cord(0); shoot([-.75, 2.4, 2.5], [-1.5, .82, -.3], 42);
  },
  /** the charger cable, from the wall into the kid's fists */
  cord(tug) {
    kidBed.root.updateMatrixWorld(true); const h = new THREE.Vector3(0, .5, .34).applyMatrix4(kidBed.body.matrixWorld), b = new THREE.Vector3(0, .27, .29).applyMatrix4(kidBed.body.matrixWorld); nightPlug.visible = true; nightPlug.position.copy(b).add(new THREE.Vector3(.2, .0, .02)); nightPlug.rotation.set(0, 0, 0);
    const c = new THREE.CatmullRomCurve3([[b.x + .24, b.y, b.z + .02], [b.x + .3, h.y + .12, h.z], [h.x + .02, h.y + .08, h.z + .05], [h.x + .3, h.y - .05, h.z + .24], [-.8, .93, -.4], [-.3, .92, -.95], [.15, .72, -1.2], [.75, .1, -1.0], [1.15, .42, -1.6]].map(p => new THREE.Vector3(...p))); holdCable.visible = true; holdCable.geometry.dispose(); holdCable.geometry = new THREE.TubeGeometry(c, 90, .018, 10); holdCable.children[0].geometry = holdCable.geometry;
  },
  /** it was sitting there all along */
  eyes(t, d) {
    inBed(0, Math.sin(t * 2.6)); kidBed.bat.set(30, .8); kidBed.face({ open: 0, mouth: .8 }); for (const i of [0, 1]) kidBed.arm(i, .5, -.3, 2.25); this.cord(0); const wake = spring(t, .35, .3), slide = spring(t, 1.2, .35);
    kitty.pose({ sit: 1, breath: Math.sin(t * 3), sway: Math.sin(t * 4), curl: Math.max(0, Math.sin(t * 5.5)) }); kitty.root.position.set(-.5, .69, -.42); kitty.root.rotation.set(0, -.75, 0); kitty.root.scale.setScalar(1.08); kitty.head.rotation.set(mix(.2, .06, wake), mix(-.25, .7, slide), mix(0, .08, slide)); kitty.eyes(t < .35 ? 0 : blinkAt(t, .95) * mix(1.1, .62, clamp(slide))); kitty.ears.forEach((e, i) => e.rotation.x = wobble(t, .4 + i * .06) * .3);
    shoot([-.6, 1.95, 3.1], [-1.04, 1.0, -.4], 51);
  },
};

// not in the film: the new faces side by side
SHOTS.cast = t => { kid.root.visible = false; friends.forEach((c, i) => { stand(c, -1.0 + (i % 3) * 1.0, 1.1 - Math.floor(i / 3) * .62, 0, Math.floor(i / 3) * 1.12); c.root.visible = true; c.bat.set(38 + (i * 17) % 41); c.face({ mouth: .8, lift: .3 }); }); shoot([0, 2.9, 9.4], [0, 2.75, 0], 40); };
SHOTS.men = t => { neighbor.root.visible = busman.root.visible = pigeon.visible = true; statue(t); busman.root.position.x = -2.4; perch(t, -2.39, 2.09, .38); stand(neighbor, -3.7, .4, .2); neighbor.arm(1, .1, 2.4, .1); neighbor.bat.set(88); neighbor.face({ mouth: 1, lift: .8, open: 1.1 }); shoot([-3.0, 1.6, 5.4], [-3.05, 1.2, .4], 40); };

/** Flat drawn inserts */
const FLAT = {
  hundred(t, d) {
    const g = pen, hit = Math.min(.8, d * .55), k = out((t - .1) / (hit - .1)), n = Math.round(100 * k), s = spring(t, 0, .35), b = wobble(t, hit, 24, 7), bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#5cb6a0'); bg.addColorStop(1, '#2f8580'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2, H / 2); g.rotate(t * .12); g.fillStyle = 'rgba(255,255,255,.09)'; for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(1000, -120); g.lineTo(1000, 120); g.fill(); } g.restore();
    g.save(); g.translate(W / 2, H / 2 + 6); g.scale(s * 1.02 * (1 + b * .1), s * 1.02 * (1 - b * .12)); g.rotate(-.03 + b * .03); g.lineJoin = 'round'; g.strokeStyle = '#3a1f2b';
    g.fillStyle = 'rgba(30,60,60,.25)'; g.beginPath(); g.roundRect(-268, -138, 560, 310, 56); g.fill();
    g.lineWidth = 13; g.fillStyle = '#3a3550'; g.beginPath(); g.roundRect(262, -52, 52, 104, 20); g.fill(); g.stroke(); g.beginPath(); g.roundRect(-280, -155, 556, 310, 56); g.fill(); g.stroke();
    g.fillStyle = '#1c1530'; g.beginPath(); g.roundRect(-250, -125, 496, 250, 34); g.fill(); g.save(); g.clip();
    g.fillStyle = k < .16 ? '#ff4d4d' : k < .46 ? '#ffb52e' : '#37d67a'; const x = -250 + 496 * k; g.beginPath(); g.moveTo(-250, -125); for (let y = -125; y <= 125; y += 10) g.lineTo(x + Math.sin(y * .04 + t * 14) * 9 * (1 - ramp(t, hit, hit + .2)) + (k > .99 ? 12 : 0), y); g.lineTo(-250, 125); g.fill();
    g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(-250, -125, 496, 60); g.restore();
    g.font = '900 150px Inter, "DejaVu Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 22; g.strokeText(n + '%', 0, 10); g.fillStyle = '#fff'; g.fillText(n + '%', 0, 10); g.restore();
    const p = clamp((t - hit) / .5); if (p > 0 && p < 1) for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + .2, q = 330 + out(p) * 150, z = (i % 2 ? 26 : 38) * Math.sin(p * Math.PI); g.save(); g.translate(W / 2 + Math.cos(a) * q * .62, H / 2 + Math.sin(a) * q * 1.0); g.rotate(a + p * 2); g.fillStyle = '#ffe27a'; g.strokeStyle = '#3a1f2b'; g.lineWidth = 6; g.beginPath(); for (let j = 0; j < 8; j++) { const rr = j % 2 ? z * .38 : z; g.lineTo(Math.cos(j * Math.PI / 4) * rr, Math.sin(j * Math.PI / 4) * rr); } g.closePath(); g.stroke(); g.fill(); g.restore(); }
    for (const [grow, col] of [[8, '#3a1f2b'], [0, '#fffaf0']]) { g.fillStyle = col; for (let i = 0; i < 34; i++) { const u = i / 34 * Math.PI * 2, c = Math.cos(u), e = Math.sin(u), m = Math.max(Math.abs(c), Math.abs(e)), rr = 74 + (i * 29 % 5) * 9 + Math.sin(t * 5 + i) * 5; g.beginPath(); g.arc(W / 2 + c / m * (W / 2 + 22), H / 2 + e / m * (H / 2 + 22), rr + grow, 0, 7); g.fill(); } }
  },
  /** the rule: the hand that squeezes, gives */
  rule(t, d) { this.grip(t, { at: 1.45, a: [60, 30], b: [20, 50], sleeve: ['#8c3f4d', '#6d2d3b'], sky: ['#f0a267', '#d9694c'] }); },
  /** the loophole: a friend squeezes, and your own hand just hangs there */
  whatif(t, d) { this.grip(t + 1.0, { at: 1.3, a: [60, 55], b: [42, 47], sleeve: ['#4f8fc0', '#36698f'], sky: ['#8f78b8', '#54437f'], limp: 1 }); },
  grip(t, { at, a, b, sleeve, sky, limp }) {
    const g = pen, sq = spring(t, at, .35), k = ramp(t, at + .15, at + (limp ? .75 : 1.05)), bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, sky[0]); bg.addColorStop(1, sky[1]); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.1)'; [[120, 200, 90], [610, 330, 60], [90, 1010, 70], [620, 1100, 110]].forEach(([x, y, r], i) => { g.beginPath(); g.arc(x, y + Math.sin(t * 1.4 + i) * 12, r, 0, 7); g.fill(); }); g.lineJoin = g.lineCap = 'round'; const INK = '#3a1f2b';
    const meter = (x, n, s) => { const c = n <= 15 ? '#ff4d4d' : n <= 45 ? '#ffb52e' : '#37d67a'; g.save(); g.translate(x, 330); g.scale(s, s); g.lineWidth = 9; g.strokeStyle = INK; g.fillStyle = '#3a3550'; g.beginPath(); g.roundRect(112, -26, 26, 52, 9); g.fill(); g.stroke(); g.beginPath(); g.roundRect(-122, -74, 240, 148, 32); g.fill(); g.stroke(); g.save(); g.fillStyle = '#1c1530'; g.beginPath(); g.roundRect(-106, -58, 208, 116, 20); g.fill(); g.clip(); g.fillStyle = c; g.globalAlpha = .55; g.fillRect(-106, -58, 208 * n / 100, 116); g.restore(); g.font = '900 74px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.strokeText(Math.round(n) + '%', -2, 5); g.fillStyle = '#fff'; g.fillText(Math.round(n) + '%', -2, 5); g.restore(); };
    const e1 = spring(t, 0, .4), e2 = spring(t, .1, .4), bob = k > 0 && k < 1 ? Math.abs(Math.sin(k * 30)) * .06 : 0; meter(180, mix(...a, k), e1); meter(540, mix(...b, k), e2 * (1 + bob));
    const arm = (side, sleeve, dark, skin, x, s) => { g.save(); g.translate(x, 660); g.scale(side * s, s); g.lineWidth = 11; g.strokeStyle = INK; g.fillStyle = sleeve; g.beginPath(); g.moveTo(-460, -66); g.lineTo(-120, -58); g.lineTo(-120, 62); g.lineTo(-460, 78); g.closePath(); g.fill(); g.stroke(); g.fillStyle = dark; g.fillRect(-452, 38, 330, 26); g.fillStyle = sleeve; g.beginPath(); g.roundRect(-140, -74, 48, 152, 20); g.fill(); g.stroke(); g.fillStyle = skin; g.beginPath(); g.roundRect(-94, -62, 122, 126, 52); g.fill(); g.stroke(); g.restore(); };
    const inL = mix(-330, 0, out(t / .45)), inR = mix(330, 0, out((t - .08) / .45)), press = 1 + .1 * sq + .04 * wobble(t, at);
    if (limp) for (let i = 0; i < 4; i++) { g.save(); g.translate(W / 2 - 22 + i * 27, 700); g.rotate(.1 + Math.sin(t * 7 + i * .5) * .07); g.fillStyle = '#e9b27e'; g.strokeStyle = INK; g.lineWidth = 10; g.beginPath(); g.roundRect(-13, 0, 27, 78 - Math.abs(i - 1.3) * 8, 14); g.fill(); g.stroke(); g.restore(); } // fingers that hold nothing
    arm(-1, '#f6b83a', '#d99a22', '#e9b27e', W / 2 + 28 + inR, 1); arm(1, ...sleeve, '#eec09a', W / 2 + 26 + inL, press); // the giving hand lies on top
    g.save(); g.translate(W / 2 + 26 + inL, 660); g.scale(press, press); g.fillStyle = '#eec09a'; g.strokeStyle = INK; g.lineWidth = 10; for (let i = 0; i < 4; i++) { g.beginPath(); g.roundRect(4 + (1 - sq) * 10, -58 + i * 30, 62 - 14 * sq, 28, 14); g.fill(); g.stroke(); } g.restore();
    if (sq > .1) for (let i = 0; i < 3; i++) { const p = clamp((t - at - i * .09) / .5); if (p > 0 && p < 1) { g.globalAlpha = 1 - p; g.strokeStyle = '#d8ffe6'; g.lineWidth = 9; g.beginPath(); g.ellipse(W / 2 + 26, 660, 110 + 130 * out(p), 96 + 110 * out(p), 0, 0, 7); g.stroke(); g.globalAlpha = 1; } }
    if (k > 0 && k < 1) for (let i = 0; i < 9; i++) { const p = (t * 1.5 + i / 9) % 1, x = mix(70, 650, p), y = 660 - Math.sin(p * Math.PI) * 120 + Math.sin(i * 3 + t * 6) * 12; g.fillStyle = '#9dffc4'; g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 15 * Math.sin(p * Math.PI) + 3, 0, 7); g.stroke(); g.fill(); }
  },
};

// ---------- captions: three or so words at a time, the spoken one lit ----------
const CAPS = T.lines.flatMap(l => { const o = []; let c = []; l.words.forEach((w, i) => { c.push(w); const chars = c.reduce((n, q) => n + q[0].length + 1, 0), next = l.words[i + 1]; if (/[.,!?]$/.test(w[0]) || c.length === 4 || !next || chars + next[0].length > 17) { o.push(c); c = []; } }); return o.map((c, i) => ({ words: c, from: c[0][1] - .04, to: o[i + 1] ? o[i + 1][0][1] - .04 : Math.max(l.end, c.at(-1)[2]) + .22 })); });
for (const { start } of CUTS) for (const c of CAPS) { if (Math.abs(c.from - start) < .12) c.from = start; if (Math.abs(c.to - start) < .12) c.to = start; } // a cut and its caption change on the same frame
const CAP_Y = { hundred: 960, rule: 980, whatif: 980 };
function caption(t, id) {
  const c = CAPS.find(c => t >= c.from && t < c.to); if (!c) return; const g = pen, s = .86 + .14 * pop((t - c.from) / .22), y = CAP_Y[id] ?? 1022; g.save(); g.translate(W / 2, y); g.scale(s, s); g.textBaseline = 'middle'; g.textAlign = 'left'; g.lineJoin = 'round';
  let size = CALM ? 48 : 64; const text = c.words.map(w => (CALM ? w[0] : w[0].toUpperCase()).replace(/[.,]$/, '')), fit = () => { g.font = `900 ${size}px Inter, sans-serif`; return g.measureText(text.join(' ')).width; }; while (fit() > W - 110) size -= 2; let x = -fit() / 2; const gap = g.measureText(' ').width;
  g.shadowColor = 'rgba(30,12,30,.35)'; g.shadowOffsetY = 5; g.strokeStyle = '#2a1524'; g.lineWidth = CALM ? 12 : 17; const at = []; for (const w of text) { g.strokeText(w, x, 0); at.push(x); x += g.measureText(w).width + gap; } g.shadowColor = 'transparent';
  text.forEach((w, i) => { const on = t >= c.words[i][1] - .03 && t < (c.words[i + 1]?.[1] ?? 1e9) - .03; g.fillStyle = on && !CALM ? '#ffd23f' : '#fff'; g.fillText(w, at[i], 0); }); g.restore();
}

const PLACE = { cast: hall, sleep: room, phone: room, stretch: room, nine: room, night: room, ate: room, newcharger: room, eyes: room, school, loose: school, rundown: school, fives: hall, yawns: hall, full: hall };
/** when each shot happens: morning unless it is listed here */
const HOUR = Object.fromEntries([['afternoon', ['rundown', 'lasts', 'stop', 'waves', 'one', 'guilt', 'refuse', 'pull', 'squeeze', 'refill', 'giveback', 'empty']], ['dusk', ['dusk', 'look3', 'waveback', 'hand1', 'hand2', 'chain', 'pulse', 'even']]].flatMap(([h, ids]) => ids.map(id => [id, h])));
const DARK = new Set(['night', 'ate', 'newcharger', 'eyes']), BENCH = new Set(['bench', 'clasp', 'up', 'down', 'waves', 'one', 'guilt', 'refuse', 'pull', 'squeeze', 'refill']), LINED = new Set(['chain', 'pulse', 'even']);
const PLACE_ALL = Object.fromEntries(CUTS.map(c => [c.id, 1])); // checking shots carry no captions
const everyone = [kid, grandpa, neighbor, kidBed, busman, ...friends];
window.seek = t => {
  t = clamp(t, 0, T.duration - .001); const s = [...CUTS].reverse().find(s => t >= s.start - 1e-6), id = s.id, u = t - s.start, set = PLACE[id] ?? street;
  if (FLAT[id]) FLAT[id](u, s.dur);
  else {
    // reset everything a shot may touch, so shots stay independent of each other
    for (const m of [catCable, catPlug, noodle, stump, gulpBall, glow, cost.s, bubble, nightCable, nightPlug, holdCable, ring, ...sparks, ...beads, ...burst]) m.visible = false;
    for (const c of everyone) { c.root.visible = false; c.root.rotation.set(0, 0, 0); c.root.scale.set(1, 1, 1); c.body.rotation.set(0, 0, 0); c.body.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.hair.scale.set(1, 1, 1); c.bat.root.scale.set(1, 1, 1); c.arms.forEach(a => { a.hand.scale.set(1, 1, 1); a.hand.rotation.set(0, 0, 0); a.fingers.visible = true; }); }
    kidBed.root.visible = true; if (set !== room) { set.add(kid.root); set.add(cost.s); } for (const c of friends) (set === hall ? hall : street).add(c.root); beads.forEach(m => { room.add(m); m.scale.setScalar(1); });
    kid.root.visible = set !== room && !['zero', 'waves', 'one', 'yawns', 'cast'].includes(id); grandpa.root.visible = BENCH.has(id) || LINED.has(id) || id === 'hand1' || id === 'hand2'; busman.root.visible = pigeon.visible = LINED.has(id) || ['zero', 'tiptoe', 'lasts'].includes(id); neighbor.root.visible = LINED.has(id) || ['wave', 'four', 'dusk', 'look3', 'waveback', 'hand2'].includes(id); friends.forEach(c => c.root.visible = set === hall || LINED.has(id) || id === 'giveback' || id === 'empty');
    neighbor.bat.set(id === 'wave' || id === 'four' ? 88 : 84); phone.position.set(.12, .6, .06); phone.rotation.set(-.12, .3, 0); homeDoor.rotation.y = 0; schoolDoors.forEach(g => g.rotation.y = 0); kitty.eyes(0);
    const dark = DARK.has(id); kitty.root.visible = ['ate', 'night', 'eyes'].includes(id); kitty.bat.root.visible = id === 'ate'; if (id === 'night') for (const m of [nightCable, nightPlug]) m.visible = true;
    sunR.intensity = dark ? 1.25 : 3.1; sunR.color.set(dark ? 0xb4c8ff : 0xffd9a0); sunR.fill.intensity = dark ? .3 : .75; sunR.fill.color.set(dark ? 0x9ab4ff : 0xffe2c4); sunR.sky.intensity = dark ? 1 : 1.35; sunR.sky.color.set(dark ? 0x93a6f0 : 0xb9cdf5); sunR.sky.groundColor.set(dark ? 0x46457e : 0x7a4a3a); pane.material.map = dark ? midnight : morning; phoneScreen.material.map = dark ? phoneNight : phoneDay; shade.material.emissiveIntensity = dark ? 0 : .5;
    daylight(HOUR[id] ?? 'morning', id === 'giveback' || id === 'empty' ? 14 : BENCH.has(id) || id === 'stop' ? 6 : 0); setClock(...(HOUR[id] ? [15, 10] : [8, 0])); clouds.forEach((c, i) => c.position.x = [-9, 3, 13][i] + t * .25); trees.forEach((g, i) => g.rotation.z = Math.sin(t * 1.7 + i * 1.9) * .018);
    leaves.forEach((m, i) => { const k = (t * .16 + i * .113) % 1; m.position.set([-7, 1, 6][i % 3] + 2.6 - k * 5 + Math.sin(k * 20 + i) * .25, 2.7 - k * 2.7, -1.2 + (i * 7 % 5) * .3); m.rotation.set(k * 11 + i, k * 7, Math.sin(k * 24)); });
    boil.value = Math.floor(t * 8) % 5;
    SHOTS[id](u, s.dur); renderer.render(set, cam); pen.globalCompositeOperation = 'source-over'; pen.drawImage(renderer.domElement, 0, 0, W, H);
  }
  if (CALM) { pen.filter = 'saturate(.76) contrast(1.07)'; pen.drawImage(pen.canvas, 0, 0, W, H); pen.filter = 'none'; }
  pen.globalCompositeOperation = 'soft-light'; pen.globalAlpha = .3; pen.drawImage(paper, 0, 0); pen.globalAlpha = 1; pen.globalCompositeOperation = 'source-over'; pen.fillStyle = vig; pen.fillRect(0, 0, W, H);
  if (id in PLACE_ALL) caption(t, id);
};
/** draw any shot out of its place in the film: for checking */
window.peek = (id, u, d = 2) => { const keep = CUTS.splice(0, CUTS.length, { id, start: 0, dur: d }); try { seek(u); } finally { CUTS.splice(0, 1, ...keep); } };
window.duration = T.duration; window.fps = T.fps; window.cuts = CUTS; window.ready = true; window.seek(0);
