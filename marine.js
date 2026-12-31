'use strict';
loadImg('marineAtlas','img/sp/blue-skin.webp');
const Marine=(()=>{
 const ids=['greenturtle','whaleshark','manta','shark','eagleray','whitetip'];
 const {cos,sin,PI,abs,sqrt}=Math;
 function mesh(g,id){
  const turtle=id==='greenturtle',ray=id==='manta'||id==='eagleray',whale=id==='whaleshark';
  const texture=g.createTexture();g.bindTexture(g.TEXTURE_2D,texture);
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,IMG.marineAtlas);
  g.generateMipmap(g.TEXTURE_2D);
  const lod=[1,.5].map(detail=>{
   const data=[],idx=[];
   // Loft successive elliptical sections. Local axes are nose, belly, starboard.
   function loft(rows,material,plane=0,sides=24){
    const N=Math.max(6,Math.round(sides*detail)),base=data.length/8;
    const point=(i,a)=>{
     const [x,y,z,r,h]=rows[clamp(i,0,rows.length-1)];
     return plane===0?[x,y+h*cos(a),z+r*sin(a)]:plane===1?[x+r*sin(a),y+h*cos(a),z]:[x+r*sin(a),y,z+h*cos(a)];
    };
    for(let i=0;i<rows.length;i++)for(let j=0;j<=N;j++){
     const a=2*PI*j/N,p=point(i,a),l=point(i-1,a),r=point(i+1,a),q=point(i,a+.02),b=point(i,a-.02);
     const A=r.map((x,k)=>x-l[k]),B=q.map((x,k)=>x-b[k]);
     let n=[B[1]*A[2]-B[2]*A[1],B[2]*A[0]-B[0]*A[2],B[0]*A[1]-B[1]*A[0]];
     const length=Math.hypot(...n)||1;
     const sg=n.reduce((s,x,k)=>s+x*(p[k]-rows[i][k]),0)<0?-1:1;
     n=n.map(x=>x*sg/length);
     if(id==='eagleray'&&material===4)material=11;
     if(id==='whitetip'&&material===10)material=12;
     let u=i/(rows.length-1),v=j/N;
     if(material===1){u=(p[0]+.42)/.69;v=.5+p[2]/.57}
     if(material===4||material===11){u=.55+p[0]*1.7;v=.5+p[2]}
     if(material===2){u=clamp(p[0]+.5,.01,.99);v=clamp(.5+p[1]*2.4+p[2]*.42,.01,.99)}
     data.push(...p,material+clamp(u,.005,.995),clamp(v,.005,.995),...n);
     if(i&&j){const k=base+i*(N+1)+j;idx.push(k,k-1,k-N-1,k-1,k-N-2,k-N-1)}
    }
   }
   function oval(x,y,z,rx,ry,rz,m){
    const rows=[];for(let j=0;j<=12;j++){const a=.002+(PI-.004)*j/12;rows.push([x-rx*cos(a),y,z,rz*sin(a),ry*sin(a)])}
    loft(rows,m,0,rx>.1?32:14);
   }
   function eyes(x,y,z,r){
    for(const s of [-1,1]){
     oval(x,y,s*z,r,r*.93,r*.77,7);oval(x+r*.16,y,s*(z+r*.5),r*.72,r*.72,r*.51,6);
     oval(x+r*.36,y-r*.27,s*(z+r*.96),r*.15,r*.15,r*.08,8)
    }
   }
   const pair=(rows,m,plane=1)=>{for(const s of [-1,1])loft(rows.map(([x,y,z,r,h])=>[x,y,z*s,r,h]),m,plane,14)};
   if(turtle){
    loft([[-.42,0,0,.004,.003],[-.39,-.01,0,.105,.035],[-.32,-.032,0,.188,.069],[-.21,-.05,0,.24,.103],[-.08,-.066,0,.266,.134],[.04,-.063,0,.253,.13],[.16,-.044,0,.202,.1],[.23,-.015,0,.123,.057],[.25,0,0,.01,.01]],1,0,42);
    oval(-.075,.026,0,.315,.053,.234,5);
    oval(.248,-.012,0,.146,.069,.086,3);
    loft([[.29,-.015,0,.05,.047],[.342,-.041,0,.087,.082],[.4,-.047,0,.092,.087],[.463,-.043,0,.07,.064],[.501,-.028,0,.047,.041],[.512,-.021,0,.006,.008]],3);
    oval(.467,-.006,0,.049,.025,.06,5);eyes(.427,-.069,.077,.022);
    pair([[.145,.02,.105,.054,.04],[.184,.038,.198,.081,.043],[.17,.063,.276,.082,.032],[.102,.089,.38,.072,.025],[.015,.117,.478,.049,.014],[-.075,.134,.54,.005,.002]],9);
    pair([[-.27,.017,.104,.064,.024],[-.321,.026,.164,.095,.026],[-.382,.05,.217,.075,.018],[-.417,.054,.244,.004,.002]],3);
   }else if(ray){
    oval(.022,0,0,.20,.055,.115,4);
    pair([[.008,0,.02,.19,.052],[.018,0,.12,.174,.043],[.058,-.012,.22,.124,.03],[.073,-.033,.32,.093,.021],[.058,-.056,.426,.058,.013],[.012,-.065,.51,.002,.001]],4);
    if(id==="manta")pair([[.169,.003,.09,.038,.032],[.22,.015,.086,.022,.021],[.267,.027,.063,.017,.016],[.272,.021,.049,.006,.005]],4,0);
    loft([[id==="eagleray"?-.94:-.64,.04,0,.001,.001],[-.4,.007,0,.006,.006],[-.12,0,0,.02,.019]],4);
    if(id==="eagleray")oval(.187,0,0,.082,.038,.069,11);else oval(.213,.012,0,.014,.018,.065,6);eyes(.164,-.009,.091,.011);
   }else{
    const m=whale?2:10;
    loft([[-.324,0,0,.009,.012],[-.27,0,0,.016,.024],[-.17,0,0,.035,.041],[-.03,0,0,.057,.067],[.12,0,0,.076,.087],[.26,0,0,.087,.089],[.37,0,0,whale?.103:.069,.067],[.449,.006,0,whale?.097:.047,.045],[.486,.011,0,whale?.078:.018,.022],[.494,.013,0,.002,.002]],m,0,32);
    loft([[-.477,-.19,0,.002,.001],[-.409,-.119,0,.024,.006],[-.352,-.052,0,.043,.011],[-.33,0,0,.039,.014],[-.371,.057,0,.037,.009],[-.424,.105,0,.003,.001]],m,2,14);
    loft([[.01,-.05,0,.082,.021],[.012,-.091,0,.046,.012],[-.039,-.159,0,.02,.006],[-.068,-.175,0,.002,.001]],m,2,14);
    pair([[.236,.028,.04,.071,.019],[.179,.047,.121,.065,.014],[.102,.068,.192,.035,.008],[.041,.072,.233,.002,.001]],m);
    pair([[-.082,.03,.018,.038,.008],[-.134,.05,.081,.002,.001]],m);
    eyes(.406,-.012,whale?.098:.057,.009);
    if(whale)oval(.486,.014,0,.009,.011,.079,6);
    else oval(.418,.038,0,.041,.004,.052,6);
    for(const s of [-1,1])for(let i=0;i<5;i++)oval(.246+i*.016,.006,s*(whale?.085+i*.0023:.087-i*.0025),.0028,.039,.003,6);
   }
   const vb=g.createBuffer(),ib=g.createBuffer();
   g.bindBuffer(g.ARRAY_BUFFER,vb);g.bufferData(g.ARRAY_BUFFER,new Float32Array(data),g.STATIC_DRAW);
   g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ib);g.bufferData(g.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),g.STATIC_DRAW);
   return {vb,ib,count:idx.length};
  });
  return {texture,lod,mode:turtle?6:ray?7:8};
 }
 function gallery(){
  modal('<h2>3D 생물 관찰실</h2><canvas id="marineCanvas" width="850" height="640"></canvas><p class="note">좌우로 밀어 회전 · 위아래로 밀어 관찰 각도 변경</p><select id="species11" aria-label="관찰 생물">'+ids.map(id=>'<option value="'+id+'">'+SPC[id].n+'</option>').join('')+'</select><button id="close11" class="btn full g" style="margin-top:14px">도감으로</button>');
  const canvas=$('marineCanvas'),g=canvas.getContext('webgl',{antialias:true,alpha:false});
  $('close11').onclick=closeModal;
  if(!g){canvas.replaceWith('3D 관찰에는 WebGL이 필요해요.');return}
  const renderer=makeWildlife(),obj={ph:.5,dir:1};
  let angle=1.35,pitch=.5,drag=null,prev=0;
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]};
  canvas.onpointermove=e=>{if(drag){angle+=(e.clientX-drag[0])*.013;pitch=clamp(pitch+(e.clientY-drag[1])*.01,-1.4,1.4);drag=[e.clientX,e.clientY]}};
  canvas.onlostpointercapture=()=>drag=null;
  g.enable(g.DEPTH_TEST);g.clearColor(.017,.135,.2,1);
  function frame(now){
   if(!canvas.isConnected||!$('modal').classList.contains('on')){g.getExtension('WEBGL_lose_context')?.loseContext();return}
   requestAnimationFrame(frame);
   if(now-prev<30||!ok(IMG.marineAtlas))return;prev=now;
   const id=$('species11').value;
   g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
   const actor={id,type:'fish',wx:2*Math.cos(pitch),wy:2*Math.sin(pitch),wz:0,size:250,obj,len:id==="greenturtle"?1.1:id==="eagleray"?.8:id==="manta"?1.05:1.26,angle};
   renderer.draw(g,[actor],{x:0,t:now*.001*TS,sky:0},{eye:0,z:0,yaw:0,pitch},1000,[6,47,72],25,850,640);
  }
  requestAnimationFrame(frame);
 }
 return {ids,mesh,gallery};
})();
