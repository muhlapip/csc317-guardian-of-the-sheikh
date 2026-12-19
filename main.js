import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

// ===== 1. Configurable Settings =====
const GROUND_Y = 0.65;

// ===== 2. Scene, Camera, and Renderer =====
const scene = new THREE.Scene();
const skyColor = new THREE.Color('#d98a5f');
scene.background = skyColor;
scene.fog = new THREE.FogExp2('#c97d52', 0.013);

const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 300);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.body.appendChild(renderer.domElement);

// ===== 3. Lighting & Ground =====
const hemiLight = new THREE.HemisphereLight('#ffe0b5', '#5c3d2e', 1.0);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight('#ffcf91', 2.4);
sunLight.position.set(25, 35, 15);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 5;
sunLight.shadow.camera.far = 120;
const d = 35;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
scene.add(sunLight);

const fireLight = new THREE.PointLight('#ff6a00', 14, 20);
fireLight.position.set(2.5, GROUND_Y + 1.4, 2.0);
scene.add(fireLight);

const baseFloor = new THREE.Mesh(
  new THREE.PlaneGeometry(300, 300),
  new THREE.MeshStandardMaterial({ color: '#c29b61', roughness: 0.95 })
);
baseFloor.rotation.x = -Math.PI / 2;
baseFloor.position.y = -0.1;
baseFloor.receiveShadow = true;
scene.add(baseFloor);

// ===== 4. Custom GLSL Shader (Animated Heat Aura Around Fire) =====
const heatShaderMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  uniforms: {
    uTime: { value: 0 },
    uColorInner: { value: new THREE.Color('#ffcf5c') },
    uColorOuter: { value: new THREE.Color('#ff4d00') },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform float uTime;
    uniform vec3 uColorInner;
    uniform vec3 uColorOuter;
    varying vec2 vUv;

    void main() {
      vec2 p = (vUv - 0.5) * 2.0;
      float r = length(p);
      float angle = atan(p.y, p.x);
      float wave = 0.5 + 0.5 * sin(angle * 6.0 - uTime * 5.0 + r * 8.0);
      float ring = smoothstep(0.95, 0.25, r) * smoothstep(0.05, 0.35, r);
      vec3 col = mix(uColorOuter, uColorInner, wave);
      float alpha = ring * (0.35 + 0.35 * wave);
      gl_FragColor = vec4(col, alpha);
    }
  `,
});

const fireAura = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), heatShaderMat);
fireAura.rotation.x = -Math.PI / 2;
fireAura.position.set(2.5, GROUND_Y + 0.08, 2.0);
scene.add(fireAura);

// ===== 5. Model Normalization & Mixamo Track Sanitization =====
function normalizeModel(obj, targetHeight, yOffset = GROUND_Y) {
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  const scale = targetHeight / Math.max(size.y, 0.001);
  obj.scale.setScalar(scale);

  const newBox = new THREE.Box3().setFromObject(obj);
  obj.position.y += yOffset - newBox.min.y;

  obj.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  return obj;
}

function sanitizeClipForRoot(clip, root) {
  if (!clip || !root) return clip;
  const validNames = new Set();
  root.traverse((obj) => {
    if (obj.name) validNames.add(obj.name);
  });

  const filteredTracks = clip.tracks.filter((track) => {
    const nodeName = track.name.split('.')[0];
    return validNames.has(nodeName);
  });

  const cloned = clip.clone();
  cloned.tracks = filteredTracks;
  return cloned;
}

// ===== 6. Attack Effect (Slash Ring) =====
const slashGeo = new THREE.RingGeometry(0.6, 1.3, 24);
const slashMat = new THREE.MeshBasicMaterial({
  color: '#ffae33',
  side: THREE.DoubleSide,
  transparent: true,
  opacity: 0,
});
const slashRing = new THREE.Mesh(slashGeo, slashMat);
slashRing.rotation.x = -Math.PI / 2;
scene.add(slashRing);
let slashTimer = 0;

// ===== 7. Game State, Audio, and Camera Controls =====
const gltfLoader = new GLTFLoader();
const fbxLoader = new FBXLoader();

const statusEl = document.getElementById('status');
const startBtn = document.getElementById('start-btn');
const overlay = document.getElementById('overlay');
const audioBtn = document.getElementById('audio-btn');
const heroHpEl = document.getElementById('hero-hp');
const sheikhHpEl = document.getElementById('sheikh-hp');
const scoreEl = document.querySelector('#score span');

const bgAudio = new Audio('./sounds/sheikh.mp3');
bgAudio.loop = true;
bgAudio.volume = 1.0;
bgAudio.preload = 'auto';

function syncAudioBtn() {
  audioBtn.textContent = bgAudio.paused ? '🔊 Play Audio' : '🔇 Mute Audio';
}

bgAudio.addEventListener('play', syncAudioBtn);
bgAudio.addEventListener('pause', syncAudioBtn);
bgAudio.addEventListener('error', () => {
  console.error('Audio load error:', bgAudio.error);
  audioBtn.textContent = '⚠️ Audio Error';
});

async function tryPlayAudio() {
  try {
    await bgAudio.play();
    syncAudioBtn();
  } catch (err) {
    console.error('Audio play failed:', err);
    syncAudioBtn();
  }
}

audioBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  if (bgAudio.paused) {
    tryPlayAudio();
  } else {
    bgAudio.pause();
  }
});

let started = false;
let gameOver = false;
let hero = null, sheikh = null;
let heroMixer = null;
const heroActions = {};
let activeAction = null;

let evilTemplate = null;
let sharedRunClip = null;
let sharedAttackClip = null;

const enemies = [];
let score = 0;
let spawnTimer = 0;

// Camera rig (Right/Middle Drag to orbit, Scroll Wheel to zoom)
const camRig = {
  yaw: 0,
  pitch: 0.48,
  distance: 12.5,
  dragging: false,
  lastX: 0,
  lastY: 0,
};

renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
renderer.domElement.addEventListener('mousedown', (e) => {
  if (e.button === 2 || e.button === 1) {
    camRig.dragging = true;
    camRig.lastX = e.clientX;
    camRig.lastY = e.clientY;
    return;
  }
  if (e.button === 0 && started && !gameOver) {
    if (bgAudio.paused) tryPlayAudio();
    if (heroState.cooldown <= 0) triggerAttack();
  }
});

addEventListener('mouseup', () => {
  camRig.dragging = false;
});

addEventListener('mousemove', (e) => {
  if (!camRig.dragging) return;
  const dx = e.clientX - camRig.lastX;
  const dy = e.clientY - camRig.lastY;
  camRig.lastX = e.clientX;
  camRig.lastY = e.clientY;
  camRig.yaw -= dx * 0.006;
  camRig.pitch = THREE.MathUtils.clamp(camRig.pitch + dy * 0.005, 0.18, 1.15);
});

addEventListener(
  'wheel',
  (e) => {
    camRig.distance = THREE.MathUtils.clamp(camRig.distance + e.deltaY * 0.008, 6, 22);
  },
  { passive: true }
);

const heroState = {
  hp: 100,
  maxHp: 100,
  vy: 0,
  onGround: true,
  attacking: false,
  attackTimer: 0,
  cooldown: 0,
};
const sheikhState = { hp: 100, maxHp: 100 };

const keys = {};
addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'KeyR' && gameOver) resetGame();
});
addEventListener('keyup', (e) => (keys[e.code] = false));
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

function playHeroAction(name, fade = 0.2, forceRestart = false) {
  const next = heroActions[name];
  if (!next) return;
  if (activeAction === next && !forceRestart) return;
  if (activeAction && activeAction !== next) activeAction.fadeOut(fade);
  next.reset().fadeIn(fade).play();
  activeAction = next;
}

// ===== 8. Asset Loading =====
async function loadAssets() {
  try {
    statusEl.textContent = 'Loading world and characters...';
    const [
      groundGltf,
      flameGltf,
      pyramidGltf,
      homeGltf,
      sheikhGltf,
      heroIdleFbx,
      heroRunFbx,
      heroAttackFbx,
      evilFbx,
    ] = await Promise.all([
      gltfLoader.loadAsync('models/dessert sand.glb'),
      gltfLoader.loadAsync('models/flame.glb'),
      gltfLoader.loadAsync('models/pyramid.glb'),
      gltfLoader.loadAsync('models/home.glb'),
      gltfLoader.loadAsync('models/shiekh.glb'),
      fbxLoader.loadAsync('models/hero_idle.fbx'),
      fbxLoader.loadAsync('models/hero_run.fbx'),
      fbxLoader.loadAsync('models/hero_attack.fbx'),
      fbxLoader.loadAsync('models/evil.fbx'),
    ]);

    const ground = normalizeModel(groundGltf.scene, 1.0, 0);
    ground.scale.multiply(new THREE.Vector3(6, 1, 6));
    ground.position.y -= 0.35;
    scene.add(ground);

    const flame = normalizeModel(flameGltf.scene, 1.5, GROUND_Y);
    flame.position.set(2.5, flame.position.y, 2.0);
    scene.add(flame);

    const pyramidPositions = [
      { x: -35, z: -45, h: 24 },
      { x: 15, z: -55, h: 30 },
      { x: 45, z: -38, h: 18 },
    ];
    for (const p of pyramidPositions) {
      const pyr = normalizeModel(pyramidGltf.scene.clone(), p.h, 0);
      pyr.position.x = p.x;
      pyr.position.z = p.z;
      scene.add(pyr);
    }

    const housePositions = [
      { x: -12, z: -12, r: 0.6 },
      { x: 14, z: -10, r: -0.8 },
      { x: -16, z: 8, r: 1.4 },
      { x: 17, z: 12, r: -1.8 },
    ];
    for (const h of housePositions) {
      const house = normalizeModel(homeGltf.scene.clone(), 5.5, GROUND_Y);
      house.position.x = h.x;
      house.position.z = h.z;
      house.rotation.y = h.r;
      scene.add(house);
    }

    sheikh = normalizeModel(sheikhGltf.scene, 2.3, GROUND_Y);
    sheikh.position.set(0, sheikh.position.y, 0);
    sheikh.userData.baseY = sheikh.position.y;
    scene.add(sheikh);

    hero = normalizeModel(heroIdleFbx, 2.3, GROUND_Y);
    hero.position.set(0, hero.position.y, 5);
    hero.userData.baseY = hero.position.y;
    scene.add(hero);

    heroMixer = new THREE.AnimationMixer(hero);
    if (heroIdleFbx.animations.length > 0) {
      const idleClip = sanitizeClipForRoot(heroIdleFbx.animations[0], hero);
      heroActions.idle = heroMixer.clipAction(idleClip);
    }
    if (heroRunFbx.animations.length > 0) {
      sharedRunClip = sanitizeClipForRoot(heroRunFbx.animations[0], hero);
      heroActions.run = heroMixer.clipAction(sharedRunClip);
    }
    if (heroAttackFbx.animations.length > 0) {
      sharedAttackClip = sanitizeClipForRoot(heroAttackFbx.animations[0], hero);
      heroActions.attack = heroMixer.clipAction(sharedAttackClip);
      heroActions.attack.setLoop(THREE.LoopOnce);
      heroActions.attack.clampWhenFinished = true;
    }

    playHeroAction('idle', 0);

    evilTemplate = normalizeModel(evilFbx, 2.3, GROUND_Y);

    statusEl.textContent = 'Protect the Sheikh from enemies!';
    startBtn.style.display = 'inline-block';
  } catch (err) {
    statusEl.textContent = `Load error: ${err.message}`;
    console.error(err);
  }
}

startBtn.addEventListener('click', () => {
  started = true;
  overlay.classList.add('hidden');
  tryPlayAudio();
  spawnEnemy();
});

// ===== 9. Combat & Animations =====
function flashMesh(obj, colorHex) {
  obj.traverse((child) => {
    if (child.isMesh && child.material && child.material.color) {
      if (!child.userData.origColor) child.userData.origColor = child.material.color.clone();
      child.material.color.set(colorHex);
    }
  });
}

function restoreMesh(obj) {
  obj.traverse((child) => {
    if (child.isMesh && child.material && child.userData.origColor) {
      child.material.color.copy(child.userData.origColor);
    }
  });
}

function triggerAttack() {
  heroState.attacking = true;
  const attackDuration = heroActions.attack
    ? Math.min(heroActions.attack.getClip().duration, 0.8)
    : 0.4;
  heroState.attackTimer = attackDuration;
  heroState.cooldown = attackDuration + 0.05;

  playHeroAction('attack', 0.08, true);

  slashRing.position.set(hero.position.x, hero.userData.baseY + 0.9, hero.position.z);
  slashRing.scale.setScalar(0.6);
  slashMat.opacity = 0.9;
  slashTimer = 0.25;

  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    if (e.dying) continue;
    const dist = e.mesh.position.distanceTo(hero.position);
    if (dist < 4.2) {
      e.hp -= 50;
      e.hitFlash = 0.18;
      flashMesh(e.mesh, '#ff3333');

      const pushDir = e.mesh.position.clone().sub(hero.position).setY(0).normalize();
      e.mesh.position.addScaledVector(pushDir, 2.2);

      if (e.hp <= 0) {
        e.dying = true;
        e.deathTimer = 0.45;
        score++;
        scoreEl.textContent = score;
      }
    }
  }
}

function spawnEnemy() {
  if (!evilTemplate || enemies.length >= 6) return;
  const angle = Math.random() * Math.PI * 2;
  const radius = 22 + Math.random() * 6;

  const mesh = SkeletonUtils.clone(evilTemplate);
  mesh.traverse((child) => {
    if (child.isMesh && child.material) {
      child.material = child.material.clone();
    }
  });
  mesh.position.x = Math.cos(angle) * radius;
  mesh.position.z = Math.sin(angle) * radius;
  mesh.userData.baseY = mesh.position.y;
  scene.add(mesh);

  const mixer = new THREE.AnimationMixer(mesh);
  const walkClip = sharedRunClip ? sanitizeClipForRoot(sharedRunClip, mesh) : null;
  const attackClip = sharedAttackClip ? sanitizeClipForRoot(sharedAttackClip, mesh) : null;
  const walkAction = walkClip ? mixer.clipAction(walkClip) : null;
  const attackAction = attackClip ? mixer.clipAction(attackClip) : null;
  if (walkAction) {
    walkAction.timeScale = 0.65;
    walkAction.play();
  }

  enemies.push({
    mesh,
    mixer,
    walkAction,
    attackAction,
    activeAction: walkAction,
    hp: 100,
    attackCooldown: 0,
    hitFlash: 0,
    dying: false,
    deathTimer: 0,
  });
}

function resetGame() {
  gameOver = false;
  score = 0;
  scoreEl.textContent = score;
  heroState.hp = 100;
  sheikhState.hp = 100;
  heroHpEl.style.width = '100%';
  sheikhHpEl.style.width = '100%';
  hero.position.set(0, hero.userData.baseY, 5);
  hero.rotation.set(0, 0, 0);
  playHeroAction('idle', 0.1);
  for (const e of enemies) scene.remove(e.mesh);
  enemies.length = 0;
  overlay.classList.add('hidden');
  bgAudio.currentTime = 0;
  tryPlayAudio();
  spawnEnemy();
}

function endGame(msg) {
  gameOver = true;
  bgAudio.pause();
  syncAudioBtn();
  statusEl.textContent = `${msg} — Press R to restart`;
  startBtn.style.display = 'none';
  overlay.classList.remove('hidden');
}

// ===== 10. Game Loop =====
const clock = new THREE.Clock();
const moveVec = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  heatShaderMat.uniforms.uTime.value = t;
  if (heroMixer) heroMixer.update(dt);

  fireLight.intensity = 12 + Math.sin(t * 9) * 3;

  if (slashTimer > 0) {
    slashTimer -= dt;
    const p = 1 - slashTimer / 0.25;
    slashRing.scale.setScalar(0.6 + p * 2.8);
    slashMat.opacity = (1 - p) * 0.9;
  }

  if (started && !gameOver && hero && sheikh) {
    if (heroState.cooldown > 0) heroState.cooldown -= dt;

    sheikh.position.y = sheikh.userData.baseY + Math.sin(t * 2.5) * 0.04;

    if (heroState.attacking) {
      heroState.attackTimer -= dt;
      if (heroState.attackTimer <= 0) {
        heroState.attacking = false;
      }
    }

    // Camera-relative movement
    moveVec.set(0, 0, 0);
    if (keys['KeyW']) moveVec.z -= 1;
    if (keys['KeyS']) moveVec.z += 1;
    if (keys['KeyA']) moveVec.x -= 1;
    if (keys['KeyD']) moveVec.x += 1;

    const isMoving = moveVec.lengthSq() > 0;
    const speed = keys['ShiftLeft'] || keys['ShiftRight'] ? 12 : 7;

    if (isMoving) {
      moveVec.normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), camRig.yaw);
      hero.position.addScaledVector(moveVec, speed * dt);
      hero.rotation.y = Math.atan2(moveVec.x, moveVec.z);
      if (!heroState.attacking) playHeroAction('run', 0.15);
    } else {
      if (!heroState.attacking) playHeroAction('idle', 0.2);
    }

    hero.position.x = THREE.MathUtils.clamp(hero.position.x, -26, 26);
    hero.position.z = THREE.MathUtils.clamp(hero.position.z, -26, 26);

    if (keys['Space'] && heroState.onGround) {
      heroState.vy = 9.0;
      heroState.onGround = false;
    }
    if (!heroState.onGround) {
      heroState.vy -= 22 * dt;
      hero.position.y += heroState.vy * dt;
      if (hero.position.y <= hero.userData.baseY) {
        hero.position.y = hero.userData.baseY;
        heroState.vy = 0;
        heroState.onGround = true;
      }
    }

    spawnTimer += dt;
    if (spawnTimer > 3.5) {
      spawnTimer = 0;
      spawnEnemy();
    }

    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      if (e.mixer) e.mixer.update(dt);

      if (e.hitFlash > 0) {
        e.hitFlash -= dt;
        if (e.hitFlash <= 0) restoreMesh(e.mesh);
      }

      if (e.dying) {
        e.deathTimer -= dt;
        e.mesh.rotation.x += 3.5 * dt;
        e.mesh.scale.multiplyScalar(0.92);
        if (e.deathTimer <= 0) {
          scene.remove(e.mesh);
          enemies.splice(i, 1);
        }
        continue;
      }

      const toSheikh = sheikh.position.clone().sub(e.mesh.position).setY(0);
      const dist = toSheikh.length();
      if (dist > 1.8) {
        if (e.walkAction && e.activeAction !== e.walkAction) {
          if (e.activeAction) e.activeAction.fadeOut(0.2);
          e.walkAction.reset().fadeIn(0.2).play();
          e.activeAction = e.walkAction;
        }
        toSheikh.normalize();
        e.mesh.position.addScaledVector(toSheikh, 2.8 * dt);
        e.mesh.rotation.y = Math.atan2(toSheikh.x, toSheikh.z);
      } else {
        if (e.attackAction && e.activeAction !== e.attackAction) {
          if (e.activeAction) e.activeAction.fadeOut(0.2);
          e.attackAction.reset().fadeIn(0.2).play();
          e.activeAction = e.attackAction;
        }
        e.attackCooldown -= dt;
        if (e.attackCooldown <= 0) {
          sheikhState.hp = Math.max(0, sheikhState.hp - 10);
          sheikhHpEl.style.width = `${(sheikhState.hp / sheikhState.maxHp) * 100}%`;
          e.attackCooldown = 1.2;
          if (sheikhState.hp <= 0) endGame('Enemies reached the Sheikh!');
        }
      }
    }

    // Orbiting third-person camera
    const horizDist = Math.cos(camRig.pitch) * camRig.distance;
    const vertDist = Math.sin(camRig.pitch) * camRig.distance;
    const desiredCam = new THREE.Vector3(
      hero.position.x + Math.sin(camRig.yaw) * horizDist,
      hero.position.y + 1.4 + vertDist,
      hero.position.z + Math.cos(camRig.yaw) * horizDist
    );
    camera.position.lerp(desiredCam, 0.12);
    camera.lookAt(hero.position.x, hero.position.y + 1.4, hero.position.z);
  } else if (sheikh) {
    camera.position.set(Math.sin(t * 0.25) * 14, 6.5, Math.cos(t * 0.25) * 14);
    camera.lookAt(0, GROUND_Y + 1.5, 0);
  }

  renderer.render(scene, camera);
}

loadAssets();
animate();