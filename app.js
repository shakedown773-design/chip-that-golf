'use strict';
const el = id => document.getElementById(id);
function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}
function speak(message) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  speechSynthesis.speak(new SpeechSynthesisUtterance(message));
}
for (const name of ['wedge', 'secondWedge']) {
  for (const loft of [46, 48, 50, 52, 54, 56, 58, 60, 62, 64]) el(name).add(new Option(loft + '°', loft));
}
const profiles = {
  'Standard Chip': {cue:'Use a narrow stance, place the ball near center, and set your hands slightly toward the target.', ball:0, lean:12, face:0, width:62, caption:'Ball near center · Slight shaft lean · Face square'},
  'Low Spinner': {cue:'Use a clean lie. Set the ball slightly back, your hands slightly forward, and keep the face close to square.', ball:22, lean:22, face:0, width:62, caption:'Ball slightly back · Hands forward · Face close to square'},
  'Flop Shot': {cue:'Check that the lie lets the club slide under the ball. Set the ball slightly forward and open the face before taking your grip.', ball:-23, lean:0, face:32, width:85, caption:'Ball slightly forward · Neutral hands · Face open'}
};
const canvas = el('address');
const sketch = canvas.getContext('2d');
const dial = el('dial');
const clock = dial.getContext('2d');
const direction = () => el('hand').value === 'Left-handed' ? -1 : 1;
function line(ctx, x, y, endX, endY, color, width = 3) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(endX, endY);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.stroke();
}
function dot(ctx, x, y, radius, color) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}
function label(ctx, text, x, y, color = '#d8f894', size = 17) {
  ctx.font = '700 ' + size + 'px system-ui';
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y);
}
function drawAddress() {
  const profile = profiles[el('shot').value], side = direction();
  el('setup').textContent = el('wedge').value + '° wedge. ' + profile.cue;
  el('addressCaption').textContent = profile.caption;
  sketch.fillStyle = '#102e27';
  sketch.fillRect(0,0,600,260);
  label(sketch,'FACE-ON ADDRESS',170,34);
  label(sketch,'CLUBFACE FROM ABOVE',460,34);
  const ball = 170 + profile.ball * side;
  const club = ball + 13 * side;
  const grip = club - profile.lean * side;
  line(sketch,34,207,307,207,'#7cb196');
  for (const foot of [170 - profile.width,170 + profile.width]) line(sketch,foot-15,201,foot+15,201,'#b2d2bf',8);
  line(sketch,grip,96,club,198,'#d8f894',6);
  line(sketch,club-6,203,club+9,203,'#d8f894',6);
  dot(sketch,grip,96,9,'white');
  dot(sketch,ball,198,6,'white');
  label(sketch,'Target ' + (side === 1 ? '◀' : '▶'),170,238);
  line(sketch,343,135,574,135,'#7cb196',2);
  const angle = profile.face * side * Math.PI / 180;
  line(sketch,460 - 43*Math.sin(angle),135-43*Math.cos(angle),460+43*Math.sin(angle),135+43*Math.cos(angle),'#d8f894',12);
  dot(sketch,430+(side===-1?60:0),135,8,'white');
  label(sketch,profile.face ? 'Open' : 'Square',460,238);
}
const options = read('chip-preferences', {});
for (const [id, fallback] of [['shot','Standard Chip'],['wedge','56'],['hand','Right-handed'],['secondWedge','52'],['back','3'],['through','9']]) {
  const field = el(id);
  field.value = [...field.options].some(o => o.value === options[id]) ? options[id] : fallback;
  field.onchange = () => {
    options[id] = field.value;
    save('chip-preferences', options);
    drawAddress();
    resetClock();
  };
}
el('cue').onclick = () => speak(el('setup').textContent);
let stream, captureTimer;
const video = document.querySelector('video');
function stopCamera() {
  clearTimeout(captureTimer);
  stream?.getTracks().forEach(track => track.stop());
  stream = null;
  video.srcObject = null;
  video.parentElement.hidden = true;
  el('cameraButton').textContent = 'Start camera';
  el('capture').hidden = true;
  el('capture').disabled = false;
  el('cameraStatus').textContent = '';
}
el('cameraButton').onclick = async () => {
  if (stream) { stopCamera(); return; }
  el('cameraButton').disabled = true;
  try {
    stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'user'}},audio:false});
    if (el('coach').hidden || document.hidden) { stopCamera(); return; }
    video.srcObject = stream;
    video.parentElement.hidden = false;
    await video.play();
    el('capture').hidden = false;
    el('cameraButton').textContent = 'Stop camera';
  } catch {
    stopCamera();
    el('cameraStatus').textContent = 'Camera unavailable. Check Safari camera permissions and try again.';
  } finally { el('cameraButton').disabled = false; }
};
el('capture').onclick = () => {
  el('capture').disabled = true;
  el('cameraStatus').textContent = 'Capturing in 5 seconds.';
  speak('Set up over the ball. Capture in five seconds.');
  captureTimer = setTimeout(() => {
    const still = document.createElement('canvas');
    still.width = video.videoWidth;
    still.height = video.videoHeight;
    if (still.width && still.height) {
      still.getContext('2d').drawImage(video,0,0);
      el('snapshot').src = still.toDataURL('image/jpeg',.85);
      el('snapshot').hidden = false;
      el('cameraStatus').textContent = 'Address captured.';
      speak('Address captured.');
    } else { el('cameraStatus').textContent = 'Camera frame unavailable. Try again.'; }
    el('capture').disabled = false;
  },5000);
};
document.addEventListener('visibilitychange', () => { if (document.hidden && stream) stopCamera(); });
document.querySelectorAll('nav button').forEach(button => {
  button.onclick = () => {
    for (const tab of document.querySelectorAll('nav button')) {
      const active = tab === button;
      tab.setAttribute('aria-selected', active);
      el(tab.dataset.view).hidden = !active;
    }
    if (button.dataset.view !== 'coach' && stream) stopCamera();
    if (button.dataset.view !== 'clock') resetClock();
  };
});
const distances = read('chip-distances', {});
for (const id of ['target','landing']) el(id).value = distances[id] ?? '';
function distanceSummary() {
  const target = el('target').value;
  const landing = el('landing').value;
  return [target && 'Target is ' + target + ' feet away.', landing && 'Landing spot is ' + landing + ' feet away.'].filter(Boolean).join(' ');
}
el('distanceStatus').textContent = distanceSummary();
el('distanceForm').onsubmit = event => {
  event.preventDefault();
  for (const id of ['target','landing']) distances[id] = el(id).value;
  save('chip-distances', distances);
  el('distanceStatus').textContent = distanceSummary();
  speak(distanceSummary());
};
el('paceForm').onsubmit = event => {
  event.preventDefault();
  const estimate = Math.round(+el('steps').value * +el('stride').value * 10) / 10;
  const destination = el('paceDestination').value;
  if (!Number.isFinite(estimate) || estimate <= 0) return;
  el(destination).value = estimate;
  distances[destination] = estimate;
  save('chip-distances', distances);
  const summary = 'Estimated ' + (destination === 'target' ? 'target' : 'landing spot') + ' distance is ' + estimate + ' feet.';
  el('distanceStatus').textContent = summary;
  speak(summary);
};
const drills = ['Five-stick ladder','One spot, two wedges','Up-and-down challenge'];
let round, results = read('chip-history', []);
function showHistory() {
  el('history').replaceChildren();
  for (const entry of results.slice(0,15)) {
    const item = document.createElement('li');
    const wedges = entry.type === drills[1] ? entry.wedge + '° and ' + entry.second + '°' : entry.wedge + '°';
    item.textContent = entry.date + ' · ' + entry.type + ' · ' + wedges + ' · ' + entry.score + ' · Clock ' + entry.back + ' to ' + entry.through;
    el('history').append(item);
  }
  if (!results.length) {
    const item = document.createElement('li');
    item.textContent = 'Finish a drill to see it here.';
    el('history').append(item);
  }
}
el('drill').onchange = () => {
  el('ladderControls').hidden = el('drill').value !== drills[0];
  el('secondLabel').hidden = el('drill').value !== drills[1];
};
function progress() {
  let remaining = round.reps.length;
  let stage = 0;
  for (; stage < round.stages; stage++) {
    const attempts = round.reps.slice(round.reps.length - remaining, round.reps.length - remaining + round.size);
    const thirdHit = round.type === drills[0] ? attempts.findIndex((hit,i) => hit && attempts.slice(0,i+1).filter(Boolean).length === 3) : -1;
    const consumed = thirdHit >= 0 ? thirdHit + 1 : round.size;
    if (remaining < consumed) break;
    remaining -= consumed;
  }
  return {stage, remaining};
}
function renderRound() {
  const {stage, remaining} = progress();
  const done = stage === round.stages;
  const hits = round.reps.filter(Boolean).length;
  el('roundTitle').textContent = round.type;
  el('ladder').replaceChildren();
  el('ladder').hidden = round.type !== drills[0];
  let cue;
  if (round.type === drills[0]) {
    for (let i=0;i<4;i++) {
      const gap = document.createElement('div');
      gap.classList.toggle('active', i === stage);
      gap.textContent = (round.first + i*round.gap) + '–' + (round.first + (i+1)*round.gap) + ' ft';
      el('ladder').append(gap);
    }
    cue = 'Gap ' + (stage+1) + '. Land three balls between ' + (round.first+stage*round.gap) + ' and ' + (round.first+(stage+1)*round.gap) + ' feet in up to five attempts.';
  } else if (round.type === drills[1]) {
    cue = 'Hit five balls with your ' + (stage === 0 ? round.wedge : round.second) + ' degree wedge. Use the same landing zone for both wedges' + (round.landing ? ' at ' + round.landing + ' feet.' : '.');
  } else {
    cue = 'Spot ' + (stage+1) + ' of 3. Chip and putt. Score a hit when you hole out in two strokes or fewer.';
  }
  el('roundCue').textContent = done ? 'Drill complete. Saved to practice history.' : cue;
  let score = hits + ' of ' + round.reps.length + ' hits';
  if (!done && round.size > 1) score += ' · Attempt ' + (remaining+1) + ' of ' + round.size;
  if (round.type === drills[1] && done) score += ' · ' + round.wedge + '°: ' + round.reps.slice(0,5).filter(Boolean).length + '/5 · ' + round.second + '°: ' + round.reps.slice(5).filter(Boolean).length + '/5';
  el('score').textContent = score;
  el('hit').disabled = el('miss').disabled = done;
  el('undo').disabled = !round.reps.length;
  el('begin').disabled = !done;
  if (done) {
    results = [{...round,score}, ...results.filter(entry => entry.id !== round.id)].slice(0,100);
    save('chip-history', results);
    showHistory();
  }
  return done ? 'Drill complete. ' + score : cue;
}
el('begin').onclick = () => {
  const type = el('drill').value;
  const first = el('first'), gap = el('gap');
  if (type === drills[0] && (!first.reportValidity() || !gap.reportValidity())) return;
  if (type === drills[1] && el('wedge').value === el('secondWedge').value) {
    el('secondWedge').setCustomValidity('Choose a different second wedge.');
    el('secondWedge').reportValidity();
    el('secondWedge').setCustomValidity('');
    return;
  }
  round = {id:Date.now(),date:new Date().toLocaleDateString(),type,first:+first.value,gap:+gap.value,wedge:el('wedge').value,second:el('secondWedge').value,landing:distances.landing,back:hour('back'),through:hour('through'),reps:[],stages:type===drills[0]?4:type===drills[1]?2:3,size:type===drills[2]?1:5};
  el('round').hidden = false;
  speak(renderRound());
};
for (const action of ['hit','miss']) el(action).onclick = () => {
  const previousStage = progress().stage;
  round.reps.push(action === 'hit');
  const cue = renderRound();
  if (progress().stage !== previousStage) speak(cue);
};
el('undo').onclick = () => {
  round.reps.pop();
  results = results.filter(entry => entry.id !== round.id);
  save('chip-history', results);
  showHistory();
  renderRound();
};
let animation;
function hour(id) {
  const value = +el(id).value;
  return direction() === 1 ? value : 12 - value;
}
function clockPoint(hour, radius) {
  const angle = (hour-3)*Math.PI/6;
  return [200+radius*Math.cos(angle),200+radius*Math.sin(angle)];
}
function drawClock(position) {
  clock.fillStyle = '#102e27';
  clock.fillRect(0,0,400,400);
  dot(clock,200,200,175,'#1b483a');
  for (let h=1;h<=12;h++) {
    const [x,y] = clockPoint(h,150);
    label(clock,String(h),x,y+7,h===hour('back')||h===hour('through')?'#d8f894':'#d7e6da',22);
  }
  for (const id of ['back','through']) {
    const [x,y] = clockPoint(hour(id),119);
    line(clock,200,200,x,y,'#77a182',2);
  }
  const [x,y] = clockPoint(position,117);
  line(clock,200,200,x,y,'#d8f894',8);
  dot(clock,200,200,10,'white');
  dot(clock,x,y,9,'#d8f894');
}
function resetClock() {
  cancelAnimationFrame(animation);
  el('clockHand').textContent = el('hand').value + ' view · ' + hour('back') + ' back, ' + hour('through') + ' through';
  el('phase').textContent = '';
  drawClock(6);
}
function playClock(duration) {
  resetClock();
  const start = performance.now();
  const backswing = hour('back');
  const finish = hour('through');
  el('phase').textContent = 'Backswing';
  speak('Back to ' + backswing + ' o’clock. Through to ' + finish + ' o’clock.');
  function animate(now) {
    const t = Math.min(1,(now-start)/duration);
    const goingBack = t < .52;
    const progress = goingBack ? t/.52 : (t-.52)/.48;
    const from = goingBack ? 6 : backswing;
    const to = goingBack ? backswing : finish;
    drawClock(from+(to-from)*progress);
    const phase = t === 1 ? 'Finish' : goingBack ? 'Backswing' : 'Follow-through';
    if (el('phase').textContent !== phase) el('phase').textContent = phase;
    if (t < 1) animation = requestAnimationFrame(animate);
  }
  animation = requestAnimationFrame(animate);
}
el('play').onclick = () => playClock(1600);
el('slow').onclick = () => playClock(3600);
el('install').onclick = () => el('installHelp').showModal();
if (navigator.standalone || matchMedia('(display-mode: standalone)').matches) el('install').hidden = true;
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
drawAddress();
resetClock();
showHistory();
