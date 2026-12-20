import * as THREE from "three";
import { createWorld, animateWorld, ISLANDS } from "./world.js";
import { createPlane, animatePlane } from "./plane.js";

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

const UPGRADES = [
  { id: "engine", icon: "🚀", name: "Sunset Engine", desc: "+12% top speed per level", cost: 120 },
  { id: "tank", icon: "⛽", name: "Coral Tank", desc: "+25 fuel per level", cost: 100 },
  { id: "hull", icon: "🛡", name: "Teak Hull", desc: "+25 hull per level", cost: 100 },
  { id: "wings", icon: "🪽", name: "Albatross Wings", desc: "sharper bank + glide", cost: 110 },
  { id: "magnet", icon: "🧲", name: "Mail Magnet", desc: "wider ring + drop zone", cost: 90 },
  { id: "boost", icon: "🔥", name: "Ember Boost", desc: "stronger, cheaper boost", cost: 110 },
];

const save = JSON.parse(localStorage.getItem("coral-post-save") || "{}");
save.stamps = save.stamps || 0;
save.best = save.best || 0;
save.up = save.up || {};
function persist() { localStorage.setItem("coral-post-save", JSON.stringify(save)); }
function upLevel(id) { return save.up[id] || 0; }

let renderer, scene, camera, clock, world, plane, sunLight;
let state = "menu";
let cockpitView = false;
let soundOn = true;
let audioCtx = null;

const flight = {};
function resetFlight() {
  Object.assign(flight, {
    pos: new THREE.Vector3(0, 38, 60),
    heading: 0, pitch: 0, bank: 0, speed: 34,
    fuel: 100 + upLevel("tank") * 25,
    hull: 100 + upLevel("hull") * 25,
    mail: 54, delivered: 0, islandIdx: 0,
    rings: 0, score: 0, chain: 0, chainTimer: 0,
    time: 0, drops: [], ringHit: new Set(), landed: false,
    toastTimer: 0, shake: 0, stall: false,
  });
  flight.fuelMax = flight.fuel;
  flight.hullMax = flight.hull;
}
resetFlight();

const keys = {};
addEventListener("keydown", e => {
  keys[e.key.toLowerCase()] = true;
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(e.key.toLowerCase())) e.preventDefault();
  if (e.key.toLowerCase() === "c" && state === "flying") toggleCockpit();
  if ((e.key.toLowerCase() === "p" || e.key === "Escape") && (state === "flying" || state === "paused")) togglePause();
  if (e.key.toLowerCase() === "e" && state === "flying") dropMail();
});
addEventListener("keyup", e => { keys[e.key.toLowerCase()] = false; });
document.querySelectorAll("#touch button").forEach(btn => {
  const k = btn.dataset.k;
  btn.addEventListener("pointerdown", e => { e.preventDefault(); keys["touch_" + k] = true; if (k === "drop") dropMail(); });
  btn.addEventListener("pointerup", () => { keys["touch_" + k] = false; });
  btn.addEventListener("pointerleave", () => { keys["touch_" + k] = false; });
});

function init() {
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  $("app").appendChild(renderer.domElement);

  scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xf28ba8, 420, 2400);
  camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 4200);
  camera.position.set(26, 46, 96);

  scene.add(new THREE.HemisphereLight(0xffe3c2, 0x2a6b8a, 1.05));
  sunLight = new THREE.DirectionalLight(0xffc98a, 2.6);
  sunLight.position.set(-180, 240, -260);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.left = -160; sunLight.shadow.camera.right = 160;
  sunLight.shadow.camera.top = 160; sunLight.shadow.camera.bottom = -160;
  sunLight.shadow.camera.far = 900;
  sunLight.shadow.bias = -0.0004;
  scene.add(sunLight);
  scene.add(sunLight.target);
  const fill = new THREE.DirectionalLight(0x9be7ff, 0.55);
  fill.position.set(160, 90, 220); scene.add(fill);

  const envCanvas = document.createElement("canvas");
  envCanvas.width = 64; envCanvas.height = 32;
  const ectx = envCanvas.getContext("2d");
  const grad = ectx.createLinearGradient(0, 0, 0, 32);
  grad.addColorStop(0, "#6a5acd"); grad.addColorStop(0.45, "#ff8fab");
  grad.addColorStop(0.62, "#ffb35c"); grad.addColorStop(1, "#1293a8");
  ectx.fillStyle = grad; ectx.fillRect(0, 0, 64, 32);
  const envTex = new THREE.CanvasTexture(envCanvas);
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  envTex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(envTex).texture;
  scene.environmentIntensity = 0.55;

  world = createWorld(scene);
  plane = createPlane();
  plane.scale.setScalar(1.22);
  scene.add(plane);

  clock = new THREE.Clock();
  addEventListener("resize", () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
  });
  bindUI();
  renderGarage();
  updateBest();
  poseMenu();
  animate();
}

function bindUI() {
  $("playBtn").onclick = startRun;
  $("againBtn").onclick = startRun;
  $("garageBtn").onclick = () => { $("menu").classList.add("hidden"); $("garage").classList.remove("hidden"); renderGarage(); };
  $("garageBack").onclick = () => { $("garage").classList.add("hidden"); $("menu").classList.remove("hidden"); };
  $("resumeBtn").onclick = togglePause;
  $("restartBtn").onclick = startRun;
  $("menuBtn").onclick = toMenu;
  $("resMenuBtn").onclick = toMenu;
  $("quality").onchange = e => setQuality(e.target.value);
  $("soundBtn").onclick = () => {
    soundOn = !soundOn;
    $("soundBtn").textContent = soundOn ? "🔊 SOUND" : "🔇 MUTED";
  };
  if ("ontouchstart" in window) $("touch").classList.remove("hidden");
}

function setQuality(q) {
  if (q === "low") { renderer.setPixelRatio(1); renderer.shadowMap.enabled = false; }
  if (q === "med") { renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.shadowMap.enabled = true; }
  if (q === "ultra") { renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.toneMappingExposure = 1.28; }
  if (q !== "ultra") renderer.toneMappingExposure = 1.12;
  scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
}

function updateBest() {
  $("best").textContent = (save.best || save.stamps)
    ? `★ Best run ${save.best} · Stamps banked ${save.stamps}` : "";
}
function damageFlash(strength = 0.85) {
  const el = $("damageFlash");
  el.style.transition = "none"; el.style.opacity = strength;
  requestAnimationFrame(() => { el.style.transition = "opacity .55s"; el.style.opacity = 0; });
}

function renderGarage() {
  $("stamps").textContent = save.stamps;
  $("upgrades").innerHTML = UPGRADES.map(u => {
    const lvl = upLevel(u.id);
    const cost = u.cost * (lvl + 1);
    const maxed = lvl >= 5;
    return `<div class="up"><b>${u.icon} ${u.name}</b> <span class="lvl">Lv ${lvl}/5</span>
      <small>${u.desc}</small>
      <button data-up="${u.id}" ${maxed || save.stamps < cost ? "disabled" : ""}>${maxed ? "MAXED" : `BUY · ${cost} ★`}</button></div>`;
  }).join("");
  document.querySelectorAll("[data-up]").forEach(btn => {
    btn.onclick = () => {
      const u = UPGRADES.find(x => x.id === btn.dataset.up);
      const cost = u.cost * (upLevel(u.id) + 1);
      if (save.stamps < cost || upLevel(u.id) >= 5) return;
      save.stamps -= cost;
      save.up[u.id] = upLevel(u.id) + 1;
      persist(); renderGarage(); updateBest(); beep(880, 0.12);
    };
  });
}

function beep(freq, dur = 0.15, type = "sine", gain = 0.06) {
  if (!soundOn) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
    osc.type = type; osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + dur);
  } catch (e) { /* audio optional */ }
}
function chime(notes) { notes.forEach((n, i) => setTimeout(() => beep(n, 0.22, "triangle", 0.07), i * 95)); }

function toast(text, sub = "") {
  $("toast").textContent = text;
  $("toast").style.opacity = 1;
  $("chain").textContent = sub;
  flight.toastTimer = 2.2;
}

function startRun() {
  resetFlight();
  flight.drops.forEach(d => scene.remove(d.mesh));
  flight.drops = [];
  state = "flying";
  cockpitView = false;
  $("cockpit").classList.add("hidden");
  ["menu", "garage", "pause", "results"].forEach(id => $(id).classList.add("hidden"));
  $("hud").classList.remove("hidden");
  toast("✉ MAIL RUN START!", "Thread the gold ring ahead");
  chime([523, 659, 784]);
  updateObjective();
}

function toMenu() {
  state = "menu";
  ["pause", "results", "garage"].forEach(id => $(id).classList.add("hidden"));
  $("hud").classList.add("hidden");
  $("cockpit").classList.add("hidden");
  $("menu").classList.remove("hidden");
  updateBest();
  poseMenu();
}

function togglePause() {
  if (state === "flying") { state = "paused"; $("pause").classList.remove("hidden"); }
  else if (state === "paused") { state = "flying"; $("pause").classList.add("hidden"); }
}

function toggleCockpit() {
  cockpitView = !cockpitView;
  $("cockpit").classList.toggle("hidden", !cockpitView);
  document.body.classList.toggle("in-cockpit", cockpitView);
  toast(cockpitView ? "🛩 COCKPIT VIEW" : "✈ CHASE VIEW");
}

function poseMenu() {
  flight.pos.set(0, 38, 30);
  flight.heading = 0.32; flight.pitch = 0.02; flight.bank = -0.18;
}

function targetIsland() { return ISLANDS[Math.min(flight.islandIdx, ISLANDS.length - 1)]; }

function updateObjective() {
  const isl = targetIsland();
  if (flight.islandIdx >= ISLANDS.length) {
    $("objTitle").textContent = "LAND AT AURORA PIER RUNWAY";
    $("objSub").textContent = "Slow down, flare gently over the strip";
  } else {
    $("objTitle").textContent = `DROP MAIL AT ${isl.name}`;
    $("objSub").textContent = `Island ${flight.islandIdx + 1}/9 · press E inside the glow zone`;
  }
}

function dropMail() {
  if (state !== "flying" || flight.mail <= 0) return;
  const isl = targetIsland();
  const dx = flight.pos.x - isl.x, dz = flight.pos.z - isl.z;
  const dist = Math.hypot(dx, dz);
  const zone = isl.r + 26 + upLevel("magnet") * 9;
  const pod = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.2, 2.3),
    new THREE.MeshStandardMaterial({ color: 0xfff4dc, emissive: 0xffd166, emissiveIntensity: 0.35, roughness: 0.6 }));
  pod.position.copy(flight.pos).y -= 3;
  const chute = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.6, 12),
    new THREE.MeshStandardMaterial({ color: 0xff6b8a, roughness: 0.7 }));
  chute.position.y = 2.2; pod.add(chute);
  scene.add(pod);
  const good = dist < zone && flight.islandIdx < ISLANDS.length;
  flight.drops.push({ mesh: pod, vy: -2, good, island: flight.islandIdx });
  flight.mail -= 6;
  if (good) {
    flight.delivered += 6;
    flight.islandIdx += 1;
    flight.chain = Math.min(8, flight.chain + 1);
    flight.chainTimer = 9;
    const pts = 300 * flight.chain;
    flight.score += pts;
    toast(`✉ DELIVERED ${isl.name}!`, `+${pts} · chain ×${flight.chain} · ${flight.delivered}/54 mail`);
    chime([784, 988, 1175]);
    updateObjective();
  } else {
    flight.chain = 0;
    toast("✉ MAIL SPLASHED…", "Drop inside the island glow zone");
    beep(220, 0.3, "sawtooth", 0.04);
  }
}

function endRun(won, title, badge) {
  state = "results";
  const bonus = won ? Math.round(flight.hull * 4 + flight.fuel * 3) : 0;
  flight.score += bonus;
  save.stamps += Math.floor(flight.score / 10);
  if (flight.score > save.best) save.best = flight.score;
  persist();
  $("hud").classList.add("hidden");
  $("cockpit").classList.add("hidden");
  $("resBadge").textContent = badge;
  $("resTitle").textContent = title;
  $("resStats").innerHTML = `
    <div><b>${flight.score}</b>SCORE ${bonus ? `(+${bonus} bonus)` : ""}</div>
    <div><b>${flight.delivered}/54</b>MAIL DELIVERED</div>
    <div><b>${flight.rings}/18</b>GOLD RINGS</div>
    <div><b>${Math.floor(flight.time / 60)}:${String(Math.floor(flight.time % 60)).padStart(2, "0")}</b>FLIGHT TIME</div>`;
  $("results").classList.remove("hidden");
  if (won) chime([523, 659, 784, 1047, 1319]); else beep(196, 0.5, "triangle", 0.07);
}

function updateFlight(dt, t) {
  const maxSpeed = 62 * (1 + upLevel("engine") * 0.12);
  const turnRate = 0.85 + upLevel("wings") * 0.09;
  const boosting = (keys[" "] || keys["touch_boost"]) && flight.fuel > 0;
  const targetFov = boosting ? 69 : 58;
  if (Math.abs(camera.fov - targetFov) > 0.05) {
    camera.fov = lerp(camera.fov, targetFov, dt * 5);
    camera.updateProjectionMatrix();
  }
  const throttleUp = keys["w"] || keys["shift"];
  const throttleDown = keys["s"] || keys["control"];

  if (throttleUp) flight.speed += 16 * dt;
  if (throttleDown) flight.speed -= 20 * dt;
  if (boosting) {
    flight.speed += (26 + upLevel("boost") * 5) * dt;
    flight.fuel -= Math.max(4, 11 - upLevel("boost") * 1.4) * dt;
    flight.shake = Math.max(flight.shake, 0.12);
  }
  flight.speed = clamp(flight.speed, 13, boosting ? maxSpeed + 24 : maxSpeed);
  flight.speed = lerp(flight.speed, 36, dt * 0.12);
  flight.fuel -= dt * (0.55 + flight.speed / 90);
  flight.stall = flight.speed < 19;

  let bankTarget = 0;
  if (keys["a"] || keys["arrowleft"] || keys["touch_left"]) bankTarget = 0.85;
  if (keys["d"] || keys["arrowright"] || keys["touch_right"]) bankTarget = -0.85;
  flight.bank = lerp(flight.bank, bankTarget, dt * 4.2);
  flight.heading += -flight.bank * turnRate * dt * clamp(flight.speed / 40, 0.5, 1.3);

  let pitchTarget = 0;
  if (keys["arrowup"] || keys["touch_up"]) pitchTarget = 0.42;
  if (keys["arrowdown"] || keys["touch_down"]) pitchTarget = -0.46;
  flight.pitch = lerp(flight.pitch, pitchTarget, dt * 3.6);

  const inSquall = flight.pos.z < -800 && flight.pos.z > -1020;
  if (inSquall && state === "flying") {
    flight.bank += Math.sin(t * 6.3) * dt * 0.55;
    flight.hull -= dt * 1.5;
    flight.shake = Math.max(flight.shake, 0.3);
    if (Math.random() < dt * 0.7) beep(90 + Math.random() * 60, 0.35, "sawtooth", 0.03);
  }

  let lift = Math.sin(flight.pitch) * flight.speed * 0.82;
  if (flight.stall) lift -= 9;
  let inThermal = false;
  world.thermals.forEach(th => {
    if (th.geometry && th.geometry.type === "CylinderGeometry") {
      const d = Math.hypot(flight.pos.x - th.position.x, flight.pos.z - th.position.z);
      if (d < 17) inThermal = true;
    }
  });
  if (inThermal) {
    lift += 13;
    flight.fuel = Math.min(flight.fuelMax, flight.fuel + dt * 2.2);
    if (Math.random() < dt * 2) toast("🌀 THERMAL LIFT!", "Free climb · fuel sipping back");
  }

  const fwd = new THREE.Vector3(Math.sin(flight.heading), 0, -Math.cos(flight.heading));
  flight.pos.addScaledVector(fwd, flight.speed * dt);
  flight.pos.y += lift * dt;
  flight.pos.x = clamp(flight.pos.x, -330, 330);
  flight.pos.y = clamp(flight.pos.y, 2.5, 165);
  flight.time += dt;

  if (flight.chainTimer > 0) { flight.chainTimer -= dt; if (flight.chainTimer <= 0) flight.chain = 0; }
  if (flight.toastTimer > 0) {
    flight.toastTimer -= dt;
    if (flight.toastTimer <= 0) { $("toast").style.opacity = 0; $("chain").textContent = ""; }
  }

  world.rings.forEach((ring, i) => {
    if (flight.ringHit.has(i)) return;
    const d = flight.pos.distanceTo(ring.position);
    const zone = 12.5 + upLevel("magnet") * 2.2;
    if (d < zone) {
      flight.ringHit.add(i);
      flight.rings += 1;
      flight.chain = Math.min(8, flight.chain + 1);
      flight.chainTimer = 9;
      const pts = 150 * flight.chain;
      flight.score += pts;
      ring.children.forEach(c => { if (c.material) c.material.emissiveIntensity = 0.15; });
      toast(`◎ RING ${flight.rings}/18!`, `+${pts} · chain ×${flight.chain}`);
      chime([988, 1319]);
    }
  });

  flight.drops.forEach(d => {
    d.vy = Math.max(d.vy - dt * 4, -11);
    d.mesh.position.y += d.vy * dt;
    d.mesh.rotation.y += dt * 1.4;
    if (d.mesh.position.y < 3) d.mesh.position.y = 3;
  });

  const isl = targetIsland();
  const nearRunway = Math.abs(flight.pos.x) < 16 && flight.pos.z > -1780 && flight.pos.z < -1600;
  if (flight.pos.y <= 4.2) {
    if (flight.islandIdx >= ISLANDS.length && nearRunway && flight.speed < 34) {
      flight.landed = true;
      endRun(true, "🌌 AURORA DELIVERED!", "ROUTE COMPLETE · PERFECT LANDING");
      return;
    }
    if (flight.speed > 30) {
      flight.hull -= 26;
      flight.shake = 0.7;
      toast("💥 HARD SPLASH!", "Hull damaged — climb!"); damageFlash(1);
      beep(140, 0.4, "sawtooth", 0.06);
      flight.pos.y = 9; flight.speed = 26;
    } else {
      flight.pos.y = 4.2;
      flight.fuel = Math.min(flight.fuelMax, flight.fuel + dt * 7);
      toast("🌊 SKIM REFUEL", "Sea-skimming tops up the tank");
    }
  }
  ISLANDS.forEach(def => {
    const d = Math.hypot(flight.pos.x - def.x, flight.pos.z - def.z);
    if (d < def.r * 0.55 && flight.pos.y < 13) {
      flight.hull -= dt * 16;
      flight.shake = Math.max(flight.shake, 0.4);
      flight.pos.y += dt * 9;
      toast("⚠ TOO LOW OVER TOWN!", "Climb to clear the rooftops"); damageFlash(0.5);
    }
  });

  if (flight.fuel <= 0) { flight.fuel = 0; flight.speed = Math.max(15, flight.speed - dt * 7); }
  if (flight.hull <= 0) { endRun(false, "🛩 DOWN IN THE CORAL SEA", "HULL GONE · MAIL RECOVERED BY TURTLES"); return; }
  if (flight.pos.z < -1900 && flight.islandIdx >= ISLANDS.length) {
    endRun(true, "🌌 AURORA DELIVERED!", "ROUTE COMPLETE");
  }
}

function updateCamera(dt, t) {
  const fwd = new THREE.Vector3(Math.sin(flight.heading), 0, -Math.cos(flight.heading));
  if (state === "menu" || state === "results") {
    const a = t * 0.14;
    const target = new THREE.Vector3(
      flight.pos.x + Math.sin(a) * 34,
      flight.pos.y + 9 + Math.sin(t * 0.4) * 2.5,
      flight.pos.z + Math.cos(a) * 34);
    camera.position.lerp(target, 1 - Math.pow(0.02, dt));
    camera.lookAt(flight.pos.x, flight.pos.y + 1.5, flight.pos.z - 26);
    return;
  }
  if (cockpitView) {
    const eye = flight.pos.clone().addScaledVector(fwd, 1.5);
    eye.y += 3.1;
    camera.position.copy(eye);
    const look = flight.pos.clone().addScaledVector(fwd, 90);
    look.y += 3.1 + Math.sin(flight.pitch) * 34;
    camera.lookAt(look);
    camera.rotation.z += flight.bank * 0.55;
    return;
  }
  const back = flight.pos.clone().addScaledVector(fwd, -37);
  back.y = flight.pos.y + 12.5;
  back.x += Math.cos(flight.heading) * flight.bank * 7;
  camera.position.lerp(back, 1 - Math.pow(0.0009, dt));
  const look = flight.pos.clone().addScaledVector(fwd, 42);
  look.y = flight.pos.y + 2.2;
  camera.lookAt(look);
  camera.rotation.z += flight.bank * 0.16;
  if (flight.shake > 0.01) {
    camera.position.x += (Math.random() - 0.5) * flight.shake;
    camera.position.y += (Math.random() - 0.5) * flight.shake;
    flight.shake *= Math.pow(0.02, dt);
  }
}

function updateHUD() {
  const alt = Math.round(flight.pos.y);
  const spd = Math.round(flight.speed * 2.4);
  const hdgDeg = ((Math.round(THREE.MathUtils.radToDeg(flight.heading)) % 360) + 360) % 360;
  $("alt").textContent = alt;
  $("spd").textContent = spd;
  $("hdg").textContent = String(hdgDeg).padStart(3, "0") + "°";
  $("fuelFill").style.width = clamp(flight.fuel / flight.fuelMax * 100, 0, 100) + "%";
  $("hullFill").style.width = clamp(flight.hull / flight.hullMax * 100, 0, 100) + "%";
  $("mail").textContent = flight.mail;
  $("rings").textContent = `${flight.rings}/18`;
  $("score").textContent = flight.score;
  const isl = targetIsland();
  const dist = Math.round(Math.hypot(flight.pos.x - isl.x, flight.pos.z - isl.z));
  $("objDist").textContent = flight.islandIdx >= ISLANDS.length ? "LAND" : dist + "m";
  const progress = clamp((60 - flight.pos.z) / 1760, 0, 1);
  $("routeFill").style.width = (progress * 100) + "%";
  $("routePlane").style.left = (progress * 100) + "%";
  if (cockpitView) {
    $("cAlt").textContent = alt;
    $("cSpd").textContent = spd;
    $("cFuel").textContent = Math.round(flight.fuel);
    $("nAlt").style.transform = `rotate(${-120 + clamp(alt / 165, 0, 1) * 240}deg)`;
    $("nSpd").style.transform = `rotate(${-120 + clamp(spd / 220, 0, 1) * 240}deg)`;
    $("nFuel").style.transform = `rotate(${-120 + clamp(flight.fuel / flight.fuelMax, 0, 1) * 240}deg)`;
    $("horizon").style.transform = `translateY(${flight.pitch * 34}px) rotate(${-flight.bank * 32}deg)`;
  }
  drawMinimap();
  const marker = $("marker");
  if (state === "flying" && flight.islandIdx < ISLANDS.length) {
    const v = new THREE.Vector3(isl.x, 34, isl.z).project(camera);
    const behind = v.z > 1;
    marker.classList.remove("hidden");
    marker.style.left = clamp((v.x * 0.5 + 0.5) * innerWidth, 90, innerWidth - 90) + "px";
    marker.style.top = clamp((-v.y * 0.5 + 0.5) * innerHeight, 150, innerHeight - 190) + "px";
    marker.style.opacity = behind ? 0.35 : 1;
    $("markerName").textContent = isl.name;
    $("markerDist").textContent = dist + "m";
  } else marker.classList.add("hidden");
}

function drawMinimap() {
  const ctx = $("minimap").getContext("2d");
  ctx.clearRect(0, 0, 150, 150);
  ctx.fillStyle = "rgba(18,90,120,.9)";
  ctx.beginPath(); ctx.arc(75, 75, 73, 0, Math.PI * 2); ctx.fill();
  const mapX = x => 75 + x * 0.17;
  const mapY = z => 138 + z * 0.072;
  ISLANDS.forEach((def, i) => {
    ctx.fillStyle = i < flight.islandIdx ? "#7bf1d3" : i === flight.islandIdx ? "#ffd166" : "#ffe3ae";
    ctx.beginPath(); ctx.arc(mapX(def.x), mapY(def.z), i === flight.islandIdx ? 7 : 5, 0, Math.PI * 2); ctx.fill();
  });
  world.rings.forEach((ring, i) => {
    if (flight.ringHit.has(i)) return;
    ctx.strokeStyle = "rgba(255,209,102,.85)"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(mapX(ring.position.x), mapY(ring.position.z), 3.4, 0, Math.PI * 2); ctx.stroke();
  });
  ctx.save();
  ctx.translate(mapX(flight.pos.x), mapY(flight.pos.z));
  ctx.rotate(flight.heading);
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(5, 6); ctx.lineTo(0, 3); ctx.lineTo(-5, 6); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function syncPlane(t) {
  plane.position.copy(flight.pos);
  plane.rotation.set(0, 0, 0);
  plane.rotateY(-flight.heading);
  plane.rotateX(-flight.pitch * 0.85);
  plane.rotateZ(flight.bank);
  plane.visible = !cockpitView;
  animatePlane(plane, t, clamp(flight.speed / 70, 0, 1.3), flight.bank);
  sunLight.position.set(flight.pos.x - 180, 240, flight.pos.z - 260);
  sunLight.target.position.copy(flight.pos);
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  if (state === "flying" && !flight.frozen) updateFlight(dt, t);
  if (state === "menu") {
    flight.pos.y = 38 + Math.sin(t * 0.8) * 1.6;
    flight.bank = -0.18 + Math.sin(t * 0.5) * 0.07;
  }
  animateWorld(world, t, dt);
  syncPlane(t);
  updateCamera(dt, t);
  if (state === "flying" || state === "paused") updateHUD();
  renderer.render(scene, camera);
}

window.__coral = {
  start: startRun,
  drop: dropMail,
  cockpit: () => { if (!cockpitView) toggleCockpit(); },
  pose(x, y, z, heading = 0, bank = 0, pitch = 0) {
    if (state !== "flying") startRun();
    flight.pos.set(x, y, z);
    flight.heading = heading; flight.bank = bank; flight.pitch = pitch;
    flight.speed = 42;
    camera.position.set(x - Math.sin(heading) * 37, y + 12.5, z + Math.cos(heading) * 37);
  },
  state: () => ({ state, score: flight.score, rings: flight.rings, delivered: flight.delivered,
                  mail: flight.mail, fuel: Math.round(flight.fuel), hull: Math.round(flight.hull),
                  island: flight.islandIdx, heading: +flight.heading.toFixed(3), pos: flight.pos.toArray().map(v => Math.round(v)) }),
  garage: () => { toMenu(); $("garageBtn").click(); },
  menu: toMenu,
};

init();

const shotMode = new URLSearchParams(location.search).get("shot");
if (shotMode === "cover") {
  window.__coral.pose(36, 47, 14, -0.2, -0.26, 0.03); flight.frozen = true; updateHUD();
  flight.score = 1250; flight.rings = 3; flight.chain = 3;
  toast("◎ RING 3/18!", "+450 · chain ×3");
} else if (shotMode === "cockpit") {
  window.__coral.pose(-30, 44, -430, 0.12, 0.18, 0.02); flight.frozen = true;
  flight.islandIdx = 2; flight.delivered = 12; flight.mail = 42; flight.score = 2400; flight.rings = 6;
  updateObjective();
  window.__coral.cockpit();
  $("toast").style.opacity = 0; $("chain").textContent = "";
} else if (shotMode === "squall") {
  window.__coral.pose(18, 48, -812, -0.08, 0.3, -0.04); flight.frozen = true;
  flight.islandIdx = 4; flight.delivered = 24; flight.mail = 30; flight.score = 3900; flight.rings = 9;
  flight.hull = 82;
  updateObjective();
  toast("⛈ SQUALL ROCK!", "Gusts — hold her steady");
} else if (shotMode === "garage") {
  save.stamps = Math.max(save.stamps, 640);
  window.__coral.garage();
}
