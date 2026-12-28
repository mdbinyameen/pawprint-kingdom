// Copies every animal of the first version (three.js) into one file for the C++ game: joints, parts, colours and a short film of its movement.
// How to use it: open the first version in a browser and run  (await import('<this file>')).default(BASE)  with BASE the address of its js folder.
export default async function exportAnimals(base) {
  const m = f => import(new URL(f, base).href), THREE = await import('three');
  const [{ INDEX, RUNS }, { hero, animateHero, enemyModels, fruits }, { creatures }, { newcomers }, { moonfolk }, { growers, egg }] = await Promise.all(['rules.js', 'models.js', 'creatures.js', 'newcomers.js', 'moonfolk.js', 'growers.js'].map(m));
  await m('mooners.js');
  const MODELS = { ...enemyModels, ...creatures, ...newcomers, ...moonfolk }, FRAMES = 72, ROLES = ['', 'body', 'head', 'jaw', 'armL', 'armR', 'legL', 'legR', 'tail', 'hinge', 'trunk'], KINDS = ['hero', 'pal', 'egg', 'minion', 'boss', 'fruit'];
  let buf = new ArrayBuffer(1 << 24), view = new DataView(buf), at = 0; const odd = {}, notes = [];
  const u8 = v => { view.setUint8(at, v); at += 1; }, i16 = v => { view.setInt16(at, Math.max(-32767, Math.min(32767, Math.round(v))), true); at += 2; }, u32 = v => { view.setUint32(at, v, true); at += 4; }, f32 = v => { view.setFloat32(at, v, true); at += 4; };
  const str = s => { const b = new TextEncoder().encode(s ?? ''); u8(b.length); for (const c of b) u8(c); };
  const lum = c => c.r * .3 + c.g * .59 + c.b * .11, box = new THREE.Box3(), size = new THREE.Vector3(), mid = new THREE.Vector3();

  function make(e) {
    if (e.kind === 'fruit') return { root: fruits[e.look](), tick() {} };
    if (e.kind === 'egg') return { root: egg(e.skin), tick() {} };
    const { animal } = RUNS[e.run];
    if (e.kind === 'hero' || e.kind === 'pal') { const pink = e.kind === 'pal', grow = growers[animal], h = grow ? grow(pink ? 0 : e.phase, e.skin ? { look: e.skin } : { pink }) : hero(animal, pink ? 'pink' : e.form); return { root: h.root, rig: h, tick: (t, mv, wind, dash) => animateHero(h, t, mv * 5, false, dash ? 1 : wind) }; }
    return MODELS[e.look](0);
  }
  const entries = INDEX.map(e => ({ e, m: make(e) })); u32(0x31574150); u32(entries.length); u32(FRAMES);
  for (const { e, m: model } of entries) {
    const joints = [], parts = [], role = new Map(); if (model.rig) ROLES.forEach((r, i) => { const o = r && model.rig[r]; if (o?.isObject3D) role.set(o, i); });
    const visit = (o, parent) => {
      let mine = parent; if (o.isGroup || o.children.length || o === model.root) { mine = joints.length; joints.push({ o, parent }); }
      if (o.isMesh && o.visible) parts.push({ o, joint: mine, own: mine !== parent }); o.children.forEach(c => visit(c, mine));
    };
    visit(model.root, -1); str(e.id); str(e.name); str(e.where); u8(KINDS.indexOf(e.kind)); u8(e.galaxy); str(e.kind === 'hero' || e.kind === 'pal' ? RUNS[e.run].animal : '');
    // The film: standing, walking, getting ready, attacking, and back again.
    const film = []; for (let i = 0; i < FRAMES; i++) {
      const s = i / 24, mv = i < 12 ? i / 12 : i < 44 ? 1 : Math.max(0, 1 - (i - 44) / 5), wind = i < 46 ? 0 : i < 56 ? (i - 46) / 10 : i < 63 ? 0 : 0, dash = i >= 56 && i < 63; model.tick(1 + s, mv, wind, dash, 1 / 24);
      film.push(joints.map(({ o }) => ({ p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() })));
    }
    for (let i = 0; i < 8; i++) film[FRAMES - 8 + i].forEach((k, j) => { const a = (i + 1) / 9, to = film[0][j]; k.p.lerp(to.p, a); k.q.slerp(to.q, a); k.s.lerp(to.s, a); });
    u8(joints.length > 255 ? 255 : joints.length); if (joints.length > 255) notes.push(`${e.id}: too many joints`);
    joints.forEach(({ o, parent }, j) => {
      i16(parent); u8(role.get(o) ?? 0); const first = film[0][j], moves = k => film.some(f => (k === 'q' ? 1 - Math.abs(f[j].q.dot(first.q)) > 1e-6 : f[j][k].distanceTo(first[k]) > .002)), flags = (moves('p') ? 1 : 0) | (moves('q') ? 2 : 0) | (moves('s') ? 4 : 0);
      u8(flags); for (const v of [...first.p.toArray(), ...first.q.toArray(), ...first.s.toArray()]) f32(v);
      for (const f of film) { if (flags & 1) f[j].p.toArray().forEach(v => i16(v * 1500)); if (flags & 2) f[j].q.toArray().forEach(v => i16(v * 32000)); if (flags & 4) f[j].s.toArray().forEach(v => i16(v * 3000)); }
    });
    const out = []; for (const { o, joint, own } of parts) {
      const g = o.geometry, type = g.type, q = g.parameters ?? {}, mt = o.material, glow = Math.min(1.1, (mt.emissiveIntensity ?? 0) * lum(mt.emissive ?? { r: 0, g: 0, b: 0 }) / Math.max(.12, lum(mt.color)) / 2.2), alpha = mt.transparent ? mt.opacity : 1; if (alpha < .3) continue;
      const local = own ? new THREE.Matrix4() : new THREE.Matrix4().compose(o.position, o.quaternion, o.scale), put = (shape, w, h, d, extra) => { const t = local.clone(); if (extra) t.multiply(extra); t.scale(size.clone().set(w, h, d)); out.push({ joint, shape, color: mt.color.getHex(), glow, gloss: 1 - (mt.roughness ?? .6), t }); };
      if (/Sphere/.test(type)) put(1, q.radius, q.radius, q.radius); else if (/Icosahedron/.test(type)) put(2, q.radius, q.radius, q.radius); else if (/Cone/.test(type)) put(q.radialSegments <= 4 ? 4 : 3, q.radius, q.height, q.radius);
      else if (/Torus/.test(type)) { const n = Math.max(6, Math.ceil(q.radius * q.arc / q.tube / 1.1)); for (let i = 0; i <= n; i++) { const a = i / n * q.arc; put(1, q.tube, q.tube, q.tube, new THREE.Matrix4().makeTranslation(Math.cos(a) * q.radius, Math.sin(a) * q.radius, 0)); } }
      else { box.setFromBufferAttribute(g.attributes.position); box.getSize(size); box.getCenter(mid); const boxy = /Box/.test(type) || q.width; if (!boxy) odd[type] = (odd[type] ?? 0) + 1; const s = size.clone(), c = mid.clone(); put(/Cylinder/.test(type) ? 5 : boxy ? 0 : 1, boxy ? s.x : s.x / 2, boxy ? s.y : s.y / 2, boxy ? s.z : s.z / 2, new THREE.Matrix4().makeTranslation(c.x, c.y, c.z)); }
    }
    i16(out.length); for (const p of out) { u8(p.joint); u8(p.shape); u32(p.color); f32(p.glow); f32(p.gloss); const a = p.t.elements; for (const i of [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14]) f32(a[i]); }
  }
  return { data: new Uint8Array(buf, 0, at), count: entries.length, odd, notes, list: entries.map(({ e }) => `${e.galaxy} ${e.kind} ${e.id} | ${e.name} | ${e.where}`) };
}
