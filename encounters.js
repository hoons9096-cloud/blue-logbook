'use strict';
// The same Marine geometry, textures and swim cycles are used from both cameras.
const Encounters=(()=>{
 const featured={moalboal:'greenturtle',maldives:'manta',bluecorner:'shark',reef:'greenturtle',raja:'greenturtle',galapagos:'eagleray',redsea:'whitetip'};
 const {sin,cos,atan2,hypot,abs,min,max,PI}=Math;
 let canvas,gl,renderer;
 function prepare(v){
  const f=v.fish.find(f=>f.id===featured[v.st.id]);
  if(!f)return;
  // Move one resident into a circuit by the entry. No extra specimens or rare spawns.
  f.entry=true;f.rest=0;f.hx=10;f.z=0;f.on=1;f.vz=0;f.passTime=0;
  circuit(f,v,0);
 }
 function circuit(f,v,dt){
  const large=f.id==='manta',turtle=f.id==='greenturtle';
  const a=f.passTime+=(dt/TS)*(large?.31:turtle?.42:.36);
  const reach=large?2.1:1.4;
  const x=6+(large?4.1:2.65)+reach*(1-cos(a))+.48*sin(a);
  const z=(large?3.8:1.95)*sin(a-.32);
  const y=min(solidAt(v.st,x)-.85,(large?2.8:turtle?1.76:2.2)+.44*sin(a*1.6));
  f.vx=dt?(x-f.x)/dt:.04;f.vz=dt?(z-f.z)/dt:.09;f.vy=dt?(y-f.y)/dt:0;
  f.x=x;f.y=y;f.z=z;f.dir=f.vx>=0?1:-1;
  if(a>TAU*1.5){
   f.entry=false;f.hx=x+8;f.span=20;f.dir=1;f.tt=32;
   if(f.kind==='station'){f.kind='pelagic';f.ty=y+2}
  }
 }
 function side(c,v){
  v.hits11=[];
  const actors=[],w=VW/DK,h=VH/DK,pitch=.43,F=PXM*15;
  for(const f of v.fish){
   if(!Marine.ids.includes(f.id)||(f.kind==='pass'&&!f.on))continue;
   const len=dsz(f.sp),size=len*PXM;
   const x=f.x*PXM-v.cam.x,y=f.y*PXM-v.cam.y;
   if(x<-size||x>w+size||y<-size||y>h+size)continue;
   v.hits11.push({f,x:x*DK,y:y*DK,size:size*DK});
   const dy=(y-h*.5)/PXM,d=15;
   const angle=f.sideYaw??(f.dir<0?PI:0),goal=atan2(.24*sin(f.ph*.16)+.24,f.dir);
   const time=v.t/TS,dt=clamp(time-(f.sideTime??time),0,.1);f.sideTime=time;
   f.sideYaw=angle+atan2(sin(goal-angle),cos(goal-angle))*(1-Math.exp(-dt*3));
   actors.push({obj:f,id:f.id,type:'fish',size:size*DK,wx:v.x+(x-w*.5)/PXM,wy:dy*cos(pitch)+d*sin(pitch),wz:dy*sin(pitch)-d*cos(pitch),angle:f.sideYaw,len});
  }
  if(!actors.length)return;
  if(!canvas){
   canvas=document.createElement('canvas');gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false});
   if(gl){renderer=makeWildlife();gl.enable(gl.DEPTH_TEST)}
  }
  if(!gl||gl.isContextLost())return;
  const scale=min(DPR,1.5),width=Math.round(VW*scale),height=Math.round(VH*scale);
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;gl.viewport(0,0,width,height)}
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  renderer.draw(gl,actors,v,{eye:0,z:0,yaw:-PI/2,pitch},F,[10,89,112],90,w,h);
  c.drawImage(canvas,v.cam.x,v.cam.y,w,h);
  const mark=v.hits11.find(p=>p.f.entry&&p.x>18&&p.x<VW-18);
  if(mark&&!v.snap&&v.t<16*TS&&!v.mixed10&&mark.y>140&&mark.y<VH-140){
   c.save();c.setTransform(DPR,0,0,DPR,0,0);
   const x=clamp(mark.x,64,VW-64),y=mark.y+min(62,mark.size*.36)+15;
   c.fillStyle='#042539d9';c.beginPath();c.roundRect(x-59,y-13,118,26,13);c.fill();
   c.fillStyle='#adffed';c.font='bold 12px sans-serif';c.textAlign='center';c.fillText(mark.f.sp.n+' · 탭 관찰',x,y+4);
   mark.tag={x,y};c.restore()
  }
  return new Set(actors.filter(a=>a.mesh10).map(a=>a.obj));
 }
 function bind(){
  let down=null;
  cv.addEventListener('pointerdown',e=>{
   if(!V||V.done||V.q||V.exitDialog||V.returning)return;
   const f=V.hits11?.find(p=>(p.tag&&abs(e.clientX-p.tag.x)<60&&abs(e.clientY-p.tag.y)<16)||hypot(e.clientX-p.x,e.clientY-p.y)<clamp(p.size*.49,25,112))?.f;
   down=f?{f,x:e.clientX,y:e.clientY,id:e.pointerId,t:performance.now()}:null;
  });
  cv.addEventListener('pointercancel',()=>down=null);
  cv.addEventListener('pointerup',e=>{
   const d=down;down=null;
   if(!d||!V||V.done||V.q||V.returning||e.pointerId!==d.id||performance.now()-d.t>350||hypot(e.clientX-d.x,e.clientY-d.y)>12)return;
   if(!V.ocean)Ocean.flip(V,true);
   if(!V.ocean)return;
   V.ocean.follow=d.f;V.ocean.look=null;clearTimeout(V.tutorial10);
   msg(d.f.sp.n+' 관찰 중 · 화면을 밀면 자유 시점',2);
  });
 }
 function track(v){
  const o=v.ocean,f=o.follow;if(!f)return 0;
  const dx=f.x-v.x,dy=f.y-max(.45,v.y),dz=depth(f)-o.z,dist=hypot(dx,dy,dz);
  if(v.returning||dist>min(23,v.st.vis*1.15)||dist<.48){o.follow=null;return 0}
  o.yaw=atan2(dz,dx);o.pitch=clamp(atan2(dy,hypot(dx,dz)),-1.36,1.36);
  return clamp(.53*dist/dsz(f.sp),.45,4.5);
 }
 function depth(f){return f.z+(f.entry?0:.38*sin(f.ph*.7))}
 return {featured,prepare,circuit,side,bind,track,depth};
})();
