import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const app = document.querySelector('#app');
app.innerHTML = `
  <header class="topbar">
    <a class="brand" href="#"><span class="brand-mark">A</span><span>AIR<span class="brand-light">STRINGS</span></span></a>
    <div class="top-meta"><span class="live-dot"></span> ВИРТУАЛЬНАЯ ЛАБОРАТОРИЯ ЗВУКА</div>
    <button id="cameraBtn" class="primary">Включить камеру</button>
  </header>
  <main>
    <section class="intro">
      <div><div class="eyebrow">ЖЕСТЫ · ПРОСТРАНСТВО · ЗВУК</div><h1>Играй в <em>воздухе.</em></h1><p>Две руки создают струну. Пальцы играют на настоящем гитарном тембре.</p></div>
      <div class="status-card"><span class="status-label">КАМЕРА И РАСПОЗНАВАНИЕ</span><strong id="status">Ожидает запуска</strong><small id="hint">Разреши доступ к камере, чтобы начать.</small></div>
    </section>
    <section class="workspace">
      <div class="scene-wrap">
        <div class="scene-head"><span>ПРОСТРАНСТВО ИНСТРУМЕНТА</span><span id="handState">РУКИ НЕ ОБНАРУЖЕНЫ</span></div>
        <div id="scene"></div>
        <div class="scene-tip"><span class="tip-key">1</span> Зажми пальцами обеих рук → разведи руки → отпусти для фиксации</div>
        <div class="scene-footer"><span><i class="legend-line"></i> ЗАКРЕПЛЁННАЯ СТРУНА</span><span><i class="legend-point"></i> КОНЧИК ПАЛЬЦА</span></div>
      </div>
      <aside class="side-panel">
        <div class="panel-title">МОЙ ИНСТРУМЕНТ <span id="stringCount">00 СТРУН</span></div>
        <div id="strings" class="string-list"></div>
        <div class="panel-divider"></div>
        <div class="panel-title">ЗВУК</div>
        <label class="field-label" for="waveform">Тембр</label>
        <div class="guitar-label">Акустическая гитара · стальные струны</div>
        <label class="field-label" for="tuning">Базовая нота</label>
        <select id="tuning"><option value="E2">Ми · E2</option><option value="A2">Ля · A2</option><option value="D3">Ре · D3</option><option value="G3">Соль · G3</option><option value="B3">Си · B3</option><option value="E4">Ми · E4</option></select>
        <button id="clearBtn" class="secondary">Удалить все струны</button>
        <p class="note">Звук создаётся прямо в браузере. Для первого звука коснись экрана или нажми кнопку камеры.</p>
      </aside>
    </section>
    <section class="instructions">
      <div><span class="step-no">01</span><strong>Захвати</strong><p>Зажми большой и указательный пальцы обеих рук.</p></div>
      <div><span class="step-no">02</span><strong>Растяни</strong><p>Разводи руки в стороны — струна растянется между пальцами.</p></div>
      <div><span class="step-no">03</span><strong>Играй</strong><p>Разомкни пальцы обеих рук, чтобы закрепить струну. Проводи пальцем поперёк неё.</p></div>
    </section>
  </main>
  <video id="camera" autoplay playsinline muted></video>
  <footer> AIRSTRINGS <span>Экспериментальная версия 0.1 · Обработка видео локально в браузере</span></footer>
`;

const sceneRoot = document.querySelector('#scene');
const scene = new THREE.Scene();
scene.background = null;
const camera3d = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
camera3d.position.set(0, 0.2, 10);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(sceneRoot.clientWidth, sceneRoot.clientHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
sceneRoot.appendChild(renderer.domElement);
scene.add(new THREE.AmbientLight(0x9aadd8, 1.7));
const keyLight = new THREE.PointLight(0x61d7ff, 18, 18);
keyLight.position.set(-3, 4, 5); scene.add(keyLight);
const grid = new THREE.GridHelper(16, 32, 0x263957, 0x17243a);
grid.rotation.x = Math.PI / 2; grid.position.z = -2.2; scene.add(grid);
const cursor = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 16), new THREE.MeshBasicMaterial({ color: 0xffd58a }));
cursor.visible = false; scene.add(cursor);
const strings = [];
const baseNotes = { E2: 82.41, A2: 110, D3: 146.83, G3: 196, B3: 246.94, E4: 329.63 };
let audioContext;
let guitarInstrument = null;
let guitarLoading = false;
let handLandmarker;
let stream;
let tracking = false;
let creating = null;
let lastVideoTime = -1;
let lastPluck = 0;
const video = document.querySelector('#camera');
video.className = 'camera-preview';
video.setAttribute('playsinline', '');
video.muted = true;
sceneRoot.appendChild(video);
const statusEl = document.querySelector('#status');
const hintEl = document.querySelector('#hint');
const handState = document.querySelector('#handState');

function ensureAudio() {
  if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
  if (audioContext.state === 'suspended') audioContext.resume();
}
function noteFor(length) {
  const base = baseNotes[document.querySelector('#tuning').value] || 110;
  const normalized = THREE.MathUtils.clamp(length / 3.2, 0.12, 1.8);
  return base * Math.pow(1.75 / normalized, 1.15);
}
function noteName(freq) {
  const names = ['До','До♯','Ре','Ре♯','Ми','Фа','Фа♯','Соль','Соль♯','Ля','Ля♯','Си'];
  const midi = Math.round(69 + 12 * Math.log2(freq / 440));
  return names[(midi % 12 + 12) % 12] + (Math.floor(midi / 12) - 1);
}
async function loadGuitar() {
  if (guitarInstrument || guitarLoading) return;
  guitarLoading = true;
  try {
    const sf = await import('https://cdn.jsdelivr.net/npm/soundfont-player@0.12.0/+esm');
    guitarInstrument = await sf.instrument(audioContext, 'acoustic_guitar_steel', {
      soundfont: 'MusyngKite', format: 'mp3'
    });
    hintEl.textContent = 'Акустическая гитара загружена. Играй!';
  } catch (e) {
    console.warn('Не удалось загрузить библиотеку гитары, включён резервный звук', e);
  } finally { guitarLoading = false; }
}
function playString(item, velocity = 0.8) {
  ensureAudio();
  const freq = noteFor(item.length);
  const midi = Math.round(69 + 12 * Math.log2(freq / 440));
  if (guitarInstrument) {
    guitarInstrument.play(midi, audioContext.currentTime, { gain: Math.min(1, velocity), duration: 2.8 });
  } else {
    const now = audioContext.currentTime;
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const body = audioContext.createBiquadFilter();
    osc.type = 'triangle'; osc.frequency.setValueAtTime(freq, now);
    body.type = 'lowpass'; body.frequency.setValueAtTime(1900, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.015, velocity * 0.16), now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);
    osc.connect(body); body.connect(gain); gain.connect(audioContext.destination);
    osc.start(now); osc.stop(now + 1.3);
  }
  item.lastNote = noteName(freq); item.lastFreq = freq;
  renderStringList();
}

function addString(a, b) {
  const length = a.distanceTo(b);
  if (length < 0.22) return;
  const geometry = new THREE.BufferGeometry().setFromPoints([a, b]);
  const material = new THREE.LineBasicMaterial({ color: 0x62d9ff, transparent: true, opacity: 0.95 });
  const line = new THREE.Line(geometry, material);
  scene.add(line);
  const item = { a: a.clone(), b: b.clone(), length, line, lastNote: noteName(noteFor(length)), lastFreq: noteFor(length) };
  strings.push(item);
  renderStringList();
  playString(item, 0.35);
}
function renderStringList() {
  document.querySelector('#stringCount').textContent = String(strings.length).padStart(2,'0') + ' СТРУН';
  const root = document.querySelector('#strings');
  if (!strings.length) { root.innerHTML = '<div class="empty">Пока нет струн.<br>Создай первую жестом.</div>'; return; }
  root.innerHTML = '';
  strings.forEach((s, i) => {
    const row = document.createElement('div'); row.className = 'string-row';
    const swatch = document.createElement('span'); swatch.className = 'string-swatch';
    const info = document.createElement('div'); info.className = 'string-info';
    const name = document.createElement('strong'); name.textContent = 'Струна ' + (i + 1);
    const meta = document.createElement('small'); meta.textContent = s.lastNote + ' · ' + s.lastFreq.toFixed(1) + ' Гц';
    info.append(name, meta);
    const del = document.createElement('button'); del.className = 'delete-string'; del.textContent = '×'; del.title = 'Удалить струну';
    del.addEventListener('click', () => { scene.remove(s.line); s.line.geometry.dispose(); s.line.material.dispose(); strings.splice(i,1); renderStringList(); });
    row.append(swatch, info, del); root.append(row);
  });
}
function handToWorld(point) {
  return new THREE.Vector3((0.5 - point.x) * 7.2, (0.5 - point.y) * 4.1, 0);
}
function distance(a,b) { return Math.hypot(a.x-b.x, a.y-b.y); }
function pointSegmentDistance(p,a,b) {
  const ab = b.clone().sub(a); const ap = p.clone().sub(a);
  const t = THREE.MathUtils.clamp(ap.dot(ab) / Math.max(ab.lengthSq(), 0.0001), 0, 1);
  return p.distanceTo(a.clone().add(ab.multiplyScalar(t)));
}
async function startCamera() {
  try {
    ensureAudio();
    loadGuitar();
    statusEl.textContent = 'Запрашиваем камеру…';
    hintEl.textContent = 'Подтверди разрешение браузера.';
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'user' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    video.srcObject = stream;
    await video.play();
    const activeTrack = stream.getVideoTracks()[0];
    console.info('AIRSTRINGS camera:', activeTrack?.getSettings?.());
    const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm');
    const fileset = await vision.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
    handLandmarker = await vision.HandLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', delegate: 'GPU' },
      runningMode: 'VIDEO', numHands: 2
    });
    tracking = true;
    statusEl.textContent = 'Камера активна';
    hintEl.textContent = 'Покажи ладони в кадре. Сведи большой и указательный пальцы.';
    document.querySelector('#cameraBtn').textContent = 'Камера включена';
    document.querySelector('#cameraBtn').classList.add('active');
    detectHands();
  } catch (error) {
    console.error(error);
    statusEl.textContent = 'Не удалось запустить';
    hintEl.textContent = error?.message || 'Проверь разрешение камеры и подключение к интернету.';
  }
}
function detectHands() {
  if (!tracking || !handLandmarker) return;
  if (video.currentTime !== lastVideoTime) {
    lastVideoTime = video.currentTime;
    const result = handLandmarker.detectForVideo(video, performance.now());
    const hands = result.landmarks || [];
    const labels = result.handednesses || [];
    handState.textContent = hands.length ? hands.length + ' РУКИ В КАДРЕ' : 'РУКИ НЕ ОБНАРУЖЕНЫ';
    const pinches = hands.map((lm, i) => ({
      lm, label: labels[i]?.[0]?.categoryName || String(i),
      active: distance(lm[4], lm[8]) < 0.065,
      point: handToWorld({x:(lm[4].x+lm[8].x)/2,y:(lm[4].y+lm[8].y)/2})
    }));
    const left = pinches.find(p => p.label.toLowerCase().includes('left')) || pinches[0];
    const right = pinches.find(p => p.label.toLowerCase().includes('right')) || pinches[1];
    if (hands.length >= 2 && left && right && left.active && right.active) {
      cursor.position.copy(left.point); cursor.visible = true;
      creating = { start:left.point.clone(), current:right.point.clone(), both:true };
      hintEl.textContent = 'Отлично! Разводи руки — растягивай струну.';
    } else if (creating?.both) {
      if (hands.length >= 2 && left && right) addString(left.point, right.point);
      else addString(creating.start, creating.current);
      creating = null;
      hintEl.textContent = 'Струна закреплена. Щипни её пальцем, чтобы играть.';
    } else if (hands.length) {
      cursor.position.copy(handToWorld(hands[0][8])); cursor.visible = true;
      hintEl.textContent = hands.length < 2
        ? 'Для создания струны нужны ДВЕ руки. Возьми струну двумя парами пальцев.'
        : 'Зажми большой и указательный пальцы обеих рук одновременно.';
      const now = performance.now();
      for (const p of pinches) {
        const fingertip = handToWorld(p.lm[8]);
        for (const s of strings) {
          if (pointSegmentDistance(fingertip, s.a, s.b) < 0.17 && now - lastPluck > 180) {
            lastPluck = now; playString(s, 0.85); break;
          }
        }
      }
    } else cursor.visible = false;
  }
  requestAnimationFrame(detectHands);
}

document.querySelector('#cameraBtn').addEventListener('click', startCamera);
document.querySelector('#clearBtn').addEventListener('click', () => {
  for (const s of strings) { scene.remove(s.line); s.line.geometry.dispose(); s.line.material.dispose(); }
  strings.length = 0; renderStringList();
});
window.addEventListener('resize', () => {
  const w = sceneRoot.clientWidth, h = sceneRoot.clientHeight;
  camera3d.aspect = w / h; camera3d.updateProjectionMatrix(); renderer.setSize(w,h);
});
function animate() {
  requestAnimationFrame(animate);
  if (creating) {
    // Temporary preview: the final string is fixed in world coordinates on release.
    const points = [creating.start, creating.current];
    if (!window.previewLine) {
      const g = new THREE.BufferGeometry().setFromPoints(points);
      window.previewLine = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffd58a, linewidth: 2 }));
      scene.add(window.previewLine);
    } else window.previewLine.geometry.setFromPoints(points);
  } else if (window.previewLine) {
    scene.remove(window.previewLine); window.previewLine.geometry.dispose(); window.previewLine.material.dispose(); window.previewLine = null;
  }
  renderer.render(scene, camera3d);
}
camera3d.aspect = sceneRoot.clientWidth / sceneRoot.clientHeight;
camera3d.updateProjectionMatrix();
// Шесть заранее установленных струн — инструмент готов сразу после открытия.
for (let i = 0; i < 6; i++) {
  const y = 2.0 - i * 0.8;
  const a = new THREE.Vector3(-3.15, y, 0);
  const b = new THREE.Vector3(3.15, y, 0);
  const g = new THREE.BufferGeometry().setFromPoints([a,b]);
  const m = new THREE.LineBasicMaterial({color:0x62d9ff,transparent:true,opacity:0.88});
  const line = new THREE.Line(g,m);
  scene.add(line);
  const item = {a,b,length:a.distanceTo(b),line,lastNote:'—',lastFreq:0};
  strings.push(item);
}
renderStringList();
animate();
