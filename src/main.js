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
      <div class="status-card"><span class="status-label">РАСПОЗНАВАНИЕ РУК</span><strong id="status">Ожидает запуска</strong><small id="hint">Включи камеру и покажи обе руки.</small><div id="handHud" class="hand-hud"><span id="leftHand">ЛЕВАЯ РУКА · —</span><span id="rightHand">ПРАВАЯ РУКА · —</span></div></div>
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
const handVisuals = [0,1].map(() => {
  const group = new THREE.Group();
  const joints = Array.from({length:21}, () => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.055,10,10),new THREE.MeshBasicMaterial({color:0x62d9ff}));
    group.add(mesh); return mesh;
  });
  const bonePairs = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
  const bones = bonePairs.map(() => {
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]),new THREE.LineBasicMaterial({color:0x62d9ff,transparent:true,opacity:.85}));
    group.add(line); return line;
  });
  group.visible=false; scene.add(group); return {group,joints,bones,bonePairs};
});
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

// Независимый 2D-слой диагностики: рисуется поверх видео и не зависит от 3D-камеры.
const trackingOverlay = document.createElement('canvas');
trackingOverlay.id = 'trackingOverlay';
Object.assign(trackingOverlay.style, {
  position:'fixed', inset:'0', width:'100vw', height:'100dvh',
  zIndex:'3', pointerEvents:'none'
});
document.body.appendChild(trackingOverlay);
const overlayCtx = trackingOverlay.getContext('2d');
const fingerConnections = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
function resizeTrackingOverlay() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  trackingOverlay.width = Math.round(window.innerWidth*dpr);
  trackingOverlay.height = Math.round(window.innerHeight*dpr);
  overlayCtx.setTransform(dpr,0,0,dpr,0,0);
}
function landmarkToScreen(p) {
  const vw=video.videoWidth||1280, vh=video.videoHeight||720;
  const scale=Math.max(window.innerWidth/vw,window.innerHeight/vh);
  const shownW=vw*scale, shownH=vh*scale;
  const cropX=(shownW-window.innerWidth)/2, cropY=(shownH-window.innerHeight)/2;
  return {
    x: window.innerWidth - (p.x*shownW-cropX),
    y: p.y*shownH-cropY
  };
}
function drawTrackingOverlay(hands=[], pinches=[]) {
  const w=window.innerWidth,h=window.innerHeight;
  overlayCtx.clearRect(0,0,w,h);
  hands.forEach((lm,handIndex)=>{
    const pts=lm.map(landmarkToScreen);
    overlayCtx.lineCap='round'; overlayCtx.lineJoin='round';
    overlayCtx.strokeStyle=handIndex===0?'rgba(75,224,255,.95)':'rgba(255,190,92,.95)';
    overlayCtx.lineWidth=3;
    fingerConnections.forEach(([a,b])=>{
      overlayCtx.beginPath(); overlayCtx.moveTo(pts[a].x,pts[a].y); overlayCtx.lineTo(pts[b].x,pts[b].y); overlayCtx.stroke();
    });
    pts.forEach((p,i)=>{
      const tip=[4,8,12,16,20].includes(i);
      overlayCtx.beginPath(); overlayCtx.arc(p.x,p.y,tip?7:4.5,0,Math.PI*2);
      overlayCtx.fillStyle=tip?'#fff0a8':(handIndex===0?'#4be0ff':'#ffbe5c');
      overlayCtx.fill();
      overlayCtx.strokeStyle='#07111f'; overlayCtx.lineWidth=1.5; overlayCtx.stroke();
    });
    const pinch=pinches[handIndex];
    if(pinch?.active){
      const p=landmarkToScreen({x:(lm[4].x+lm[8].x)/2,y:(lm[4].y+lm[8].y)/2});
      overlayCtx.beginPath(); overlayCtx.arc(p.x,p.y,15,0,Math.PI*2);
      overlayCtx.strokeStyle='#ffe19b'; overlayCtx.lineWidth=3; overlayCtx.stroke();
    }
  });
  // Линия создания: экранная линия видна сразу, даже пока 3D-слой не обновился.
  if(creating?.screenStart && creating?.screenCurrent){
    overlayCtx.beginPath();
    overlayCtx.moveTo(creating.screenStart.x,creating.screenStart.y);
    overlayCtx.lineTo(creating.screenCurrent.x,creating.screenCurrent.y);
    overlayCtx.strokeStyle='#ffe19b'; overlayCtx.lineWidth=5; overlayCtx.shadowColor='#ffe19b'; overlayCtx.shadowBlur=18; overlayCtx.stroke(); overlayCtx.shadowBlur=0;
  }
  strings.forEach(s=>{
    if(!s.screenA||!s.screenB) return;
    overlayCtx.beginPath(); overlayCtx.moveTo(s.screenA.x,s.screenA.y); overlayCtx.lineTo(s.screenB.x,s.screenB.y);
    overlayCtx.strokeStyle='#62e7ff'; overlayCtx.lineWidth=4; overlayCtx.shadowColor='#62e7ff'; overlayCtx.shadowBlur=14; overlayCtx.stroke(); overlayCtx.shadowBlur=0;
    const mx=(s.screenA.x+s.screenB.x)/2,my=(s.screenA.y+s.screenB.y)/2;
    overlayCtx.fillStyle='#061322'; overlayCtx.strokeStyle='#62e7ff'; overlayCtx.lineWidth=2;
    overlayCtx.beginPath(); overlayCtx.roundRect(mx-25,my-17,50,27,8); overlayCtx.fill(); overlayCtx.stroke();
    overlayCtx.fillStyle='#eafaff'; overlayCtx.font='bold 14px Arial'; overlayCtx.textAlign='center'; overlayCtx.textBaseline='middle'; overlayCtx.fillText(s.lastNote||'E',mx,my-3);
  });
}
resizeTrackingOverlay();

function ensureAudio() {
  if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
  if (audioContext.state === 'suspended') audioContext.resume();
}
function noteFor(length) {
  const base = baseNotes[document.querySelector('#tuning').value] || 110;
  return THREE.MathUtils.clamp(base * Math.pow(2, (6.3 - length) / 3.0), 40, 880);
}
function noteName(freq) {
  const names = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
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

function makeNoteLabel(note) {
  const canvas=document.createElement('canvas'); canvas.width=256; canvas.height=128;
  const ctx=canvas.getContext('2d'); ctx.fillStyle='rgba(4,12,24,.82)'; ctx.strokeStyle='#62d9ff'; ctx.lineWidth=5;
  ctx.beginPath(); ctx.roundRect(8,8,240,112,22); ctx.fill(); ctx.stroke();
  ctx.fillStyle='#eafaff'; ctx.font='bold 54px Arial'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(note,128,64);
  const texture=new THREE.CanvasTexture(canvas); const material=new THREE.SpriteMaterial({map:texture,transparent:true,depthTest:false});
  const sprite=new THREE.Sprite(material); sprite.scale.set(.72,.36,1); return sprite;
}
function updateHandVisual(index, landmarks, active) {
  const visual=handVisuals[index]; if(!visual) return;
  visual.group.visible=!!active;
  if(!active) return;
  const pts=landmarks.map(p=>handToWorld(p));
  visual.joints.forEach((m,i)=>{m.position.copy(pts[i]);m.material.color.set(i===4||i===8?0xffd58a:0x62d9ff);});
  visual.bones.forEach((line,i)=>line.geometry.setFromPoints([pts[visual.bonePairs[i][0]],pts[visual.bonePairs[i][1]]]));
}
function addString(a, b, screenA=null, screenB=null) {
  const length = a.distanceTo(b);
  if (length < 0.22) return;
  const direction=b.clone().sub(a);
  const geometry = new THREE.TubeGeometry(new THREE.LineCurve3(a,b),48,0.018,8,false);
  const material = new THREE.MeshBasicMaterial({ color: 0x62d9ff, transparent: true, opacity: 1 });
  const line = new THREE.Mesh(geometry, material);
  scene.add(line);
  const item = { a: a.clone(), b: b.clone(), screenA, screenB, length, line, lastNote: noteName(noteFor(length)), lastFreq: noteFor(length), label: makeNoteLabel(noteName(noteFor(length))) };
  item.label.position.copy(a.clone().add(b).multiplyScalar(.5)).add(new THREE.Vector3(0,.18,.08)); scene.add(item.label);
  strings.push(item);
  renderStringList();
  playString(item, 0.35);
}
function renderStringList() {
  document.querySelector('#stringCount').textContent = String(strings.length).padStart(2,'0') + ' СТРУН';
  const root = document.querySelector('#strings');
  if (!strings.length) { root.innerHTML = '<div class="empty">Струн пока нет.<br>Создай первую двумя руками прямо в кадре.</div>'; return; }
  root.innerHTML = '';
  strings.forEach((s, i) => {
    const row = document.createElement('div'); row.className = 'string-row';
    const swatch = document.createElement('span'); swatch.className = 'string-swatch';
    const info = document.createElement('div'); info.className = 'string-info';
    const name = document.createElement('strong'); name.textContent = s.lastNote || ('Струна ' + (i + 1));
    const meta = document.createElement('small'); meta.textContent = s.lastNote + ' · ' + s.lastFreq.toFixed(1) + ' Гц';
    info.append(name, meta);
    const del = document.createElement('button'); del.className = 'delete-string'; del.textContent = '×'; del.title = 'Удалить струну';
    del.addEventListener('click', () => { scene.remove(s.label); s.label?.material?.map?.dispose(); s.label?.material?.dispose(); scene.remove(s.line); s.line.geometry.dispose(); s.line.material.dispose(); strings.splice(i,1); renderStringList(); });
    row.append(swatch, info, del); root.append(row);
  });
}
function handToWorld(point) {
  // Переводим координаты MediaPipe в координаты видимой области видео.
  // Видео растянуто через object-fit: cover и зеркально отражено CSS.
  const vw = video.videoWidth || 1280;
  const vh = video.videoHeight || 720;
  const rect = { width: window.innerWidth, height: window.innerHeight };
  const scale = Math.max(rect.width / vw, rect.height / vh);
  const shownW = vw * scale;
  const shownH = vh * scale;
  const cropX = (shownW - rect.width) / 2;
  const cropY = (shownH - rect.height) / 2;
  const screenX = 1 - ((point.x * shownW - cropX) / rect.width);
  const screenY = (point.y * shownH - cropY) / rect.height;
  const ndc = new THREE.Vector3(screenX * 2 - 1, 1 - screenY * 2, 0);
  ndc.unproject(camera3d);
  const ray = ndc.sub(camera3d.position).normalize();
  const distanceToPlane = -camera3d.position.z / ray.z;
  return camera3d.position.clone().add(ray.multiplyScalar(distanceToPlane));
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
let previousTips = [null,null];
function detectHands() {
  if (!tracking || !handLandmarker) return;
  if (video.currentTime !== lastVideoTime) {
    lastVideoTime = video.currentTime;
    const result = handLandmarker.detectForVideo(video, performance.now());
    const hands = result.landmarks || [];
    const labels = result.handednesses || [];
    handState.textContent = hands.length ? hands.length + ' РУКИ В КАДРЕ' : 'РУКИ НЕ ОБНАРУЖЕНЫ';
    document.querySelector('#handHud').dataset.detected = String(hands.length);
    const pinches = hands.map((lm,i) => ({
      lm, label: labels[i]?.[0]?.categoryName || (i===0?'Left':'Right'),
      active: distance(lm[4],lm[8]) < .075,
      point: handToWorld({x:(lm[4].x+lm[8].x)/2,y:(lm[4].y+lm[8].y)/2}),
      screenPoint: landmarkToScreen({x:(lm[4].x+lm[8].x)/2,y:(lm[4].y+lm[8].y)/2})
    }));
    pinches.forEach((p,i)=>updateHandVisual(i,p.lm,true));
    drawTrackingOverlay(hands,pinches);
    for(let i=hands.length;i<2;i++) updateHandVisual(i,null,false);
    const left=pinches.find(p=>p.label.toLowerCase().includes('left'))||pinches[0];
    const right=pinches.find(p=>p.label.toLowerCase().includes('right'))||pinches[1];
    const leftHud=document.querySelector('#leftHand'), rightHud=document.querySelector('#rightHand');
    const setHud=(el,p)=>{el.classList.toggle('seen',!!p);el.classList.toggle('pinching',!!p?.active);el.textContent=(el===leftHud?'ЛЕВАЯ':'ПРАВАЯ')+' РУКА · '+(!p?'НЕ ВИДНА':p.active?'ЗАХВАТ':'РАСПОЗНАНА');};
    setHud(leftHud,left); setHud(rightHud,right);
    if(hands.length>=2&&left&&right&&left.active&&right.active){
      if(!creating) creating={start:left.point.clone(),current:right.point.clone(),screenStart:{...left.screenPoint},screenCurrent:{...right.screenPoint},both:true};
      creating.start.copy(left.point);
      creating.current.copy(right.point);
      creating.screenStart={...left.screenPoint};
      creating.screenCurrent={...right.screenPoint};
      cursor.position.copy(left.point);cursor.visible=true;
      hintEl.textContent='Обе руки распознаны. Разводи пальцы — струна появится между ними.';
    } else if(creating?.both) {
      // Отпускание любого захвата завершает создание; координаты сохраняются из последнего кадра с двумя руками.
      addString(creating.start,creating.current,creating.screenStart,creating.screenCurrent); creating=null;
      hintEl.textContent='Струна закреплена. Проводи пальцем поперёк неё.';
    } else if(hands.length) {
      cursor.position.copy(handToWorld(hands[0][8]));cursor.visible=true;
      hintEl.textContent=hands.length<2?'Подними вторую руку — для создания нужны обе.':'Зажми большой и указательный пальцы обеих рук одновременно.';
      const now=performance.now();
      pinches.forEach((p,i)=>{
        const tip=handToWorld(p.lm[8]), prev=previousTips[i];
        if(prev && !p.active && tip.distanceTo(prev)>.035){
          for(const s of strings){
            const near=Math.min(pointSegmentDistance(tip,s.a,s.b),pointSegmentDistance(prev,s.a,s.b));
            if(near<.22 && now-lastPluck>130){lastPluck=now;playString(s,.9);s.line.material.color.set(0xffd58a);setTimeout(()=>s.line.material.color.set(0x62d9ff),130);break;}
          }
        }
        previousTips[i]=tip;
      });
    } else {
      drawTrackingOverlay([],[]);
      cursor.visible=false; previousTips=[null,null];
      hintEl.textContent='Покажи обе руки в кадре — появятся индикаторы распознавания.';
    }
  }
  requestAnimationFrame(detectHands);
}

document.querySelector('#cameraBtn').addEventListener('click', startCamera);
document.querySelector('#clearBtn').addEventListener('click', () => {
  for (const s of strings) { scene.remove(s.label); scene.remove(s.line); s.line.geometry.dispose(); s.line.material.dispose(); s.label?.material?.map?.dispose(); s.label?.material?.dispose(); }
  strings.length = 0; renderStringList();
});
window.addEventListener('resize', () => {
  resizeTrackingOverlay();
  const w = sceneRoot.clientWidth, h = sceneRoot.clientHeight;
  camera3d.aspect = w / h; camera3d.updateProjectionMatrix(); renderer.setSize(w,h);
});
function animate() {
  requestAnimationFrame(animate);
  if (creating) {
    const points = [creating.start, creating.current];
    if (!window.previewLine) {
      const g = new THREE.TubeGeometry(new THREE.LineCurve3(points[0],points[1]),48,0.025,8,false);
      window.previewLine = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xffd58a }));
      scene.add(window.previewLine);
    } else { window.previewLine.geometry.dispose(); window.previewLine.geometry = new THREE.TubeGeometry(new THREE.LineCurve3(points[0],points[1]),48,0.025,8,false); }
  } else if (window.previewLine) {
    scene.remove(window.previewLine); window.previewLine.geometry.dispose(); window.previewLine.material.dispose(); window.previewLine = null;
  }
  renderer.render(scene, camera3d);
}
camera3d.aspect = sceneRoot.clientWidth / sceneRoot.clientHeight;
camera3d.updateProjectionMatrix();
// Струн при запуске нет: инструмент создаёт только игрок двумя руками.
document.querySelector('#tuning').addEventListener('change',()=>{
  strings.forEach(s=>{
    s.lastFreq=noteFor(s.length); s.lastNote=noteName(s.lastFreq);
    s.label.material.map.dispose(); s.label.material.dispose();
    s.label=makeNoteLabel(s.lastNote);
    s.label.position.copy(s.a.clone().add(s.b).multiplyScalar(.5)).add(new THREE.Vector3(0,.18,.08));
    scene.add(s.label);
  });
  renderStringList();
});
renderStringList();
animate();
