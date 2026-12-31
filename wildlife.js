'use strict';
// Build a two-sided relief mesh from the game's species cutouts. A distance
// field keeps thin fins narrow and rounds the torso on both flanks.
function makeWildlife(){
 let program,locations,disabled=false;
 const models=new Map();
 function build(g,id){
  if(Marine.ids.includes(id)&&ok(IMG.marineAtlas))return Marine.mesh(g,id);
  const im=IMG[id],n=72,h=Math.max(16,Math.min(96,Math.round(n*im.naturalHeight/im.naturalWidth)));
  const canvas=document.createElement('canvas');canvas.width=n;canvas.height=h;
  const ctx=canvas.getContext('2d');ctx.drawImage(im,0,0,n,h);
  const pixels=ctx.getImageData(0,0,n,h).data,field=new Float32Array(n*h);
  for(let y=1;y<h-1;y++)for(let x=1;x<n-1;x++){
   const i=x+y*n;
   if(pixels[i*4+3]>96)field[i]=Math.min(field[i-1]+1,field[i-n]+1,field[i-n-1]+1.414,field[i-n+1]+1.414);
  }
  for(let y=h-2;y>0;y--)for(let x=n-2;x>0;x--){
   const i=x+y*n;field[i]=Math.min(field[i],field[i+1]+1,field[i+n]+1,field[i+n+1]+1.414,field[i+n-1]+1.414);
  }
  const ray=['manta','eagleray'].includes(id),turtle=id==='greenturtle',jelly=id==='jelly';
  const mode=ray?1:turtle?2:jelly?3:id==='octo'?4:SPC[id].kind==='bottom'?5:0;
  // Smooth the distance ridge but keep the outline pinned to the skin.
  for(let pass=0;pass<3;pass++){
   const old=field.slice();
   for(let i=n;i<field.length-n;i++)if(old[i])field[i]=(4*old[i]+old[i+1]+old[i-1]+old[i+n]+old[i-n])/8;
  }
  const maxR=Math.max(1,...field),ratio=h/n;
  const thickness=ray?.075:turtle?.15:jelly?.26:Math.min(.165,maxR/n*.84);
  const radius=(x,y)=>{
   if(x<0||y<0||x>=n||y>=h)return 0;
   const d=field[x+y*n]/maxR;
   const trunk=mode===0?clamp((x/n-.17)*3.7,0,1):1;
   const profile=mode===0?(.055+.945*trunk*trunk*(3-2*trunk)):1;
   const fin=mode===2&&y/h>.46?clamp((.65-y/h)*5,.12,1):1;
   return thickness*profile*fin*Math.pow(d*(2-d),.64);
  };
  const texture=g.createTexture();g.bindTexture(g.TEXTURE_2D,texture);
  for(const p of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,p,g.CLAMP_TO_EDGE);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,im);
  const lod=[1,4].map(step=>{
   const verts=[],indices=[];
   const nx=Math.ceil((n-1)/step)+1,ny=Math.ceil((h-1)/step)+1;
   for(const side of [-1,1]){
    const base=verts.length/8;
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
     const x=Math.min(n-1,i*step),y=Math.min(h-1,j*step),u=x/(n-1),v=y/(h-1);
     const dx=(radius(x-1,y)-radius(x+1,y))*n*.5,dy=(radius(x,y-1)-radius(x,y+1))*n*.5;
     verts.push(u-.5,(v-.5)*ratio,radius(x,y)*side,u,v,dx,dy,side);
     if(i&&j){
      const a=base+j*nx+i;
      if(step===1&&!field[y*n+x]&&!field[y*n+x-1]&&!field[(y-1)*n+x]&&!field[(y-1)*n+x-1])continue;
      indices.push(a,a-1,a-nx,a-1,a-nx-1,a-nx);
     }
    }
   }
   const vb=g.createBuffer(),ib=g.createBuffer();
   g.bindBuffer(g.ARRAY_BUFFER,vb);g.bufferData(g.ARRAY_BUFFER,new Float32Array(verts),g.STATIC_DRAW);
   g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ib);g.bufferData(g.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),g.STATIC_DRAW);
   return {vb,ib,count:indices.length};
  });
  return {texture,lod,mode};
 }
 function setup(g){
  program=g.createProgram();
  function attach(kind,source){
   const sh=g.createShader(kind);g.shaderSource(sh,source);g.compileShader(sh);
   if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(sh));
   g.attachShader(program,sh);
  }
  attach(g.VERTEX_SHADER,`
   precision highp float;
   attribute vec3 vertex,normal;
   attribute vec2 texcoord;
   uniform vec4 swim,center,axis;
   uniform vec2 lens;
   varying vec2 uv;
   varying vec3 norm,view,localPoint;
   void main(){
    localPoint=vertex;uv=texcoord;vec3 p=vertex,n=normal;
    float phase=swim.x,kind=swim.y,turn=swim.z,dip=swim.w;
    float tail=1.-smoothstep(.0,.73,uv.x);
    if(kind>7.5){
     float k=1.-smoothstep(-.44,.26,p.x);
     p.z+=.125*k*k*sin(phase+5.*p.x);
     p.x+=.023*k*k*abs(sin(phase+5.*p.x));
     p.y+=.008*sin(phase*.52);
    }else if(kind>6.5){
     float span=abs(p.z)*2.;
     float bend=phase-1.95*span;
     p.y+=.245*span*span*sin(bend)+.024*sin(phase);
     p.z*=1.-.15*span*abs(cos(bend));
     n.z-=n.y*sign(p.z)*span*(.98*sin(bend)-.96*span*cos(bend));
     p.z+=.04*smoothstep(.17,.7,-p.x)*sin(phase+p.x*5.);
    }else if(kind>5.5){
     if(floor(uv.x)==9.){
      float side=sign(p.z),a=.82*sin(phase-.8*abs(p.z))-.12;
      mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
      vec2 fin=rot*vec2(abs(p.z)-.125,p.y-.02);
      p.zy=vec2((fin.x+.125)*side,fin.y+.02);
      p.x+=.12*cos(phase)*smoothstep(.14,.49,abs(p.z));
      n.zy=rot*vec2(n.z*side,n.y);n.z*=side;
     }
     p.y+=.015*sin(phase-.4);
    }else if(kind<.5){
     p.z+=.105*tail*tail*sin(phase+uv.x*5.)+.015*sin(phase+2.);
     p.x+=.028*tail*abs(sin(phase));
     p.y+=.008*sin(phase*.45+uv.x);
    }else if(kind<1.5){
     p=vec3(p.x*.88,p.z,p.y);n=n.xzy;
     float span=abs(p.z)*2.;
     p.y+=.21*span*span*sin(phase-span*1.45)+.032*sin(phase);
     p.z*=1.-.10*span*abs(cos(phase));
     n.z-=sign(p.z)*.65*span*sin(phase-span*1.45);
    }else if(kind<2.5){
     float fin=smoothstep(.43,.95,uv.y)*smoothstep(.18,.48,uv.x);
     p.z+=fin*.29*cos(phase);p.y-=fin*.17*(1.+sin(phase));
     p.x+=fin*.09*sin(phase+.65);p.y+=.013*sin(phase+.8);
    }else if(kind<3.5){
     float bell=smoothstep(.35,.86,uv.x);
     p.yz*=1.+.13*bell*cos(phase);p.x+=.044*bell*sin(phase);
     p.y+=tail*.045*sin(phase+uv.x*9.);
     p=vec3(p.y,-p.x,p.z);n=vec3(n.y,-n.x,n.z);
    }else if(kind<4.5){
     p.z+=.055*sin(phase+uv.x*14.)*smoothstep(.4,1.,uv.y);
     p.y+=.024*sin(phase+uv.x*12.)*uv.y;
    }else{p.y+=.008*sin(phase)*uv.y;}
    mat2 tilt=mat2(cos(dip),sin(dip),-sin(dip),cos(dip));
    mat2 yaw=mat2(cos(turn),sin(turn),-sin(turn),cos(turn));
    p.xy=tilt*p.xy;n.xy=tilt*n.xy;p.xz=yaw*p.xz;n.xz=yaw*n.xz;
    norm=normalize(n);
    vec3 q=center.xyz+p*center.w;
    float f=q.x*axis.x+q.z*axis.y;
    view=vec3(q.z*axis.x-q.x*axis.y,q.y*axis.z-f*axis.w,f*axis.z+q.y*axis.w);
    gl_Position=vec4(view.x*lens.x,-view.y*lens.y,view.z*1.004-.16,view.z);
   }`);
  attach(g.FRAGMENT_SHADER,`
   precision highp float;
   uniform sampler2D skin;
   uniform vec4 water,axis;
   uniform vec2 lighting;
   varying vec2 uv;
   varying vec3 norm,view,localPoint;
   void main(){
    float mat=floor(uv.x);
    vec2 st=vec2(fract(uv.x),uv.y);
    vec2 tile=mat==2.?vec2(1.,0.):mat==4.?vec2(1.):mat==1.?vec2(0.):vec2(0.,1.);
    vec4 t=texture2D(skin,mat<.5?uv:(tile+clamp(st,.01,.99))*.5);
    if(t.a<.26)discard;
    if(mat==5.)t.rgb=vec3(.84,.77,.54);
    if(mat==6.)t.rgb=vec3(.014,.022,.024);
    if(mat==7.)t.rgb=vec3(.61,.42,.11);
    if(mat==8.)t.rgb=vec3(1.);
    if(mat==10.||mat==12.)t.rgb=vec3(.33,.42,.47)+t.rgb*.085;
    if(mat==12.){
      float tip=max(smoothstep(.119,.15,-localPoint.y),smoothstep(.196,.221,abs(localPoint.z)));
      t.rgb=mix(t.rgb,vec3(.96,.97,.89),tip);
    }
    if(mat==11.){
      vec2 cells=localPoint.xz*vec2(33.,30.);
      cells.x+=.42*floor(cells.y);
      float spots=1.-smoothstep(.108,.19,length(fract(cells)-.5));
      t.rgb=mix(vec3(.087,.146,.177)+t.rgb*.19,vec3(.9,.94,.91),spots);
    }
    if(mat==2.||mat==4.||mat==10.||mat==11.||mat==12.||mat==1.)t.rgb=mix(t.rgb,mat==1.?vec3(.75,.64,.41):vec3(.78,.85,.83),smoothstep(.22,.8,norm.y));
    vec3 n=normalize(norm);
    vec3 light=normalize(vec3(-.25,-1.,.28));
    float f=view.z*axis.z-view.y*axis.w;
    vec3 eye=-normalize(vec3(f*axis.x-view.x*axis.y,view.y*axis.z+view.z*axis.w,f*axis.y+view.x*axis.x));
    float rim=pow(1.-clamp(abs(dot(n,eye)),0.,1.),3.);
    float sheen=pow(max(0.,dot(n,normalize(light+eye))),18.);
    vec3 color=t.rgb*(.84+.44*max(0.,dot(n,light)))+vec3(.58,.92,1.)*(.075*rim+.105*sheen);
    float d=length(view);
    color.r*=exp(-d*.042);
    color*=lighting.x;
    float haze=clamp(d/water.a,0.,1.);
    gl_FragColor=vec4(mix(color,water.rgb,haze*haze*.78),t.a*lighting.y*(1.-smoothstep(.82,1.22,haze)));
   }`);
  g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program));
  locations={};for(const key of ['axis','lens','swim','center','water','lighting'])locations[key]=g.getUniformLocation(program,key);
  for(const key of ['vertex','normal','texcoord'])locations[key]=g.getAttribLocation(program,key);
 }
 function draw(g,actors,v,o,F,sea,vis,width=VW,height=VH){
  if(disabled)return;
  try{
   if(!program)setup(g);
   const L=locations,t=v.t/TS;
   g.useProgram(program);
   g.uniform4f(L.axis,Math.cos(o.yaw),Math.sin(o.yaw),Math.cos(o.pitch),Math.sin(o.pitch));
   g.uniform2f(L.lens,2*F/width,2*F/height);
   g.uniform4f(L.water,sea[0]/255,sea[1]/255,sea[2]/255,vis);
   g.enable(g.BLEND);g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ONE,g.ONE_MINUS_SRC_ALPHA);
   let previous=null;
   for(const p of actors){
    const {id,obj,size,wx,wy,wz,len}=p;
    if(p.type!=='fish'||size<12||!ok(IMG[id]))continue;
    if(!models.has(id))models.set(id,build(g,id));
    const m=models.get(id),mesh=m.lod[size>85?0:1];
    if(previous!==mesh){
     g.bindTexture(g.TEXTURE_2D,m.texture);
     g.bindBuffer(g.ARRAY_BUFFER,mesh.vb);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,mesh.ib);
     for(const [key,n,off] of [['vertex',3,0],['texcoord',2,12],['normal',3,20]]){
      g.enableVertexAttribArray(L[key]);g.vertexAttribPointer(L[key],n,g.FLOAT,false,32,off);
     }
     previous=mesh;
    }
    const seed=obj.phase10??=(obj.ph||0),dt=clamp(t-(obj.last10??t),0,.1);
    obj.last10=t;
    const speed=Math.hypot(obj.vx||0,obj.vy||0);
    const freq=[SPC[id].m>1?2.2:5.4,1.55,2.15,2.45,1.4,1.6,1.82,1.34,1.97][m.mode];
    obj.wave10=(obj.wave10??seed)+dt*freq*(obj.rest?.18:1+speed*1.4);
    const goal=obj.entry?Math.atan2(obj.vz,obj.vx):obj.a!=null?Math.atan2(Math.cos(obj.a)*.83,-Math.sin(obj.a)*1.6):
      m.mode>=3&&m.mode<6?1.3+Math.sin(seed)*.6:Math.atan2(.11*Math.cos(obj.ph*.7),obj.vx||obj.dir*.15);
    let yaw=obj.yaw10??goal;
    yaw+=Math.atan2(Math.sin(goal-yaw),Math.cos(goal-yaw))*(1-Math.exp(-dt*4.6));
    obj.yaw10=yaw;
    const tilt=clamp((obj.vy||0)*1.3,-.48,.48)+.03*Math.sin(obj.wave10*.5);
    g.uniform4f(L.center,wx-v.x,wy-o.eye,wz-o.z,len);
    g.uniform4f(L.swim,obj.wave10,m.mode,p.angle??yaw,tilt);
    g.uniform2f(L.lighting,v.sky===2?.85:1.08,(1-(obj.hide||0)*.72)*(id==='jelly'?.72:1));
    g.drawElements(g.TRIANGLES,mesh.count,g.UNSIGNED_SHORT,0);p.mesh10=true;
   }
  }catch(err){disabled=true;console.warn('Marine detail fallback',err)}
  finally{g.disable(g.BLEND);if(locations)for(const k of ['vertex','normal','texcoord'])g.disableVertexAttribArray(locations[k])}
 }
 return {draw};
}
const Wildlife=makeWildlife();
