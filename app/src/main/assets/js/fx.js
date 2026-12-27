import * as THREE from 'three';

/** A fixed pool of soft round particles drawn in one call. */
export class Particles {
  constructor(max, additive) {
    this.max = max; this.next = 0; this.vel = new Float32Array(max * 3); this.life = new Float32Array(max); this.ttl = new Float32Array(max).fill(1); this.grav = new Float32Array(max); this.size0 = new Float32Array(max);
    const g = new THREE.BufferGeometry(), attr = (n, k) => { const a = new THREE.BufferAttribute(new Float32Array(max * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.pos = attr('position', 3); this.col = attr('color', 3); this.sz = attr('size', 2);
    this.scale = { value: 600 };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { s: this.scale },
      vertexShader: 'attribute vec3 color;attribute vec2 size;uniform float s;varying vec3 c;varying float a;void main(){c=color;a=size.y;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(size.x*s/max(-p.z,.1),160.);}',
      fragmentShader: 'varying vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;float k=smoothstep(1.,.25,d)*a;if(k<.01)discard;gl_FragColor=vec4(c,k);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    this.points = new THREE.Points(g, m); this.points.frustumCulled = false; this.points.renderOrder = 3; this.c = new THREE.Color();
  }
  emit(x, y, z, vx, vy, vz, color, size, ttl, grav = 0, power = 1) {
    const i = this.next; this.next = (i + 1) % this.max; this.pos.setXYZ(i, x, y, z); this.vel.set([vx, vy, vz], i * 3);
    this.c.set(color); this.col.setXYZ(i, this.c.r * power, this.c.g * power, this.c.b * power); this.size0[i] = size; this.life[i] = this.ttl[i] = ttl; this.grav[i] = grav;
  }
  burst(n, p, speed, colors, size, ttl, grav = 0, power = 1, up = .4) {
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, b = Math.random() * 2 - 1 + up, r = speed * (.35 + Math.random() * .65); this.emit(p.x, p.y, p.z, Math.cos(a) * r, b * r, Math.sin(a) * r, colors[i % colors.length], size * (.6 + Math.random() * .8), ttl * (.6 + Math.random() * .6), grav, power); }
  }
  update(dt) {
    const p = this.pos.array;
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) { this.sz.setXY(i, 0, 0); continue; }
      this.life[i] -= dt; const j = i * 3; this.vel[j + 1] -= this.grav[i] * dt; p[j] += this.vel[j] * dt; p[j + 1] += this.vel[j + 1] * dt; p[j + 2] += this.vel[j + 2] * dt;
      const k = Math.max(0, this.life[i] / this.ttl[i]); this.sz.setXY(i, this.size0[i] * (.55 + .45 * k), Math.min(1, k * 2.2));
    }
    this.pos.needsUpdate = this.col.needsUpdate = this.sz.needsUpdate = true;
  }
}

/** Red shapes on the ground that show where an attack will land. */
export class Markers {
  constructor(scene) {
    this.items = []; const mk = g => Array.from({ length: 8 }, () => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xff3048, transparent: true, opacity: .4, depthTest: false, depthWrite: false, fog: false })); m.visible = false; m.renderOrder = 2; scene.add(m); return m; });
    this.circle = mk(new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2)); this.lane = mk(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, .5)); this.cone = mk(new THREE.CircleGeometry(1, 20, -.36, .72).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2));
  }
  show(kind, x, y, z, sx, sz, yaw, ttl) { const m = this[kind].find(q => !q.visible); if (!m) return; m.visible = true; m.position.set(x, y + .12, z); m.scale.set(sx, 1, sz); m.rotation.y = yaw; this.items.push({ m, ttl, all: ttl }); }
  update(dt) { this.items = this.items.filter(i => { i.ttl -= dt; i.m.material.opacity = .16 + .34 * (1 - i.ttl / i.all); if (i.ttl <= 0) i.m.visible = false; return i.ttl > 0; }); }
  clear() { this.items.forEach(i => { i.m.visible = false; }); this.items = []; }
}

/** Leafy vines that whip out from the neck to a target and back. */
export class Vines {
  constructor(scene) {
    this.n = 26; this.live = []; this.o = new THREE.Object3D();
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(.2, .2, .62), new THREE.MeshStandardMaterial({ color: 0x3f9a35, emissive: 0x2a7a1a, emissiveIntensity: .5, roughness: .6 }), this.n * 6);
    this.leaf = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.26).scale(1.3, .3, .7), new THREE.MeshStandardMaterial({ color: 0x9be04e, emissive: 0x4a9a1a, emissiveIntensity: .5 }), this.n * 6);
    for (const m of [this.mesh, this.leaf]) { m.count = 0; m.frustumCulled = false; m.castShadow = true; scene.add(m); }
  }
  whip(from, to, side) { this.live.push({ from, to, side, t: 0 }); }
  update(dt) {
    let k = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), mid = new THREE.Vector3();
    this.live = this.live.filter(v => (v.t += dt) < .6).slice(-6);
    for (const v of this.live) {
      const f = v.from(), t = v.to(), reach = Math.sin(Math.min(1, v.t / .6) * Math.PI) ** .6;
      mid.lerpVectors(f, t, .5); mid.y += 2; mid.x += (t.z - f.z) * .22 * v.side; mid.z -= (t.x - f.x) * .22 * v.side;
      const at = (s, out) => out.set(0, 0, 0).addScaledVector(f, (1 - s) ** 2).addScaledVector(mid, 2 * s * (1 - s)).addScaledVector(t, s * s);
      for (let i = 0; i < this.n; i++) {
        const s = i / this.n * reach; at(s, a); at(Math.min(1, s + .04), b); this.o.position.copy(a); this.o.lookAt(b); this.o.scale.set(1.3 - i / this.n * .8, 1.3 - i / this.n * .8, a.distanceTo(f) > .1 ? 1.1 : .4); this.o.updateMatrix(); this.mesh.setMatrixAt(k, this.o.matrix);
        this.o.rotateY(i % 2 ? 1 : -1); this.o.scale.setScalar(i % 3 ? 0 : 1); this.o.updateMatrix(); this.leaf.setMatrixAt(k, this.o.matrix); k++;
      }
    }
    this.mesh.count = this.leaf.count = k; this.mesh.instanceMatrix.needsUpdate = this.leaf.instanceMatrix.needsUpdate = true;
  }
}

/** Planet seen from space, with a glowing crack that widens. */
export function planet() {
  const g = new THREE.Group(), u = { t: { value: 0 }, crack: { value: 0 } };
  g.add(new THREE.Mesh(new THREE.SphereGeometry(20, 64, 48), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 p,n;void main(){p=position/20.;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float t,crack;varying vec3 p,n;float h(vec3 p){uvec3 q=uvec3(ivec3(p))*uvec3(1597334673u,3812015801u,2798796415u);uint n=(q.x^q.y^q.z)*1597334673u;return float(n>>8)/16777215.;}
    float N(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
    float F(vec3 q){return N(q)*.5+N(q*2.1)*.28+N(q*4.3)*.15+N(q*9.)*.07;}
    void main(){vec3 q=p*2.2+20.;float l=smoothstep(.5,.53,F(q));vec3 c=mix(mix(vec3(.01,.07,.22),vec3(.02,.2,.4),F(q*2.)),mix(vec3(.06,.24,.06),vec3(.42,.34,.16),F(q*3.)),l);c=mix(c,vec3(.85,.9,.95),smoothstep(.8,.9,abs(p.y)+F(q*3.)*.1));
    c=mix(c,vec3(.9),smoothstep(.52,.7,F(q*1.6+vec3(t*.05,0.,0.)))*.45);float d=max(dot(n,normalize(vec3(.6,.4,.8))),0.);c*=.03+d*.8;
    float e=abs(p.x+.16*(F(vec3(p.y*7.+30.,p.z*2.,1.))-.5)*2.+.05*sin(p.y*23.));float w=crack*.13;c=mix(c,mix(vec3(.04,.005,0.),vec3(1.9,.5,.04),pow(clamp(e/max(w,.001),0.,1.),1.6)),1.-smoothstep(w*.75,w+.004,e));c+=vec3(.8,.16,.02)*crack*exp(-max(e-w,0.)*16.)*.6*step(w,e);
    c+=vec3(.2,.5,1.)*pow(1.-abs(dot(n,normalize(cameraPosition))),3.)*.6;gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })));
  const v = []; for (let i = 0; i < 1600; i++) { const a = new THREE.Vector3().randomDirection().multiplyScalar(300); v.push(a.x, a.y, a.z); }
  g.add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)), new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false })));
  const sun = new THREE.DirectionalLight(0xffffff, 3); sun.position.set(30, 20, 40); g.add(sun, new THREE.AmbientLight(0x8899cc, 1.1));
  return { group: g, u };
}

/** Rock tunnel used when a hero goes through the ground. */
export function tunnel() {
  const g = new THREE.Group(), geo = new THREE.CylinderGeometry(5, 5, 120, 14, 50, true), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = Math.round(Math.atan2(p.getZ(i), p.getX(i)) * 100), y = p.getY(i), k = 1 + Math.sin(a * 12.9 + y * 7.7) * .2; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  const rock = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x6b4630, side: THREE.BackSide, flatShading: true, roughness: 1 })); g.add(rock);
  const core = new THREE.PointLight(0xff7a2a, 420, 70); core.position.y = -24; const lamp = new THREE.PointLight(0xffe0b0, 42, 26); lamp.position.set(1, 5, 5); g.add(core, lamp, new THREE.AmbientLight(0xffffff, .35));
  return { group: g, rock };
}
