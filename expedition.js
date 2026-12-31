'use strict';
// V9 • expedition data. Depths and encounters are fictional game layouts.
const voyages=[
 ['ulleung','울릉도 화산 능선',3,16,20,.07,[6,16,9,22,11,18,7],'rockfish greenling octo filefish jelly sheepshead','주상절리 사이로 이어지는 두 개의 골짜기','현무암 아치|어선의 종|푸른 유리 부표'],
 ['raja','라자암팟 산호 정원',1,29,24,.12,[5,9,14,8,13,11,6],'clown parrot butter tang greenturtle seahorse mandarin','산호 언덕에서 작은 해마와 거북을 한 프레임에 담아보세요.','산호 탑|진주조개|낡은 나침반'],
 ['redsea','홍해 블루 리프',2,26,32,.09,[5,7,12,22,24,13,6],'lion moray barracuda butter whitetip turtle tang','모래 사면 끝 바라쿠다 군무를 기다려 보세요.','도자기 조각|모래 시계|황동 난간'],
 ['reef','호주 외해 산호초',2,27,26,.06,[5,10,12,15,8,14,7],'greenturtle parrot clown tang whitetip gt boxfish','얕은 산호초 사이로 거북이 쉬어 가는 길','조개 무덤|수온 기록계|닻 고리'],
 ['galapagos','갈라파고스 해류길',3,21,18,.22,[7,12,19,26,21,13,8],'shark eagleray greenturtle barracuda gt mola','거센 물살 너머 대형 생물의 실루엣을 찾아보세요.','검은 용암동굴|표류 관측기|바다사자 바위']
];
voyages.forEach(([id,n,i,temp,vis,cur,depth,list,d,loot],k)=>{
 const sp=list.replace(/\bturtle\b/,'greenturtle').split(' ').map(x=>x==='barracuda'?[x,1,'school',45]:[x,SPC[x].big?2:6]);
 SITES.push({id,n,temp,vis,cur,d,sp,L:270,pr:depth.map((y,j)=>[j*45,y]),cert:k===4?'aow':'ow',bg:SITES[i].bg,coral:SITES[i].coral,tint:[[16,73,112],[3,130,137],[6,95,170],[12,139,167],[8,81,91]][k]});
 FINDS[id]=loot.split('|').map((x,j)=>[36+j*85,x,n+'에서 발견한 '+x]);
});
ITEMS.push({id:'gyro',n:'카메라 안정기',p:360,d:'움직이는 피사체의 사진 흔들림 감점을 절반으로 줄여요.'},
{id:'beam',n:'광각 수중 라이트',p:480,d:'야간 탐험에서 조명 범위가 45% 넓어져요.'});
const modes=['자유 탐험','교육','리얼리즘','챌린지'], skies=['맑음','흐림','야간'];
function atlas(){
 const pts=[[77,32],[75,49],[81,54],[76,19],[70,54],[89,54],[51,58],[83,25],[89,65],[38,40],[94,79],[13,60]];
 return `<div class="atlas"><svg viewBox="0 0 360 160" width="100%" aria-hidden="true"><path fill="#225168" d="M0 7L85 4 73 25 39 41 33 62 55 85 48 125 26 149 28 117 12 91 21 69 0 55ZM90 53L123 36 152 52 165 84 144 107 134 134 117 101 113 79 89 77ZM97 33L121 8 294 3 331 16 295 27 273 52 260 58 242 83 214 62 188 82 172 58 146 46 140 32ZM279 118L313 103 343 121 326 148 304 136 278 140Z"/></svg>${pts.map(([x,y],i)=>`<button title="${SITES[i].n}" data-pin="${i}" class="${S.logs.some(l=>l.site===SITES[i].id)?'visited':''}" style="left:${x}%;top:${y}%">${i+1}</button>`).join('')}</div><p class="note">탐험 지도 · 번호로 이동　 민트색 지점은 방문 완료</p>`;
}
function setupExpedition(){
 $('bGallery').onclick=gallery;
 $('bCrew').onclick=crewPanel;
 $('lens9').onclick=()=>{if(V){if(V.ocean)V.ocean.follow=null;V.lens=(V.lens+1)%3;$('lens9').textContent=['표준','광각','접사'][V.lens]}};
 $('signal9').onclick=()=>{if(V){V.signal=(V.signal||0)+1;msg('친구에게 OK 전송')}};
 addEventListener('blur',()=>{if(V){V.keys={};V.tgt=null}});
}
function gallery(){
 const pics=Object.keys(S.spc).filter(x=>SPC[x]&&getPhoto(x));
 sheet('수중 사진전',pics.length+'종 · 사진을 누르면 원본 JPEG 저장', '<div class="gallery9">'+(pics.map(x=>`<a download="blue-${x}.jpg" href="${getPhoto(x)}"><img src="${getPhoto(x)}">${SPC[x].n}</a>`).join('')||'<p>생물을 네모 안에 담고 사진을 찍어 보세요. 출수 후 종별 최고 사진이 전시됩니다.</p>')+'</div>');
}
function expeditionOptions(){
 return `<div class="options9"><select id="mode9" aria-label="플레이 방식">${modes.map((m,i)=>`<option value="${i}" ${S.mode9===i?'selected':''}>${m}</option>`).join('')}</select><select id="sky9" aria-label="바다 환경">${skies.map((m,i)=>`<option value="${i}" ${S.sky9===i?'selected':''}>${m}</option>`).join('')}</select></div><p class="note" id="hint9"></p>`;
}
function bindOptions(){
 const change=()=>{
 S.mode9=+$('mode9').value;S.sky9=+$('sky9').value;
 $('hint9').textContent=['퀴즈 없이 탐험해요.','상황 퀴즈를 풀고 출수 후 복습해요.','물살이 강해지고 움직일 때 공기 소모가 커져요.','3종을 ★3 이상으로 촬영하면 +120 DP'][S.mode9]+' · 게임 전용 시뮬레이션';
 };
 $('mode9').onchange=$('sky9').onchange=change;change();
}
function initTrip(v){
 v.mode=S.mode9||0;v.sky=S.sky9||0;v.lens=0;v.flow=v.st.cur;v.special=new Set();
 v.st={...v.st,vis:v.st.vis*[1,.72,.52][v.sky]};
 $('lens9').textContent='표준';$('partner9').textContent='';$('signal9').hidden=true;
 // A small shoal near the entry gives new photographers an immediate subject.
 const id=v.st.sp.find(([x])=>['chromis','butter','rockfish','tang','bluedamsel','filefish','sardine','barracuda'].includes(x))?.[0];
 if(id)v.schools.push({id,sp:SPC[id],cx:9,hx:9,cy:2.6,n:16,ph:0,mem:[],r:1.25,nursery:true});
}
function optic(v){return [[2.1,3.4],[2.65,5],[1.28,1.8]][v.lens||0]}
function moment9(c){
 return c.school>=12?'군무':c.f.rest?'휴식':c.f.up?'수면 이동':c.f.kind==='pass'?'희귀 조우':c.f.kind==='station'?'청소 스테이션':c.f.hunt?'추적':'';
}
function tripScore(v,r){
 r.mode9=v.mode;r.sky9=v.sky;r.special=[...v.special];r.duo=v.duo||false;
 const bonus=(v.mode===3&&v.photos.filter(p=>p.stars>=3).length>=3?120:0)+v.special.size*15+(r.duo?80:0);
 r.extra9=bonus;r.dp+=bonus;
}
function currents(v,dt){
 v.st.cur=v.flow*(1+.28*Math.sin(v.t*.033+v.x*.02))*(v.mode===2?1.5:1)*(v.sky===1?1.25:1);
 if(v.mode===2)v.bar=Math.max(0,v.bar-dt*.55*Math.hypot(v.vx,v.vy));
 for(const f of v.fish){
 if(!['gt','shark','whitetip'].includes(f.id))continue;
 const prey=v.schools.find(s=>Math.hypot(s.cx-f.x,s.cy-f.y)<11);
 f.hunt=!!prey;
 if(prey){
 f.vx=lerp(f.vx,Math.sign(prey.cx-f.x)*.58,dt*2);
 f.vy=lerp(f.vy,clamp((prey.cy-f.y)*.1,-.2,.2),dt*2);
 prey.cx=clamp(prey.cx+Math.sign(prey.cx-f.x)*dt*2,3,v.st.L-3);
 }
 }
}
function seascape(c,v){
 const t=v.t/TS,X=v.cam.x,Y=v.cam.y,W=VW/DK,H=VH/DK;
 c.save();
 if(v.sky===2){
 const r=(v.it.beam?315:218),x=(v.x+v.dir*1.2)*PXM,y=v.y*PXM;
 const g=c.createRadialGradient(x,y,14,x,y,r);
 g.addColorStop(0,'rgba(60,192,205,.09)');g.addColorStop(.46,'rgba(3,28,65,.43)');g.addColorStop(1,'rgba(0,6,29,.91)');
 c.fillStyle=g;c.fillRect(X,Y,W,H);
 c.fillStyle='#7affee';
 for(let i=1;i<85;i++){
 c.globalAlpha=.38+.36*Math.sin(t*1.7+i);
 c.beginPath();c.arc(X+((hash(i)*W-X*.35+t*4)%W+W)%W,Y+hash(i+213)*H+Math.sin(t+i)*5,hash(i)*1.6,0,TAU);c.fill();
 }
 }else{
 if(v.sky===1){c.fillStyle='rgba(39,65,81,.29)';c.fillRect(X,Y,W,H)}
 c.globalCompositeOperation='screen';
 const surf=Math.max(0,Y),sun=c.createLinearGradient(0,surf,0,surf+H*.78);
 sun.addColorStop(0,'#a1fbfa');sun.addColorStop(1,'rgba(101,212,250,0)');
 c.fillStyle=sun;
 for(let i=0;i<16;i++){
 const x=X+((hash(i)*W-X*.17+14*Math.sin(t*.45+i))%(W+180)+W+180)%(W+180)-80;
 c.globalAlpha=(.026+.048*hash(i+5))*(v.sky===1?.35:1)*Math.exp(-v.y/19);
 c.beginPath();c.moveTo(x,surf);c.lineTo(x+6+hash(i)*30,surf);c.lineTo(x+170,surf+H);c.lineTo(x+70,surf+H);c.fill();
 }
 c.strokeStyle='#a4fff0';c.lineWidth=1.3;
 for(let i=0;i<Math.min(100,W/8);i++){
 const x=X+((hash(i)*W-X%W+W)%W),y=solidAt(v.st,x/PXM)*PXM+hash(i+1)*67;
 c.globalAlpha=.12+.1*Math.sin(i+t*1.8);c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+13,y+Math.sin(i+t)*10,x+28,y-3);c.stroke();
 }
 }
 c.restore();
}
const crew={epoch:0};
function quitCrew(){
 crew.epoch++;crew.link?.close();crew.peer?.destroy();crew.bus?.close();
 Object.assign(crew,{link:null,peer:null,bus:null,remote:null,code:'',paired:false,status:'',last:0});
 if(V){$('partner9').textContent='';$('signal9').hidden=true}
}
function crewStatus(s){crew.status=s;if($('status9'))$('status9').textContent=s}
function crewPanel(){
 sheet('버디 다이빙','두 사람이 같은 포인트에 입수하세요',`<div class="crew9"><p>한 명이 방을 만들고 친구에게 8자리 코드를 알려 주세요. 각자 같은 포인트에서 생물을 한 장씩 찍고 만나면 +80 DP.</p>
 <button class="btn full g" id="host9">방 만들기</button><input id="code9" maxlength="8" placeholder="친구 코드" autocomplete="off"><button id="join9" class="btn full">참가하기</button>
 <p id="status9" role="status"></p><button class="btn full" id="leave9">연결 종료</button>
 <p class="note">온라인 연결은 PeerJS 공개 중계 서비스로 상대를 찾고 WebRTC로 게임 위치와 촬영 여부, OK 신호를 교환합니다. 상대에게 네트워크 주소가 노출될 수 있어요. 신뢰하는 친구와만 사용하세요. 같은 브라우저의 두 탭에서는 로컬 연결도 가능합니다. 생물과 AI 버디는 각자 시뮬레이션됩니다.</p></div>`);
 $('code9').value=crew.code||'';crewStatus(crew.status||'연결 대기');
 $('host9').onclick=()=>connectCrew(true);
 $('join9').onclick=()=>connectCrew(false);
 $('leave9').onclick=()=>{quitCrew();crewStatus('연결 종료')};
}
function receive9(p){
 if(!p||p.room!==crew.code||p.from===crew.me||typeof p.from!=='string'||p.from.length>32||crew.other&&p.from!==crew.other)return;
 if(p.z!=null&&(!Number.isFinite(p.z)||Math.abs(p.z)>9))return;
 if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||Math.abs(p.x)>500||Math.abs(p.y)>100)return;
 crew.other=p.from;crew.last=Date.now();crew.remote=p;
 const site=SITES.find(s=>s.id===p.site);
 if(!crew.paired||crew.where!==p.site){crew.paired=true;crew.where=p.site;crewStatus('연결됨 · '+crew.code+' · '+(site?site.n:'친구 입수 대기'))}
 if(V&&p.site===V.st.id){
 if(p.signal&&p.signal!==crew.sig)msg('친구가 OK 신호를 보냈어요');
 crew.sig=p.signal;
 if(!V.duo&&p.photo&&V.photos.length&&Math.hypot(V.x-p.x,V.y-p.y,(V.ocean?.z||0)-(p.z||0))<9){V.duo=true;msg('버디 촬영 미션 완료 +80 DP')}
 }
}
let peerScript;
function connectCrew(host){
 const code=host?Array.from(crypto.getRandomValues(new Uint8Array(4)),b=>b.toString(16).padStart(2,'0')).join('').toUpperCase():$('code9').value.toUpperCase().trim();
 if(!/^[A-F0-9]{8}$/.test(code))return crewStatus('8자리 코드를 확인하세요');
 quitCrew();const token=crew.epoch,active=()=>token===crew.epoch;
 Object.assign(crew,{code,other:null,sig:0,me:crypto.getRandomValues(new Uint32Array(2)).join('-')});
 $('code9').value=code;crewStatus(code+' · 연결 준비 중');
 if(window.BroadcastChannel){crew.bus=new BroadcastChannel('blue9-'+code);crew.bus.onmessage=e=>{if(active())receive9(e.data)}}
 const fail=()=>{if(active()&&!crew.paired)crewStatus(code+' · 온라인 연결 실패, 같은 브라우저 탭만 가능')};
 if(!peerScript)peerScript=new Promise((yes,no)=>{
 const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';s.onload=yes;s.onerror=no;document.head.append(s);
 });
 peerScript.then(()=>{
 if(!active())return;
 const id='bluelog9-'+code;
 const peer=crew.peer=host?new Peer(id):new Peer();
 const bind=link=>{
 if(!active()||crew.link){link.close();return}
 crew.link=link;link.on('data',p=>{if(active())receive9(p)});
 link.on('close',()=>{if(active())crew.link=null});link.on('error',fail);
 };
 peer.on('error',fail);peer.on('connection',bind);
 peer.on('open',()=>{if(!active()||crew.paired)return;crewStatus(code+' · 친구 대기 중');if(!host)bind(peer.connect(id,{reliable:true}))});
 }).catch(()=>{peerScript=null;fail()});
}
setInterval(()=>{
 if(!crew.code)return;
 const v=V&&!V.done?V:null;
 const p={room:crew.code,from:crew.me,site:v?.st.id||'',z:v?.ocean?.z||0,x:v?.x||0,y:v?.y||0,dir:v?.dir||1,signal:v?.signal||0,photo:!!v?.photos.length};
 if(crew.link?.open)crew.link.send(p);else crew.bus?.postMessage(p);
 if(crew.paired&&Date.now()-crew.last>5000){crew.paired=false;crew.remote=null;crew.other=null;crewStatus(crew.code+' · 친구 연결 끊김')}
 if(v){
 const r=crew.remote,match=r&&r.site===p.site;
 $('signal9').hidden=!match;
 $('partner9').textContent=match?'친구 '+(r.x>v.x?'→ ':'← ')+Math.hypot(r.x-v.x,r.y-v.y,(r.z||0)-(v.ocean?.z||0)).toFixed(1)+'m '+(v.duo?'✓':(Number(p.photo)+Number(!!r.photo))+'/2'):crew.paired?'같은 포인트 입수 대기':'친구 연결 대기';
 }
},150);
function drawFriend(c,v){
 const p=crew.remote;if(!p||p.site!==v.st.id)return;
 const x=p.x*PXM,y=p.y*PXM;
 c.save();c.globalAlpha=.88;
 drawDiverImg(c,IMG.bg_diver,x,y,{...v.an,face:p.dir===-1?-1:1});
 c.fillStyle='#7affdc';c.font='bold 13px sans-serif';c.textAlign='center';c.fillText('◆ 친구',x,y-28);c.restore();
}
