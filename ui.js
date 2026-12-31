'use strict';
// ───────── 블루 로그북: 화면 ─────────
const KEY = 'blue-logbook-v1';
let S = null;
function newState() { return { dp: 0, xp: 0, items: {}, finds: {}, badges: {}, misDone: 0, v: 1, logs: [], cert: { ow: 1 }, spc: {}, tis: surfTis(), sac: 18, totalMin: 0, maxD: 0, day: 1, dives: 0, course: null, gear: { suit: 'w5', tank: 'al12', gas: 'air' }, name: '' }; }
function persist() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
function load() { try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && d.v === 1) { S = Object.assign(newState(), d); return; } } catch (e) {} S = newState(); }
function savePhoto(id, url) { try { localStorage.setItem(KEY + '-ph-' + id, url); } catch (e) {} }
function getPhoto(id) { try { return localStorage.getItem(KEY + '-ph-' + id); } catch (e) { return null; } }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const stars = n => '★★★★★'.slice(0, n) + '<span style="opacity:.25">' + '★★★★★'.slice(0, 5 - n) + '</span>';

// ── 소리
let AC = null; function audio() { if (!AC) try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} if (AC && AC.state === 'suspended') AC.resume(); }
function tone(f, d, type = 'sine', g = .08, t0 = 0) { if (!AC) return; const o = AC.createOscillator(), a = AC.createGain(), t = AC.currentTime + t0; o.type = type; o.frequency.value = f; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .01); a.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(a).connect(AC.destination); o.start(t); o.stop(t + d + .02); }
function beep(k) { if (k === 0) { tone(880, .15); tone(1320, .2, 'sine', .06, .12); } else if (k === 1) { tone(1400, .12, 'square', .04); tone(1400, .12, 'square', .04, .18); } else if (k === 2) { for (let i = 0; i < 4; i++) tone(2000, .07, 'square', .04, i * .1); } else if (k === 3) { for (let i = 0; i < 3; i++) tone(950, .25, 'sawtooth', .05, i * .3); } else if (k === 4) { tone(3000, .03, 'square', .05); tone(600, .08, 'triangle', .06, .02); } }

// ── 다이브 컴퓨터 표시
let hudAcc = 0;
function hudDive() {
  hudAcc++; if (hudAcc % 3) return; const v = V;
  $('cD').textContent = v.y.toFixed(1); $('cMax').textContent = v.maxD.toFixed(1);
  const m = Math.floor(v.t / 60), s = Math.floor(v.t % 60); $('cT').textContent = `${m}:${String(s).padStart(2, '0')}`;
  const b = Math.max(0, Math.round(v.bar)); $('cBar').textContent = b; $('cBar').className = b < 50 ? 'bad' : b < 70 ? 'mid' : '';
  let nd, ndc = '';
  if (v.ceil > 0) { nd = `감압 ${Math.ceil(v.ceil / 3) * 3}m`; ndc = 'bad'; }
  else if (v.maxD > 10 && v.y <= 6.5 && v.y >= 2.8 && !v.stopOk && v.t > 120) { const r = Math.max(0, 180 - v.stopT); nd = `정지 ${Math.floor(r / 60)}:${String(Math.floor(r % 60)).padStart(2, '0')}`; ndc = 'ok'; }
  else nd = `NDL ${v.ndl >= 99 ? '99+' : v.ndl}분`, ndc = v.ndl <= 5 ? 'mid' : '';
  $('cNdl').textContent = nd; $('cNdl').className = ndc;
  const r = Math.max(0, v.rate || 0), n = Math.min(5, Math.ceil(r / 2.2));
  $('cAsc').innerHTML = [0, 1, 2, 3, 4].map(i => `<i class="${i < n ? (n >= 5 ? 'on bad' : n >= 4 ? 'on mid' : 'on') : ''}"></i>`).join('');
  $('cRate').textContent = r > 1 ? `▲ ${r.toFixed(0)}m/분` : (v.vy > .02 ? `▼ ${(v.vy * 60).toFixed(0)}m/분` : '');
  $('cO2').textContent = v.fO2 > .21 ? 'EAN32' : 'AIR'; $('cTemp').textContent = v.st.temp + '°C';
  $('cN2').style.width = Math.round(n2Load(v.tis) * 100) + '%';
  if (hudAcc % 12 === 0) $('misP').innerHTML = v.mis.map(m => { const d = misDone(m, v, null); return `<div class="${d ? 'ok' : ''}">${d ? '✓' : d === null ? '◦' : '○'} ${esc(m.t)}</div>`; }).join('') + (v.finds.length ? `<div class="fd">숨은 물건 ${v.finds.filter(f => f.got).length}/${v.finds.length}</div>` : '');
  const bk = clamp(v.Bk || 0, -6, 6); $('bcdNeedle').style.left = (50 + bk / 6 * 46) + '%';
  $('bcdTxt').textContent = Math.abs(bk) < .6 ? '중성' : bk > 0 ? '떠오름' : '가라앉음';
}
function showDiveUI(on) { $('diveUI').classList.toggle('off', !on); $('home').classList.toggle('off', on); if (on) { $('dpvBtn').classList.toggle('off', !(S.items && S.items.dpv)); $('okBtn').classList.add('off'); $('hookBtn').classList.add('off'); $('exitBtn').textContent='출수하기';$('exitBtn').classList.remove('returning');$('exitInfo').textContent=''; } }
function showPolaroid(url, n, st) { const el = $('pol'); el.innerHTML = `<img src="${url}" alt=""><b>${esc(n)}</b><span>${stars(st)}</span>`; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); clearTimeout(showPolaroid.tm); showPolaroid.tm = setTimeout(() => el.classList.remove('on'), 2600); }

// ── 시트·모달
function sheet(title, sub, html) { $('shT').textContent = title; $('shS').textContent = sub || ''; $('shB').innerHTML = html; $('sheet').classList.add('on'); $('shB').scrollTop = 0; }
function closeSheet() { $('sheet').classList.remove('on'); }
function modal(html) { $('mB').innerHTML = html; $('modal').classList.add('on'); $('mB').scrollTop = 0; }
function closeModal() { $('modal').classList.remove('on'); }

// ── 홈
function homeRender() {
  const c = S.cert, lvl = records(S).top;
  const extra = LIC_ORDER.filter(k => c[k] && k !== lvl && k !== 'ow' && !(k === 'aow' && lvl !== 'aow')).map(k => CERTS[k].n).join(' · ');
  const load = n2Load(S.tis);
  const L = lvOf(S.xp), nx = LEVELS[L + 1], pr = nx ? (S.xp - LEVELS[L][0]) / (nx[0] - LEVELS[L][0]) : 1;
  $('card').innerHTML = `<div class="lvl"><span>Lv.${L + 1} <b>${LEVELS[L][1]}</b></span><span class="dp">${S.dp} DP</span></div><div class="xp"><i style="width:${Math.round(pr * 100)}%"></i></div><div class="cl"><div class="lv">${CERTS[lvl].n}</div>${extra ? `<div class="ex">${extra}</div>` : ''}<div class="lim">최대 수심 ${certLim()}m</div></div>
  <div class="cs"><div><b>${S.logs.length}</b>로그</div><div><b>${S.totalMin}</b>분</div><div><b>${(S.maxD || 0).toFixed(1)}</b>최대 m</div><div><b>${Object.keys(S.spc).length}</b>생물</div></div>
  <div class="n2"><span>잔류 질소</span><div class="tr"><i style="width:${Math.round(load * 100)}%"></i></div><span>${load < .05 ? '깨끗해요' : load < .3 ? '조금' : load < .6 ? '많음' : '아주 많음'}</span></div>
  <div class="sac">공기 소비량 ${S.sac.toFixed(1)} L/분 <small>(다이빙을 할수록 숨이 차분해져요)</small></div>`;
  $('card').insertAdjacentHTML('afterbegin', cupBox()); if ($('cupB')) $('cupB').onclick = () => { rtab = 'cup'; openRank(); };
  $('courseTip').innerHTML = S.course ? `진행 중인 과정: <b>${esc(COURSES.find(x => x.id === S.course).n)}</b>` : '';
}
function openSites() {
  let h = '<div class="list">';
  SITES.forEach(st => {
    const lock = st.cert === 'aow' && !S.cert.aow && S.course !== 'aow';
    const maxd = st.pr.reduce((a, p) => Math.max(a, p[1]), 0), mind = st.pr.reduce((a, p) => Math.min(a, p[1]), 99);
    const cnt = S.logs.filter(l => l.site === st.id).length, fd = ((S.finds || {})[st.id] || []).length, sps = [...new Set(st.sp.map(x => x[0]))], sn = sps.filter(id => S.spc[id]).length;
    h += `<button class="site ${lock ? 'lock' : ''}" data-s="${st.id}" style="background-image:linear-gradient(90deg,rgba(4,20,40,.92) 35%,rgba(4,20,40,.35)),url(img/bg/${st.bg}.webp)"><div class="sn">${SITES.indexOf(st)+1} · ${esc(st.n)}</div><div class="sm">${mind}–${Math.round(maxd)}m · 수온 ${st.temp}° · 시야 ${st.vis}m · 해류 ${st.cur > .25 ? '강' : st.cur > .07 ? '중' : '약'}${cnt ? ` · ${cnt}회` : ''}</div><div class="sd">${esc(st.d)}</div>${Encounters.featured[st.id]?'<div style="color:#83ffdf;font-size:12px;margin-top:6px">입수 지점 · '+SPC[Encounters.featured[st.id]].n+' 터치 관찰</div>':''}<div class="sc">생물 ${sn}/${sps.length} · 숨은 물건 ${fd}/3</div>${lock ? '<div class="tag">어드밴스드 자격 필요</div>' : ''}</button>`;
  });
  h += '</div>';
  sheet('다이빙 포인트', '어디로 갈까요?', atlas()+h);
  $('shB').querySelectorAll('[data-pin]').forEach(b=>b.onclick=()=>{const card=$('shB').querySelectorAll('[data-s]')[+b.dataset.pin];card.scrollIntoView({block:'center'});card.animate([{opacity:.35},{opacity:1}],600)});
  $('shB').querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const st = SITES.find(s => s.id === b.dataset.s); if (b.classList.contains('lock')) return; closeSheet(); brief(st); });
}
function brief(st) {
  const g = S.gear, crs = S.course && COURSES.find(c => c.id === S.course && !c.quiz && (!c.site || c.site === st.id));
  const suitOk = k => !SUITS[k].need || S.cert[SUITS[k].need] || (crs && crs.suit === k);
  if (!suitOk(g.suit)) g.suit = 'w7';
  if (g.gas === 'ean32' && !S.cert.nitrox) g.gas = 'air';
  if (TANKS[g.tank].need && !TANKS[g.tank].need(S)) g.tank = 'al12';
  const mis = makeMissions(st);
  const render = () => {
    const suit = SUITS[g.suit], coldP = Math.round(Math.max(0, suit.warm - st.temp) * 3.5);
    const fN2 = g.gas === 'ean32' ? .68 : .79, t = S.tis.slice(), maxd = st.pr.reduce((a, p) => Math.max(a, p[1]), 0);
    const nd18 = ndlMin(t, 1 + Math.min(18, maxd) / 10, fN2), nd30 = ndlMin(t, 1 + Math.min(30, maxd) / 10, fN2);
    let h = `<div class="bimg" style="background-image:url(img/bg/${st.bg}.webp)"><div>${esc(st.n)}</div></div><p>${esc(st.d)}</p>${expeditionOptions()}
    <div class="stat"><span>수온 <b>${st.temp}°C</b></span><span>시야 <b>${st.vis}m</b></span><span>해류 <b>${st.cur > .25 ? '강함' : st.cur > .07 ? '보통' : '약함'}</b></span><span>최대 <b>${Math.round(maxd)}m</b></span></div>
    <div class="sec">잠수복</div><div class="chips">${Object.keys(SUITS).map(k => `<button class="chip ${g.suit === k ? 'on' : ''}" data-suit="${k}" ${suitOk(k) ? '' : 'disabled'}>${SUITS[k].n}</button>`).join('')}</div>
    <p class="note">${coldP ? `물이 차가워요. 이 옷이면 공기를 약 ${coldP}% 더 써요.` : '이 수온에 알맞아요.'} 웨이트는 옷에 맞춰 자동으로 달아요.</p>
    <div class="sec">공기통 · 기체</div><div class="chips">${Object.keys(TANKS).map(k => { const T = TANKS[k], lk = T.need && !T.need(S); return `<button class="chip ${g.tank === k ? 'on' : ''}" data-tank="${k}" ${lk ? 'disabled' : ''}>${T.n}${lk ? ` (${T.needT})` : ''}</button>`; }).join('')}<button class="chip ${g.gas === 'air' ? 'on' : ''}" data-gas="air">공기 21%</button><button class="chip ${g.gas === 'ean32' ? 'on' : ''}" data-gas="ean32" ${S.cert.nitrox ? '' : 'disabled'}>EAN32${S.cert.nitrox ? '' : ' (자격 필요)'}</button></div>
    <div class="stat"><span>무감압 한계 18m <b>${nd18}분</b></span>${maxd > 20 ? `<span>30m <b>${nd30}분</b></span>` : ''}<span>잔류 질소 <b>${Math.round(n2Load(S.tis) * 100)}%</b></span></div>
    ${crs ? `<div class="crs"><b>${esc(crs.n)}</b><br>${esc(crs.goal)}<br><small>과정 중에는 최대 ${crs.lim || certLim()}m까지 내려갈 수 있어요.</small></div>` : ''}
    <div class="sec">이번 다이빙 미션</div><ul class="notes">${mis.map(m => `<li class="ok">${esc(m.t)} <b style="float:right;color:#ffe08a">+${m.dp} DP</b></li>`).join('')}</ul>
    <div class="sec">브리핑</div><ul class="tips"><li>내 자격 최대 수심은 <b>${crs && crs.lim ? crs.lim : certLim()}m</b>. 버디와 9m 이내로 붙어 다녀요.</li><li>공기 <b>70bar</b>에 돌아가기 시작하고, <b>50bar</b> 이상 남기고 올라와요.</li><li>10m보다 깊이 갔다면 5m에서 <b>3분 안전 정지</b>. 상승은 분당 9m보다 천천히.</li><li>산호와 생물은 만지지 않아요. 바닥에 닿지 않게 부력을 맞춰요.</li>${st.hook ? '<li>벽 끝 해류가 세요. 벽 끝 바닥 가까이에서 <b>리프 훅</b>을 걸면 상어를 편하게 볼 수 있어요.</li>' : ''}</ul>
    <div class="sec">시점 선택</div><div class="views10"><button id="two10">2D 클래식</button><button id="three10">3D 탐험</button></div>
    <p id="viewNote" class="note"></p><button class="btn g full" id="goB">입수하기</button>`;
    modal(h); bindOptions();
    function choose(on){
      S.first10=on;
      $('three10').setAttribute('aria-pressed',String(on));$('two10').setAttribute('aria-pressed',String(!on));
      $('viewNote').textContent=on?'왼쪽 스틱으로 이동하고 화면을 밀어 둘러보세요. 상승·하강 버튼을 놓으면 수심을 유지해요.':'화면을 눌러 이동하고 배기·급기로 수심을 조절하세요. 물속에서도 3D로 바꿀 수 있어요.';
    }
    choose(!!S.first10);$('three10').onclick=()=>choose(true);$('two10').onclick=()=>choose(false);
    $('mB').querySelectorAll('[data-suit]').forEach(b => b.onclick = () => { g.suit = b.dataset.suit; render(); });
    $('mB').querySelectorAll('[data-tank]').forEach(b => b.onclick = () => { g.tank = b.dataset.tank; render(); });
    $('mB').querySelectorAll('[data-gas]').forEach(b => b.onclick = () => { g.gas = b.dataset.gas; render(); });
    $('goB').onclick = () => { audio(); S.view102=!!S.first10; persist(); closeModal(); startDive(st, { suit: g.suit, tank: g.tank, gas: g.gas, course: crs, mis }); };
  };
  render();
}
function showResult(r, newSp, newPh, certGot) {
  const site = SITES.find(s => s.id === r.site);
  let h = `<div class="grade g${r.grade}">${r.grade}</div><h2>${r.cesa ? '비상 상승으로 끝났어요' : r.viol0 ? '안전하게 다이빙을 마쳤어요' : '다이빙을 마쳤어요'}</h2><p class="c">#${r.no} · ${esc(r.siteN)}</p>`;
  if (certGot) h += `<div class="crs ok"><b>${CERTS[certGot].n} 자격을 받았어요!</b><br>${CERTS[certGot].d}</div>`;
  (r.lics || []).forEach(k => { h += `<div class="crs ok"><b>${CERTS[k].n} 라이선스를 받았어요!</b><br>${CERTS[k].d}</div>`; });
  pushRank();
  h += `<div class="csw">클럽 점수 <b>${fmt(r.cs)}</b> <span class="${r.csd < 0 ? 'neg' : 'pos'}">${r.csd < 0 ? '−' : '+'}${Math.abs(r.csd)}</span>${r.cupR ? `<br><small>🏆 ${esc(r.cupR.name)} ${r.cupR.over ? '· 합계에 넣는 다이빙 수를 넘었어요' : `+${r.cupR.add}점 → ${r.cupR.p}점 (${r.cupR.n}회)`}</small>` : ''}</div>`;
  h += `<div class="note">${modes[r.mode9]} · ${skies[r.sky9]} · ${r.special.join(" ")} ${r.duo?"버디 미션 성공":""} ${r.extra9?"보너스 +"+r.extra9+" DP 포함":""}</div>`;
  h += `<div class="dpw">+${r.dp} DP${r.lvUp ? ` · <b>레벨 업! Lv.${r.lvUp + 1} ${LEVELS[r.lvUp][1]}</b>` : ''}</div>`;
  if (r.mis && r.mis.length) h += `<div class="sec">미션 ${r.mis.filter(m => m.ok).length}/${r.mis.length}</div><ul class="notes">${r.mis.map(m => `<li class="${m.ok ? 'ok' : 'bad'}">${m.ok ? '✓' : '✗'} ${esc(m.t)}${m.ok ? ` <b style="float:right;color:#ffe08a">+${m.dp}</b>` : ''}</li>`).join('')}</ul>`;
  if (r.found && r.found.length) h += `<div class="sec">숨은 물건</div><div class="seen">${r.found.map(n => `<span class="nw">${esc(n)}</span>`).join('')}</div>`;
  if (r.badges && r.badges.length) h += `<div class="sec">새 배지</div><div class="bdg">${r.badges.map(id => { const b = BADGES.find(x => x.id === id); return `<div><b>${esc(b.n)}</b><span>${esc(b.d)}</span></div>`; }).join('')}</div>`;
  h += `<div class="log"><div><span>최대 수심</span><b>${r.maxD}m</b></div><div><span>평균 수심</span><b>${r.avgD}m</b></div><div><span>잠수 시간</span><b>${r.min}분</b></div><div><span>공기</span><b>${r.bar0}→${r.bar1}bar</b></div><div><span>수온</span><b>${r.temp}°C</b></div><div><span>안전 정지</span><b>${r.stop ? '3분 완료' : r.maxD > 10 ? '안 함' : '필요 없음'}</b></div></div>`;
  if (r.photos.length) h += `<div class="sec">찍은 사진</div><div class="phs">${r.photos.map(p => { const u = getPhoto(p.id); return `<div class="ph">${u ? `<img src="${u}" alt="">` : ''}<b>${esc(SPC[p.id].n)}</b><span>${stars(p.stars)}</span>${newPh.some(n => n.id === p.id) ? '<i>최고 사진</i>' : ''}</div>`; }).join('')}</div>`;
  if (r.seen.length) h += `<div class="sec">만난 생물 ${r.seen.length}종${newSp.length ? ` · 처음 ${newSp.length}종` : ''}</div><div class="seen">${r.seen.map(id => `<span class="${newSp.includes(id) ? 'nw' : ''}">${esc(SPC[id].n)}</span>`).join('')}</div>`;
  const notes = [];
  r.viol.forEach(t => notes.push(['bad', t]));
  if (r.noStop) notes.push(['mid', '10m 넘게 내려갔는데 안전 정지를 하지 않았어요']);
  if (r.bar1 < 50 && !r.cesa) notes.push(['mid', `공기를 ${r.bar1}bar만 남기고 올라왔어요. 50bar 이상 남겨요`]);
  if (r.touch) notes.push(['mid', `바닥·산호에 ${r.touch}번 닿았어요`]);
  if (r.budMiss) notes.push(['mid', `버디 OK 신호에 ${r.budMiss}번 답하지 않았어요`]);
  if (r.budOk) notes.push(['ok', `버디와 OK 신호를 ${r.budOk}번 주고받았어요`]);
  if (r.stop) notes.push(['ok', '안전 정지 3분 완료']);
  if (!r.touch) notes.push(['ok', '한 번도 바닥에 닿지 않았어요. 부력 조절 최고!']);
  h += `<div class="sec">평가 · ${r.score}점</div><ul class="notes">${notes.map(([k, t]) => `<li class="${k}">${esc(t)}</li>`).join('')}</ul>`;
  if (r.qz && r.qz.length) h += `<div class="sec">다이빙 중 문제 ${r.qz.filter(x => x.ok).length}/${r.qz.length}</div><ul class="notes">${r.qz.map(x => `<li class="${x.ok ? 'ok' : 'bad'}">${x.ok ? '✓' : '✗'} ${esc(x.t)}${x.ok ? ' <b style="float:right;color:#ffe08a">+15</b>' : ''}</li>`).join('')}</ul>`;
  const aq = r.mode9===1 ? pickKnow('after') : null; if (aq) h += `<div class="sec">수면 휴식 문제</div><div id="aqB" class="aqb"></div>`;
  h += `<div class="sec">수면 휴식</div><p class="note">몸에 남은 질소는 쉬는 동안 빠져요. 오래 쉴수록 다음 다이빙의 무감압 시간이 길어져요.</p>
  <div class="row"><button class="btn" data-si="60">1시간 쉬기</button><button class="btn" data-si="120">2시간 쉬기</button><button class="btn g" data-si="day">다음 날</button></div>
  <button class="btn full ghost" id="cardB">로그 카드 이미지로 저장</button>`;
  modal(h); if (r.grade === 'S' || certGot) beep(0);
  if (aq) knowInline($('aqB'), aq, '다이빙 뒤 상황', (ok, first) => { if (first) { S.dp += 5; S.xp += 5; persist(); $('aqB').insertAdjacentHTML('beforeend', '<div class="dpw">+5 DP</div>'); } });
  $('mB').querySelectorAll('[data-si]').forEach(b => b.onclick = () => { const k = b.dataset.si; tisStep(S.tis, 1, .79, k === 'day' ? 900 : +k); if (k === 'day') S.day++; persist(); closeModal(); homeRender(); });
  $('cardB').onclick = () => logCard(r);
}
// 로그 카드: 동호회 단톡방에 올리기 좋은 그림
function logCard(r) {
  const site = SITES.find(s => s.id === r.site), W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const im = IMG['bg_' + site.bg]; if (ok(im)) { const sc = Math.max(W / im.naturalWidth, H / im.naturalHeight); g.drawImage(im, (W - im.naturalWidth * sc) / 2, (H - im.naturalHeight * sc) / 2, im.naturalWidth * sc, im.naturalHeight * sc); }
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(3,18,36,.25)'); gr.addColorStop(.45, 'rgba(3,18,36,.7)'); gr.addColorStop(1, 'rgba(3,18,36,.95)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = '#9fe6ff'; g.font = '600 34px "Pretendard Variable",sans-serif'; g.fillText(`BLUE LOGBOOK · DIVE #${r.no}`, 70, 110);
  g.fillStyle = '#fff'; g.font = '800 76px "Pretendard Variable",sans-serif'; g.fillText(site.n, 70, 210);
  g.font = '700 40px "Pretendard Variable",sans-serif'; g.fillStyle = '#cfe7f5'; g.fillText(`${r.suit} · ${r.gas} · 수온 ${r.temp}°C · 시야 ${r.vis}m`, 70, 275);
  const box = (x, y, k, val) => { g.fillStyle = 'rgba(255,255,255,.09)'; g.beginPath(); g.roundRect(x, y, 300, 170, 28); g.fill(); g.fillStyle = '#9fc6dd'; g.font = '600 32px "Pretendard Variable",sans-serif'; g.fillText(k, x + 30, y + 55); g.fillStyle = '#fff'; g.font = '800 64px "Pretendard Variable",sans-serif'; g.fillText(val, x + 30, y + 135); };
  box(70, 340, '최대 수심', r.maxD + 'm'); box(390, 340, '잠수 시간', r.min + '분'); box(710, 340, '공기', r.bar1 + 'bar');
  box(70, 540, '평균 수심', r.avgD + 'm'); box(390, 540, '만난 생물', r.seen.length + '종'); box(710, 540, '평가', r.grade);
  const ph = r.photos.slice().sort((a, b) => b.stars - a.stars).slice(0, 3); let px = 70;
  const draws = ph.map(p => new Promise(res => { const u = getPhoto(p.id); if (!u) return res(); const i = new Image(); i.onload = () => { g.save(); g.translate(px, 790); g.fillStyle = '#fff'; g.fillRect(0, 0, 300, 290); g.drawImage(i, 12, 12, 276, 186); g.fillStyle = '#123'; g.font = '700 30px "Pretendard Variable",sans-serif'; g.fillText(SPC[p.id].n, 16, 240); g.fillStyle = '#e8a400'; g.fillText('★'.repeat(p.stars), 16, 276); g.restore(); px += 320; res(); }; i.onerror = res; i.src = u; }));
  Promise.all(draws).then(() => {
    g.fillStyle = '#cfe7f5'; g.font = '600 34px "Pretendard Variable",sans-serif'; const seen = r.seen.map(id => SPC[id].n).join(' · '); wrap(g, seen, 70, ph.length ? 1150 : 830, W - 140, 46);
    g.fillStyle = '#6fa8c8'; g.font = '600 28px "Pretendard Variable",sans-serif'; g.fillText(r.viol0 ? '안전하게 마친 다이빙 ✓' : '위반이 있었던 다이빙', 70, H - 60);
    const a = document.createElement('a'); a.download = `dive-${r.no}.png`; a.href = c.toDataURL('image/png'); a.click();
  });
}
function wrap(g, t, x, y, w, lh) { let line = ''; t.split(' ').forEach(wd => { const tt = line ? line + ' ' + wd : wd; if (g.measureText(tt).width > w) { g.fillText(line, x, y); y += lh; line = wd; } else line = tt; }); if (line) g.fillText(line, x, y); }

function openShop() {
  const render = () => {
    let h = `<div class="stat"><span>가진 포인트 <b>${S.dp} DP</b></span></div><div class="list">`;
    ITEMS.forEach(it => { const has = S.items[it.id]; h += `<div class="lg"><div class="lgh"><b>${esc(it.n)}</b>${has ? '<span class="tag ok">갖춤</span>' : `<button class="btn s g" data-b="${it.id}" ${S.dp < it.p ? 'disabled' : ''}>${it.p} DP</button>`}</div><div class="lgs">${esc(it.d)}</div></div>`; });
    h += '</div><p class="note">다이브 포인트(DP)는 다이빙 점수, 사진, 미션, 숨은 물건, 처음 만난 생물로 모여요.</p>';
    sheet('장비 가게', '좋은 장비로 더 멋진 다이빙을', h);
    $('shB').querySelectorAll('[data-b]').forEach(b => b.onclick = () => { const it = ITEMS.find(x => x.id === b.dataset.b); if (S.dp < it.p) return; S.dp -= it.p; S.items[it.id] = 1; if (it.id === 'tank15') S.gear.tank = 'st15'; persist(); beep(0); homeRender(); render(); });
  };
  render();
}
function openBadges() {
  const got = BADGES.filter(b => S.badges[b.id]).length;
  let h = `<div class="stat"><span>배지 <b>${got}/${BADGES.length}</b></span><span>미션 달성 <b>${S.misDone || 0}</b></span><span>숨은 물건 <b>${Object.values(S.finds || {}).reduce((a, b) => a + b.length, 0)}/${SITES.length * 3}</b></span></div><div class="bdg">`;
  BADGES.forEach(b => { const on = S.badges[b.id]; h += `<div class="${on ? '' : 'un'}"><b>${on ? '★ ' : ''}${esc(b.n)}</b><span>${esc(b.d)}</span></div>`; });
  h += '</div><div class="sec">레벨</div><div class="bdg">' + LEVELS.map((l, i) => `<div class="${lvOf(S.xp) >= i ? '' : 'un'}"><b>Lv.${i + 1} ${esc(l[1])}</b><span>${l[0]} XP</span></div>`).join('') + '</div>';
  sheet('배지와 레벨', '', h);
}
// ── 랭킹: 테니스 게임(영남 오픈)과 같은 방식. 실명은 한 번만 정하고, 클럽 점수 1000점에서 시작해 다이빙마다 오르내리며, 관리자가 연 대회는 따로 순위를 매긴다
const RK = { db: null, uid: null, rows: {}, sub: null, tried: false, last: '', cup: null };
async function rankInit() {
  if (RK.tried) return RK.db; RK.tried = true;
  try {
    if (!window.claude || !claude.use) return null; const db = await claude.use('db'), user = await claude.use('user'); if (!db || !user) return null; RK.uid = await user.id(); if (!RK.uid) return null; RK.db = db;
    RK.sub = db.collection('rank').onSnapshot(sn => { RK.rows = {}; sn.docs.forEach(d => { RK.rows[d.id] = d.data(); }); rkRefresh(); }, () => {});
    db.collection('cup').onSnapshot(sn => { const d = sn.docs.find(x => x.id === 'now'); RK.cup = d ? d.data() : null; rkRefresh(); if (MODE === 'home') homeRender(); }, () => {});
    pushRank();
  } catch (e) { RK.db = null; }
  return RK.db;
}
function rkRefresh() { if ($('sheet').classList.contains('on') && $('shT').textContent === '랭킹') rankRender(); }
function cupSt(c = RK.cup) { const t = Date.now(); return !c ? 'none' : t < c.start ? 'before' : t < c.end ? 'on' : 'done'; }
function cupTxt(c) { return (c.m === 'best' ? '한 번의 최고 점수로 겨뤄요' : `다이빙 점수를 모두 더해요${c.mx ? ` (처음 ${c.mx}번까지)` : ''}`) + (c.site ? ` · ${SITES.find(s => s.id === c.site).n}에서만` : ' · 모든 포인트'); }
const p2 = n => String(n).padStart(2, '0'), fmtD = t => { const d = new Date(t); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${p2(d.getHours())}:${p2(d.getMinutes())}`; };
const leftT = ms => { const m = Math.max(0, Math.floor(ms / 6e4)), d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60); return d ? `${d}일 ${h}시간` : h ? `${h}시간 ${m % 60}분` : `${Math.max(1, m)}분`; };
// 다이빙을 마칠 때 대회 점수 반영 (endDive에서 부름)
function cupApply(r) {
  const c = RK.cup; if (cupSt(c) !== 'on' || (c.site && c.site !== r.site)) return null;
  let q = S.cupRec && S.cupRec.id === c.id ? S.cupRec : { id: c.id, p: 0, n: 0, best: 0 };
  const before = q.p; q.n++; q.best = Math.max(q.best, r.score);
  if (c.m === 'best') q.p = q.best; else if (!c.mx || q.n <= c.mx) q.p += r.score;
  q.t = Date.now(); S.cupRec = q; return { name: c.name, add: q.p - before, p: q.p, n: q.n, over: c.m !== 'best' && c.mx && q.n > c.mx };
}
function myRow() {
  const r = records(S), cr = RK.cup && S.cupRec && S.cupRec.id === RK.cup.id ? S.cupRec : (S.cupRec || null);
  return { n: S.name || '이름 없는 다이버', ...r, cs: S.cs || CS0, cup: cr, recent: S.logs.slice(-6).reverse().map(l => ({ s: l.siteN, d: l.maxD, m: l.min, g: l.grade, c: l.csd || 0, sc: l.score })), t: Date.now() };
}
function pushRank() { if (!RK.db || !RK.uid || !S.name) return; const row = myRow(), key = JSON.stringify({ ...row, t: 0 }); if (key === RK.last) return; RK.last = key; RK.db.doc('rank/' + RK.uid).set(row).catch(() => { RK.last = ''; }); }
function rankCode() { return 'BLB1:' + btoa(unescape(encodeURIComponent(JSON.stringify({ ...myRow(), recent: undefined })))); }
function parseCode(t) { try { const m = t.trim().match(/BLB1:([A-Za-z0-9+/=]+)/); if (!m) return null; const o = JSON.parse(decodeURIComponent(escape(atob(m[1])))); if (typeof o.n !== 'string') return null; const r = { n: String(o.n).slice(0, 20) }; RANK_CAT.forEach(([k]) => r[k] = Math.max(0, Math.min(1e6, +o[k] || 0))); r.cs = Math.max(0, Math.min(1e6, +o.cs || CS0)); r.top = CERTS[o.top] ? o.top : 'ow'; r.lic = +o.lic || 0; return r; } catch (e) { return null; } }
function allRows() {
  const rows = []; const me = myRow(); me.me = 1; me.id = RK.uid || 'me'; rows.push(me);
  Object.entries(RK.rows).forEach(([id, r]) => { if (id !== RK.uid && r && typeof r.n === 'string') rows.push({ ...r, id, n: String(r.n).slice(0, 20) }); });
  (S.friends || []).forEach(f => { if (!rows.some(x => x.n === f.n && !x.me)) rows.push({ ...f, code: 1, id: 'f:' + f.n }); });
  return rows;
}
function cupRows() { const c = RK.cup; if (!c) return []; return allRows().filter(r => r.cup && r.cup.id === c.id && r.cup.n > 0).sort((a, b) => b.cup.p - a.cup.p || b.cup.best - a.cup.best || a.cup.n - b.cup.n || (a.cup.t || 0) - (b.cup.t || 0)); }
function cupChamp() { const c = RK.cup; return cupRows().find(r => r.cup.n >= (c.mn || 0)) || null; }
let rankCat = 'xp', rtab = null;
function rankRender() {
  const c = RK.cup, st = cupSt();
  if (!rtab) rtab = st === 'none' ? 'cs' : 'cup';
  let h = `<div class="chips tabs"><button class="chip ${rtab === 'cup' ? 'on' : ''}" data-rt="cup">대회 순위</button><button class="chip ${rtab === 'cs' ? 'on' : ''}" data-rt="cs">클럽 점수</button><button class="chip ${rtab === 'rec' ? 'on' : ''}" data-rt="rec">기록 부문</button></div>`;
  const line = (r, i, val, sub, dim) => `<div class="${r.me ? 'me' : ''}${dim ? ' dim' : ''}" data-who="${esc(r.id)}"><span class="no">${i + 1}</span><span class="nm">${esc(r.n)}${r.code ? ' <small>코드</small>' : ''}<small>${sub}</small></span><b>${val}</b></div>`;
  let sub = '';
  if (rtab === 'cup') {
    sub = c ? c.name : '대회';
    if (!c) h += `<div class="cupc"><b>지금 열린 대회가 없어요</b><span>관리자가 대회를 열면 기간 안에 한 다이빙이 대회 순위에 쌓여요. 그동안은 클럽 점수로 겨뤄요.</span></div>`;
    else {
      const rows = cupRows(), ch = cupChamp();
      h += `<div class="cupc"><b>${esc(c.name)}</b><span>${fmtD(c.start)} ~ ${fmtD(c.end)} · ${st === 'before' ? `<em>${leftT(c.start - Date.now())} 뒤 시작</em>` : st === 'on' ? `<em>${leftT(c.end - Date.now())} 남음</em>` : '<em>끝났어요</em>'}</span><span>${esc(cupTxt(c))}${c.mn ? ` · 우승 자격 ${c.mn}회 이상` : ''}</span>${st === 'done' && ch ? `<span class="win">🏆 우승 ${esc(ch.n)} · ${ch.cup.p}점</span>` : ''}</div>`;
      h += rows.length ? `<div class="rk">${rows.map((r, i) => line(r, i, `${r.cup.p}점`, `${r.cup.n}회 · 최고 ${r.cup.best}점${c.mn && r.cup.n < c.mn ? ` · 자격까지 ${c.mn - r.cup.n}회` : ''}`, c.mn && r.cup.n < c.mn)).join('')}</div>` : `<p class="note">${st === 'before' ? '대회가 시작되면 순위가 생겨요.' : '아직 대회에 다이빙한 사람이 없어요. 첫 기록을 세워 보세요!'}</p>`;
    }
  } else if (rtab === 'cs') {
    sub = '클럽 점수 순위';
    const rows = allRows().sort((a, b) => (b.cs || CS0) - (a.cs || CS0) || (b.dives || 0) - (a.dives || 0));
    h += `<div class="rk">${rows.map((r, i) => line(r, i, fmt(r.cs || CS0), `${esc(CERTS[r.top] ? CERTS[r.top].n : '')} · 로그 ${r.dives || 0}`)).join('')}</div>`;
    h += `<p class="note">모두 ${CS0}점에서 시작해요. 다이빙 평가가 좋으면 오르고(S +30 · A +20 · B +10), 나쁘면 내려가요(D −10, 안전 수칙 위반마다 −10, 비상 상승 −25). 어려운 포인트일수록 더 많이 올라요. 이름을 누르면 그 사람의 최근 다이빙이 보여요.</p>`;
  } else {
    const cat = RANK_CAT.find(x => x[0] === rankCat); sub = cat[1] + ' 순위';
    const rows = allRows().sort((a, b) => (b[rankCat] || 0) - (a[rankCat] || 0));
    h += `<div class="chips" style="margin-top:8px">${RANK_CAT.map(x => `<button class="chip ${x[0] === rankCat ? 'on' : ''}" data-rc="${x[0]}">${x[1]}</button>`).join('')}</div>`;
    h += `<div class="rk">${rows.map((r, i) => line(r, i, `${rankCat === 'deep' ? (+r[rankCat] || 0).toFixed(1) : Math.round(r[rankCat] || 0)}${cat[2]}`, `${esc(CERTS[r.top] ? CERTS[r.top].n : '')} · 로그 ${r.dives || 0}`)).join('')}</div>`;
  }
  // 이름: 실명, 한 번만
  h += `<div class="sec">내 이름</div>`;
  h += S.name ? `<p class="note"><b style="color:#fff">${esc(S.name)}</b> · 이름은 바꿀 수 없어요. 점수와 기록이 이 이름으로 쌓여요.</p>` : `<div class="row"><input id="nmI" maxlength="16" placeholder="실명으로 적어 주세요"><button class="btn s g" id="nmB">정하기</button></div><p class="note">한 번 정하면 바꿀 수 없어요. 동호회 사람들이 알아볼 수 있게 실명으로 적어 주세요.</p>`;
  h += `<p class="note">${RK.db ? '이 링크로 들어온 동호회 사람들의 점수가 함께 보여요. 다이빙을 마칠 때마다 내 점수가 자동으로 올라가요.' : '지금은 함께 쓰는 랭킹에 연결되지 않았어요. 아래 기록 코드를 단톡방에 올리고, 친구 코드를 붙여 넣으면 같이 비교할 수 있어요.'}</p>`;
  if (rtab === 'rec' || !RK.db) h += `<div class="sec">기록 코드로 비교하기</div><div class="row"><button class="btn s" id="cpB">내 기록 코드 복사</button></div><div class="row" style="margin-top:8px"><input id="cdI" placeholder="친구 기록 코드 붙여 넣기 (BLB1:...)"><button class="btn s" id="cdB">추가</button></div>`;
  h += `<div class="row" style="margin-top:14px"><button class="btn s ghost" id="admB">${c && st !== 'done' ? '대회 고치기 (관리자)' : '대회 열기 (관리자)'}</button></div>`;
  sheet('랭킹', sub, h);
  const B = $('shB');
  B.querySelectorAll('[data-rt]').forEach(b => b.onclick = () => { rtab = b.dataset.rt; rankRender(); });
  B.querySelectorAll('[data-rc]').forEach(b => b.onclick = () => { rankCat = b.dataset.rc; rankRender(); });
  B.querySelectorAll('[data-who]').forEach(d => d.onclick = () => whoRender(d.dataset.who));
  if ($('nmB')) $('nmB').onclick = () => { const v = $('nmI').value.trim().replace(/\s+/g, ' ').slice(0, 16); if (!v) { $('nmI').focus(); return; } if (allRows().some(r => !r.me && r.n === v)) { $('nmI').value = ''; $('nmI').placeholder = '이미 있는 이름이에요'; return; } if (!confirmName(v)) return; S.name = v; persist(); pushRank(); beep(0); rankRender(); };
  if ($('cpB')) $('cpB').onclick = () => { if (!S.name) { $('cpB').textContent = '먼저 이름을 정해 주세요'; return; } const t = `[블루 로그북] ${S.name} · 클럽 점수 ${fmt(S.cs || CS0)} · 로그 ${S.logs.length}회\n${rankCode()}`; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { $('cpB').textContent = '복사했어요! 단톡방에 붙여 넣어요'; }, () => { $('cdI').value = rankCode(); $('cpB').textContent = '아래 칸의 코드를 복사해요'; }); };
  if ($('cdB')) $('cdB').onclick = () => { const r = parseCode($('cdI').value); if (!r) { $('cdI').value = ''; $('cdI').placeholder = '코드를 읽지 못했어요'; return; } S.friends = (S.friends || []).filter(f => f.n !== r.n); S.friends.push(r); persist(); rankRender(); };
  $('admB').onclick = admRender;
}
let nmAsk = '';
function confirmName(v) { if (nmAsk === v) { nmAsk = ''; return true; } nmAsk = v; $('nmB').textContent = `"${v}" 맞아요?`; return false; }
const fmt = n => Math.round(n).toLocaleString('ko-KR');
// 한 사람의 최근 다이빙 (테니스 게임의 전적 보기)
function whoRender(id) {
  const r = allRows().find(x => x.id === id); if (!r) return;
  let h = `<div class="cupc"><b>${esc(r.n)}</b><span>클럽 점수 ${fmt(r.cs || CS0)} · ${esc(CERTS[r.top] ? CERTS[r.top].n : '')} · 로그 ${r.dives || 0}회</span><span>최대 수심(무위반) ${(+r.deep || 0).toFixed(1)}m · 만난 생물 ${r.spc || 0}종 · 최고 ${r.best || 0}점</span></div>`;
  const L = r.recent || [];
  h += L.length ? `<div class="sec">최근 다이빙</div><div class="rk">${L.map(l => `<div><span class="gr g${esc(l.g)}">${esc(l.g)}</span><span class="nm">${esc(l.s)}<small>${l.d}m · ${l.m}분 · ${l.sc}점</small></span><b class="${l.c < 0 ? 'neg' : ''}">${l.c < 0 ? '−' : '+'}${Math.abs(l.c)}</b></div>`).join('')}</div>` : `<p class="note">${r.code ? '기록 코드로 더한 사람은 최근 다이빙이 보이지 않아요.' : '아직 다이빙 기록이 없어요.'}</p>`;
  h += `<button class="btn full ghost" id="wbB" style="margin-top:12px">랭킹으로</button>`;
  sheet('랭킹', r.n + '의 기록', h); $('wbB').onclick = rankRender;
}
// 관리자: 대회 열기. 쓰기는 db 규칙으로 이 게임을 만든 사람만 됨
function admRender() {
  const c = RK.cup && cupSt() !== 'done' ? RK.cup : null, now = Date.now();
  const dl = t => { const d = new Date(t - new Date(t).getTimezoneOffset() * 6e4); return d.toISOString().slice(0, 16); };
  const s0 = c ? c.start : now, e0 = c ? c.end : now + 7 * 864e5;
  let h = `<p class="note">기간 안에 한 다이빙만 대회 점수에 쌓여요. 대회는 이 게임을 만든 사람(관리자)만 열고 고칠 수 있어요.</p>
  <div class="sec">대회 이름</div><input id="cN" maxlength="16" placeholder="예: 신년맞이 다이빙 대회" value="${esc(c ? c.name : '')}">
  <div class="sec">시작</div><input id="cS" type="datetime-local" value="${dl(s0)}"><div class="sec">끝</div><input id="cE" type="datetime-local" value="${dl(e0)}">
  <div class="sec">포인트</div><select id="cP"><option value="">모든 포인트</option>${SITES.map(s => `<option value="${s.id}" ${c && c.site === s.id ? 'selected' : ''}>${esc(s.n)}</option>`).join('')}</select>
  <div class="sec">점수 방식</div><p class="note">참여를 늘리려면 합계, 실력을 가리려면 최고 한 번이 맞아요.</p>
  <div class="chips"><button class="chip ${!c || c.m !== 'best' ? 'on' : ''}" data-cm="sum">다이빙 점수 합계</button><button class="chip ${c && c.m === 'best' ? 'on' : ''}" data-cm="best">최고 한 번</button></div>
  <div id="cMxW"><div class="sec">합계에 넣는 다이빙 수 (0이면 제한 없음)</div><input id="cMx" type="number" inputmode="numeric" min="0" max="50" value="${c ? c.mx || 0 : 5}"></div>
  <div class="sec">우승 자격: 최소 다이빙 수</div><input id="cMn" type="number" inputmode="numeric" min="0" max="30" value="${c ? c.mn || 0 : 3}"><p class="note">한 번만 잘하고 쉬는 사람이 우승하지 않게 해요. 0이면 제한이 없어요.</p>
  <p class="note" id="cMsg"></p>
  <button class="btn full g" id="cSave">대회 저장</button>
  ${c ? '<div class="row" style="margin-top:8px"><button class="btn s" id="cStop">지금 끝내기</button><button class="btn s ghost" id="cDel">대회 지우기</button></div>' : ''}
  <button class="btn full ghost" id="cBack" style="margin-top:8px">랭킹으로</button>`;
  sheet('랭킹', c ? '대회 고치기' : '대회 열기', h);
  let mode = c && c.m === 'best' ? 'best' : 'sum'; const mxW = () => $('cMxW').style.display = mode === 'sum' ? '' : 'none'; mxW();
  $('shB').querySelectorAll('[data-cm]').forEach(b => b.onclick = () => { mode = b.dataset.cm; $('shB').querySelectorAll('[data-cm]').forEach(x => x.classList.toggle('on', x === b)); mxW(); });
  const msg = t => $('cMsg').textContent = t, fail = () => msg(RK.db ? '저장하지 못했어요. 대회는 이 게임을 만든 사람(관리자)만 열 수 있어요.' : '함께 쓰는 랭킹에 연결되지 않아 대회를 열 수 없어요.');
  $('cSave').onclick = () => {
    const name = $('cN').value.trim().slice(0, 16), s = new Date($('cS').value).getTime(), e = new Date($('cE').value).getTime();
    if (!name) { $('cN').focus(); return msg('대회 이름을 적어 주세요.'); } if (!s || !e || e <= s) return msg('끝이 시작보다 뒤여야 해요.'); if (e <= Date.now()) return msg('끝나는 시각이 이미 지났어요.');
    const keep = c && c.m === mode && (c.site || '') === $('cP').value;
    const cup = { id: keep ? c.id : 'c' + Date.now().toString(36), name, start: s, end: e, site: $('cP').value, m: mode, mx: clamp(+$('cMx').value || 0, 0, 50), mn: clamp(+$('cMn').value || 0, 0, 30), at: Date.now() };
    if (!RK.db) return fail(); RK.db.doc('cup/now').set(cup).then(() => { RK.cup = cup; rtab = 'cup'; beep(0); rankRender(); if (MODE === 'home') homeRender(); }, fail);
  };
  if ($('cStop')) $('cStop').onclick = () => { if (!RK.db) return fail(); const cup = { ...c, end: Math.max(c.start + 1, Date.now()) }; RK.db.doc('cup/now').set(cup).then(() => { RK.cup = cup; rtab = 'cup'; rankRender(); homeRender(); }, fail); };
  if ($('cDel')) $('cDel').onclick = () => { if ($('cDel').dataset.ok !== '1') { $('cDel').dataset.ok = '1'; $('cDel').textContent = '정말 지울까요?'; return; } if (!RK.db) return fail(); RK.db.doc('cup/now').delete().then(() => { RK.cup = null; rtab = 'cs'; rankRender(); homeRender(); }, fail); };
  $('cBack').onclick = rankRender;
}
// 첫 화면 대회 알림판
function cupBox() {
  const c = RK.cup, st = cupSt(); if (st === 'none' || (st === 'done' && Date.now() - c.end > 3 * 864e5)) return '';
  const rows = cupRows(), i = rows.findIndex(r => r.me), ch = cupChamp();
  const mine = i >= 0 ? `내 순위 <em>${i + 1}위</em> · ${rows[i].cup.p}점` : st === 'on' ? '아직 대회 다이빙을 하지 않았어요' : '';
  return `<div class="cupb" id="cupB"><b>🏆 ${esc(c.name)}</b><span>${st === 'before' ? `${leftT(c.start - Date.now())} 뒤 시작` : st === 'on' ? `${leftT(c.end - Date.now())} 남음` : ch ? `끝났어요 · 우승 ${esc(ch.n)}` : '끝났어요'}${st === 'on' && rows[0] ? ` · 1위 ${esc(rows[0].n)} ${rows[0].cup.p}점` : ''}</span>${mine ? `<span>${mine}</span>` : ''}<span class="sm">${esc(cupTxt(c))}</span></div>`;
}
async function openRank() { rankRender(); await rankInit(); if ($('shT').textContent === '랭킹') rankRender(); }
function openLogbook() {
  if (!S.logs.length) { sheet('로그북', '', '<p class="note">아직 기록이 없어요. 첫 다이빙을 떠나 보세요.</p>'); return; }
  let h = '<div class="list">' + S.logs.slice().reverse().map(r => `<div class="lg"><div class="lgh"><b>#${r.no} ${esc(r.siteN)}${r.mixed10?' · 2D + 3D':r.first10?' · 3D':''}${r.mode9!=null?'<br><small>'+modes[r.mode9]+' · '+skies[r.sky9]+(r.duo?' · 버디 ✓':'')+'</small>':''}</b><span class="gr g${r.grade}">${r.grade}</span></div><div class="lgs">${r.maxD}m · ${r.min}분 · ${r.bar0}→${r.bar1}bar · ${r.gas} · ${r.temp}°C</div><div class="lgs">${r.seen.slice(0, 8).map(id => esc(SPC[id].n)).join(', ')}${r.seen.length > 8 ? ' 외' : ''}</div>${r.viol.length ? `<div class="lgv">${r.viol.map(esc).join(' · ')}</div>` : ''}<button class="btn s ghost" data-card="${r.no}">로그 카드</button></div>`).join('') + '</div>';
  sheet('로그북', `${S.logs.length}회 · 총 ${S.totalMin}분`, h);
  $('shB').querySelectorAll('[data-card]').forEach(b => b.onclick = () => logCard(S.logs[+b.dataset.card - 1]));
}
function openDex() {
  const ids = Object.keys(SPC), seen = ids.filter(id => S.spc[id]).length, ph = ids.filter(id => S.spc[id] && S.spc[id].st).length;
  let h = `<div class="stat"><span>만난 생물 <b>${seen}/${ids.length}</b></span><span>사진 <b>${ph}</b></span></div><div class="dex">`;
  ids.forEach(id => { const e = S.spc[id], sp = SPC[id], u = e && e.st ? getPhoto(id) : null; h += `<button class="dx ${e ? '' : 'un'}" data-d="${id}">${u ? `<img class="p" src="${u}" alt="">` : `<img class="s" src="img/sp/${id}.webp" alt="" style="${e ? '' : 'filter:brightness(0) opacity(.35)'}">`}<b>${e ? esc(sp.n) : '???'}</b>${e ? `<span>${e.st ? stars(e.st) : '사진 없음'}</span>` : `<span style="color:${RARC[sp.r]}">${RARE[sp.r]}</span>`}</button>`; });
  h += '</div>';
  sheet('생물 도감', '내가 찍은 사진으로 채워져요', '<button class="btn full g" id="seaModels">3D 생물 관찰실</button>'+h);
  $('seaModels').onclick=Marine.gallery;
  $('shB').querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const id = b.dataset.d, e = S.spc[id], sp = SPC[id]; if (!e) return; const u = getPhoto(id); const where = SITES.filter(s => s.sp.some(x => x[0] === id)).map(s => s.n).join(', '); modal(`${u ? `<img class="big" src="${u}" alt="">` : `<img class="bigs" src="img/sp/${id}.webp" alt="">`}<h2>${esc(sp.n)}</h2><p class="c"><span style="color:${RARC[sp.r]}">${RARE[sp.r]}</span> · 몸길이 약 ${sp.m}m${e.st ? ' · ' + stars(e.st) : ''}</p><p>${esc(sp.d)}</p><p class="note">사는 곳: ${esc(where)}<br>처음 만난 다이빙 #${e.first} · ${e.cnt || 1}번 만남</p><button class="btn full" onclick="closeModal()">닫기</button>`); });
}
function openCourses() {
  let h = '<div class="list">';
  COURSES.forEach(c => { const done = S.cert[c.id], on = S.course === c.id, can = c.need(S); h += `<div class="lg"><div class="lgh"><b>${esc(c.n)}</b>${done ? '<span class="tag ok">완료</span>' : on ? '<span class="tag">진행 중</span>' : ''}</div><div class="lgs">${esc(CERTS[c.id].d)}</div><div class="lgs">조건: ${esc(c.needT)}${c.goal ? '<br>과정 다이빙: ' + esc(c.goal) : '<br>퀴즈 3문제'}</div>${done ? '' : on ? '<button class="btn s ghost" data-x="1">과정 그만두기</button>' : `<button class="btn s g" data-c="${c.id}" ${can ? '' : 'disabled'}>시작하기</button>`}</div>`; });
  h += '</div><div class="sec">기록으로 받는 라이선스</div><div class="list">' + AUTO_LIC.map(l => `<div class="lg"><div class="lgh"><b>${esc(CERTS[l.id].n)}</b>${S.cert[l.id] ? '<span class="tag ok">완료</span>' : ''}</div><div class="lgs">${esc(CERTS[l.id].d)}</div></div>`).join('') + '</div>';
  h += knowSection();
  sheet('라이선스', '과정을 마치거나 기록을 채우면 받아요', h);
  knowBind();
  $('shB').querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const c = COURSES.find(x => x.id === b.dataset.c); if (c.quiz) { closeSheet(); quiz(0, 0); return; } S.course = c.id; persist(); homeRender(); openCourses(); });
  const x = $('shB').querySelector('[data-x]'); if (x) x.onclick = () => { S.course = null; persist(); homeRender(); openCourses(); };
}
function quiz(i, right) {
  if (i >= QUIZ.length) { const pass = right === QUIZ.length; if (pass) { S.cert.nitrox = 1; persist(); homeRender(); beep(0); } modal(`<h2>${pass ? '나이트록스 자격을 받았어요!' : `${right}/${QUIZ.length} 맞혔어요`}</h2><p>${pass ? '브리핑에서 EAN32를 고를 수 있어요. 최대 수심 34m를 꼭 지켜요.' : '다시 도전해 보세요.'}</p><button class="btn g full" onclick="closeModal()">확인</button>`); return; }
  const q = QUIZ[i]; modal(`<p class="c">나이트록스 과정 ${i + 1}/${QUIZ.length}</p><h2 style="font-size:19px">${esc(q.q)}</h2><div class="list">${q.a.map((a, k) => `<button class="btn full" data-k="${k}">${esc(a)}</button>`).join('')}</div>`);
  $('mB').querySelectorAll('[data-k]').forEach(b => b.onclick = () => quiz(i + 1, right + (+b.dataset.k === q.k ? 1 : 0)));
}

// ── 홈 배경
let homeT = 0; const homeFish = [];
function homeDraw(c, dt) {
  homeT += dt; c.setTransform(DPR, 0, 0, DPR, 0, 0);
  const im = IMG.bg_jeju; if (ok(im)) { const sc = Math.max(VW / im.naturalWidth, VH / im.naturalHeight) * 1.08, w = im.naturalWidth * sc, h = im.naturalHeight * sc; c.drawImage(im, (VW - w) / 2 + Math.sin(homeT * .05) * 20, (VH - h) / 2, w, h); } else { c.fillStyle = '#0b3a5a'; c.fillRect(0, 0, VW, VH); }
  if (!homeFish.length) for (let i = 0; i < 9; i++) homeFish.push({ id: pick(['chromis', 'chromis', 'chromis', 'bluedamsel', 'sheepshead', 'filefish']), x: Math.random(), y: rnd(.15, .7), s: rnd(.6, 1.2), v: rnd(.008, .02) * (Math.random() < .5 ? -1 : 1) });
  homeFish.forEach(f => { f.x += f.v * dt; if (f.x > 1.15) f.x = -.15; if (f.x < -.15) f.x = 1.15; const L = (f.id === 'sheepshead' ? 90 : 34) * f.s * Math.max(1, VW / 700); drawSp(c, f.id, f.x * VW, f.y * VH + Math.sin(homeT + f.x * 9) * 6, L, Math.sign(f.v), homeT + f.y * 9, .9); });
  const g = c.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, 'rgba(3,18,36,.1)'); g.addColorStop(.5, 'rgba(3,18,36,.45)'); g.addColorStop(1, 'rgba(3,18,36,.9)'); c.fillStyle = g; c.fillRect(0, 0, VW, VH);
}

// ── 루프·입력
let last = 0;
function resize() { DPR = Math.min(2, window.devicePixelRatio || 1); VW = innerWidth; VH = innerHeight; cv.width = VW * DPR; cv.height = VH * DPR; cv.style.width = VW + 'px'; cv.style.height = VH + 'px'; }
function loop(t) { requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (MODE === 'dive' && V) { if (!V.q&&!V.exitDialog) diveUpdate(dt); if (V) V.ocean?Ocean.draw(ctx,V):diveDraw(ctx); } else homeDraw(ctx, dt); }
function boot() {
  cv = $('c'); ctx = cv.getContext('2d'); load(); resize(); addEventListener('resize', resize);
  setupExpedition();Ocean.bind();Encounters.bind();
  S.first10=S.view102===true;
  $('flip10').onclick=()=>Ocean.flip(V);homeRender();
  $('bSites').onclick = () => { audio(); openSites(); }; $('bLog').onclick = openLogbook; $('bDex').onclick = openDex; $('bCrs').onclick = openCourses; $('bShop').onclick = openShop; $('bBdg').onclick = openBadges; $('bRank').onclick = openRank;
  $('shX').onclick = closeSheet; $('sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });
  const dpos = e => ({ x: e.clientX, y: e.clientY });
  cv.addEventListener('pointerdown', e => { if (MODE === 'dive' && V && !V.ocean) { audio(); V.tgt = dpos(e); cv.setPointerCapture && cv.setPointerCapture(e.pointerId); } });
  cv.addEventListener('pointermove', e => { if (MODE === 'dive' && V && V.tgt) V.tgt = dpos(e); });
  ['pointerup', 'pointercancel'].forEach(k => cv.addEventListener(k, () => { if (V) V.tgt = null; }));
  const hold = (id, key) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); audio(); if (V) V.keys[key] = true; b.setPointerCapture && b.setPointerCapture(e.pointerId); }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(k => b.addEventListener(k, () => { if (V) V.keys[key] = false; })); };
  hold('infBtn', 'inf'); hold('defBtn', 'def'); hold('dpvBtn', 'dpv');
  $('camBtn').addEventListener('pointerdown', e => { e.preventDefault(); audio(); shoot(); });
  $('okBtn').onclick = buddyOk;
  $('hookBtn').onclick = () => { if (V) { V.hooked = !V.hooked; if (V.hooked) msg('리프 훅을 걸었어요. 해류 속에서 편하게 구경해요'); } };
  $('exitBtn').onclick = () => {
    const v=V;if(!v||v.done||v.q||v.exitDialog)return;
    if(v.returning){v.returning=false;exitStatus(v);msg('자동 출수 취소 · 직접 조작하세요');return}
    v.exitDialog=true;v.keys={};v.tgt=null;clearTimeout(v.tutorial10);
    if(v.ocean){v.ocean.side=v.ocean.forward=0}
    const surface=v.y<.25&&v.ceil<=0&&!(v.maxD>10&&!v.stopOk);
    modal(`<h2>출수하기</h2><p>${surface?'이번 다이빙을 로그북에 저장할까요?':'게임에서 자동으로 상승하고 필요한 정지를 마치면 로그북에 저장합니다. 상승 중에는 취소할 수 있어요.'}</p><button class="btn full g" id="confirmExit">${surface?'출수하고 저장':'자동 출수 시작'}</button><button class="btn full" style="margin-top:10px" id="stayDown">계속 다이빙</button>`);
    $('stayDown').onclick=()=>{v.exitDialog=false;closeModal()};
    $('confirmExit').onclick=()=>{v.exitDialog=false;closeModal();if(surface){endDive('ok');return}
      v.returning=true;v.hooked=false;exitStatus(v)};
  };
  const km = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', KeyQ: 'inf', KeyE: 'def', KeyF: 'dpv' };
  addEventListener('keydown', e => { if (MODE === 'dive' && V) { if (km[e.code]) { V.keys[km[e.code]] = true; e.preventDefault(); } if (e.code === 'Space') { shoot(); e.preventDefault(); } if (e.code === 'KeyO') buddyOk(); } else if (e.code === 'Escape') { closeSheet(); closeModal(); } });
  addEventListener('keyup', e => { if (V && km[e.code]) V.keys[km[e.code]] = false; });
  addEventListener('visibilitychange', () => { if (document.hidden) persist(); });
  setTimeout(rankInit, 1500);
  requestAnimationFrame(t => { last = t; loop(t); });
  const wait = () => { const p = 1 - imgLeft / imgTotal; $('bSites').textContent = p < 1 ? `그림 불러오는 중 ${Math.round(p * 100)}%` : '다이빙 가기'; $('bSites').disabled = p < 1; if (p < 1) setTimeout(wait, 150); };
  wait();
}
boot();

// ── 오픈워터 지식 문제 화면
function knowCard(q, tag) {
  const ord = shuffle(q.a.map((a, i) => i));
  return { ord, html: `<p class="c kn">${tag} · ${esc(KNOW_T[q.t])}</p><h2 class="knq">${esc(q.q)}</h2><div class="list">${ord.map(i => `<button class="btn full kna" data-a="${i}">${esc(q.a[i])}</button>`).join('')}</div>` };
}
function knowMark(q, ok) { S.qz = S.qz || {}; S.qzN = (S.qzN || 0) + 1; const first = ok && !S.qz[q.id]; if (ok) S.qz[q.id] = 1; persist(); return first; }
function askKnow(q, done) {
  const { html } = knowCard(q, '다이빙 중 상황 문제');
  modal(html + '<p class="note" style="text-align:center">문제를 푸는 동안 물속 시간은 멈춰요</p>'); beep(1);
  $('mB').querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
    const ok = +b.dataset.a === q.c; knowMark(q, ok); beep(ok ? 0 : 2);
    modal(`<div class="kres ${ok ? 'gA' : 'gD'}">${ok ? '정답' : '아쉬워요'}</div><h2 style="font-size:17px">${esc(q.q)}</h2><div class="crs ${ok ? 'ok' : ''}"><b>${esc(q.a[q.c])}</b><br>${esc(q.ex)}</div>${ok ? '<div class="dpw">+15 DP (다이빙을 마칠 때 받아요)</div>' : ''}<button class="btn full g" id="knB">다이빙 계속하기</button>`);
    $('knB').onclick = () => { closeModal(); done(ok); };
  });
}
function knowInline(box, q, tag, onAns) {
  const { html } = knowCard(q, tag); box.innerHTML = html;
  box.querySelectorAll('[data-a]').forEach(b => b.onclick = () => {
    const ok = +b.dataset.a === q.c, first = knowMark(q, ok); beep(ok ? 0 : 2);
    box.querySelectorAll('[data-a]').forEach(x => { x.disabled = true; const i = +x.dataset.a; if (i === q.c) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
    box.insertAdjacentHTML('beforeend', `<div class="crs ${ok ? 'ok' : ''}"><b>${ok ? '정답!' : '정답은: ' + esc(q.a[q.c])}</b><br>${esc(q.ex)}</div>`);
    if (onAns) onAns(ok, first);
  });
}
function knowStat() { const qz = S.qz || {}; return Object.keys(KNOW_T).map(t => { const L = KNOW.filter(q => q.t === t); return [t, L.filter(q => qz[q.id]).length, L.length]; }); }
function knowSection() {
  const st = knowStat(), got = st.reduce((a, x) => a + x[1], 0);
  return `<div class="sec">오픈워터 지식 ${got}/${KNOW.length}</div><p class="note">다이빙 중 상황이 생기면 그 상황에 맞는 문제가 나와요(한 번에 최대 3개). 맞히면 +15 DP. 오픈워터 최종 시험이 다루는 내용을 게임에 맞게 새로 쓴 문제예요.</p><div class="knst">${st.map(([t, a, n]) => `<div><span>${esc(KNOW_T[t])}</span><div class="tr"><i style="width:${Math.round(a / n * 100)}%"></i></div><b>${a}/${n}</b></div>`).join('')}</div><div class="row"><button class="btn s g" id="kRev">못 맞힌 문제 5개 복습</button><button class="btn s ghost" id="kTog">다이빙 중 문제 ${S.mode9!==1 ? '켜기' : '끄기'}</button></div>`;
}
function knowBind() {
  $('kTog').onclick = () => { S.qOff = S.mode9===1; S.mode9=S.qOff?0:1; persist(); openCourses(); };
  $('kRev').onclick = () => { const n = KNOW.filter(q => !(S.qz || {})[q.id]); const L = shuffle((n.length ? n : KNOW).slice()).slice(0, 5); review(L, 0, 0); };
}
function review(L, i, right) {
  if (i >= L.length) { modal(`<h2>${right}/${L.length} 맞혔어요</h2><p class="c">오픈워터 지식 ${Object.keys(S.qz || {}).length}/${KNOW.length}</p><button class="btn full g" id="rvB">닫기</button>`); $('rvB').onclick = () => { closeModal(); openCourses(); }; return; }
  modal(`<div id="rvX"></div><button class="btn full g" id="rvN" style="display:none;margin-top:10px">${i + 1 < L.length ? '다음 문제' : '결과 보기'}</button>`);
  let ok0 = false; knowInline($('rvX'), L[i], `복습 ${i + 1}/${L.length}`, ok => { ok0 = ok; $('rvN').style.display = ''; });
  $('rvN').onclick = () => review(L, i + 1, right + (ok0 ? 1 : 0));
}

