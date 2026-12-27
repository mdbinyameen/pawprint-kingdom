// The three worlds seen from space, the flags the heroes plant on them, and the small spaceship between them.
import * as THREE from 'three';

const S = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .7, flatShading: true, ...o });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; return o; };
// The three worlds, then Clover Moon, Frozen Star, Icy Star, Desert Planet, Equator Line, Fossil Planet and Rainbow Cloud.
export const FLAG = [0x4fc46a, 0xffb52e, 0xff6a4a, 0x3fae4a, 0x4fb8f0, 0x7a6af0, 0xe8963a, 0xe8485a, 0x2f9a98, 0xc25ae0, 0xf0b82a, 0xffc83a, 0x8fa8f0, 0xe85a9a, 0x2fb0c8, 0xff7a2a, 0x4a5ae0]; // The last six fly on the moon.

/** A flag with a paw print. wave(t) moves the cloth. */
export function flag(world) {
  const root = new THREE.Group(), cloth = mesh(new THREE.PlaneGeometry(1.9, 1.2, 10, 4).translate(.95, 0, 0), S(FLAG[world], { side: THREE.DoubleSide, flatShading: false }), .06, 3.5, 0), paw = S(0xffffff, { side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: .25 });
  root.add(mesh(new THREE.CylinderGeometry(.07, .09, 4.4, 8), S(0xf2ead8), 0, 2.1, 0), mesh(new THREE.IcosahedronGeometry(.17, 1), S(0xffe27a, { emissive: 0xffb52e, emissiveIntensity: .4 }), 0, 4.4, 0), cloth);
  const dots = [[.95, -.16, .27], [.58, .14, .12], [.82, .32, .13], [1.09, .32, .13], [1.33, .14, .12]].map(([x, y, r]) => { const d = mesh(new THREE.CylinderGeometry(r, r, .07, 14).rotateX(Math.PI / 2), paw, x, y, 0); cloth.add(d); return d; });
  const p = cloth.geometry.attributes.position, z = (x, t) => Math.sin(x * 3 - t * 6) * .16 * x;
  return { root, wave(t) { for (let i = 0; i < p.count; i++) p.setZ(i, z(p.getX(i), t)); p.needsUpdate = true; cloth.geometry.computeVertexNormals(); for (const d of dots) d.position.z = z(d.position.x, t); } };
}

/** Sits the riders under the glass dome. Their feet are hidden in the hull. */
export function ship() {
  const root = new THREE.Group(), hull = S(0xf4f1fb, { roughness: .35 }), pink = S(0xff6f9f, { roughness: .45 }), dark = S(0x3c4470);
  root.add(mesh(new THREE.CylinderGeometry(2.5, 1.5, 1, 14), hull, 0, 1.2, 0), mesh(new THREE.TorusGeometry(2.45, .24, 6, 20).rotateX(Math.PI / 2), pink, 0, 1.7, 0), mesh(new THREE.CylinderGeometry(1.2, .8, .5, 10), dark, 0, .5, 0));
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; root.add(mesh(new THREE.BoxGeometry(.24, 1.3, .24), dark, Math.cos(a) * 1.7, .3, Math.sin(a) * 1.7)); }
  for (let i = 0; i < 8; i++) { const a = i * .785; root.add(mesh(new THREE.IcosahedronGeometry(.16, 0), S(0xffe27a, { emissive: 0xffc030, emissiveIntensity: 1.2 }), Math.cos(a) * 2.2, 1.15, Math.sin(a) * 2.2)); }
  const glass = new THREE.Mesh(new THREE.SphereGeometry(2, 24, 12, 0, 6.2832, 0, 1.5708), new THREE.MeshStandardMaterial({ color: 0xbfefff, transparent: true, opacity: .22, roughness: .05, depthWrite: false, side: THREE.DoubleSide })); glass.position.y = 1.75; root.add(glass);
  return root;
}

const LAND = [
  { sea: 0x2a7fd0, land: [0x4f9a3a, 0x8cc850, 0xe8682a], glow: 0x9fd8ff },
  { sea: 0x7a4ac0, land: [0xd8a83a, 0xf0cc6a, 0xb8284a], glow: 0xffc8f0 },
  { sea: 0x2a9a90, land: [0x2f6a2a, 0x5a8a34, 0xa87a4a], glow: 0xd0f0a0 },
  { sea: 0x2f7a5a, land: [0x4fb04a, 0x9be06a, 0xb8b4d8], glow: 0xb0ffb8 },
  { sea: 0x6fc4ec, land: [0xe4f2ff, 0xffffff, 0xa8d8f4], glow: 0xd8f4ff },
  { sea: 0x4a4ab8, land: [0x9fa8f0, 0xd0c8ff, 0x7fe8f0], glow: 0xb8a8ff },
  { sea: 0xd8a050, land: [0xecc078, 0xf8dca0, 0xb86a3a], glow: 0xffe0a0 },
  { sea: 0xd8a050, land: [0xecc078, 0x8a9a3a, 0xb86a3a], glow: 0xffd080 },
  { sea: 0x3f8a8a, land: [0x8a9a4a, 0xc8b070, 0x9a5a3a], glow: 0xffd8a8 },
  { sea: 0x8ac4ff, land: [0xffc4e4, 0xffffff, 0xffe27a], glow: 0xf0c0ff },
  { sea: 0x2f9ab0, land: [0x1f7a3a, 0x4fae3a, 0xf0c83a], glow: 0xb8ffb0 },
];
/** One of the three worlds as a globe of radius 1. */
export function globe(i, flagged = true, size = .15) {
  const root = new THREE.Group(), L = LAND[i], g = new THREE.IcosahedronGeometry(1, 14), p = g.attributes.position, v = new THREE.Vector3(), col = new Float32Array(p.count * 3), c = new THREE.Color(), k = i * 4.1 + 1.3;
  const f = (x, y, z) => Math.sin(x * 2.7 + k) * Math.cos(y * 3.1 - k) + Math.sin(z * 3.3 + k * 2) * .8 + Math.sin(x * 7.1 + z * 5.3 + k) * .32 + Math.cos(y * 8.3 - x * 4.2) * .28;
  // A globe has flat faces: each one takes the colour of its middle.
  for (let q = 0; q < p.count; q += 3) {
    let x = 0, y = 0, z = 0; for (let j = 0; j < 3; j++) { v.fromBufferAttribute(p, q + j); x += v.x / 3; y += v.y / 3; z += v.z / 3; }
    const h = f(x, y, z), hot = Math.sin(x * 4.4 - k) + Math.cos(z * 4.9 + k * 3); c.set(h < .1 ? L.sea : hot > .95 ? L.land[2] : h > .75 ? L.land[1] : L.land[0]); if (Math.abs(y) > .9) c.set(0xf4f8ff);
    for (let j = 0; j < 3; j++) { v.fromBufferAttribute(p, q + j); const n = f(v.x, v.y, v.z); v.multiplyScalar(1 + Math.max(0, n - .1) * .035); p.setXYZ(q + j, v.x, v.y, v.z); col.set([c.r, c.g, c.b], (q + j) * 3); }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  const ball = new THREE.Mesh(g, S(0xffffff, { vertexColors: true, fog: false, roughness: .85, emissive: 0xffffff, emissiveIntensity: .04 })); root.add(ball);
  root.add(new THREE.Mesh(new THREE.SphereGeometry(1.13, 40, 28), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(L.glow) } }, vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform vec3 c;varying vec3 n,v;void main(){float a=pow(clamp(dot(n,v)*1.9,0.,1.),2.2)*.75;gl_FragColor=vec4(c*a,a);\n#include <colorspace_fragment>\n}' })));
  let mark = null; if (flagged) { mark = flag(i); mark.root.scale.setScalar(size); mark.root.position.y = 1.0; mark.root.traverse(o => { if (o.material) o.material.fog = false; o.castShadow = false; }); root.add(mark.root); }
  return { root, ball, tick(t, dt) { ball.rotation.y += dt * .05; mark?.wave(t); } };
}

/** The way from one star or planet of the new galaxy to the next. at: where the two are. */
export function route(from, to, flagged) {
  const group = new THREE.Group(), at = [new THREE.Vector3(-34, -4, 0), new THREE.Vector3(34, 5, -8)], balls = [globe(from, flagged), globe(to, false)]; balls.forEach((b, i) => { b.root.position.copy(at[i]); b.root.scale.setScalar(13); group.add(b.root); });
  const g = galaxy(), sun = new THREE.DirectionalLight(0xfff4e0, 3); g.root.scale.setScalar(120); g.root.rotation.set(.9, 0, -.3); g.root.position.set(0, 60, -230); sun.position.set(20, 30, 40); group.add(g.root, stars(), sun, new THREE.AmbientLight(0x99a4dd, 1.3));
  return { group, at, tick(t, dt) { g.tick(dt); for (const b of balls) b.tick(t, dt); } };
}

const HALO = (color, power) => new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) }, a: { value: power } }, vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform vec3 c;uniform float a;varying vec3 n,v;void main(){float k=pow(clamp(dot(n,v)*1.6,0.,1.),2.4)*a;gl_FragColor=vec4(c*k,k);\n#include <colorspace_fragment>\n}' });
/** A shadow that creeps over a ball of radius 1. u.k: 0 is free, 1 is covered. */
function shadow(from) {
  const u = { k: { value: 0 }, t: { value: 0 }, d: { value: new THREE.Vector3(...from).normalize() } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(1.05, 64, 48), new THREE.ShaderMaterial({ transparent: true, uniforms: u, vertexShader: 'varying vec3 q;void main(){q=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float k,t;uniform vec3 d;varying vec3 q;void main(){float w=sin(q.x*7.+t*1.7)*.09+sin(q.y*11.-t*2.1)*.07+sin(q.z*9.+q.y*5.+t)*.08,e=dot(q,d)+w-(1.3-2.6*k);if(e<0.)discard;float rim=1.-smoothstep(0.,.13,e);vec3 c=mix(vec3(.022,.008,.05),vec3(.42,.1,.9),rim);gl_FragColor=vec4(c,smoothstep(0.,.03,e)*.97);\n#include <colorspace_fragment>\n}' }));
  m.renderOrder = 1; return { mesh: m, u };
}
/** Eyes, brows and a mouth for a ball of radius 1 that looks along z. mood: 1 is happy, -1 is afraid. */
function face(ink) {
  const root = new THREE.Group(), M = c => new THREE.MeshBasicMaterial({ color: c, fog: false }), on = (o, x, y, r = 1.07) => { o.position.set(x, y, Math.sqrt(Math.max(0, r * r - x * x - y * y))); root.add(o); return o; };
  const eyes = [-.32, .32].map(x => { const e = new THREE.Group(), white = new THREE.Mesh(new THREE.SphereGeometry(.17, 20, 14), M(0xffffff)), black = new THREE.Mesh(new THREE.SphereGeometry(.105, 18, 12), M(ink)), spark = new THREE.Mesh(new THREE.SphereGeometry(.035, 10, 8), M(0xffffff)); white.scale.set(.85, 1.15, .4); black.position.z = .05; black.scale.z = .5; spark.position.set(.035, .045, .1); e.add(white, black, spark); e.pupil = [black, spark]; return on(e, x, .16); });
  const brows = [-1, 1].map(k => on(new THREE.Mesh(new THREE.BoxGeometry(.24, .055, .06), M(ink)), k * .32, .43, 1.08));
  const arc = up => { const g = new THREE.TorusGeometry(.19, .032, 8, 20, 2.4); g.rotateZ(up ? Math.PI + .37 : .37); return on(new THREE.Mesh(g, M(ink)), 0, up ? -.18 : -.42, 1.08); }, smile = arc(true), frown = arc(false);
  return { root, set(mood, lookX = 0) { smile.visible = mood >= 0; frown.visible = mood < 0; brows.forEach((b, i) => { b.rotation.z = (i ? -1 : 1) * (mood < 0 ? .45 : .14); }); eyes.forEach(e => { e.scale.setScalar(mood < 0 ? 1.18 : 1); e.pupil[0].position.x = lookX * .06; e.pupil[1].position.x = lookX * .06 + .035; }); } };
}
/** The moon and the sun, far out in space, and the shadow that wants them both. dim(moon, sun): how much of each it has. */
export function rescue() {
  const group = new THREE.Group(), g = galaxy(), light = new THREE.DirectionalLight(0xfff4e0, 3), soft = new THREE.AmbientLight(0x99a4dd, 1.4); light.position.set(20, 30, 40);
  g.root.scale.setScalar(110); g.root.rotation.set(.9, 0, .35); g.root.position.set(10, 74, -260); group.add(g.root, stars(), light, soft);
  const ball = (r, at, glow, dark, ink) => { const root = new THREE.Group(), f = face(ink), s = shadow(dark), halo = new THREE.Mesh(new THREE.SphereGeometry(1.32, 40, 28), HALO(glow, .9)); root.scale.setScalar(r); root.position.set(...at); root.add(f.root, s.mesh, halo); group.add(root); return { root, f, s, halo: halo.material.uniforms.a }; };
  const moon = ball(13, [-26, 4, -70], 0xdfe6ff, [-.9, .5, .4], 0x2a2f55), sun = ball(18, [40, 12, -105], 0xffb02a, [-1, -.2, .5], 0x7a2c08);
  // The moon is pale, with craters. Each flat face is a little lighter or darker.
  const mg = new THREE.IcosahedronGeometry(1, 12), p = mg.attributes.position, col = new Float32Array(p.count * 3), v = new THREE.Vector3(), c = new THREE.Color(), pits = [[-.75, .55, .4, .26], [.72, -.45, .5, .24], [.1, .86, .5, .2], [-.5, -.72, .45, .22], [.86, .42, .2, .2], [-.95, -.15, .1, .24], [.35, -.85, .3, .18], [0, .1, -1, .4]].map(([x, y, z, r]) => [new THREE.Vector3(x, y, z).normalize(), r]);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let h = 1; for (const [q, r] of pits) { const d = v.distanceTo(q); if (d < r) h -= .05 * (1 - (d / r) ** 4); else if (d < r * 1.25) h += .014; } p.setXYZ(i, v.x * h, v.y * h, v.z * h); c.set(h < .985 ? 0xb9bcd6 : h > 1.005 ? 0xffffff : 0xeef0ff); col.set([c.r, c.g, c.b], i * 3); }
  mg.setAttribute('color', new THREE.BufferAttribute(col, 3)); mg.computeVertexNormals(); const mm = S(0xffffff, { vertexColors: true, fog: false, emissive: 0xc8d2ff, emissiveIntensity: .3 }); moon.root.add(new THREE.Mesh(mg, mm));
  const sm = new THREE.MeshBasicMaterial({ color: 0xffc233, fog: false }), rm = new THREE.MeshBasicMaterial({ color: 0xff8a1c, fog: false }), rays = new THREE.Group(); sun.root.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1, 5), sm), rays);
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, ray = new THREE.Mesh(new THREE.ConeGeometry(.15, i % 2 ? .34 : .52, 4), rm); ray.position.set(Math.cos(a) * (i % 2 ? 1.3 : 1.38), Math.sin(a) * (i % 2 ? 1.3 : 1.38), 0); ray.rotation.z = a - Math.PI / 2; rays.add(ray); }
  const full = new THREE.Color(0xffc233), low = new THREE.Color(0x9a3a14), hot = new THREE.Color(0xff8a1c), cold = new THREE.Color(0x5a2030);
  const out = { group, moon, sun, dim(m, s) { moon.s.u.k.value = m; sun.s.u.k.value = s; moon.halo.value = .9 * (1 - m); sun.halo.value = .9 * (1 - s); mm.emissiveIntensity = .3 * (1 - m); sm.color.lerpColors(full, low, s); rm.color.lerpColors(hot, cold, s); light.intensity = 3 - m * .9 - s * .9; moon.f.set(m > .12 ? -1 : 1, 1); sun.f.set(m > .3 || s > .05 ? -1 : 1, -1); },
    tick(t, dt) { g.tick(dt); rays.rotation.z += dt * .15; for (const b of [moon, sun]) { b.s.u.t.value = t; b.root.rotation.set(Math.sin(t * .7) * .05, b === moon ? .28 : -.3, Math.sin(t * .9 + (b === sun ? 2 : 0)) * .06); } } };
  out.dim(0, 0); return out;
}

export function stars(n = 1600, r = 300) {
  const v = [], a = new THREE.Vector3(); for (let i = 0; i < n; i++) { a.randomDirection().multiplyScalar(r); v.push(a.x, a.y, a.z); }
  return new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)), new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false }));
}

/** Space with all three worlds. flags: how many worlds already have one. */
export function space(flags) {
  const group = new THREE.Group(), at = [[-34, -4, 0], [34, 5, -8], [0, 14, -64]].map(p => new THREE.Vector3(...p)), balls = at.map((p, i) => { const b = globe(i, i < flags); b.root.position.copy(p); b.root.scale.setScalar(13); group.add(b.root); return b; });
  const sun = new THREE.DirectionalLight(0xfff4e0, 3); sun.position.set(20, 30, 40); group.add(stars(), sun, new THREE.AmbientLight(0x99a4dd, 1.3));
  return { group, at, tick(t, dt) { for (const b of balls) b.tick(t, dt); } };
}

/** A spiral galaxy of radius 1, seen from a distance. */
export function galaxy() {
  const root = new THREE.Group(), n = 9000, v = new Float32Array(n * 3), col = new Float32Array(n * 3), c = new THREE.Color(), tints = [0xff3fa8, 0x4470ff, 0x30d8ff, 0xffa838];
  for (let i = 0; i < n; i++) {
    const r = Math.random() ** .7, spread = (Math.random() - .5) * (1.1 - r * .55), a = (i % 3) * 2.094 + r * 5.2 + spread * spread * Math.sign(spread) * 2.4;
    v.set([Math.cos(a) * r, (Math.random() - .5) * .09 * (1.15 - r), Math.sin(a) * r], i * 3); c.set(r < .2 ? 0xfff0c8 : tints[(i * 7 + (r * 6 | 0)) % 4]).multiplyScalar(.45 + Math.random() * .75); col.set([c.r, c.g, c.b], i * 3);
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(v, 3)).setAttribute('color', new THREE.BufferAttribute(col, 3));
  root.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })));
  root.add(new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.3).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 u;void main(){float r=length(u)*1.15,a=atan(u.y,u.x),arm=.55+.45*cos(a*3.+r*15.6);float h=exp(-r*13.)*1.5,b=exp(-r*3.2)*.42*arm*smoothstep(1.,.7,r);gl_FragColor=vec4(vec3(1.,.88,.7)*h+mix(vec3(.95,.4,.85),vec3(.3,.5,1.),r)*b,1.);\n#include <colorspace_fragment>\n}' })));
  return { root, tick(dt) { root.rotation.y -= dt * .05; } };
}

/** Star streaks that rush past the camera. */
export function warp() {
  const group = new THREE.Group(), n = 260, o = new THREE.Object3D(), c = new THREE.Color(), m = new THREE.InstancedMesh(new THREE.BoxGeometry(.09, .09, 9), new THREE.MeshBasicMaterial({ fog: false }), n), at = Array.from({ length: n }, () => ({ a: Math.random() * 6.283, r: 7 + Math.random() * 26, z: Math.random() * 240 }));
  m.frustumCulled = false; at.forEach((s, i) => m.setColorAt(i, c.set([0xffffff, 0x9fc8ff, 0xffa8e0, 0x9ff6ff][i % 4])));
  const sun = new THREE.DirectionalLight(0xffffff, 2.6); sun.position.set(6, 20, 30); group.add(m, sun, new THREE.AmbientLight(0xa8b0ff, 1.5));
  return { group, tick(t, dt) { at.forEach((s, i) => { s.z = (s.z + dt * 170) % 240; o.position.set(Math.cos(s.a) * s.r, Math.sin(s.a) * s.r, s.z - 200); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; } };
}
