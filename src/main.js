import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

const app = document.querySelector('#app');
app.innerHTML = `
  <header class="topbar">
    <a class="brand" href="#"><span class="brand-mark">A</span><span>AIR<span class="brand-light">STRINGS</span></span></a>
    <div class="top-meta"><span class="live-dot"></span> ВИРТУАЛЬНАЯ ЛАБОРАТОРИЯ ЗВУКА</div>
    <select id="instrumentSelect" class="instrument-select" aria-label="Выбор инструмента">
      <option value="acoustic_guitar_steel">Гитара · стальная</option>
      <option value="acoustic_guitar_nylon">Гитара · нейлоновая</option>
      <option value="acoustic_grand_piano">Фортепиано</option>
      <option value="electric_piano_1">Электропиано</option>
      <option value="electric_guitar_clean">Электрогитара</option>
      <option value="violin">Скрипка</option>
      <option value="cello">Виолончель</option>
      <option value="flute">Флейта</option>
      <option value="trumpet">Труба</option>
      <option value="alto_sax">Альт-саксофон</option>
      <option value="drums">Ударные</option>
    </select>
    <button id="cameraBtn" class="primary">Включить камеру</button>
  </header>
  <nav id="transport" class="transport" aria-label="Музыкальная панель">
    <button id="recordBtn" class="transport-btn">● Запись</button>
    <button id="playBtn" class="transport-btn">▶ Воспроизвести</button>
    <button id="stopBtn" class="transport-btn" disabled>■ Стоп</button>
    <button id="undoBtn" class="transport-btn">↶ Отменить</button>
    <span class="transport-divider"></span>
    <button id="metroBtn" class="transport-btn">Метроном</button>
    <label class="bpm-control">BPM <input id="bpmInput" type="number" min="40" max="220" value="100"></label>
    <span id="recordStatus" class="record-status">ГОТОВ К ИГРЕ</span>
  </nav>
  <section id="musicPanel" class="music-panel" aria-label="Музыкальные режимы">
    <div class="music-panel-head"><span>МУЗЫКАЛЬНЫЙ РЕЖИМ</span><button id="musicPanelToggle" type="button" aria-expanded="true">Свернуть</button></div>
    <div id="musicControls" class="music-controls">
      <label>Режим<select id="musicMode"><option value="free">Свободная игра</option><option value="scale">Игра по гамме</option><option value="chord">Аккорды</option><option value="learn">Обучение нотам</option></select></label>
      <label>Тональность<select id="musicKey"><option>C</option><option>C#</option><option>D</option><option>D#</option><option>E</option><option>F</option><option>F#</option><option>G</option><option>G#</option><option>A</option><option>A#</option><option>B</option></select></label>
      <label id="scaleChoice">Гамма<select id="scaleType"><option value="major">Мажор</option><option value="minor">Минор</option><option value="pentatonic">Пентатоника</option></select></label>
      <label id="chordChoice" hidden>Аккорд<select id="chordType"><option value="major">Мажор</option><option value="minor">Минор</option><option value="diminished">Уменьшённый</option><option value="sus4">Sus4</option></select></label>
      <div id="trainingTarget" class="training-target" hidden><small>НАЙДИ ЭТУ НОТУ</small><strong id="targetNote">C</strong><button id="nextTarget" type="button">Другая нота</button></div>
      <p id="musicHint">Создавай струны и играй свободно.</p>
    </div>
  </section>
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
        <div class="fx-panel">
          <div class="fx-heading">ОБРАБОТКА ЗВУКА <span id="fxState">ВЫКЛ</span></div>
          <label class="fx-control">Реверберация <input id="reverbMix" type="range" min="0" max="100" value="22"><output id="reverbValue">22%</output></label>
          <label class="fx-control">Эхо <input id="delayMix" type="range" min="0" max="65" value="12"><output id="delayValue">12%</output></label>
          <label class="fx-control">Хорус <input id="chorusMix" type="range" min="0" max="60" value="10"><output id="chorusValue">10%</output></label>
          <label class="fx-control">Общая громкость <input id="masterVolume" type="range" min="0" max="100" value="80"><output id="volumeValue">80%</output></label>
          <button id="muteStringsBtn" class="secondary">Глушение: выкл.</button>
        </div>
        <button id="testSoundBtn" class="secondary">Проверить звук</button>
        <button id="clearBtn" class="secondary">Удалить все струны</button>
        <p class="note">Звук создаётся прямо в браузере. Для первого звука коснись экрана или нажми кнопку камеры.</p>
      </aside>
    </section>
    <section class="instructions">
      <div><span class="step-no">01</span><strong>Захвати</strong><p>Соедини большой и указательный пальцы обеих рук. Удерживай захват.</p></div>
      <div><span class="step-no">02</span><strong>Растяни</strong><p>Разводи руки. Над отрезком в реальном времени появятся нота и частота — меняй длину, чтобы выбрать высоту.</p></div>
      <div><span class="step-no">03</span><strong>Играй</strong><p>Отпусти оба захвата. Нота закрепится только после устойчивого распознавания отпускания. Проводи пальцем поперёк струны.</p></div>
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
let soundfontModule = null;
let fxInput=null, masterGain=null, reverbSend=null, delaySend=null, chorusSend=null;
let reverbNode=null, delayNode=null, delayFeedback=null, chorusDelay=null, chorusLfo=null, chorusDepth=null;
let fxReady=false, muteAfterPluck=false;
let fxSettings={reverb:.22,delay:.12,chorus:.10,volume:.8};
const loadedInstruments = new Map();
let selectedInstrument = 'acoustic_guitar_steel';
const instrumentPromises = new Map();
const drumPads = [];
const undoStack = [];
let recordedEvents = [];
let isRecording = false;
let recordingStartedAt = 0;
let playbackTimers = [];
let playbackToken = 0;
let isPlayback = false;
let metronomeTimer = null;
const drumNotes = [36,38,42,46,45,49,51,39];
const drumNames = ['БАС-БАРАБАН','МАЛЫЙ','ЗАКРЫТЫЙ ХЭТ','ОТКРЫТЫЙ ХЭТ','ТОМ','КРАШ','РАЙД','ХЛОПОК'];
// soundfont-player не содержит инструмента с именем "percussion".
// Используем реально существующие GM-пресеты библиотеки для каждого типа пэда.
const drumInstruments = ['synth_drum','taiko_drum','woodblock','reverse_cymbal','melodic_tom','reverse_cymbal','tubular_bells','applause'];
let lastFingerPoints = new Map();
let handLandmarker;
let stream;
let tracking = false;
let creating = null;
let endpointDrag = null;
let pinchStartFrames = 0;
let releaseFrames = 0;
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
    const dx=creating.screenCurrent.x-creating.screenStart.x,dy=creating.screenCurrent.y-creating.screenStart.y;
    overlayCtx.strokeStyle='#ffe19b'; overlayCtx.lineWidth=5; overlayCtx.shadowColor='#ffe19b'; overlayCtx.shadowBlur=18;
    if(selectedInstrument==='drums'){
      overlayCtx.beginPath(); overlayCtx.arc((creating.screenStart.x+creating.screenCurrent.x)/2,(creating.screenStart.y+creating.screenCurrent.y)/2,Math.max(28,Math.hypot(dx,dy)/2),0,Math.PI*2); overlayCtx.stroke();
    } else {
      overlayCtx.beginPath(); overlayCtx.moveTo(creating.screenStart.x,creating.screenStart.y); overlayCtx.lineTo(creating.screenCurrent.x,creating.screenCurrent.y); overlayCtx.stroke();
    }
    overlayCtx.shadowBlur=0;
    // Live note preview: pitch updates continuously while the user stretches the string.
    if(selectedInstrument!=='drums' && creating.start && creating.current) {
      const previewLength=creating.start.distanceTo(creating.current);
      const previewFreq=noteFor(previewLength);
      const previewNote=noteName(previewFreq);
      const cx=(creating.screenStart.x+creating.screenCurrent.x)/2;
      const cy=(creating.screenStart.y+creating.screenCurrent.y)/2;
      const label='НОТА '+previewNote+'  ·  '+previewFreq.toFixed(1)+' Гц';
      overlayCtx.font='bold 15px Arial';
      const labelWidth=overlayCtx.measureText(label).width+28;
      overlayCtx.fillStyle='rgba(4,12,24,.94)';
      overlayCtx.strokeStyle='#ffe19b'; overlayCtx.lineWidth=2;
      overlayCtx.beginPath(); overlayCtx.roundRect(cx-labelWidth/2,cy-48,labelWidth,30,9); overlayCtx.fill(); overlayCtx.stroke();
      overlayCtx.fillStyle='#fff0c4'; overlayCtx.textAlign='center'; overlayCtx.textBaseline='middle';
      overlayCtx.fillText(label,cx,cy-33);
      overlayCtx.font='bold 10px Arial'; overlayCtx.fillStyle='#ffffff';
      overlayCtx.fillText('ОТПУСТИ ОБЕ РУКИ — ЗАКРЕПИТЬ',cx,cy+22);
    } else if(selectedInstrument==='drums' && creating) {
      const cx=(creating.screenStart.x+creating.screenCurrent.x)/2;
      const cy=(creating.screenStart.y+creating.screenCurrent.y)/2;
      overlayCtx.font='bold 13px Arial'; overlayCtx.fillStyle='#fff0c4'; overlayCtx.textAlign='center';
      overlayCtx.fillText('ОТПУСТИ ОБЕ РУКИ — СОЗДАТЬ ПЭД',cx,cy+22);
    }
  }
  strings.forEach(s=>{
    if(!s.screenA||!s.screenB) return;
    overlayCtx.beginPath(); overlayCtx.moveTo(s.screenA.x,s.screenA.y); overlayCtx.lineTo(s.screenB.x,s.screenB.y);
    const neon=hexColor(s.color||0x62e7ff);
    overlayCtx.strokeStyle=neon; overlayCtx.lineWidth=4; overlayCtx.shadowColor=neon; overlayCtx.shadowBlur=22; overlayCtx.stroke(); overlayCtx.shadowBlur=0;
    const mx=(s.screenA.x+s.screenB.x)/2,my=(s.screenA.y+s.screenB.y)/2;
    overlayCtx.fillStyle='#061322'; overlayCtx.strokeStyle=neon; overlayCtx.lineWidth=2;
    overlayCtx.beginPath(); overlayCtx.roundRect(mx-25,my-17,50,27,8); overlayCtx.fill(); overlayCtx.stroke();
    overlayCtx.fillStyle='#ffffff'; overlayCtx.font='bold 14px Arial'; overlayCtx.textAlign='center'; overlayCtx.textBaseline='middle'; overlayCtx.fillText(s.lastNote||'E',mx,my-3);
    // Яркие маркеры показывают точки, за которые можно перетаскивать ноту.
    [s.screenA,s.screenB].forEach((p)=>{
      overlayCtx.beginPath();overlayCtx.arc(p.x,p.y,11,0,Math.PI*2);overlayCtx.fillStyle='#07111f';overlayCtx.fill();overlayCtx.strokeStyle=neon;overlayCtx.lineWidth=3;overlayCtx.shadowColor=neon;overlayCtx.shadowBlur=18;overlayCtx.stroke();overlayCtx.shadowBlur=0;
      overlayCtx.beginPath();overlayCtx.arc(p.x,p.y,3,0,Math.PI*2);overlayCtx.fillStyle='#ffffff';overlayCtx.fill();
    });
  });
  drumPads.forEach(p=>{
    overlayCtx.beginPath(); overlayCtx.arc(p.x,p.y,p.r,0,Math.PI*2);
    overlayCtx.fillStyle='rgba(12,24,44,.48)'; overlayCtx.fill();
    overlayCtx.lineWidth=4; overlayCtx.strokeStyle='#ffbd68'; overlayCtx.shadowColor='#ff9f43'; overlayCtx.shadowBlur=15; overlayCtx.stroke(); overlayCtx.shadowBlur=0;
    overlayCtx.fillStyle='#fff0d7'; overlayCtx.font='bold 11px Arial'; overlayCtx.textAlign='center'; overlayCtx.textBaseline='middle'; overlayCtx.fillText(p.name,p.x,p.y);
  });
}
resizeTrackingOverlay();

async function ensureAudio() {
  if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
  if (!fxReady) setupAudioEffects();
  if (audioContext.state !== 'running') await audioContext.resume();
  if (audioContext.state !== 'running') throw new Error('AudioContext не перешёл в состояние running: ' + audioContext.state);
}
function setupAudioEffects() {
  if(fxReady)return;
  fxInput=audioContext.createGain();
  masterGain=audioContext.createGain();
  reverbSend=audioContext.createGain();
  delaySend=audioContext.createGain();
  chorusSend=audioContext.createGain();
  reverbNode=audioContext.createConvolver();
  const length=Math.floor(audioContext.sampleRate*2.15);
  const impulse=audioContext.createBuffer(2,length,audioContext.sampleRate);
  for(let ch=0;ch<2;ch++){
    const data=impulse.getChannelData(ch);
    for(let i=0;i<length;i++){const t=i/length;data[i]=(Math.random()*2-1)*Math.pow(1-t,2.7);}
  }
  reverbNode.buffer=impulse;
  delayNode=audioContext.createDelay(1.2);delayNode.delayTime.value=.27;
  delayFeedback=audioContext.createGain();delayFeedback.gain.value=.22;
  chorusDelay=audioContext.createDelay(.08);chorusDelay.delayTime.value=.023;
  chorusLfo=audioContext.createOscillator();chorusLfo.frequency.value=.75;
  chorusDepth=audioContext.createGain();chorusDepth.gain.value=.008;
  chorusLfo.connect(chorusDepth);chorusDepth.connect(chorusDelay.delayTime);chorusLfo.start();
  fxInput.connect(masterGain);
  fxInput.connect(reverbSend);reverbSend.connect(reverbNode);reverbNode.connect(masterGain);
  fxInput.connect(delaySend);delaySend.connect(delayNode);delayNode.connect(masterGain);delayNode.connect(delayFeedback);delayFeedback.connect(delayNode);
  fxInput.connect(chorusSend);chorusSend.connect(chorusDelay);chorusDelay.connect(masterGain);
  masterGain.connect(audioContext.destination);
  fxReady=true;applyFxSettings();
}
function applyFxSettings(){
  if(!fxReady)return;
  const now=audioContext.currentTime;
  masterGain.gain.setTargetAtTime(fxSettings.volume,now,.025);
  reverbSend.gain.setTargetAtTime(fxSettings.reverb*.72,now,.04);
  delaySend.gain.setTargetAtTime(fxSettings.delay*.62,now,.04);
  chorusSend.gain.setTargetAtTime(fxSettings.chorus*.55,now,.04);
  delayFeedback.gain.setTargetAtTime(.12+fxSettings.delay*.42,now,.04);
  document.querySelector('#fxState').textContent=(fxSettings.reverb+fxSettings.delay+fxSettings.chorus)>0.025?'АКТИВНА':'ВЫКЛ';
}
function bindFxControl(id,key,outputId){
  const el=document.querySelector('#'+id),out=document.querySelector('#'+outputId);
  const update=()=>{fxSettings[key]=Number(el.value)/(key==='volume'?100:100);out.value=el.value+'%';out.textContent=el.value+'%';if(fxReady)applyFxSettings();};
  el.addEventListener('input',update);update();
}
bindFxControl('reverbMix','reverb','reverbValue');
bindFxControl('delayMix','delay','delayValue');
bindFxControl('chorusMix','chorus','chorusValue');
bindFxControl('masterVolume','volume','volumeValue');
const noteNames = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const keyPitch = {C:0,'C#':1,D:2,'D#':3,E:4,F:5,'F#':6,G:7,'G#':8,A:9,'A#':10,B:11};
const scaleIntervals = {major:[0,2,4,5,7,9,11],minor:[0,2,3,5,7,8,10],pentatonic:[0,2,4,7,9]};
const chordIntervals = {major:[0,4,7],minor:[0,3,7],diminished:[0,3,6],sus4:[0,5,7]};
let trainingPitch = 0;
function currentMusicMode(){return document.querySelector('#musicMode')?.value||'free';}
function nearestAllowedMidi(midi,intervals){
  const root=keyPitch[document.querySelector('#musicKey').value]||0;
  let best=midi,bestDistance=Infinity;
  for(let candidate=Math.max(28,midi-6);candidate<=Math.min(88,midi+6);candidate++){
    if(intervals.includes(((candidate%12-root)+12)%12)){
      const d=Math.abs(candidate-midi);
      if(d<bestDistance){best=candidate;bestDistance=d;}
    }
  }
  return best;
}
function midiForLength(length){
  const base=baseNotes[document.querySelector('#tuning').value]||110;
  const raw=THREE.MathUtils.clamp(base*Math.pow(2,(6.3-length)/3),40,880);
  let midi=Math.round(69+12*Math.log2(raw/440));
  const mode=currentMusicMode();
  if(mode==='scale'||mode==='learn'){
    const intervals=scaleIntervals[document.querySelector('#scaleType').value]||scaleIntervals.major;
    midi=nearestAllowedMidi(midi,intervals);
  }else if(mode==='chord'){
    const intervals=chordIntervals[document.querySelector('#chordType').value]||chordIntervals.major;
    midi=nearestAllowedMidi(midi,intervals);
  }
  return midi;
}
function noteFor(length){return 440*Math.pow(2,(midiForLength(length)-69)/12);}
function updateTrainingTarget(){
  const root=keyPitch[document.querySelector('#musicKey').value]||0;
  const intervals=scaleIntervals[document.querySelector('#scaleType').value]||scaleIntervals.major;
  trainingPitch=(root+intervals[Math.floor(Math.random()*intervals.length)])%12;
  document.querySelector('#targetNote').textContent=noteNames[trainingPitch];
}
function updateMusicPanel(){
  const mode=currentMusicMode();
  document.querySelector('#scaleChoice').hidden=mode!=='scale'&&mode!=='learn';
  document.querySelector('#chordChoice').hidden=mode!=='chord';
  document.querySelector('#trainingTarget').hidden=mode!=='learn';
  const hints={free:'Создавай струны и играй свободно.',scale:'Высота каждой струны будет подстраиваться под выбранную гамму.',chord:'Любое касание струны сыграет выбранный аккорд.',learn:'Попади в ноту, показанную в задании. Точность определяется по высоте струны.'};
  document.querySelector('#musicHint').textContent=hints[mode];
  if(mode==='learn')updateTrainingTarget();
  strings.forEach(s=>rebuildString(s,false));
  renderStringList();
}
function noteName(freq) {
  const names = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
  const midi = Math.round(69 + 12 * Math.log2(freq / 440));
  return names[(midi % 12 + 12) % 12] + (Math.floor(midi / 12) - 1);
}
async function loadInstrument(name=selectedInstrument) {
  if(name==='drums') name='percussion';
  if(loadedInstruments.has(name)) return loadedInstruments.get(name);
  if(instrumentPromises.has(name)) return instrumentPromises.get(name);
  const pending = (async()=>{
    if(!soundfontModule) soundfontModule=await import('https://cdn.jsdelivr.net/npm/soundfont-player@0.12.0/+esm');
    const createInstrument = soundfontModule.instrument || soundfontModule.default?.instrument || soundfontModule.default || soundfontModule.Soundfont?.instrument;
    if(typeof createInstrument !== 'function') {
      throw new Error('Не найден метод instrument() в soundfont-player. Экспорты: '+Object.keys(soundfontModule).join(', '));
    }
    const instrument=await createInstrument(audioContext,name,{soundfont:'MusyngKite',format:'mp3'});
    if(!instrument || typeof instrument.play !== 'function') throw new Error('SoundFont не вернул метод play() для '+name);
    loadedInstruments.set(name,instrument);
    return instrument;
  })();
  instrumentPromises.set(name,pending);
  try { return await pending; }
  finally { instrumentPromises.delete(name); }
}
async function loadSelectedInstrument() {
  try {
    const name=selectedInstrument==='drums'?'synth_drum':selectedInstrument;
    await loadInstrument(name);
    hintEl.textContent=selectedInstrument==='drums'?'Звуковые сэмплы ударных загружены. Создавай круглые пэды и стучи по ним.':'Звуковые сэмплы инструмента загружены.';
  } catch(error) {
    console.error('Soundfont load failed:',error);
    hintEl.textContent='Не удалось загрузить сэмплы. Проверь интернет-соединение.';
  }
}
function captureEvent(event) {
  if (!isRecording || isPlayback) return;
  recordedEvents.push({...event, time: performance.now()-recordingStartedAt});
  document.querySelector('#recordStatus').textContent='ЗАПИСАНО: '+recordedEvents.length;
}
async function playString(item, velocity = 0.8) {
  const freq = noteFor(item.length);
  const midi = Math.round(69 + 12 * Math.log2(freq / 440));
  try {
    await ensureAudio();
    const instrument=await loadInstrument(selectedInstrument);
    await ensureAudio();
    const mode=currentMusicMode();
    const notes=mode==='chord'
      ? (chordIntervals[document.querySelector('#chordType').value]||chordIntervals.major).map(interval=>(keyPitch[document.querySelector('#musicKey').value]||0)+interval+48)
      : [midi];
    notes.forEach(chordMidi=>{
      instrument.play(chordMidi,audioContext.currentTime,{gain:Math.min(1,velocity*(notes.length>1?.72:1)),duration:muteAfterPluck?0.35:2.8,destination:fxInput||audioContext.destination});
      captureEvent({type:'string',instrument:selectedInstrument,note:chordMidi,velocity:Math.min(1,velocity)});
    });
    if(mode==='learn'){
      if(midi%12===trainingPitch){document.querySelector('#musicHint').textContent='Верно! '+noteNames[trainingPitch]+' найдена. Следующая нота…';updateTrainingTarget();}
      else document.querySelector('#musicHint').textContent='Пока нет. Нужна нота '+noteNames[trainingPitch]+'.';
    }
    item.lastNote=noteName(freq); item.lastFreq=freq;
    renderStringList();
  } catch(error) {
    console.error('Instrument sample unavailable:',error);
    hintEl.textContent='Сэмплы инструмента не загрузились — звук не подменяется синтезатором.';
  }
}
async function playDrum(pad,velocity=.9) {
  const now=performance.now();
  if(now-(pad.lastHit||0)<180) return;
  pad.lastHit=now;
  try {
    await ensureAudio();
    const sample=await loadInstrument(pad.instrument);
    await ensureAudio();
    sample.play(pad.note,audioContext.currentTime,{gain:Math.min(1,velocity),duration:1.8,destination:fxInput||audioContext.destination});
    captureEvent({type:'drum',instrument:pad.instrument,note:pad.note,velocity:Math.min(1,velocity)});
    hintEl.textContent='Удар: '+pad.name;
  } catch(error) {
    console.error('Drum sample unavailable:',pad.instrument,error);
    hintEl.textContent='Ошибка сэмпла '+pad.name+': '+(error?.message||String(error));
  }
}
function createDrumPad(center,radius) {
  tactileFeedback('create');
  const index=drumPads.length%drumNotes.length;
  const pad={x:center.x,y:center.y,r:Math.max(28,Math.min(105,radius)),note:drumNotes[index],name:drumNames[index],instrument:drumInstruments[index],lastHit:0};
  drumPads.push(pad);
  undoStack.push({type:'pad',item:pad});
  hintEl.textContent='Барабан готов! Коснись его пальчиком, чтобы сыграть.';
}

const neonPalette=[0x39e7ff,0xff4fd8,0x9b6bff,0x63ff9b,0xffb347,0xff5577,0x65a7ff,0xe5ff55];
let neonIndex=0;
function hexColor(value){return '#'+value.toString(16).padStart(6,'0');}
function makeNoteLabel(note,color='#62d9ff') {
  const canvas=document.createElement('canvas'); canvas.width=256; canvas.height=128;
  const ctx=canvas.getContext('2d'); ctx.fillStyle='rgba(4,12,24,.88)'; ctx.strokeStyle=color; ctx.lineWidth=5;
  ctx.shadowColor=color; ctx.shadowBlur=18;
  ctx.beginPath(); ctx.roundRect(8,8,240,112,22); ctx.fill(); ctx.stroke(); ctx.shadowBlur=0;
  ctx.fillStyle='#ffffff'; ctx.font='bold 54px Arial'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(note,128,64);
  const texture=new THREE.CanvasTexture(canvas); const material=new THREE.SpriteMaterial({map:texture,transparent:true,depthTest:false});
  const sprite=new THREE.Sprite(material); sprite.scale.set(.72,.36,1); return sprite;
}
function rebuildString(s,refreshList=true) {
  const previousNote=s.lastNote;
  const length=s.a.distanceTo(s.b);
  s.length=length; s.lastFreq=noteFor(length); s.lastNote=noteName(s.lastFreq);
  const curve=new THREE.LineCurve3(s.a,s.b);
  s.line.geometry.dispose(); s.line.geometry=new THREE.TubeGeometry(curve,48,.018,8,false);
  s.glow.geometry.dispose(); s.glow.geometry=new THREE.TubeGeometry(curve,48,.052,10,false);
  if(previousNote!==s.lastNote) {
    s.label.material.map?.dispose(); s.label.material.dispose();
    s.label=makeNoteLabel(s.lastNote,hexColor(s.color));
    scene.add(s.label);
  }
  s.label.position.copy(s.a.clone().add(s.b).multiplyScalar(.5)).add(new THREE.Vector3(0,.18,.08));
  if(refreshList)renderStringList();
}
function handleEndpointEditing(hands,pinches) {
  if(creating) return false;
  if(endpointDrag) {
    const pinch=pinches[endpointDrag.handIndex];
    if(!pinch || !pinch.active) { endpointDrag=null; renderStringList(); hintEl.textContent='Положение ноты обновлено.'; return true; }
    const p=pinch.screenPoint;
    const s=endpointDrag.string;
    s[endpointDrag.end==='a'?'screenA':'screenB']={x:p.x,y:p.y};
    s[endpointDrag.end].copy(handToWorld({x:(hands[endpointDrag.handIndex][4].x+hands[endpointDrag.handIndex][8].x)/2,y:(hands[endpointDrag.handIndex][4].y+hands[endpointDrag.handIndex][8].y)/2}));
    rebuildString(s,false);
    hintEl.textContent='Корректировка ноты: отпусти пальцы, чтобы закрепить конец.';
    return true;
  }
  if(hands.length!==1 || !pinches[0]?.active) return false;
  const p=pinches[0].screenPoint;
  let best=null,bestD=48;
  strings.forEach(s=>['a','b'].forEach(end=>{
    const q=end==='a'?s.screenA:s.screenB;
    if(!q)return;
    const d=Math.hypot(p.x-q.x,p.y-q.y);
    if(d<bestD){bestD=d;best={string:s,end};}
  }));
  if(best) {
    endpointDrag={...best,handIndex:0};
    hintEl.textContent='Конец ноты захвачен. Перемещай руку и отпусти пальцы.';
    return true;
  }
  return false;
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
  const length=a.distanceTo(b); if(length<.22)return;
  const color=neonPalette[neonIndex++%neonPalette.length];
  const curve=new THREE.LineCurve3(a,b);
  const glow=new THREE.Mesh(new THREE.TubeGeometry(curve,48,.052,10,false),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.24,blending:THREE.AdditiveBlending,depthWrite:false}));
  const line=new THREE.Mesh(new THREE.TubeGeometry(curve,48,.018,8,false),new THREE.MeshBasicMaterial({color,transparent:true,opacity:1}));
  scene.add(glow,line);
  const item={a:a.clone(),b:b.clone(),screenA:screenA?{...screenA}:null,screenB:screenB?{...screenB}:null,length,line,glow,color,lastNote:noteName(noteFor(length)),lastFreq:noteFor(length),label:makeNoteLabel(noteName(noteFor(length)),hexColor(color))};
  item.label.position.copy(a.clone().add(b).multiplyScalar(.5)).add(new THREE.Vector3(0,.18,.08));scene.add(item.label);
  strings.push(item); undoStack.push({type:'string',item}); tactileFeedback('create'); renderStringList();
}
function renderStringList() {
  document.querySelector('#stringCount').textContent = String(strings.length).padStart(2,'0') + ' СТРУН';
  const root = document.querySelector('#strings');
  if (!strings.length) { root.innerHTML = '<div class="empty">Струн пока нет.<br>Создай первую двумя руками прямо в кадре.</div>'; return; }
  root.innerHTML = '';
  strings.forEach((s, i) => {
    const row = document.createElement('div'); row.className = 'string-row';
    const swatch = document.createElement('span'); swatch.className = 'string-swatch'; swatch.style.backgroundColor = hexColor(s.color || 0x62d9ff); swatch.style.boxShadow = '0 0 12px ' + hexColor(s.color || 0x62d9ff);
    const info = document.createElement('div'); info.className = 'string-info';
    const name = document.createElement('strong'); name.textContent = s.lastNote || ('Струна ' + (i + 1));
    const meta = document.createElement('small'); meta.textContent = s.lastNote + ' · ' + s.lastFreq.toFixed(1) + ' Гц';
    info.append(name, meta);
    const del = document.createElement('button'); del.className = 'delete-string'; del.textContent = '×'; del.title = 'Удалить струну';
    del.addEventListener('click', () => { undoStack.splice(0,undoStack.length,...undoStack.filter(entry=>entry.item!==s)); removeString(s); });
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
// Pinch должен быть именно контактом кончиков, а не просто сближением.
// Порог нормализован по размеру ладони, чтобы работать на разном расстоянии от камеры.
function pinchRatio(lm) {
  const pinchDistance = distance(lm[4], lm[8]);
  const palmScale = Math.max(distance(lm[0], lm[9]), 0.0001);
  return pinchDistance / palmScale;
}
function isFingerContact(lm) {
  return pinchRatio(lm) <= 0.14;
}
function pointToSegment2D(p,a,b) {
  const dx=b.x-a.x,dy=b.y-a.y;
  const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/Math.max(dx*dx+dy*dy,.001)));
  return Math.hypot(p.x-(a.x+t*dx),p.y-(a.y+t*dy));
}
function crossesString2D(p0,p1,a,b) {
  const sx=b.x-a.x,sy=b.y-a.y;
  const side0=sx*(p0.y-a.y)-sy*(p0.x-a.x);
  const side1=sx*(p1.y-a.y)-sy*(p1.x-a.x);
  if(side0*side1>0 || Math.abs(side0-side1)<.01) return false;
  const t=side0/(side0-side1);
  const x=p0.x+(p1.x-p0.x)*t, y=p0.y+(p1.y-p0.y)*t;
  const projection=((x-a.x)*sx+(y-a.y)*sy)/Math.max(sx*sx+sy*sy,.001);
  return projection>=-.06 && projection<=1.06;
}
function pointSegmentDistance(p,a,b) {
  const ab = b.clone().sub(a); const ap = p.clone().sub(a);
  const t = THREE.MathUtils.clamp(ap.dot(ab) / Math.max(ab.lengthSq(), 0.0001), 0, 1);
  return p.distanceTo(a.clone().add(ab.multiplyScalar(t)));
}

function detectInstrumentHits(hands, pinches) {
  const now=performance.now();
  // Проверяем кончики пальцев на каждом кадре независимо от числа видимых рук.
  // Раньше проверка находилась только в ветке hands.length < 2, поэтому
  // при двух руках (обычная поза для игры) ударные вообще не срабатывали.
  if(creating) {
    lastFingerPoints.clear();
    return;
  }
  const activeKeys=new Set();
  hands.forEach((lm,handIndex)=>{
    [4,8,12,16,20].forEach(fingerIndex=>{
      const tip=landmarkToScreen(lm[fingerIndex]);
      const key=handIndex+':'+fingerIndex;
      activeKeys.add(key);
      const prev=lastFingerPoints.get(key);
      const speed=prev?Math.hypot(tip.x-prev.x,tip.y-prev.y):0;
      const pinch=pinches[handIndex];
      if(prev && speed>3 && !pinch?.active) {
        if(selectedInstrument==='drums') {
          drumPads.forEach(pad=>{
            const currentDistance=Math.hypot(tip.x-pad.x,tip.y-pad.y);
            const previousDistance=Math.hypot(prev.x-pad.x,prev.y-pad.y);
            // Удар — быстрое движение кончика через рабочую область пэда.
            // Проверяем не только вход внутрь, но и пересечение круга отрезком
            // между соседними кадрами, чтобы не терять быстрые касания.
            const dx=tip.x-prev.x,dy=tip.y-prev.y;
            const t=THREE.MathUtils.clamp(((pad.x-prev.x)*dx+(pad.y-prev.y)*dy)/Math.max(dx*dx+dy*dy,.001),0,1);
            const closest=Math.hypot(prev.x+dx*t-pad.x,prev.y+dy*t-pad.y);
            const crossed=closest<=pad.r*.78 && (previousDistance>pad.r*.55 || currentDistance>pad.r*.55);
            if(crossed && speed>2.2 && now-(pad.lastHit||0)>180) {
              playDrum(pad,Math.min(1,.5+speed/38));
            }
          });
        } else {
          strings.forEach(s=>{
            if(!s.screenA||!s.screenB||now-(s.lastHit||0)<90)return;
            const d0=pointToSegment2D(prev,s.screenA,s.screenB);
            const d1=pointToSegment2D(tip,s.screenA,s.screenB);
            if(crossesString2D(prev,tip,s.screenA,s.screenB)&&Math.min(d0,d1)<19) {
              s.lastHit=now;
              const velocity=Math.min(1,.35+speed/45);
              tactileFeedback('tap');
              playString(s,velocity);
              const neon=s.color;
              s.line.material.color.set(0xffffff);
              s.glow.material.opacity=.58;
              setTimeout(()=>{if(s.line?.material){s.line.material.color.set(neon);s.glow.material.opacity=.24;}},130);
            }
          });
        }
      }
      lastFingerPoints.set(key,tip);
    });
  });
  for(const key of lastFingerPoints.keys()) if(!activeKeys.has(key)) lastFingerPoints.delete(key);
}
async function startCamera() {
  try {
    // Камера не должна зависеть от запуска аудиоконтекста: iOS Safari
    // часто блокирует AudioContext до отдельного действия пользователя.
    loadSelectedInstrument().catch(error => console.warn('AIRSTRINGS: instrument preload skipped', error));
    statusEl.textContent = 'Запрашиваем камеру…';
    hintEl.textContent = 'Подтверди разрешение браузера.';
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'user' }, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24, max: 30 } }, audio: false });
    video.srcObject = stream;
    await video.play();
    const activeTrack = stream.getVideoTracks()[0];
    console.info('AIRSTRINGS camera:', activeTrack?.getSettings?.());
    const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/+esm');
    const fileset = await vision.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');
    const modelAssetPath = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
    const modelOptions = { runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: 0.48, minHandPresenceConfidence: 0.48, minTrackingConfidence: 0.48 };
    statusEl.textContent = 'Загружаем распознавание рук…';
    try {
      handLandmarker = await vision.HandLandmarker.createFromOptions(fileset, {
        ...modelOptions,
        baseOptions: { modelAssetPath, delegate: 'GPU' }
      });
      console.info('AIRSTRINGS: hand tracking uses GPU delegate');
    } catch (gpuError) {
      console.warn('AIRSTRINGS: GPU delegate unavailable, switching to CPU', gpuError);
      hintEl.textContent = 'Графический режим недоступен — запускаю совместимое распознавание…';
      handLandmarker = await vision.HandLandmarker.createFromOptions(fileset, {
        ...modelOptions,
        baseOptions: { modelAssetPath, delegate: 'CPU' }
      });
      console.info('AIRSTRINGS: hand tracking uses CPU delegate');
    }
    tracking = true;
    statusEl.textContent = 'Камера активна';
    hintEl.textContent = 'Покажи камере обе ладошки — я помогу начать игру!';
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
let detectionErrorCount = 0;
let lastDetectionAt = 0;
const smoothedLandmarks = new Map();
function smoothDetectedHands(landmarks, handednesses) {
  const active = new Set();
  const result = landmarks.map((points,index)=>{
    const key = handednesses[index]?.[0]?.categoryName || String(index);
    active.add(key);
    const previous = smoothedLandmarks.get(key);
    const next = points.map((point,i)=>previous ? ({x:previous[i].x*.42+point.x*.58,y:previous[i].y*.42+point.y*.58,z:(previous[i].z||0)*.42+(point.z||0)*.58}) : ({...point}));
    smoothedLandmarks.set(key,next);
    return next;
  });
  for(const key of smoothedLandmarks.keys()) if(!active.has(key)) smoothedLandmarks.delete(key);
  return result;
}
function tactileFeedback(kind='tap') {
  if(typeof navigator.vibrate==='function') navigator.vibrate(kind==='create'?[18,24,18]:12);
}
function detectHands() {
  if (!tracking || !handLandmarker) return;
  try {
    const now = performance.now();
    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && video.currentTime !== lastVideoTime && now-lastDetectionAt>=40) {
      lastVideoTime = video.currentTime;
      lastDetectionAt = now;
      const result = handLandmarker.detectForVideo(video, now);
      detectionErrorCount = 0;
    const labels = result.handednesses || [];
    const hands = smoothDetectedHands(result.landmarks || [],labels);
    handState.textContent = hands.length===2 ? 'ОБЕ РУКИ НАЙДЕНЫ' : hands.length===1 ? 'ВИЖУ ОДНУ РУКУ' : 'ИЩУ ТВОИ РУКИ';
    document.querySelector('#handHud').dataset.detected = String(hands.length);
    const pinches = hands.map((lm,i) => ({
      lm, label: labels[i]?.[0]?.categoryName || (i===0?'Left':'Right'),
      ratio: pinchRatio(lm),
      active: isFingerContact(lm),
      held: pinchRatio(lm) <= 0.27,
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
    const editingEndpoint=handleEndpointEditing(hands,pinches);
    if(hands.length>=2&&left&&right&&!endpointDrag) {
      if(!creating) {
        const bothPinched=left.ratio<=0.14&&right.ratio<=0.14;
        pinchStartFrames=bothPinched?pinchStartFrames+1:0;
        if(pinchStartFrames>=3) {
          creating={
            start:left.point.clone(), current:right.point.clone(),
            screenStart:{...left.screenPoint}, screenCurrent:{...right.screenPoint},
            both:true, releaseFrames:0
          };
          releaseFrames=0;
        }
      } else {
        const bothStillHeld=left.held&&right.held;
        const bothClearlyOpen=left.ratio>=0.34&&right.ratio>=0.34;
        if(bothStillHeld) {
          creating.start.copy(left.point); creating.current.copy(right.point);
          creating.screenStart={...left.screenPoint}; creating.screenCurrent={...right.screenPoint};
          creating.releaseFrames=0;
        } else if(bothClearlyOpen) {
          creating.releaseFrames=(creating.releaseFrames||0)+1;
          // Require a stable, deliberate release across several camera frames.
          if(creating.releaseFrames>=4) {
            let createdSuccessfully=false;
            if(selectedInstrument==='drums') {
              const dx=creating.screenCurrent.x-creating.screenStart.x,dy=creating.screenCurrent.y-creating.screenStart.y;
              const radius=Math.hypot(dx,dy)/2;
              if(radius>=32) {
                createDrumPad({x:(creating.screenStart.x+creating.screenCurrent.x)/2,y:(creating.screenStart.y+creating.screenCurrent.y)/2},radius);
                createdSuccessfully=true;
              }
              else hintEl.textContent='Пэд слишком маленький. Разведи руки шире и отпусти захваты.';
            } else {
              const span=distance(creating.screenStart,creating.screenCurrent);
              if(span>=70 && creating.start.distanceTo(creating.current)>=0.5) {
                addString(creating.start,creating.current,creating.screenStart,creating.screenCurrent);
                createdSuccessfully=true;
              } else {
                hintEl.textContent='Ещё чуть-чуть! Разведи ладошки подальше.';
              }
            }
            creating=null; pinchStartFrames=0; releaseFrames=0;
            if(createdSuccessfully) hintEl.textContent=selectedInstrument==='drums'?'Барабан готов! Постучи по нему пальчиком.':'Ура! Струна готова. Проведи пальчиком поперёк неё — услышишь ноту!';
          }
        } else {
          // Ambiguous tracking frame: do not commit. Keep the preview and wait.
          creating.releaseFrames=0;
        }
      }
      if(creating) {
        cursor.position.copy(left.point); cursor.visible=true;
        hintEl.textContent=selectedInstrument==='drums'
          ? 'Положение пэда меняется вместе с руками. Разожми оба захвата, чтобы закрепить.'
          : 'Смотри на название ноты и частоту над отрезком. Меняй расстояние, затем отпусти оба захвата.';
      } else {
        hintEl.textContent='Соедини большой и указательный пальчики на обеих руках.';
      }
    } else if(hands.length) {
      if(creating) {
        // One missing hand cannot count as a deliberate two-hand release.
        creating=null; pinchStartFrames=0; releaseFrames=0;
        hintEl.textContent='Нужны обе руки. Черновик отменён, покажи обе руки снова.';
      }
      cursor.position.copy(handToWorld(hands[0][8]));cursor.visible=true;
      hintEl.textContent=hands.length<2?'Покажи вторую ладошку — нужны две!':'Соедини большие и указательные пальчики.';
    } else {
      if(creating) {
        // Losing either hand is not a release gesture: cancel the draft instead of fixing it.
        creating=null; pinchStartFrames=0; releaseFrames=0;
        hintEl.textContent='Руки потеряны камерой. Черновик отменён — покажи обе руки снова.';
      } else {
        hintEl.textContent='Покажи обе руки в кадре — появятся индикаторы распознавания.';
      }
      lastFingerPoints.clear();
      drawTrackingOverlay([],[]);
      cursor.visible=false; previousTips=[null,null];
    }
    if(hands.length) detectInstrumentHits(hands,pinches);
    }
  } catch (error) {
    detectionErrorCount++;
    if (detectionErrorCount === 1 || detectionErrorCount % 60 === 0) {
      console.error('AIRSTRINGS hand detection error:', error);
      hintEl.textContent = 'Ошибка распознавания: ' + (error?.message || String(error));
    }
  } finally {
    if (tracking) requestAnimationFrame(detectHands);
  }
}

function removeString(item) {
  const index=strings.indexOf(item);
  if(index<0)return;
  strings.splice(index,1);
  scene.remove(item.label,item.line,item.glow);
  item.line.geometry.dispose(); item.line.material.dispose();
  item.glow.geometry.dispose(); item.glow.material.dispose();
  item.label?.material?.map?.dispose(); item.label?.material?.dispose();
  renderStringList();
}
function undoLast() {
  const entry=undoStack.pop();
  if(!entry){hintEl.textContent='Пока нечего отменять.';return;}
  if(entry.type==='string') removeString(entry.item);
  else {const i=drumPads.indexOf(entry.item);if(i>=0)drumPads.splice(i,1);}
  drawTrackingOverlay([],[]);
  hintEl.textContent='Последнее действие отменено.';
}
async function playRecordedEvent(event) {
  await ensureAudio();
  const instrument=await loadInstrument(event.instrument);
  await ensureAudio();
  instrument.play(event.note,audioContext.currentTime,{gain:event.velocity||.8,duration:event.type==='drum'?1.8:(muteAfterPluck?.35:2.8),destination:fxInput||audioContext.destination});
}
function stopPlayback() {
  playbackToken++;
  playbackTimers.forEach(clearTimeout);
  playbackTimers=[];
  isPlayback=false;
  document.querySelector('#stopBtn').disabled=true;
  document.querySelector('#playBtn').disabled=false;
  hintEl.textContent='Воспроизведение остановлено.';
}
function playRecording() {
  if(!recordedEvents.length){hintEl.textContent='Сначала запиши исполнение.';return;}
  stopPlayback();
  const token=++playbackToken;
  isPlayback=true;
  document.querySelector('#stopBtn').disabled=false;
  document.querySelector('#playBtn').disabled=true;
  const start=performance.now();
  recordedEvents.forEach(event=>{
    const timer=setTimeout(async()=>{
      if(token!==playbackToken)return;
      try{await playRecordedEvent(event);}catch(error){console.error('Playback error',error);}
    },Math.max(0,event.time-(performance.now()-start)));
    playbackTimers.push(timer);
  });
  const end=recordedEvents[recordedEvents.length-1].time+400;
  playbackTimers.push(setTimeout(()=>{if(token===playbackToken){isPlayback=false;document.querySelector('#stopBtn').disabled=true;document.querySelector('#playBtn').disabled=false;hintEl.textContent='Запись воспроизведена.';}},end));
  hintEl.textContent='Воспроизведение записи…';
}
function toggleMetronome() {
  const button=document.querySelector('#metroBtn');
  if(metronomeTimer){clearInterval(metronomeTimer);metronomeTimer=null;button.classList.remove('active');button.textContent='Метроном';return;}
  const bpm=THREE.MathUtils.clamp(Number(document.querySelector('#bpmInput').value)||100,40,220);
  document.querySelector('#bpmInput').value=bpm;
  const tick=()=>{ensureAudio().then(()=>{
    const osc=audioContext.createOscillator(),gain=audioContext.createGain();
    osc.frequency.value=880;gain.gain.setValueAtTime(.0001,audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(.18,audioContext.currentTime+.006);
    gain.gain.exponentialRampToValueAtTime(.0001,audioContext.currentTime+.075);
    osc.connect(gain);gain.connect(audioContext.destination);osc.start();osc.stop(audioContext.currentTime+.08);
  }).catch(console.error);};
  tick();metronomeTimer=setInterval(tick,60000/bpm);
  button.classList.add('active');button.textContent='Остановить метроном';
}
document.querySelector('#musicMode').addEventListener('change',updateMusicPanel);
document.querySelector('#musicKey').addEventListener('change',updateMusicPanel);
document.querySelector('#scaleType').addEventListener('change',updateMusicPanel);
document.querySelector('#chordType').addEventListener('change',updateMusicPanel);
document.querySelector('#nextTarget').addEventListener('click',updateTrainingTarget);
const musicControls=document.querySelector('#musicControls');
const musicToggle=document.querySelector('#musicPanelToggle');
function setMusicPanelCollapsed(collapsed){
  musicControls.hidden=collapsed;
  musicToggle.textContent=collapsed?'Развернуть':'Свернуть';
  musicToggle.setAttribute('aria-expanded',String(!collapsed));
  document.querySelector('#musicPanel').classList.toggle('collapsed',collapsed);
}
musicToggle.addEventListener('click',()=>setMusicPanelCollapsed(!musicControls.hidden));
updateMusicPanel();
// На телефоне панель стартует компактной одной строкой, чтобы не перекрывать камеру.
setMusicPanelCollapsed(window.matchMedia('(max-width: 600px)').matches);
document.querySelector('#recordBtn').addEventListener('click',()=>{
  if(!isRecording){recordedEvents=[];recordingStartedAt=performance.now();isRecording=true;document.querySelector('#recordBtn').classList.add('recording');document.querySelector('#recordBtn').textContent='■ Завершить';document.querySelector('#recordStatus').textContent='ИДЁТ ЗАПИСЬ';hintEl.textContent='Запись началась. Играй на струнах и ударных.';}
  else{isRecording=false;document.querySelector('#recordBtn').classList.remove('recording');document.querySelector('#recordBtn').textContent='● Запись';document.querySelector('#recordStatus').textContent='ЗАПИСАНО: '+recordedEvents.length;hintEl.textContent='Запись сохранена в этой сессии.';}
});
document.querySelector('#playBtn').addEventListener('click',playRecording);
document.querySelector('#stopBtn').addEventListener('click',stopPlayback);
document.querySelector('#undoBtn').addEventListener('click',undoLast);
document.querySelector('#metroBtn').addEventListener('click',toggleMetronome);
document.querySelector('#muteStringsBtn').addEventListener('click',()=>{
  muteAfterPluck=!muteAfterPluck;
  const b=document.querySelector('#muteStringsBtn');
  b.textContent='Глушение: '+(muteAfterPluck?'вкл.':'выкл.');
  b.classList.toggle('active',muteAfterPluck);
});
document.querySelector('#bpmInput').addEventListener('change',()=>{if(metronomeTimer){toggleMetronome();toggleMetronome();}});
document.querySelector('#cameraBtn').addEventListener('click', startCamera);
document.querySelector('#instrumentSelect').addEventListener('change',async e=>{
  selectedInstrument=e.target.value;
  lastFingerPoints.clear();
  if(selectedInstrument==='drums'){
    hintEl.textContent='Режим ударных: захвати две точки пальцами и разведи их, чтобы создать круглый пэд.';
  } else {
    hintEl.textContent='Загружаю сэмплы выбранного инструмента…';
    if(audioContext) await loadSelectedInstrument();
  }
});
document.querySelector('#testSoundBtn').addEventListener('click', async () => {
  const button=document.querySelector('#testSoundBtn');
  button.disabled=true; button.textContent='Загружаю звук…';
  try {
    await ensureAudio();
    const isDrums=selectedInstrument==='drums';
    const instrument=await loadInstrument(isDrums?'synth_drum':selectedInstrument);
    await ensureAudio();
    instrument.play(isDrums?60:69,audioContext.currentTime,{gain:.9,duration:isDrums?1.4:2.2,destination:fxInput||audioContext.destination});
    hintEl.textContent='Тестовый звук воспроизведён. Если его слышно — аудиосистема работает.';
  } catch(error) {
    console.error('AIRSTRINGS audio test failed:',error);
    hintEl.textContent='Ошибка звука: '+(error?.message||String(error));
  } finally {
    button.disabled=false; button.textContent='Проверить звук';
  }
});
document.querySelector('#clearBtn').addEventListener('click', () => {
  for (const s of strings) { scene.remove(s.label); scene.remove(s.line); scene.remove(s.glow); s.line.geometry.dispose(); s.line.material.dispose(); s.glow.geometry.dispose(); s.glow.material.dispose(); s.label?.material?.map?.dispose(); s.label?.material?.dispose(); }
  strings.length = 0; drumPads.length=0; undoStack.length=0; renderStringList(); drawTrackingOverlay([],[]);
});
window.addEventListener('resize', () => {
  resizeTrackingOverlay();
  const w = sceneRoot.clientWidth, h = sceneRoot.clientHeight;
  camera3d.aspect = w / h; camera3d.updateProjectionMatrix(); renderer.setSize(w,h);
});
function animate() {
  requestAnimationFrame(animate);
  if (creating && selectedInstrument!=='drums') {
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
    s.label=makeNoteLabel(s.lastNote,hexColor(s.color));
    s.label.position.copy(s.a.clone().add(s.b).multiplyScalar(.5)).add(new THREE.Vector3(0,.18,.08));
    scene.add(s.label);
  });
  renderStringList();
});
renderStringList();
animate();
