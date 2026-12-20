import * as THREE from "three";

function mat(color, rough = 0.55) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.05 });
}
function glow(color, power = 1) {
  return new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: power, roughness: 0.4 });
}
function box(w, h, d, color, x = 0, y = 0, z = 0, rough) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, rough));
  m.position.set(x, y, z); m.castShadow = true;
  return m;
}
function cyl(r1, r2, len, color, x = 0, y = 0, z = 0, seg = 12) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, len, seg), mat(color));
  m.position.set(x, y, z); m.castShadow = true;
  return m;
}

export function createPlane() {
  const plane = new THREE.Group();
  const RED = 0xe94b45, CREAM = 0xfff4dc, TEAL = 0x2a9d8f, GOLD = 0xffd166, BROWN = 0x805038;

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(1.55, 6.4, 8, 18), mat(RED, 0.38));
  body.rotation.x = Math.PI / 2; body.castShadow = true; plane.add(body);
  const belly = new THREE.Mesh(new THREE.CapsuleGeometry(1.34, 5.6, 8, 16), mat(CREAM, 0.45));
  belly.rotation.x = Math.PI / 2; belly.position.y = -0.62; belly.scale.set(0.92, 1, 0.8); plane.add(belly);
  const stripe = new THREE.Mesh(new THREE.TorusGeometry(1.58, 0.3, 10, 28), mat(GOLD, 0.35));
  stripe.position.z = 1.4; plane.add(stripe);
  const stripe2 = stripe.clone(); stripe2.position.z = -2.6; stripe2.scale.setScalar(0.94); plane.add(stripe2);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.28, 18, 14), mat(TEAL, 0.35));
  nose.position.z = -4.55; nose.scale.z = 0.8; nose.castShadow = true; plane.add(nose);

  const prop = new THREE.Group();
  [0, Math.PI / 2].forEach(a => {
    const blade = box(0.42, 5.6, 0.16, BROWN, 0, 0, 0, 0.5);
    blade.rotation.z = a; prop.add(blade);
    const tip = box(0.46, 0.9, 0.18, GOLD, Math.sin(a) * -2.45, Math.cos(a) * 2.45, 0);
    tip.rotation.z = a; prop.add(tip);
    const tip2 = box(0.46, 0.9, 0.18, GOLD, Math.sin(a) * 2.45, Math.cos(a) * -2.45, 0);
    tip2.rotation.z = a; prop.add(tip2);
  });
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.5, 14), mat(GOLD, 0.3));
  spinner.rotation.x = -Math.PI / 2; prop.add(spinner);
  const blur = new THREE.Mesh(new THREE.CircleGeometry(2.95, 32),
    new THREE.MeshBasicMaterial({ color: 0xfff4dc, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
  blur.position.z = 0.12; prop.add(blur);
  prop.position.z = -5.75;
  plane.add(prop);
  plane.userData.prop = prop;
  plane.userData.navLamps = [];

  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(1.32, 20, 16),
    new THREE.MeshStandardMaterial({ color: 0x9be7ff, roughness: 0.12, metalness: 0.15, transparent: true, opacity: 0.72 }));
  cockpit.position.set(0, 1.32, -0.7); cockpit.scale.set(0.92, 0.82, 1.45); plane.add(cockpit);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.16, 8, 24), mat(BROWN, 0.6));
  rim.rotation.x = Math.PI / 2; rim.position.set(0, 1.05, -0.7); rim.scale.set(0.92, 1.45, 1); plane.add(rim);

  const pilot = new THREE.Group();
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.78, 18, 14), mat(0xfff7e8, 0.65));
  head.castShadow = true; pilot.add(head);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.84, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), mat(BROWN, 0.6));
  helmet.position.y = 0.1; pilot.add(helmet);
  const comb = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), mat(RED, 0.55));
  comb.position.set(0, 0.82, 0.1); comb.scale.set(0.55, 1, 1.5); pilot.add(comb);
  [-0.34, 0.34].forEach(x => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), mat(0x20142e, 0.3));
    eye.position.set(x, 0.12, -0.7); pilot.add(eye);
    const goggle = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.07, 8, 18), mat(GOLD, 0.3));
    goggle.position.set(x, 0.14, -0.74); pilot.add(goggle);
  });
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.85, 12), mat(0xff9556, 0.5));
  beak.rotation.x = -Math.PI / 2; beak.position.set(0, -0.18, -0.92); pilot.add(beak);
  const scarf = new THREE.Group();
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.2, 8, 18), mat(RED, 0.7));
  scarfRing.rotation.x = Math.PI / 2.3; scarf.add(scarfRing);
  const tail = box(0.55, 0.14, 2.5, RED, 0.3, -0.15, 1.45, 0.75);
  scarf.add(tail);
  scarf.position.y = -0.72; pilot.add(scarf);
  pilot.position.set(0, 2.05, 0.95); pilot.scale.setScalar(1.22);
  plane.add(pilot);
  plane.userData.scarf = scarf;
  plane.userData.pilot = pilot;

  function wing(y, span, chord, z) {
    const g = new THREE.Group();
    const main = box(span, 0.3, chord, RED, 0, 0, 0, 0.42); g.add(main);
    const creamBand = box(span * 0.96, 0.34, chord * 0.34, CREAM, 0, 0.02, chord * 0.28, 0.45); g.add(creamBand);
    [-1, 1].forEach(side => {
      const tipCap = new THREE.Mesh(new THREE.SphereGeometry(chord * 0.52, 14, 10), mat(TEAL, 0.4));
      tipCap.position.set(side * span / 2, 0, 0); tipCap.scale.set(0.55, 0.32, 1); tipCap.castShadow = true; g.add(tipCap);
      const roundel = new THREE.Mesh(new THREE.CircleGeometry(0.95, 22), glow(GOLD, 0.35));
      roundel.rotation.x = -Math.PI / 2; roundel.position.set(side * span * 0.36, 0.19, 0); g.add(roundel);
      const dot = new THREE.Mesh(new THREE.CircleGeometry(0.45, 18), mat(RED, 0.4));
      dot.rotation.x = -Math.PI / 2; dot.position.set(side * span * 0.36, 0.21, 0); g.add(dot);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), glow(side < 0 ? 0xff3355 : 0x33ff99, 2));
      lamp.position.set(side * (span / 2 + 0.15), 0, -chord * 0.3); g.add(lamp);
      plane.userData.navLamps.push(lamp);
    });
    g.position.set(0, y, z);
    return g;
  }
  plane.add(wing(2.55, 15.5, 2.9, -1.15));
  plane.add(wing(-0.85, 13.6, 2.6, -1.0));

  [-4.9, -2.6, 2.6, 4.9].forEach(x => {
    [-2.05, -0.25].forEach(z => {
      const strut = cyl(0.09, 0.09, 3.5, BROWN, x, 0.85, z, 6);
      strut.rotation.z = x > 0 ? 0.1 : -0.1;
      plane.add(strut);
    });
  });
  [-1.1, 1.1].forEach(x => {
    const cabane = cyl(0.1, 0.1, 2.2, BROWN, x, 1.75, -1.15, 6);
    cabane.rotation.z = x > 0 ? 0.45 : -0.45;
    plane.add(cabane);
  });

  const tailWing = box(6.4, 0.26, 2, TEAL, 0, 0.55, 4.55, 0.45); plane.add(tailWing);
  [-2.4, 2.4].forEach(x => {
    const band = box(1.1, 0.3, 2.02, CREAM, x, 0.56, 4.55); plane.add(band);
  });
  const fin = box(0.26, 3.1, 2.3, RED, 0, 1.85, 4.6, 0.42); plane.add(fin);
  const finStripe = box(0.3, 0.8, 2.32, GOLD, 0, 2.7, 4.6); plane.add(finStripe);
  const rudder = box(0.2, 2.5, 1.1, CREAM, 0, 1.55, 5.75); plane.add(rudder);

  [-2.5, 2.5].forEach(x => {
    const pontoon = new THREE.Mesh(new THREE.CapsuleGeometry(0.72, 5.4, 8, 14), mat(TEAL, 0.4));
    pontoon.rotation.x = Math.PI / 2; pontoon.position.set(x, -3.05, -0.7);
    pontoon.castShadow = true; plane.add(pontoon);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.66, 12, 10), mat(GOLD, 0.35));
    cap.position.set(x, -3.05, -4.05); plane.add(cap);
    [-2.2, 0.9].forEach(z => {
      const leg = cyl(0.11, 0.11, 2.5, BROWN, x * 0.82, -1.95, z, 6);
      leg.rotation.z = x > 0 ? -0.35 : 0.35;
      plane.add(leg);
    });
  });

  const sack = new THREE.Mesh(new THREE.SphereGeometry(1.05, 14, 12), mat(0xc98a4b, 0.85));
  sack.position.set(0, 1.25, 3.05); sack.scale.set(1.15, 1.05, 1.3); sack.scale.set(1, 0.9, 1.15); sack.castShadow = true; plane.add(sack);
  const letter = box(1.9, 1.25, 0.14, CREAM, 0, 1.55, 4.32, 0.6);
  letter.rotation.x = -0.25; plane.add(letter);
  const stamp = box(0.5, 0.45, 0.16, RED, 0.55, 1.85, 4.36); stamp.rotation.x = -0.25; plane.add(stamp);

  const tailCone = new THREE.Mesh(new THREE.ConeGeometry(1.05, 2.6, 16), mat(CREAM, 0.45));
  tailCone.rotation.x = Math.PI / 2; tailCone.position.set(0, 0.25, 5.1); plane.add(tailCone);
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), glow(0xffd166, 2.4));
  lantern.position.set(0, -1.55, -3.4); plane.add(lantern);
  const beamLight = new THREE.PointLight(0xffc98a, 26, 46, 1.6);
  beamLight.position.set(0, -1, -5); plane.add(beamLight);

  const exhaustL = cyl(0.2, 0.26, 1.4, 0x4a4360, -1.55, -0.7, -3.6, 8);
  exhaustL.rotation.x = Math.PI / 2.3; plane.add(exhaustL);
  const exhaustR = exhaustL.clone(); exhaustR.position.x = 1.55; plane.add(exhaustR);

  plane.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return plane;
}

export function animatePlane(plane, t, speedNorm, bank) {
  plane.userData.prop.rotation.z -= 0.55 + speedNorm * 1.5;
  plane.userData.scarf.rotation.y = Math.sin(t * 7) * 0.22;
  plane.userData.scarf.rotation.x = Math.sin(t * 9.3) * 0.14 - speedNorm * 0.12;
  plane.userData.pilot.rotation.z = -bank * 0.35;
  plane.userData.pilot.position.y = 2.05 + Math.sin(t * 5.2) * 0.045;
  const blink = (Math.sin(t * 6.5) > 0.25) ? 3.2 : 0.25;
  plane.userData.navLamps.forEach((lamp, i) => {
    lamp.material.emissiveIntensity = i % 2 ? blink : 3.4 - blink;
  });
}
