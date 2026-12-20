import * as THREE from "three";

export const ISLANDS = [
  { name: "CORAL HARBOR", x: 0, z: -150, r: 52, hue: 0xff6b8a },
  { name: "MANGO BAY", x: -85, z: -330, r: 46, hue: 0xffb35c },
  { name: "TURTLE CAY", x: 80, z: -510, r: 48, hue: 0x7bf1d3 },
  { name: "LANTERN REEF", x: -60, z: -700, r: 44, hue: 0xffb020 },
  { name: "SQUALL ROCK", x: 55, z: -890, r: 42, hue: 0x9b8cf2 },
  { name: "PALM POST", x: -90, z: -1080, r: 50, hue: 0x92d36e },
  { name: "PEARL SHOAL", x: 75, z: -1270, r: 45, hue: 0xff9ecb },
  { name: "EMBER ISLE", x: -45, z: -1460, r: 47, hue: 0xff9556 },
  { name: "AURORA PIER", x: 0, z: -1660, r: 56, hue: 0x64dfdf },
];

let seed = 20261220;
function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
function pick(list) { return list[Math.floor(rnd() * list.length)]; }
function mat(color, rough = 0.85) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.02 });
}
function glow(color, power = 0.9) {
  return new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: power, roughness: 0.4 });
}

const HOUSE = [0xff8fab, 0xffb020, 0x7bf1d3, 0xfff4dc, 0xffab7a, 0xa8c8ff, 0xc3f584];
const ROOF = [0xe94b45, 0x805038, 0x2a9d8f, 0x6a4c93, 0xf4845f];

function makeHouse(x, z, s) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(7 * s, 5.5 * s, 6 * s), mat(pick(HOUSE)));
  body.position.y = 2.75 * s; body.castShadow = true; g.add(body);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6 * s, 3.4 * s, 4), mat(pick(ROOF)));
  roof.position.y = 7.2 * s; roof.rotation.y = Math.PI / 4; roof.castShadow = true; g.add(roof);
  const win = new THREE.Mesh(new THREE.BoxGeometry(1.5 * s, 1.7 * s, 0.2), glow(0xffe9a3, 1.2));
  win.position.set(-1.4 * s, 3 * s, 3.05 * s); g.add(win);
  const win2 = win.clone(); win2.position.x = 1.4 * s; g.add(win2);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.5 * s, 2.8 * s, 0.2), mat(0x5d2f1a));
  door.position.set(0, 1.4 * s, 3.05 * s); g.add(door);
  g.position.set(x, 3.2, z); g.rotation.y = rnd() * Math.PI * 2;
  return g;
}

function makePalm(x, z, s) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35 * s, 0.55 * s, 7 * s, 7), mat(0x8a5a33));
  trunk.position.y = 3.5 * s; trunk.rotation.z = 0.16; trunk.castShadow = true; g.add(trunk);
  for (let i = 0; i < 6; i++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.7 * s, 5.4 * s, 5), mat(i % 2 ? 0x2fae5f : 0x57c84b));
    const a = (i / 6) * Math.PI * 2;
    leaf.position.set(Math.cos(a) * 1.9 * s + 1.1 * s, 7.6 * s, Math.sin(a) * 1.9 * s);
    leaf.rotation.z = Math.cos(a) * 1.25; leaf.rotation.x = -Math.sin(a) * 1.25;
    leaf.castShadow = true; g.add(leaf);
  }
  g.position.set(x, 3, z);
  return g;
}

function makePine(x, z, s) {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3 * s, 0.45 * s, 2.4 * s, 7), mat(0x6b4423));
  trunk.position.y = 1.2 * s; g.add(trunk);
  [4.6, 3.5, 2.3].forEach((r, i) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r * s * 0.62, 4.4 * s, 9), mat([0x1f7a4d, 0x2a9d5f, 0x3fbf72][i]));
    cone.position.y = (3.6 + i * 2.5) * s; cone.castShadow = true; g.add(cone);
  });
  g.position.set(x, 3, z);
  return g;
}

function makeLighthouse(x, z) {
  const g = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(3.1 - i * 0.28, 3.4 - i * 0.28, 4.4, 14),
      mat(i % 2 ? 0xfff4dc : 0xe94b45, 0.6));
    seg.position.y = 2.2 + i * 4.4; seg.castShadow = true; g.add(seg);
  }
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.9, 18, 14), glow(0xffe9a3, 2.2));
  lamp.position.y = 24.4; g.add(lamp);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(3, 3, 12), mat(0x2b1b4d));
  cap.position.y = 27.4; g.add(cap);
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(7, 46, 20, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffe9a3, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }));
  beam.rotation.z = Math.PI / 2.25; beam.position.set(20, 23, 0); g.add(beam);
  g.position.set(x, 3, z);
  g.userData.beam = beam;
  return g;
}

function makeIsland(def, index) {
  const g = new THREE.Group();
  const sand = new THREE.Mesh(new THREE.CylinderGeometry(def.r, def.r * 1.14, 3.4, 28), mat(0xffe3ae, 1));
  sand.position.y = 1.2; sand.receiveShadow = true; g.add(sand);
  const hill = new THREE.Mesh(new THREE.SphereGeometry(def.r * 0.78, 24, 16), mat(index % 2 ? 0x57b84b : 0x3fae62, 1));
  hill.scale.y = 0.24; hill.position.y = 1.6; hill.receiveShadow = true; hill.castShadow = true; g.add(hill);
  const crown = new THREE.Mesh(new THREE.SphereGeometry(def.r * 0.42, 20, 14), mat(0x7ed957, 1));
  crown.scale.y = 0.3; crown.position.set(def.r * 0.18, 4.4, -def.r * 0.12); crown.castShadow = true; g.add(crown);

  const houses = 7 + Math.floor(rnd() * 5);
  for (let i = 0; i < houses; i++) {
    const a = rnd() * Math.PI * 2, d = def.r * (0.3 + rnd() * 0.48);
    g.add(makeHouse(Math.cos(a) * d, Math.sin(a) * d, 0.85 + rnd() * 0.55));
  }
  for (let i = 0; i < 13; i++) {
    const a = rnd() * Math.PI * 2, d = def.r * (0.42 + rnd() * 0.5);
    g.add(rnd() > 0.45 ? makePalm(Math.cos(a) * d, Math.sin(a) * d, 0.8 + rnd() * 0.6)
                       : makePine(Math.cos(a) * d, Math.sin(a) * d, 0.8 + rnd() * 0.7));
  }
  if (index % 3 === 0) g.add(makeLighthouse(def.r * 0.52, def.r * 0.3));

  const pier = new THREE.Mesh(new THREE.BoxGeometry(7, 1.2, 34), mat(0x9a6a3f));
  pier.position.set(0, 2.4, def.r + 12); pier.castShadow = true; g.add(pier);
  for (let i = 0; i < 5; i++) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 5, 7), mat(0x6b4423));
    post.position.set(i % 2 ? 3 : -3, 0.5, def.r + i * 7); g.add(post);
    const lampBall = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 10), glow(def.hue, 1.6));
    lampBall.position.set(i % 2 ? 3 : -3, 4.4, def.r + i * 7); g.add(lampBall);
  }
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 17, 7), mat(0xfff4dc));
  flagPole.position.set(0, 11, 0); g.add(flagPole);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.4, 0.18), glow(def.hue, 0.55));
  flag.position.set(3.3, 17.4, 0); g.add(flag);
  g.userData.flag = flag;

  g.position.set(def.x, 0, def.z);
  return g;
}

function makeCloud(x, y, z, s, tint) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: tint, emissive: tint, emissiveIntensity: 0.38, roughness: 1 });
  [[0, 0, 0, 9], [-8, -0.8, 1, 6.5], [8, -0.6, -1, 7], [-3, 1.8, -2, 6], [4, 1.6, 2, 5.6]].forEach(p => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(p[3], 14, 10), m);
    puff.position.set(p[0], p[1], p[2]); puff.scale.y = 0.52; g.add(puff);
  });
  g.position.set(x, y, z); g.scale.setScalar(s);
  return g;
}

function makeBalloon(x, y, z, c1, c2) {
  const g = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const seg = new THREE.Mesh(
      new THREE.SphereGeometry(6, 8, 14, (i / 8) * Math.PI * 2, Math.PI / 4),
      mat(i % 2 ? c1 : c2, 0.55));
    seg.scale.y = 1.18; seg.castShadow = true; g.add(seg);
  }
  const basket = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.6, 3.2), mat(0x8a5a33));
  basket.position.y = -9.4; basket.castShadow = true; g.add(basket);
  [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]].forEach(p => {
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 4.6, 4), mat(0x5d2f1a));
    rope.position.set(p[0], -6.4, p[1]); g.add(rope);
  });
  g.position.set(x, y, z);
  g.userData.baseY = y; g.userData.phase = rnd() * 9;
  return g;
}

function makeRing(x, y, z, color) {
  const g = new THREE.Group();
  const torus = new THREE.Mesh(new THREE.TorusGeometry(11, 0.95, 12, 42), new THREE.MeshBasicMaterial({ color }));
  torus.castShadow = true; g.add(torus);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(9.4, 0.28, 8, 42), new THREE.MeshBasicMaterial({ color: 0xfff0b8 }));
  g.add(inner);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 8), glow(i % 2 ? 0xff6b8a : 0x7bf1d3, 1.8));
    bulb.position.set(Math.cos(a) * 11, Math.sin(a) * 11, 0); g.add(bulb);
  }
  g.position.set(x, y, z);
  return g;
}

export function createWorld(scene) {
  const world = { islands: [], rings: [], balloons: [], clouds: [], thermals: [], pods: [], boats: [], beams: [] };

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(2400, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {},
      vertexShader: "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: `varying vec3 vP;
        void main(){
          float h = clamp(normalize(vP).y, -0.12, 1.0);
          vec3 horizon = vec3(1.0, 0.62, 0.42);
          vec3 mid = vec3(0.98, 0.45, 0.62);
          vec3 top = vec3(0.24, 0.20, 0.55);
          vec3 c = mix(horizon, mid, smoothstep(0.0, 0.28, h));
          c = mix(c, top, smoothstep(0.24, 0.85, h));
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
  scene.add(sky);

  const sun = new THREE.Mesh(new THREE.SphereGeometry(95, 24, 18),
    new THREE.MeshBasicMaterial({ color: 0xffb35c, fog: false }));
  sun.position.set(-520, 210, -1900); scene.add(sun);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(150, 24, 18),
    new THREE.MeshBasicMaterial({ color: 0xff9e6b, transparent: true, opacity: 0.32, fog: false }));
  halo.position.copy(sun.position); scene.add(halo);

  const sea = new THREE.Mesh(new THREE.PlaneGeometry(2600, 3200, 1, 1),
    new THREE.MeshStandardMaterial({ color: 0x1293a8, roughness: 0.58, metalness: 0.02 }));
  sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0, -850); sea.receiveShadow = true; scene.add(sea);

  for (let i = 0; i < 130; i++) {
    const patch = new THREE.Mesh(new THREE.CircleGeometry(9 + rnd() * 26, 18),
      new THREE.MeshBasicMaterial({ color: pick([0x1fb6c9, 0x0e7d99, 0x35c4b5, 0xffb37a]), transparent: true, opacity: 0.2 }));
    patch.rotation.x = -Math.PI / 2;
    patch.position.set((rnd() - 0.5) * 900, 0.25, 160 - rnd() * 2100);
    scene.add(patch);
  }
  for (let i = 0; i < 90; i++) {
    const sparkle = new THREE.Mesh(new THREE.BoxGeometry(3 + rnd() * 7, 0.18, 0.5),
      new THREE.MeshBasicMaterial({ color: 0xffe9a3, transparent: true, opacity: 0.55 }));
    sparkle.position.set(-260 + rnd() * 420, 0.45, 120 - rnd() * 2000);
    sparkle.rotation.y = rnd() * 0.7;
    scene.add(sparkle);
  }

  ISLANDS.forEach((def, i) => {
    const island = makeIsland(def, i);
    scene.add(island); world.islands.push(island);
    island.traverse(o => { if (o.userData && o.userData.beam) world.beams.push(o); });
  });

  const runway = new THREE.Group();
  const strip = new THREE.Mesh(new THREE.BoxGeometry(17, 1.4, 150), mat(0x4a4360, 0.9));
  strip.position.y = 2.2; strip.receiveShadow = true; runway.add(strip);
  for (let i = 0; i < 9; i++) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.25, 8), glow(0xfff4dc, 0.5));
    dash.position.set(0, 3.05, -64 + i * 16); runway.add(dash);
  }
  for (let i = 0; i < 10; i++) {
    [-9.5, 9.5].forEach(x => {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.8, 10, 8), glow(0xffb020, 1.8));
      lamp.position.set(x, 3.8, -68 + i * 15); runway.add(lamp);
    });
  }
  runway.position.set(0, 0, 92);
  scene.add(runway); world.runway = runway;

  for (let i = 0; i < 18; i++) {
    const t = i / 17;
    const x = Math.sin(t * 9.4) * 62;
    const ring = makeRing(x, 34 + Math.sin(t * 12) * 13, -70 - i * 92, i % 3 === 2 ? 0x7bf1d3 : 0xffb020);
    scene.add(ring); world.rings.push(ring);
  }

  for (let i = 0; i < 26; i++) {
    const cloud = makeCloud((rnd() > 0.5 ? 1 : -1) * (150 + rnd() * 300), 92 + rnd() * 85, 140 - rnd() * 2150,
      0.9 + rnd() * 1.5, pick([0xfff1e0, 0xffd9e8, 0xffffff, 0xf3e8ff]));
    scene.add(cloud); world.clouds.push(cloud);
  }
  for (let i = 0; i < 7; i++) {
    const storm = makeCloud(-70 + rnd() * 150, 96 + rnd() * 30, -820 - rnd() * 190, 1.7 + rnd(), 0x7a6aa8);
    scene.add(storm); world.clouds.push(storm);
  }

  const balloonColors = [[0xe94b45, 0xfff4dc], [0x2a9d8f, 0xffb020], [0xff6b8a, 0xa8c8ff], [0xffb35c, 0x6a4c93]];
  for (let i = 0; i < 9; i++) {
    const c = balloonColors[i % 4];
    const b = makeBalloon((rnd() > 0.5 ? 1 : -1) * (95 + rnd() * 130), 62 + rnd() * 55, -180 - i * 185, c[0], c[1]);
    scene.add(b); world.balloons.push(b);
  }

  for (let i = 0; i < 7; i++) {
    const thermal = new THREE.Mesh(
      new THREE.CylinderGeometry(13, 17, 110, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x7bf1d3, transparent: true, opacity: 0.05, depthWrite: false, side: THREE.DoubleSide }));
    thermal.position.set(Math.sin(i * 2.4) * 95, 55, -260 - i * 220);
    scene.add(thermal); world.thermals.push(thermal);
    for (let j = 0; j < 4; j++) {
      const spiral = new THREE.Mesh(new THREE.TorusGeometry(11 - j * 1.6, 0.32, 6, 30),
        new THREE.MeshBasicMaterial({ color: 0xb8fff1, transparent: true, opacity: 0.28 }));
      spiral.rotation.x = Math.PI / 2;
      spiral.position.set(thermal.position.x, 14 + j * 24, thermal.position.z);
      scene.add(spiral); world.thermals.push(spiral);
    }
  }

  for (let i = 0; i < 8; i++) {
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(5, 2.4, 13), mat(pick(HOUSE)));
    hull.position.y = 1.4; hull.castShadow = true; boat.add(hull);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 13, 6), mat(0x8a5a33));
    mast.position.y = 8; boat.add(mast);
    const sail = new THREE.Mesh(new THREE.ConeGeometry(4.4, 10, 3), mat(0xfff4dc, 0.7));
    sail.scale.z = 0.16; sail.position.set(0, 8.4, 0.6); boat.add(sail);
    boat.position.set((rnd() - 0.5) * 420, 0.4, -120 - i * 210);
    boat.rotation.y = rnd() * Math.PI;
    boat.userData.phase = rnd() * 9;
    scene.add(boat); world.boats.push(boat);
  }

  const aurora = new THREE.Group();
  [0x64dfdf, 0x7bf1d3, 0xc77dff].forEach((color, i) => {
    const band = new THREE.Mesh(new THREE.PlaneGeometry(900, 90 + i * 34, 40, 1),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.2 - i * 0.045, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    const pos = band.geometry.attributes.position;
    for (let v = 0; v < pos.count; v++) pos.setY(v, pos.getY(v) + Math.sin(pos.getX(v) * 0.012 + i * 2) * 34);
    band.position.set(0, 330 + i * 55, -2250 - i * 90);
    aurora.add(band);
  });
  scene.add(aurora); world.aurora = aurora;

  const stars = new THREE.Points(
    new THREE.BufferGeometry(),
    new THREE.PointsMaterial({ color: 0xffffff, size: 2.4, sizeAttenuation: false, transparent: true, opacity: 0.85, fog: false }));
  const starPos = [];
  for (let i = 0; i < 420; i++) starPos.push((rnd() - 0.5) * 2600, 260 + rnd() * 700, -400 - rnd() * 1900);
  stars.geometry.setAttribute("position", new THREE.Float32BufferAttribute(starPos, 3));
  scene.add(stars);

  return world;
}

export function animateWorld(world, t, dt) {
  world.rings.forEach((ring, i) => {
    ring.rotation.z = Math.sin(t * 0.7 + i) * 0.06;
    const s = 1 + Math.sin(t * 2.2 + i * 1.7) * 0.025;
    ring.scale.setScalar(s);
  });
  world.balloons.forEach(b => {
    b.position.y = b.userData.baseY + Math.sin(t * 0.45 + b.userData.phase) * 3.2;
    b.rotation.y = Math.sin(t * 0.2 + b.userData.phase) * 0.25;
  });
  world.clouds.forEach((c, i) => { c.position.x += Math.sin(t * 0.05 + i) * dt * 1.6; });
  world.boats.forEach(b => {
    b.position.y = 0.4 + Math.sin(t * 1.1 + b.userData.phase) * 0.45;
    b.rotation.z = Math.sin(t * 0.9 + b.userData.phase) * 0.05;
  });
  world.islands.forEach((island, i) => {
    if (island.userData.flag) island.userData.flag.rotation.y = Math.sin(t * 2.4 + i * 2) * 0.28;
  });
  world.beams.forEach((beam, i) => { beam.rotation.y = t * 0.55 + i * 2.1; });
  world.thermals.forEach((th, i) => { th.rotation.y += dt * (0.35 + (i % 4) * 0.14); });
}
