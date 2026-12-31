'use strict';
// ───────── 블루 로그북: 데이터 ─────────
// 크기 m는 실제 몸길이(가오리는 너비). kind: reef 바위 가까이, school 떼, bottom 바닥에 붙음, pelagic 넓은 물에서 순항, turtle 거북
const SPC = {
  chromis: { n: '자리돔', m: .12, kind: 'school', shy: 1.2, r: 0, d: '제주 바다를 까맣게 덮는 작은 물고기. 여름이면 큰 떼를 지어요.' },
  bluedamsel: { n: '파랑돔', m: .07, kind: 'reef', shy: 1.2, r: 0, d: '눈부신 파란 몸. 따뜻한 해류를 따라 제주까지 올라와요.' },
  sheepshead: { n: '혹돔', m: .8, kind: 'reef', shy: 2.5, r: 2, d: '이마에 큰 혹이 있는 놀래기 무리. 제주와 남해의 상징 같은 물고기예요.' },
  filefish: { n: '쥐치', m: .25, kind: 'reef', shy: 1.5, r: 0, d: '납작한 몸으로 산호 사이를 천천히 맴돌아요.' },
  boxfish: { n: '거북복', m: .2, kind: 'reef', shy: 1, r: 1, d: '상자처럼 딱딱한 몸. 노란 어린 거북복은 다이버들의 인기 모델이에요.' },
  nudi: { n: '갯민숭달팽이', m: .05, kind: 'bottom', shy: 0, r: 1, macro: 1, d: '화려한 바다 달팽이. 바위 위를 아주 천천히 기어가요. 가까이 다가가 찍어요.' },
  frogfish: { n: '씬벵이', m: .2, kind: 'bottom', shy: 0, r: 3, macro: 1, camo: 1, d: '바위인 척 숨어 있는 물고기. 아주 가까이 가야 보여요.' },
  scorpion: { n: '쏨뱅이', m: .3, kind: 'bottom', shy: .3, r: 1, camo: .5, d: '바위색으로 위장해요. 가시에 독이 있으니 만지면 안 돼요.' },
  greenling: { n: '쥐노래미', m: .4, kind: 'reef', shy: 1.2, r: 0, d: '동해 바위 지대에 흔한 물고기예요.' },
  manta: { n: '만타가오리', m: 4, kind: 'pelagic', shy: 3, r: 3, big: 1, d: '날개 너비 4m가 넘는 가오리. 청소 스테이션 위를 천천히 맴돌아요.' },
  whaleshark: { n: '고래상어', m: 7, kind: 'pelagic', shy: 2, r: 4, big: 1, d: '세상에서 가장 큰 물고기. 플랑크톤만 먹는 순한 상어예요.' },
  eagleray: { n: '점박이매가오리', m: 2, kind: 'pelagic', shy: 4, r: 2, big: 1, d: '흰 점무늬 날개로 바닥 가까이 날 듯 헤엄쳐요.' },
  napoleon: { n: '나폴레옹피시', m: 1.5, kind: 'pelagic', shy: 2.5, r: 2, d: '큰 혹이 있는 거대한 놀래기. 호기심이 많아 다이버에게 다가오기도 해요.' },
  cuttle: { n: '갑오징어', m: .4, kind: 'reef', shy: 1.5, r: 1, d: '몸 색을 순식간에 바꿔요.' },
  greenturtle: { n: '푸른바다거북', m: 1, kind: 'turtle', shy: 1.5, r: 2, d: '바닥에서 쉬다가 숨 쉬러 천천히 올라가요. 쫓아가면 안 돼요.' },
  whitetip: { n: '흰배드렁이상어', m: 1.6, kind: 'pelagic', shy: 3, r: 2, d: '지느러미 끝이 흰 상어. 낮에는 바닥에서 쉬곤 해요.' },
  sardine: { n: '정어리', m: .15, kind: 'school', shy: 2, r: 0, d: '수만 마리가 한 몸처럼 움직이는 정어리 떼.' },
  gt: { n: '자이언트 트레발리', m: .9, kind: 'pelagic', shy: 2, r: 1, d: '사냥하러 빠르게 지나가는 은빛 전갱이.' },
  shark: { n: '회색암초상어', m: 1.8, kind: 'pelagic', shy: 4, r: 2, d: '해류가 센 벽 앞에서 떼를 지어 순찰해요.' },
  barracuda: { n: '꼬치고기', m: 1.2, kind: 'pelagic', shy: 3, r: 1, d: '은빛 몸을 길게 뻗고 소용돌이 떼를 지어요.' },
  clown: { n: '흰동가리', m: .1, kind: 'reef', shy: .4, r: 0, home: 1, d: '말미잘에서 떠나지 않아요. 너무 가까이 가면 겁을 줘요.' },
  tang: { n: '블루탱', m: .25, kind: 'reef', shy: 1.2, r: 0, d: '파란 몸에 노란 꼬리. 산호초를 무리 지어 다녀요.' },
  butter: { n: '나비고기', m: .15, kind: 'reef', shy: 1.2, r: 0, d: '둘씩 짝지어 산호초를 돌아다녀요.' },
  seahorse: { n: '해마', m: .1, kind: 'bottom', shy: 0, r: 2, macro: 1, d: '해초를 꼬리로 붙잡고 있어요. 찾기 어려워요.' },
  puffer: { n: '가시복', m: .4, kind: 'reef', shy: 1, r: 1, d: '겁나면 몸을 부풀려요. 쫓으면 안 돼요.' },
  mandarin: { n: '만다린피시', m: .06, kind: 'bottom', shy: .5, r: 3, macro: 1, d: '산호 조각 사이에 숨은 화려한 작은 물고기.' },
  parrot: { n: '비늘돔', m: .6, kind: 'reef', shy: 2, r: 1, d: '산호를 갉아 먹고 하얀 모래를 만들어요.' },
  rockfish: { n: '볼락', m: .25, kind: 'reef', shy: 1, r: 0, d: '바위틈에 무리 지어 떠 있어요.' },
  jelly: { n: '보름달물해파리', m: .3, kind: 'drift', shy: 0, r: 0, d: '물결 따라 떠다녀요. 쏘이지 않게 거리를 둬요.' },
  octo: { n: '문어', m: .5, kind: 'bottom', shy: .8, r: 2, camo: .4, d: '바위 색으로 몸을 바꿔 숨어요.' },
  mola: { n: '개복치', m: 2, kind: 'pelagic', shy: 1.5, r: 4, big: 1, d: '찬 물을 따라 가끔 나타나는 거대한 물고기. 만나면 행운이에요.' },
  shrimp: { n: '청소새우', m: .05, kind: 'bottom', shy: 0, r: 1, macro: 1, d: '큰 물고기의 입 속까지 청소해 줘요.' },
  moray: { n: '곰치', m: 1.2, kind: 'bottom', shy: .5, r: 1, d: '바위 구멍에서 입을 벌렸다 닫았다 숨 쉬어요.' },
  lion: { n: '쏠배감펭', m: .35, kind: 'reef', shy: .6, r: 1, d: '부채 같은 지느러미. 독가시가 있어요.' }
};
const RARE = ['흔함', '보통', '귀함', '아주 귀함', '전설'];
const RARC = ['#cfe7f5', '#8fe6b0', '#7fc8ff', '#d39bff', '#ffd36b'];

// 다이빙 포인트. pr: [거리 m, 바닥 수심 m] 꼭짓점
const SITES = [
  {
    id: 'munseom', n: '제주 서귀포 문섬', bg: 'jeju', tint: [20, 90, 110], cert: 'ow', temp: 19, vis: 12, cur: .05, L: 300,
    pr: [[0, 6], [30, 8], [60, 12], [90, 18], [110, 25], [140, 28], [170, 22], [200, 15], [230, 10], [260, 8], [300, 6]],
    d: '연산호와 부채산호가 벽을 덮은 제주의 대표 포인트. 자리돔 떼와 혹돔을 만나요.',
    sp: [['chromis', 3, 'school', 70], ['bluedamsel', 10], ['sheepshead', 2], ['filefish', 6], ['boxfish', 3], ['nudi', 6], ['scorpion', 4], ['lion', 2], ['moray', 2], ['octo', 2], ['rockfish', 8], ['cuttle', 2], ['jelly', 4], ['frogfish', 1]], coral: 'soft'
  },
  {
    id: 'anilao', n: '필리핀 아닐라오', bg: 'zone0', tint: [10, 100, 130], cert: 'ow', temp: 28, vis: 15, cur: .03, L: 260,
    pr: [[0, 5], [40, 8], [80, 12], [120, 16], [160, 20], [200, 24], [230, 18], [260, 12]],
    d: '세계적인 마크로 포인트. 갯민숭달팽이, 씬벵이, 해마를 찾아 천천히 바닥을 훑어요.',
    sp: [['nudi', 12], ['frogfish', 2], ['mandarin', 2], ['seahorse', 2], ['shrimp', 4], ['clown', 5], ['boxfish', 2], ['scorpion', 3], ['cuttle', 2], ['lion', 2], ['puffer', 2], ['octo', 1], ['bluedamsel', 12], ['butter', 6], ['moray', 1]], coral: 'hard'
  },
  {
    id: 'moalboal', n: '세부 모알보알', bg: 'zone0', tint: [0, 110, 160], cert: 'ow', temp: 28, vis: 25, cur: .08, L: 320,
    pr: [[0, 4], [50, 6], [80, 9], [92, 22], [100, 32], [220, 34], [250, 12], [280, 7], [320, 5]],
    d: '수십만 마리 정어리 떼가 벽 앞에서 소용돌이쳐요. 바다거북도 자주 만나요.',
    sp: [['sardine', 1, 'school', 220], ['greenturtle', 3], ['tang', 8], ['butter', 6], ['parrot', 3], ['clown', 3], ['gt', 2], ['whitetip', 1], ['jelly', 2], ['boxfish', 1], ['napoleon', 1]], coral: 'hard'
  },
  {
    id: 'goseong', n: '강원 고성', bg: 'zone1', tint: [20, 80, 70], cert: 'ow', temp: 12, vis: 8, cur: .05, L: 260,
    pr: [[0, 8], [60, 12], [120, 18], [180, 22], [220, 16], [260, 12]],
    d: '맑고 찬 동해. 바위와 대황 숲 사이로 쥐노래미와 볼락이 살아요. 드라이슈트가 편해요.',
    sp: [['greenling', 8], ['rockfish', 2, 'school', 30], ['jelly', 8], ['octo', 2], ['filefish', 4], ['sheepshead', 1], ['nudi', 5], ['scorpion', 3], ['mola', .15]], coral: 'kelp'
  },
  {
    id: 'coron', n: '필리핀 코론 난파선', bg: 'zone2', tint: [10, 80, 90], cert: 'aow', temp: 29, vis: 15, cur: .04, L: 280,
    pr: [[0, 26], [60, 28], [140, 30], [220, 29], [280, 27]], wreck: { x0: 80, x1: 210, top: 18, bot: 30 },
    d: '2차 세계대전 때 가라앉은 일본 보급선. 선체를 따라 내려가며 산호로 뒤덮인 갑판을 둘러봐요.',
    sp: [['gt', 3], ['barracuda', 1, 'school', 18], ['lion', 4], ['scorpion', 4], ['moray', 2], ['shrimp', 3], ['sardine', 1, 'school', 60], ['cuttle', 1], ['frogfish', 1], ['puffer', 2], ['nudi', 4]], coral: 'hard'
  },
  {
    id: 'bluecorner', n: '팔라우 블루코너', bg: 'zone3', tint: [0, 70, 140], cert: 'aow', temp: 29, vis: 30, cur: .35, L: 360,
    pr: [[0, 12], [180, 15], [222, 17], [232, 24], [236, 60], [360, 65]], hook: [212, 228],
    d: '센 해류가 부딪치는 벽 끝. 리프 훅을 걸고 버티면 상어 떼가 눈앞을 지나가요.',
    sp: [['shark', 6, 'wall'], ['whitetip', 3, 'wall'], ['napoleon', 2], ['gt', 4], ['barracuda', 1, 'school', 24], ['eagleray', 2, 'wall'], ['greenturtle', 2], ['manta', .3, 'wall'], ['butter', 6], ['tang', 6]], coral: 'hard'
  },
  {
    id: 'maldives', n: '몰디브 남아리 환초', bg: 'zone0', tint: [0, 120, 170], cert: 'ow', temp: 29, vis: 30, cur: .1, L: 300,
    pr: [[0, 10], [80, 12], [140, 14], [160, 11], [180, 14], [240, 13], [300, 10]], station: 160,
    d: '만타가오리 청소 스테이션이 있는 환초. 운이 좋으면 고래상어가 지나가요.',
    sp: [['manta', 3, 'station'], ['whaleshark', .45, 'pass'], ['eagleray', 2], ['whitetip', 2], ['napoleon', 1], ['greenturtle', 2], ['tang', 8], ['butter', 6], ['parrot', 3], ['clown', 2]], coral: 'hard'
  }
];

// 자격 과정
const CERTS = {
  ow: { n: '오픈워터', lim: 18, d: '수심 18m까지' },
  aow: { n: '어드밴스드 오픈워터', lim: 30, d: '수심 30m까지, 난파선·해류 포인트' },
  deep: { n: '딥 스페셜티', lim: 40, d: '수심 40m까지' },
  nitrox: { n: '나이트록스', d: '산소 32% 공기 (EAN32)로 무감압 시간이 길어져요' },
  dry: { n: '드라이슈트', d: '찬 바다에서 드라이슈트를 입을 수 있어요' }
};
const COURSES = [
  { id: 'aow', n: '어드밴스드 오픈워터 과정', need: s => s.logs.length >= 4, needT: '로그 4회 이상', goal: '이번 다이빙에서 25m 이상 내려갔다가 위반 없이 안전하게 마치기', lim: 30, ok: r => r.maxD >= 25 && !r.viol },
  { id: 'nitrox', n: '나이트록스 과정', need: s => s.logs.length >= 2, needT: '로그 2회 이상', quiz: 1 },
  { id: 'dry', n: '드라이슈트 과정', need: s => s.logs.length >= 5, needT: '로그 5회 이상', goal: '강원 고성에서 드라이슈트를 입고 바닥에 닿지 않고 안전하게 마치기', site: 'goseong', suit: 'dry', ok: r => !r.viol && r.touch === 0 },
  { id: 'deep', n: '딥 스페셜티 과정', need: s => s.cert.aow && s.logs.length >= 10, needT: '어드밴스드 + 로그 10회 이상', goal: '35m 이상 내려갔다가 위반 없이 마치기 (팔라우 블루코너 벽 아래)', lim: 40, ok: r => r.maxD >= 35 && !r.viol }
];
const QUIZ = [
  { q: 'EAN32(산소 32%)의 최대 운용 수심(산소 분압 1.4)은 약 몇 m일까요?', a: ['약 34m', '약 40m', '약 56m'], k: 0 },
  { q: '나이트록스를 쓰면 공기보다 무엇이 좋아질까요?', a: ['공기통이 더 오래 가요', '무감압 한계 시간이 길어져요', '더 깊이 내려갈 수 있어요'], k: 1 },
  { q: '입수 전에 꼭 해야 하는 일은?', a: ['분석기로 산소 비율을 직접 확인하기', '공기통을 흔들어 보기', '아무것도 안 해도 돼요'], k: 0 }
];

// 장비
const SUITS = { w3: { n: '웻슈트 3mm', b: 2, warm: 22 }, w5: { n: '웻슈트 5mm', b: 4, warm: 18 }, w7: { n: '웻슈트 7mm', b: 6, warm: 14 }, dry: { n: '드라이슈트', b: 8, warm: 4, need: 'dry' } };
const TANKS = { al12: { n: '알루미늄 12L', L: 12, lift: 2.9 }, st15: { n: '강철 15L', L: 15, lift: 1.4, need: s => !!(s.items && s.items.tank15), needT: '가게에서 구입' } };

// 포인트마다 숨은 물건 3개 [거리 m, 이름, 설명]
const FINDS = {
  munseom: [[48, '해녀의 테왁', '해녀가 잃어버린 주황색 테왁. 제주 바다의 오랜 이야기가 담겨 있어요.'], [132, '오래된 닻', '산호가 자란 쇠닻. 수십 년 전 배의 것이에요.'], [215, '잃어버린 다이브 마스크', '누군가 떨어뜨린 마스크. 로그북에 주인 이름이 적혀 있네요.']],
  anilao: [[35, '수중 카메라 하우징', '물속에서 몇 달을 보낸 카메라. 메모리 카드에 갯민숭달팽이 사진이 가득해요.'], [118, '자이언트 클램 껍데기', '사람 머리보다 큰 대왕조개 껍데기.'], [205, '작은 성모상', '다이버들이 바다를 지켜 달라며 둔 수중 성모상.']],
  moalboal: [[60, '스노클', '물살에 떠내려온 노란 스노클.'], [160, '벽 틈의 동굴 입구', '벽 아래 숨겨진 작은 동굴. 안쪽에서 불빛 같은 플랑크톤이 반짝여요.'], [265, '코코넛 게 껍질', '해변에서 굴러 들어온 커다란 게 껍질.']],
  goseong: [[40, '전복 껍데기', '무지갯빛이 도는 큰 전복 껍데기.'], [125, '옛 어선의 부표', '이름이 지워진 오래된 유리 부표.'], [210, '대황 숲의 비밀 바위', '대황 숲 한가운데 사람 얼굴을 닮은 바위.']],
  coron: [[95, '놋쇠 현창', '배 옆구리의 둥근 창. 아직 유리가 남아 있어요.'], [150, '선박의 종', '녹슨 종에 배 이름이 희미하게 남아 있어요.'], [200, '사케 병', '선원들이 쓰던 도자기 술병.']],
  bluecorner: [[60, '리프 훅', '누군가 두고 간 리프 훅. 줄이 아직 튼튼해요.'], [150, '거대 부채산호', '3m가 넘는 부채산호. 수백 년을 자랐어요.'], [226, '벽 끝의 표지판', '블루코너 끝을 알려주는 작은 수중 표지.']],
  maldives: [[50, '조개 목걸이', '여행자가 잃어버린 조개 목걸이.'], [160, '청소 스테이션 바위', '만타들이 청소받으러 오는 둥근 바위. 청소놀래기가 바글바글해요.'], [255, '별 모양 산호 조각', '별처럼 생긴 산호 조각.']]
};
// 장비 가게 (다이브 포인트로 사요)
const ITEMS = [
  { id: 'strobe', n: '수중 스트로브', d: '사진이 밝고 선명해져요. 깊은 곳에서도 별을 잃지 않아요.', p: 250 },
  { id: 'lamp', n: '다이브 랜턴', d: '위장한 생물과 숨은 물건이 더 멀리서 보여요.', p: 200 },
  { id: 'fins', n: '제트 오리발', d: '헤엄이 15% 빨라지고 공기를 덜 써요.', p: 300 },
  { id: 'macro', n: '매크로 렌즈', d: '작은 생물을 조금 멀리서도 또렷하게 찍어요. 마크로 사진 별 +1.', p: 350 },
  { id: 'tank15', n: '강철 15L 공기통', d: '공기가 25% 더 많아요.', p: 400 },
  { id: 'guide', n: '현지 가이드', d: '아직 못 본 생물이 있는 방향을 화살표로 알려줘요.', p: 500 },
  { id: 'dpv', n: '수중 스쿠터', d: '스쿠터 버튼을 누르는 동안 빠르게 나아가요. 공기도 덜 써요.', p: 900 }
];
const LEVELS = [[0, '초보 다이버'], [120, '바다 산책자'], [300, '버블 메이커'], [600, '부력의 달인'], [1000, '산호 친구'], [1600, '해류 타는 다이버'], [2400, '블루 헌터'], [3500, '심해의 눈'], [5000, '바다의 전설']];
const BADGES = [
  { id: 'know', n: '오픈워터 박사', d: '오픈워터 지식 문제를 모두 맞혔어요', ok: s => Object.keys(s.qz || {}).length >= KNOW.length },
  { id: 'first', n: '첫 입수', d: '첫 다이빙을 마쳤어요', ok: (s, r) => s.logs.length >= 1 },
  { id: 'clean', n: '깃털 부력', d: '바닥에 한 번도 닿지 않고 다이빙', ok: (s, r) => r && r.touch === 0 && r.min >= 20 },
  { id: 'safe5', n: '안전 제일', d: '위반 없는 다이빙 5회', ok: s => s.logs.filter(l => l.viol0).length >= 5 },
  { id: 'manta', n: '만타와 춤을', d: '만타가오리를 만났어요', ok: s => !!s.spc.manta },
  { id: 'whale', n: '거인의 그림자', d: '고래상어를 만났어요', ok: s => !!s.spc.whaleshark },
  { id: 'mola', n: '동해의 행운', d: '개복치를 만났어요', ok: s => !!s.spc.mola },
  { id: 'frog', n: '숨은그림찾기', d: '씬벵이를 찾았어요', ok: s => !!s.spc.frogfish },
  { id: 'star5', n: '작품 사진', d: '별 다섯 개 사진', ok: s => Object.values(s.spc).some(e => e.st >= 5) },
  { id: 'half', n: '도감 절반', d: '생물 절반을 만났어요', ok: s => Object.keys(s.spc).length >= Math.ceil(Object.keys(SPC).length / 2) },
  { id: 'all', n: '세계 일주', d: '모든 포인트에서 다이빙', ok: s => SITES.every(t => s.logs.some(l => l.site === t.id)) },
  { id: 'hunter', n: '보물 사냥꾼', d: '숨은 물건 10개', ok: s => Object.values(s.finds || {}).reduce((a, b) => a + b.length, 0) >= 10 },
  { id: 'hour', n: '바닷속 하루', d: '누적 잠수 300분', ok: s => s.totalMin >= 300 },
  { id: 'mis', n: '미션 마스터', d: '미션 20개 달성', ok: s => (s.misDone || 0) >= 20 }
];

// 기록만 채우면 자동으로 받는 라이선스
Object.assign(CERTS, {
  rescue: { n: '레스큐 다이버', d: '버디를 챙기는 다이버. 로그 10회, 버디 OK 신호 15회, 위반 없는 다이빙 5회' },
  photo: { n: '수중 사진가', d: '★4 이상 사진 10종' },
  wreck: { n: '렉 다이버', d: '코론 난파선에서 위반 없이 3회' },
  master: { n: '마스터 스쿠버 다이버', d: '로그 25회, 라이선스 5개 이상, 생물 20종, 최대 수심 30m 이상' }
});
const AUTO_LIC = [
  { id: 'rescue', ok: s => s.logs.length >= 10 && s.logs.reduce((a, l) => a + (l.budOk || 0), 0) >= 15 && s.logs.filter(l => l.viol0).length >= 5 },
  { id: 'photo', ok: s => Object.values(s.spc).filter(e => e.st >= 4).length >= 10 },
  { id: 'wreck', ok: s => s.logs.filter(l => l.site === 'coron' && l.viol0).length >= 3 },
  { id: 'master', ok: s => s.logs.length >= 25 && Object.keys(s.cert).length >= 6 && Object.keys(s.spc).length >= 20 && (s.maxD || 0) >= 30 }
];
const LIC_ORDER = ['ow', 'aow', 'nitrox', 'dry', 'rescue', 'deep', 'photo', 'wreck', 'master'];
function records(s) {
  const L = s.logs, safe = L.filter(l => l.viol0);
  return {
    xp: s.xp || 0, dives: L.length, min: s.totalMin || 0,
    deep: safe.reduce((a, l) => Math.max(a, l.maxD), 0), long: L.reduce((a, l) => Math.max(a, l.min), 0),
    spc: Object.keys(s.spc).length, photo: Object.values(s.spc).reduce((a, e) => a + (e.st || 0), 0),
    best: L.reduce((a, l) => Math.max(a, l.score || 0), 0), lic: Object.keys(s.cert).length,
    top: s.cert.master ? 'master' : s.cert.deep ? 'deep' : s.cert.rescue ? 'rescue' : s.cert.aow ? 'aow' : 'ow'
  };
}
const RANK_CAT = [['xp', '종합 XP', ''], ['deep', '최대 수심(무위반)', 'm'], ['long', '최장 다이빙', '분'], ['spc', '만난 생물', '종'], ['photo', '사진 별점', '★'], ['dives', '다이빙 수', '회'], ['best', '최고 점수', '점']];
// 클럽 점수: 테니스 게임처럼 1000점에서 시작해 다이빙마다 오르내림
const CS0 = 1000;
function clubDelta(r, st) {
  if (r.cesa) return -25;
  let d = { S: 30, A: 20, B: 10, C: 0, D: -10 }[r.grade] - 10 * (r.violN || 0);
  if (d > 0) d += st.cert === 'deep' ? 8 : st.cert === 'aow' ? 4 : 0;
  return Math.max(-40, d);
}
