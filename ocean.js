'use strict';
// Right-handed survey coordinates: x along the dive route, y down, z across.
const Ocean=(()=>{
 const {sin,cos,abs,hypot,PI,floor,max,min}=Math;
 let gl,buf,prog,surface,uniforms={},cache='',count=0,failed=false;
 const palettes=[[248,91,106],[255,172,57],[181,115,230],[54,208,172],[250,141,124]];
 function ground(st,x,z){
   return solidAt(st,clamp(x,0,st.L))-.55*sin(z*.75+x*.24)*sin(z*.5)-min(2.5,max(0,abs(z)-5)*.4);
 }
 function openGL(){
   if(failed)return false;
   if(gl)return !gl.isContextLost();
   try{
    surface=document.createElement('canvas');
    gl=surface.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:true,depth:true,powerPreference:'low-power'});
    if(!gl)throw Error('WebGL unavailable');
    const shader=(kind,src)=>{
     const s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);
     if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
     return s;
    };
    prog=gl.createProgram();
    gl.attachShader(prog,shader(gl.VERTEX_SHADER,`
    attribute vec3 pos,col;
    uniform vec3 eye;
    uniform vec4 axis;
    uniform vec2 lens;
    varying vec3 rgb,world,relative;
    void main(){
     vec3 p=pos-eye;
     float f=p.x*axis.x+p.z*axis.y;
     relative=vec3(p.z*axis.x-p.x*axis.y,p.y*axis.z-f*axis.w,f*axis.z+p.y*axis.w);
     gl_Position=vec4(relative.x*lens.x,-relative.y*lens.y,relative.z*1.004-.16,relative.z);
     world=pos;rgb=col;
    }`));
    gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,`
    precision highp float;
    varying vec3 rgb,world,relative;
    uniform vec3 sea;
    uniform vec4 env;
    void main(){
     float dist=length(relative);
     vec2 u=world.xz*2.7;float t=env.x;
     float ca=sin(u.x+sin(u.y*1.3+t)+t*.7)+cos(u.y+sin(u.x*.8-t)+t*.4);
     float caustic=pow(max(0.,1.-abs(ca)*.65),6.);
     float spot=1.-smoothstep(.12,.72,length(relative.xy)/max(.1,relative.z)/env.w);
     float grain=fract(sin(dot(floor(world.xz*85.),vec2(12.98,78.23)))*2375.3);
     vec3 color=rgb*(.9+grain*.14+caustic*.46);
     color*=mix(vec3(1.,1.,1.),vec3(.37,.84,.94),smoothstep(1.,18.,world.y));
     color*=mix(.86+.14*spot,.11+1.28*spot,env.z);
     float fog=1.-exp(-1.8*dist*dist/(env.y*env.y));
     gl_FragColor=vec4(mix(color,sea,fog),1.-smoothstep(env.y*.8,env.y*1.35,dist));
    }`));
    gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    for(const k of ['pos','col']){
     const i=gl.getAttribLocation(prog,k);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,k==='pos'?0:12);
    }
    for(const k of ['eye','axis','lens','env','sea'])uniforms[k]=gl.getUniformLocation(prog,k);
    gl.enable(gl.DEPTH_TEST);
    surface.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true});
    return true;
   }catch(e){failed=true;return false}
 }
 function terrain(v,center){
   const data=[],st=v.st;
   function face(a,b,c,col,k){
    const r=col[0]*k/255,g=col[1]*k/255,l=col[2]*k/255;
    for(const p of [a,b,c])data.push(p[0],p[1],p[2],r,g,l);
   }
   function rock(x,y,z,w,h,col,seed){
    const top=[x,y-h,z],bottom=[x,y+.2,z],ring=[];
    for(let j=0;j<7;j++){
     const a=j*TAU/7+seed;ring.push([x+w*cos(a),y-h*(.38+.34*hash(seed+j)),z+w*.82*sin(a)]);
    }
    for(let j=0;j<7;j++){
     const a=ring[j],b=ring[(j+1)%7];
     face(top,a,b,col,.81+.24*cos(j+seed));face(bottom,b,a,col,.55+.14*cos(j+seed));
    }
   }
   function coral(x,y,z,h,seed,col){
    const kelp=st.coral==='kelp',arms=kelp?5:4;
    for(let j=0;j<arms;j++){
     const a=j*2.4+seed,spread=.15+.48*hash(j+seed),len=h*(.5+.56*hash(j+seed+3));
     let p=[x,y,z];
     for(let n=1;n<=4;n++){
      const r=n*.25,q=[x+len*(spread*cos(a)*r+sin(n*1.8+a)*.06),y-len*r,z+len*sin(a)*spread*r];
      const thick=h*(kelp?.09:.045)*(1.23-r*.77);
      for(let i=0;i<2;i++){
       const dx=i?thick:0,dz=i?0:thick;
       const b=[p[0]-dx,p[1],p[2]-dz],c=[q[0]+dx,q[1],q[2]+dz];
       face(b,[p[0]+dx,p[1],p[2]+dz],c,col,.55+r*.62);
       face(b,c,[q[0]-dx,q[1],q[2]-dz],col,.6+r*.62);
      }
      if(!kelp&&n>1){
       const t=[q[0]+.17*h*sin(a+n),q[1]-.19*h,q[2]+.14*h*cos(a)];
       face([q[0]-.05*h,q[1],q[2]],t,[q[0]+.05*h,q[1],q[2]],col,1.15);
      }
      p=q;
     }
    }
   }
   // Fan branches share a plane, with varied headings and fork angles.
   function fan(x,y,z,h,seed){
    const dx=sin(seed*.7),dz=cos(seed*.7),col=hash(seed+4)>.5?[255,108,64]:[255,78,123];
    function limb(p,angle,len,n){
     const q=[p[0]+dx*len*sin(angle),p[1]-len*cos(angle),p[2]+dz*len*sin(angle)];
     const r=.009*h*(1+n),b=[p[0]-r*dx,p[1],p[2]-r*dz],d=[q[0]+r*dx*.75,q[1],q[2]+r*dz*.75];
     face(b,[p[0]+r*dx,p[1],p[2]+r*dz],d,col,1.25-.1*n);
     face(b,d,[q[0]-r*dx*.75,q[1],q[2]-r*dz*.75],col,1.23-.1*n);
     if(n){limb(q,angle*.9+.42,len*.81,n-1);limb(q,angle*.9-.4,len*.82,n-1)}
     else face(q,[q[0]-.027*h,q[1]-.06*h,q[2]],[q[0]+.027*h,q[1]-.045*h,q[2]+.03*h],[255,210,120],1);
    }
    for(const a of [-.94,0,.94])limb([x,y,z],a,h*.29,4);
   }
   function panel(x,y,z,w,h,d,col){
    const p=[x,y,z],q=[x+w,y,z],r=[x+w,y,z+d],s=[x,y,z+d];
    face(p,q,r,col,1);face(p,r,s,col,1);
    for(const [a,b] of [[p,q],[q,r],[r,s],[s,p]]){
     const u=[a[0],y+h,a[2]],v=[b[0],y+h,b[2]];
     face(a,b,u,col,.68);face(u,b,v,col,.55);
    }
   }
   if(st.wreck){
    const {x0,x1,top}=st.wreck,rust=[149,91,55];
    panel(x0+4,top-.05,-4,x1-x0-8,7,8,rust);
    for(let i=x0+5;i<x1-5;i+=3)for(const z of [-3.9,3.9]){
      panel(i,top-1,z,.08,1,.08,rust);panel(i,top-1,z,3,.07,.07,rust);
    }
    for(let i=x0+12;i<x1-12;i+=28){
     panel(i,top-2.4,1,5,2.4,2,rust);panel(i-.2,top-2.5,.8,5.4,.14,2.4,[85,121,102]);
     for(let j=0;j<4;j++)panel(i+.4+j,top-2,.96,.63,.6,.06,[20,42,46]);
     panel(i+2,top-7,2,.17,5,.17,rust);
    }
   }
   for(let i=center-30;i<center+30;i++)for(let j=-22;j<22;j++){
    const pt=(x,z)=>[x,ground(st,x,z),z];
    const a=pt(i,j),b=pt(i+1,j),c=pt(i+1,j+1),d=pt(i,j+1);
    if(st.wreck&&i>=st.wreck.x0+4&&i<st.wreck.x1-4&&abs(j)<4)continue;
    const seed=i*137+j*19+st.L,k=hash(seed),sand=abs(j+sin(i*.55)*1.7)<1.9;
    const col=sand?[173,193,166]:[61,125,115];
    face(a,b,c,col,.83+.2*k);face(a,c,d,col,.78+.19*hash(seed+1));
    if(sand||k<.49||abs(j)>13)continue;
    const w=.42+hash(seed+3)*.94,h=w*(.4+hash(seed+8)*.87);
    rock(i,a[1]+.24,j,w,h,[54,107,107],seed);
    if(k>.917&&st.coral!=='kelp')fan(i,a[1]+.37-h,j,1.15+hash(seed+3)*1.15,seed);
    else if(k>.74)coral(i,a[1]+.28-h,j,.38+hash(seed+7)*(st.coral==='kelp'?2.2:1.1),seed,st.coral==='kelp'?[113,164,63]:palettes[floor(hash(seed+9)*5)]);
    else if(k>.61)for(let l=0;l<3;l++)rock(i+.22*l,a[1]-.55*h-.18*l,j,.55-.09*l,.15,[194,129,70],seed+l);
   }
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);count=data.length/6;
 }
 function reef(c,v,o,F,sea,vis,project,actors){
   if(openGL()){
    const w=Math.round(VW*min(DPR,1.45)),h=Math.round(VH*min(DPR,1.45));
    if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h;gl.viewport(0,0,w,h)}
    gl.useProgram(prog);gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    for(const k of ['pos','col']){
     const i=gl.getAttribLocation(prog,k);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,k==='pos'?0:12);
    }
    const cx=floor(v.x/16)*16+8,key=v.st.id+':'+cx;
    if(key!==cache){terrain(v,cx);cache=key}
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform3f(uniforms.eye,v.x,o.eye,o.z);
    gl.uniform4f(uniforms.axis,cos(o.yaw),sin(o.yaw),cos(o.pitch),sin(o.pitch));
    gl.uniform2f(uniforms.lens,2*F/VW,2*F/VH);
    gl.uniform3f(uniforms.sea,...sea.map(x=>x/255));
    gl.uniform4f(uniforms.env,v.t/TS,vis,v.sky===2?1:0,v.it.beam?1.45:1);
    gl.drawArrays(gl.TRIANGLES,0,count);Wildlife.draw(gl,actors,v,o,F,sea,vis);c.drawImage(surface,0,0,VW,VH);return;
   }
   // Software perspective grid for devices without WebGL.
   const tiles=[];
   for(let i=floor(v.x)-17;i<=v.x+17;i++)for(let j=-17;j<17;j++){
    const ps=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([x,z])=>project(x,ground(v.st,x,z),z));
    if(ps.every(Boolean)&&ps[0].d<vis*1.4)tiles.push({ps,k:hash(i*91+j),sand:abs(j+sin(i*.55))<2});
   }
   tiles.sort((a,b)=>b.ps[0].d-a.ps[0].d);
   for(const {ps,k,sand} of tiles){
    const p=ps[0];c.globalAlpha=clamp(1-p.d/(vis*1.4),0,1);
    c.fillStyle=sand?'#8eafa1':k>.4?'#367476':'#34686c';
    c.beginPath();for(const a of ps)c.lineTo(a.x,a.y);c.closePath();c.fill();
    if(!sand&&k>.52){c.fillStyle='#1b5054';c.beginPath();c.ellipse(p.x,p.y,p.s*.62,p.s*k,0,0,TAU);c.fill();
    c.strokeStyle=k>.72?'#ff9473':'#d8ab5b';c.lineWidth=max(1,p.s*.045);
    for(let j=-2;j<=2;j++){c.beginPath();c.moveTo(p.x,p.y-p.s*.62);c.quadraticCurveTo(p.x+j*p.s*.3,p.y-p.s*.84,p.x+j*p.s*.18,p.y-p.s*(1.55-.12*abs(j)));c.stroke()}}
   }
   c.globalAlpha=1;
 }
 function draw(c,v){
  const o=v.ocean,t=v.t/TS,W=VW,H=VH,X=W/2,Y=H/2;
  const zoom=Encounters.track(v),F=min(W,H)*(zoom||[.88,.64,1.48][v.lens]),a=cos(o.yaw),b=sin(o.yaw),u=cos(o.pitch),l=sin(o.pitch);
  o.eye=max(.45,v.y)+sin(t*1.8)*.038;
  function project(x,y,z){
   const dx=x-v.x,dy=y-o.eye,dz=z-o.z,f=dx*a+dz*b,d=f*u+dy*l;
   if(d<.12)return null;
   const s=F/d;return {x:X+(dz*a-dx*b)*s,y:Y+(dy*u-f*l)*s,d,s};
  }
  const night=v.sky===2,vis=clamp(v.st.vis*(1-v.silt*.45),7,25);
  const sea=night?[3,24,49]:waterRGB(v.st,v.y+3).map((n,i)=>floor(n*[.24,.71,.82][i]));
  c.setTransform(DPR,0,0,DPR,0,0);
  const g=c.createLinearGradient(0,0,0,H);
  g.addColorStop(0,night?'#0a3955':v.sky===1?'#679ba5':'#59ced5');g.addColorStop(.48,'rgb('+sea+')');g.addColorStop(1,'#021e32');
  c.fillStyle=g;c.fillRect(0,0,W,H);
  const sun=X+sin(.5-o.yaw)*W*.48;
  const glow=c.createRadialGradient(sun,0,0,sun,0,H*.63);
  glow.addColorStop(0,night?'#499ab55c':'#cafffbd0');glow.addColorStop(1,'#38d6e000');
  c.fillStyle=glow;c.fillRect(0,0,W,H);

  const actors=[];
  function add(x,y,z,len,id,obj,type){
   const p=project(x,y,z);if(!p||p.d>vis*1.25)return;
   const size=p.s*len;
   if(p.x<-size||p.x>W+size||p.y<-size||p.y>H+size||size<2)return;
   const dist=hypot(x-v.x,y-o.eye,z-o.z);
   if(dist<.38)return;
   if(type==='fish'){
    if(obj.sp?.camo&&dist>(v.it.lamp?4.5:2.6))return;
    for(let k=.2;k<1;k+=.2)if(lerp(o.eye,y,k)>ground(v.st,lerp(v.x,x,k),lerp(o.z,z,k)))return;
   }
   actors.push({...p,id,obj,type,size,dist,wx:x,wy:y,wz:z,len});
  }
  for(const f of v.fish){
   if(f.kind==='pass'&&!f.on)continue;
   const z=Encounters.depth(f);
   add(f.x,min(f.y,ground(v.st,f.x,z)-.25),z,dsz(f.sp),f.id,f,'fish');
  }
  for(const s of v.schools)for(const m of s.mem){
   if(!Number.isFinite(m.x))continue;
   const z=s.nursery?m.z*.93+sin(m.a)*.55:m.z*s.r+sin(m.a)*1.1;
   add(m.x+(s.nursery?1.6:0),m.y,z,min(.64,dsz(s.sp)),s.id,m,'fish');
  }
  for(const f of v.finds)if(!f.got)add(f.x,f.y-.25,0,.52,'',f,'relic');
  add(v.bud.x,v.bud.y,o.z-1.35,1.8,'',v.bud,'buddy');
  const friend=crew.remote;
  if(friend?.site===v.st.id)add(friend.x,friend.y,friend.z||0,1.85,'',friend,'friend');
  actors.sort((p,q)=>q.d-p.d);
  v.hits11=actors.filter(p=>p.type==='fish'&&Marine.ids.includes(p.id)).reverse().map(p=>({x:p.x,y:p.y,size:p.size,f:p.obj}));
  reef(c,v,o,F,sea,vis,project,actors);
  const frame=min(W*.76,H*.9),fh=frame*.675;
  let target=null;
  for(const p of actors){
   const {x,y,size,id,obj,type,dist}=p;
   const alpha=clamp(1.16-dist/(vis*1.18),.09,1);
   if(type==='fish'){
    if(!p.mesh10)drawSp(c,id,x,y,size,(obj.dir||1)*(a<0?-1:1),t+(obj.ph||0),alpha*(1-(obj.hide||0)*.75),sin(t+obj.ph)*.07);
    if(dist<6&&!v.seen[id]&&x>0&&x<W&&y>0&&y<H)v.seen[id]=1;
    const e=hypot((x-X)/frame,(y-Y)/fh);
    if(e<.46&&size>frame*.035&&alpha>.28&&(!target||e<target.e))target={...p,e};
   }else if(type==='relic'){
    c.fillStyle='#ffda79';c.font='bold 22px sans-serif';c.fillText('◆',x-10,y);
   }else{
    c.save();c.globalAlpha=alpha;const im=type==='buddy'?buddyImg():IMG.bg_diver;
    c.translate(x,y);c.scale(size/88,size/88);drawDiverImg(c,im,0,0,{...v.bud.an,face:obj.dir===-1?-1:1});c.restore();
    c.fillStyle='#afffe9';c.textAlign='center';c.font='bold 12px sans-serif';c.fillText(type==='friend'?'◆ 친구':'버디',x,y-size*.33);
   }
  }
  c.save();c.globalCompositeOperation='screen';
  const shaft=c.createLinearGradient(0,0,0,H*.8);shaft.addColorStop(0,'#b4fffa');shaft.addColorStop(1,'#9dfaff00');
  c.fillStyle=shaft;
  for(let i=0;i<14;i++){
   const x=sun+(hash(i)*1.6-.8)*W+sin(t*.4+i)*9;
   c.globalAlpha=night?.017:.03+.06*hash(i+8);
   c.beginPath();c.moveTo(x,0);c.lineTo(x+W*.032,0);c.lineTo(x+(x-sun)*.64+W*.2,H);c.lineTo(x+(x-sun)*.64,H);c.fill();
  }
  for(let i=1;i<125;i++){
   const x=((hash(i)*W*2-o.yaw*F*.55-o.z*15+t*3)%W+W)%W,y=((hash(i+94)*H-t*(i%9+2)-o.pitch*F-v.y*25)%H+H)%H;
   c.fillStyle=night?'#40ffda':'#c2feff';c.globalAlpha=.12+.35*hash(i+43);c.beginPath();c.arc(x,y,.4+hash(i)*1.35,0,TAU);c.fill();
  }
  for(let i=0;i<20;i++){
   const phase=(t*.48+hash(i+53))%1;
   if(phase>.84||v.y<.45)continue;
   const x=W*(i%2?.12:.88)+sin(t*2+i)*22+hash(i)*16,y=H*(1.1-phase*1.32),r=1+hash(i+44)*6;
   c.globalAlpha=.42*(1-phase);c.strokeStyle='#b9f5ff';c.lineWidth=.85;
   c.beginPath();c.ellipse(x,y,r*1.12,r*.91,sin(i+t)*.35,0,TAU);c.stroke();
   c.fillStyle='#fff';c.beginPath();c.arc(x-r*.37,y-r*.37,r*.25,0,TAU);c.fill();
  }
  c.restore();
  const shade=c.createRadialGradient(X,Y,min(W,H)*.24,X,Y,hypot(X,Y));
  shade.addColorStop(0,'#00182900');shade.addColorStop(1,night?'#000319ef':'#00132a9a');c.fillStyle=shade;c.fillRect(0,0,W,H);
  if(o.capture){
   o.capture=false;
   if(!target)msg('생물을 가운데에 맞춰 보세요');
   else{
    const action=moment9({f:target.obj,school:actors.filter(p=>p.id===target.id).length});
    const stars=clamp(Math.round(5.3-target.e*5-max(0,.27-target.size/frame)*6+(action?.5:0)-(v.it.gyro?0:abs(v.vx))),1,5);
    const photo=document.createElement('canvas');photo.width=480;photo.height=324;
    const tc=photo.getContext('2d');if(v.it.strobe)tc.filter='brightness(1.16) saturate(1.22)';
    tc.drawImage(cv,(X-frame/2)*DPR,(Y-fh/2)*DPR,frame*DPR,fh*DPR,0,0,480,324);
    const img=photo.toDataURL('image/jpeg',.8),id=target.id,old=v.photos.find(p=>p.id===id);
    v.seen[id]=1;
    if(!old||stars>old.stars){if(old)v.photos.splice(v.photos.indexOf(old),1);v.photos.push({id,stars,img})}
    if(action&&stars>=3)v.special.add(action);
    if(v.hooked&&['shark','whitetip'].includes(id))v.hookPh=true;
    showPolaroid(img,SPC[id].n,stars);beep(4);v.flash=.28;
   }
  }
  if(v.flash>0){c.fillStyle='rgba(255,255,255,'+v.flash+')';c.fillRect(0,0,W,H)}
  c.strokeStyle=target?'#8affc9':'#d8ffffa8';c.lineWidth=1.6;
  for(const i of [-1,1])for(const j of [-1,1]){
    const x=X+i*frame*.5,y=Y+j*fh*.5;c.beginPath();c.moveTo(x-i*15,y);c.lineTo(x,y);c.lineTo(x,y-j*15);c.stroke()
  }
  c.fillStyle=c.strokeStyle;c.beginPath();c.arc(X,Y,2,0,TAU);c.fill();
  c.textAlign='center';c.font='bold 12px sans-serif';
  if(target){c.fillStyle='#042436b8';c.beginPath();c.roundRect(X-72,Y+fh/2-30,144,24,12);c.fill();c.fillStyle='#97ffdc';c.fillText(SPC[target.id].n+' · '+target.dist.toFixed(1)+' m',X,Y+fh/2-14)}
  const partner=friend?.site===v.st.id?friend:v.bud;
  const dx=partner.x-v.x,dz=partner===v.bud?-1.35:(partner.z||0)-o.z;
  const rel=Math.atan2(dz*a-dx*b,dx*a+dz*b);
  const nav=$('nav10');nav.textContent=o.follow?o.follow.sp.n+' · 관찰 해제':(a>.86?'전방':b>.5?'← 왼쪽으로':b<-.5?'오른쪽으로 →':'뒤쪽')+'　'+Math.round(v.x)+' m · '+(partner===v.bud?'버디':'친구')+(abs(rel)<.5?' ↑':abs(rel)>2.66?' ↓':rel>0?' ↗':' ↖');
 }
 function init(v){
  $('diveUI').classList.toggle('first10',!!S.first10);
  $('defBtn').innerHTML=S.first10?'↓ 하강':'<b>−</b>배기';
  $('infBtn').innerHTML=S.first10?'↑ 상승':'<b>+</b>급기';
  $('flip10').textContent=S.first10?'2D 보기':'3D 보기';
  if(!S.first10){v.ocean=null;return}
  v.ocean={z:0,yaw:v.dir<0?PI:0,pitch:.38,forward:0,side:0};
  v.fish.forEach((f,i)=>f.z??=(hash(i+132)-.5)*7);
  reset();
 }
 function flip(v,temporary=false){
  if(!v||v.done||v.q||v.snap||v.ocean?.capture)return;
  clearTimeout(v.tutorial10);reset();v.keys={};v.tgt=null;v.mixed10=true;
  S.first10=!v.ocean;if(!temporary)S.view102=S.first10;
  if(!S.first10){
   const p=1+v.y/10;
   const lift=v.suit.b/1.5+v.tank.lift*.75-v.suit.b/p-v.tank.lift*(200-v.bar)/200;
   v.bcd=clamp(p*lift,0,16);
   v.dir=v.an.want=cos(v.ocean.yaw)<0?-1:1;
   DK=min(VW/360,VH/600);
   v.cam.x=clamp(v.x*PXM-VW/DK*.5,0,max(0,v.st.L*PXM-VW/DK));
   v.cam.y=max(-VH/DK*.35,v.y*PXM-VH/DK*.45);
  }
  init(v);
  if(temporary)S.first10=!!S.view102;
  if(v.ocean){
   // Keep a nearby subject in view when entering first person from the side.
   const front=v.fish.filter(f=>(f.kind!=='pass'||f.on)&&(f.x-v.x)*v.dir>.4&&abs(f.y-v.y)<2.3&&abs(f.x-v.x)<4.5);
   const distance=f=>hypot(f.x-v.x-v.dir*optic(v)[0],f.y-v.y);
   const focus=front.sort((a,b)=>distance(a)-distance(b))[0];
   if(focus){
    const z=focus.z+.38*sin(focus.ph*.7),dx=focus.x-v.x;
    v.ocean.yaw=Math.atan2(z,dx);v.ocean.pitch=clamp(Math.atan2(focus.y-max(.45,v.y),hypot(dx,z)),-1,1);
   }
  }
  persist();
  msg(S.first10?'3D · 왼쪽 스틱 이동 / 화면 밀어 둘러보기':'2D · 화면을 눌러 이동 / 배기·급기로 부력 조절',2);
 }
 function steer(v,dt){
  const o=v.ocean,k=v.keys;
  const f=o.forward+(k.u?1:0)-(k.d?1:0),s=o.side+(k.r?1:0)-(k.l?1:0),m=max(1,hypot(f,s));
  const along=(f*cos(o.yaw)-s*sin(o.yaw))/m,across=(s*cos(o.yaw)+f*sin(o.yaw))/m;
  if(!v.hooked)o.z=clamp(o.z+across*dt*TS*(k.dpv&&v.it.dpv?1.05:.3),-8,8);
  const vertical=(k.def?1:0)-(k.inf?1:0);
  return [along,vertical,across];
 }
 function reset(){
  if(V?.ocean){Object.assign(V.ocean,{forward:0,side:0,joy:null,look:null});V.keys={}}
  $('knob10').style.transform='none';
 }
 function bind(){
  const stick=$('stick10');
  function move(e){
   const o=V?.ocean;if(!o||o.joy!==e.pointerId)return;
   const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,m=max(r.width*.33,hypot(x,y));
   o.side=x/m;o.forward=-y/m;$('knob10').style.transform='translate('+x/m*33+'px,'+y/m*33+'px)';
  }
  stick.onpointerdown=e=>{if(!V?.ocean)return;V.ocean.joy=e.pointerId;stick.setPointerCapture(e.pointerId);move(e)};
  stick.onpointermove=move;
  stick.onlostpointercapture=()=>{if(V?.ocean){V.ocean.side=V.ocean.forward=0;V.ocean.joy=null}$('knob10').style.transform='none'};
  cv.addEventListener('pointerdown',e=>{const o=V?.ocean;if(!o)return;o.look=e.pointerId;o.lx=e.clientX;o.ly=e.clientY;cv.setPointerCapture(e.pointerId)});
  cv.addEventListener('pointermove',e=>{const o=V?.ocean;if(!o||o.look!==e.pointerId)return;
   if(hypot(e.clientX-o.lx,e.clientY-o.ly)>0)o.follow=null;
   o.yaw+=(e.clientX-o.lx)*.006;o.pitch=clamp(o.pitch+(e.clientY-o.ly)*.004,-1.13,1.27);o.lx=e.clientX;o.ly=e.clientY});
  cv.addEventListener('lostpointercapture',()=>{if(V?.ocean)V.ocean.look=null});
  $('nav10').onclick=()=>{if(V?.ocean){if(V.ocean.follow){V.ocean.follow=null;return}V.ocean.yaw=Math.atan2(-V.ocean.z,7);V.ocean.pitch=.27}};
  addEventListener('blur',reset);addEventListener('resize',reset);
 }
 return {draw,init,flip,steer,bind,ground};
})();
