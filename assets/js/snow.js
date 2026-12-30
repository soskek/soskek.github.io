(()=>{
const area=document.getElementById('leaves'),canvas=document.getElementById('canvas');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const scene={"label": "雪の畝", "id": 422, "eye": [0.5464010067998198, 0.8939875494231164, -1.620296518421187], "z": [-0.29705056728433293, -0.683158780199864, -0.667124457288061], "x": [0.9433154113394067, -0.10163392215559959, -0.31595344688234606], "y": [0.14804389621197458, -0.723162932473107, 0.6746246199860145], "f": 0.7025536893417037, "distance": 3.727596320108962, "center": 564, "index": 5, "name": "snow", "option": 2};
let active=false,booted=false,render,auto=true,drag=null,dx=0,dy=0,last=null,elapsed=0,timer=0,frame=0;
function cancel(){clearTimeout(timer);cancelAnimationFrame(frame);frame=0;last=null;}
function request(){
 clearTimeout(timer);
 if(!frame&&active&&render&&!document.hidden&&area.offsetWidth)frame=requestAnimationFrame(tick)
}
function tick(now){
 frame=0;
 if(!active||!render||document.hidden||!area.offsetWidth)return;
 if(auto&&!motion.matches){
  if(last!==null)elapsed+=Math.min(120,now-last);
  last=now;
  dx=.060*Math.sin(elapsed*Math.PI/13000);dy=.012*Math.sin(elapsed*Math.PI/6500);
  timer=setTimeout(request,50);
 }
 render(dx,dy);
}
function start(){
 if(!active||!area.offsetWidth||navigator.connection?.saveData||!window.DecompressionStream)return;
 if(!booted){booted=true;init().catch(e=>{cancel();canvas.classList.remove('ready');console.warn(e)})}
 else request()
}
const observer=new IntersectionObserver(([entry])=>{active=entry.isIntersecting;if(active)start();else cancel()});
observer.observe(area);
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();else start()});
motion.addEventListener('change',()=>{if(auto){dx=dy=elapsed=0;last=null;request()}});
canvas.addEventListener('webglcontextlost',()=>{render=null;cancel();canvas.classList.remove('ready')});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
let panX=0,panY=0,dolly=0,extend=null,full=false;
const touches=new Map();
function manual(){
 auto=false;last=null;
 if(!full&&extend)extend();
}
function reset(){
 dx=dy=elapsed=panX=panY=dolly=0;last=null;auto=true;drag=null;request()
}
function move(x,y){
 panX=clamp(panX+x,-.135,.135);
 panY=clamp(panY+y,-.093,.061);
}
function depth(z){dolly=clamp(dolly+z,-.071,.45)}
function rotate(u,v){
 dx=clamp(dx+u,-.257,.257);
 dy=clamp(dy+v,-.129,.110);
}
function pinch(){
 const [a,b]=Array.from(touches.values());
 return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.max(4,Math.hypot(a[0]-b[0],a[1]-b[1]))];
}
function gesture(x,y,kind){
 const s=canvas.clientWidth;
 if(kind==='pan')move(-x/s/scene.f,-y/s/scene.f);
 if(kind==='orbit')rotate(-1.25*x/s,-1.45*y/s);
 if(kind==='depth')depth(-y*1.5/s);
}
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{
 if(e.button>2)return;
 e.preventDefault();canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
 touches.set(e.pointerId,[e.clientX,e.clientY]);
 manual();
 const kind=e.button===1?'depth':e.button===2?'pan':e.shiftKey?'pan':'orbit';
 drag={kind,pt:touches.size>1?pinch():[e.clientX,e.clientY]};
 request();
};
canvas.onpointermove=e=>{
 if(!drag||!touches.has(e.pointerId))return;
 touches.set(e.pointerId,[e.clientX,e.clientY]);
 const pair=touches.size>1,p=pair?pinch():[e.clientX,e.clientY];
 gesture(p[0]-drag.pt[0],p[1]-drag.pt[1],pair?'pan':drag.kind);
 if(pair&&drag.pt[2])depth(.65*Math.log(p[2]/drag.pt[2]));
 drag.pt=p;request()
};
function release(e){
 if(!touches.delete(e.pointerId))return;
 drag=touches.size?{kind:'orbit',pt:touches.size>1?pinch():[...touches.values()][0]}:null
}
canvas.onpointercancel=canvas.onpointerup=canvas.onlostpointercapture=release;
canvas.ondblclick=reset;
canvas.addEventListener('wheel',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey){
  e.preventDefault();manual();depth(-e.deltaY*(e.deltaMode===1 ? .04 : .0014));request()
 }
},{passive:false});
canvas.onkeydown=e=>{
 const i=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','-','+','=','0','Home'].indexOf(e.key);
 if(i<0)return;
 e.preventDefault();
 if(i>=7)return reset();
 manual();
 if(i<4)gesture([32,-32,0,0][i],[0,0,32,-32][i],e.shiftKey?'orbit':'pan');
 else depth(i===4?-.08:.08);
 request()
};
async function init(){
 canvas.width=1920;canvas.height=384;
 const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:true});
 if(!gl)return;
 const scenes=[scene];
 const program=gl.createProgram();
function compile(type,src){
 const sh=gl.createShader(type);gl.shaderSource(sh,'#version 300 es\nprecision highp float;\nprecision highp int;\n'+src);
 gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));gl.attachShader(program,sh);
}
compile(gl.VERTEX_SHADER,`
uniform highp usampler2D tex;
vec4 unpackBytes(uint v){return vec4(uvec4(v,v>>8u,v>>16u,v>>24u)&255u)/255.;}
uniform mat3 R;
uniform vec3 eye;
uniform float cutoff;
uniform float f;
uniform vec2 res;
layout(location=0) in uint idx;
out vec4 color;
out vec2 uv;
void main(){
 gl_Position=vec4(0.,0.,2.,1.);
 ivec2 at=ivec2((idx&1023u)*3u,idx>>10u);
 uvec4 a=texelFetch(tex,at,0);
 vec3 c=R*(uintBitsToFloat(a.xyz)-eye);
 if(c.z<cutoff||abs(c.x)>1.7*c.z||abs(c.y)>1.25*c.z)return;
 uvec4 b=texelFetch(tex,at+ivec2(1,0),0);
 vec3 s=uintBitsToFloat(uvec3(a.w,b.xy));
 vec4 q=normalize(unpackBytes(b.w)*255.-128.);
 float w=q.x,x=q.y,y=q.z,z=q.w;
 mat3 rot=mat3(1.-2.*(y*y+z*z),2.*(x*y+w*z),2.*(x*z-w*y),
 2.*(x*y-w*z),1.-2.*(x*x+z*z),2.*(y*z+w*x),
 2.*(x*z+w*y),2.*(y*z-w*x),1.-2.*(x*x+y*y));
 mat3 T=transpose(R*rot);
 vec3 jx=s*(T*vec3(1.,0.,-c.x/c.z))*(f/c.z);
 vec3 jy=s*(T*vec3(0.,1.,-c.y/c.z))*(f/c.z);
 float A=dot(jx,jx)+.30,B=dot(jx,jy),D=dot(jy,jy)+.30;
 float m=(A+D)*.5,r=length(vec2(A-m,B));
 vec2 v=abs(B)>1e-6?normalize(vec2(B,m+r-A)):(A>D?vec2(1.,0.):vec2(0.,1.));
 vec2 scale=min(vec2(512.),sqrt(max(vec2(.01),vec2(m+r,m-r))));
 vec2 center=f*c.xy/c.z+vec2(0.,-24.0);
 if(any(greaterThan(abs(center),.5*res+3.5*scale.x)))return;
 color=unpackBytes(b.z);
 uvec4 sh0=texelFetch(tex,at+ivec2(2,0),0);
 vec3 dir=normalize(uintBitsToFloat(a.xyz)-eye);
 float X=dir.x,Y=dir.y,Z=dir.z;
 vec4 l=vec4(-.48860251*Y,.48860251*Z,-.48860251*X,1.09254843*X*Y);
 vec4 h=vec4(-1.09254843*Z*Y,.9461747*Z*Z-.31539157,-1.09254843*Z*X,.54627422*(X*X-Y*Y));
 float extra=dot(l,unpackBytes(sh0.x)*255.-128.)+dot(h,unpackBytes(sh0.y)*255.-128.);
 color.rgb=max(color.rgb*(255./119.)-.55+extra*uintBitsToFloat(sh0.z),vec3(0.));
 uv=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1)*3.35;
 vec2 pixel=center+mat2(v,vec2(-v.y,v.x))*(uv*scale);
 gl_Position=vec4(pixel*vec2(2.,-2.)/res,0.,1.);
}`);
compile(gl.FRAGMENT_SHADER,`
in vec4 color;in vec2 uv;out vec4 result;
void main(){float a=color.a*exp(-.5*dot(uv,uv));if(a<.00392)discard;result=vec4(color.rgb*a,a);}`);
gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
gl.useProgram(program);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE_MINUS_DST_ALPHA,gl.ONE);
const loc=name=>gl.getUniformLocation(program,name);
async function loadPart(part){
 const response=await fetch('assets/gs/snow-'+part+'.bin',{priority:'low'});
 if(!response.ok)throw Error('Snow HTTP '+response.status);
 const buffer=await response.arrayBuffer();
const stream=new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'));
const raw=new Uint8Array(await new Response(stream).arrayBuffer()),n=new Uint32Array(raw.buffer,0,1)[0],ht=Math.ceil(n/1024);
const meta=new Float32Array(raw.buffer,4,6*Math.ceil(n/64)),offset=4+meta.byteLength;
if(raw.length!==offset+n*25)throw Error('モデルの長さが一致しません');
const data=new Uint32Array(ht*12288),pos=new Float32Array(data.buffer);
const scales=Float32Array.from({length:256},(_,i)=>Math.exp(i/19-11));
const tmp=new Float32Array(4);
for(let i=0,k=0;i<n;i++,k+=12){
 const m=(i>>6)*6, start=offset+i;
 const byte=j=>raw[start+n*j];
 for(let j=0;j<3;j++){
  pos[k+j]=meta[m+j]+(byte(2*j)+256*byte(2*j+1))*meta[m+3+j];
  pos[k+3+j]=scales[byte(6+j)];
 }
 const l=byte(16),b=l>>6;
 let t=1;
 for(let j=0,p=9;j<4;j++)if(j!==b){tmp[j]=(byte(p++)-128)/180;t-=tmp[j]*tmp[j]}
 tmp[b]=Math.sqrt(Math.max(0,t));
 data[k+7]=0;
 for(let j=0;j<4;j++)data[k+7]|=Math.min(255,Math.max(0,Math.round(tmp[j]*128+128)))<<(j*8);
 data[k+6]=byte(12)|(byte(13)<<8)|(byte(14)<<16)|(byte(15)<<24);
 for(let j=0;j<8;j++)data[k+8+(j>>2)]|=byte(17+j)<<(8*(j&3));
 pos[k+10]=Math.pow(2,(l&63)/6-8)/127;
}
return {data,n,ht};
}
let {data,n,ht}=await loadPart('core');
let pos=new Float32Array(data.buffer);
gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
for(const p of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST);
gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32UI,3072,ht,0,gl.RGBA_INTEGER,gl.UNSIGNED_INT,data);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.vertexAttribIPointer(0,1,gl.UNSIGNED_INT,0,0);gl.vertexAttribDivisor(0,1);gl.enableVertexAttribArray(0);
const counts=new Uint32Array(131072);let ids=new Uint32Array(n),bins=new Uint32Array(n);
const coreCount=n; function sort(z,eye){const limit=auto?coreCount:n;
 counts.fill(0);const base=dot(z,eye);
 for(let i=0,k=0;i<limit;i++,k+=12){
  let d=pos[k]*z[0]+pos[k+1]*z[1]+pos[k+2]*z[2]-base;
  if(d<=.09){bins[i]=0;continue}
  const bin=Math.min(131071,1+Math.floor(d<14?d*8192:114688+16382*(1-14/d)));counts[bin]++;bins[i]=bin;
 }
 let size=0;
 for(let j=1;j<counts.length;j++){let c=counts[j];counts[j]=size;size+=c}
 for(let i=0;i<limit;i++)if(bins[i])ids[counts[bins[i]]++]=i;
 gl.bufferData(gl.ARRAY_BUFFER,ids,gl.DYNAMIC_DRAW);return size;
}
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),add=(a,b,t)=>a.map((x,i)=>x+b[i]*t);
const norm=a=>a.map(x=>x/Math.hypot(...a)),cross=(a,b)=>a.map((_,i)=>a[(i+1)%3]*b[(i+2)%3]-a[(i+2)%3]*b[(i+1)%3]);
const current=0,zoom=1;
// Accumulate premultiplied contributions in half floats when supported.
let fb=null,resolveProgram=null;
if(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')){
 const rt=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,rt);
 gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA16F,canvas.width,canvas.height);
 for(const p of [gl.TEXTURE_MAG_FILTER,gl.TEXTURE_MIN_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST);
 fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,rt,0);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)fb=null;
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.activeTexture(gl.TEXTURE0);
 if(fb){
  resolveProgram=gl.createProgram();
  const resolveShader=(type,body)=>{
   const sh=gl.createShader(type);gl.shaderSource(sh,'#version 300 es\nprecision highp float;\n'+body);
   gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
   gl.attachShader(resolveProgram,sh)
  };
  resolveShader(gl.VERTEX_SHADER,'void main(){gl_Position=vec4(float((gl_VertexID<<1)&2)*2.-1.,float(gl_VertexID&2)*2.-1.,0.,1.);}');
  resolveShader(gl.FRAGMENT_SHADER,'uniform highp sampler2D src;out vec4 c;void main(){c=vec4(texelFetch(src,ivec2(gl_FragCoord.xy),0).rgb,1.);}');
  gl.linkProgram(resolveProgram);if(!gl.getProgramParameter(resolveProgram,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(resolveProgram));
  gl.useProgram(resolveProgram);gl.uniform1i(gl.getUniformLocation(resolveProgram,'src'),1);
  gl.useProgram(program);
 }
}
function draw(){

 const c=scenes[current],z=norm(add(add(c.z,c.x,-dx),c.y,-dy)),x=norm(cross(c.y,z)),y=cross(z,x);
 let eye=add(c.eye,add(c.z,z,-1),c.distance);
 if(full){
  eye=add(add(add(eye,x,c.distance*panX),y,c.distance*Math.min(panY,scene.name==="open" ? .056-.047*clamp((panX+.28*dx-.055)/.115,0,1) : .061)),z,c.distance*Math.max(dolly,scene.name==="open" ? -.03 : -.071));
 }
 const count=sort(z,eye);
 gl.uniformMatrix3fv(loc('R'),false,[0,1,2].flatMap(i=>[x[i],y[i],z[i]]));
 gl.uniform1f(loc('cutoff'),scene.index===5 ? .55 : .09);gl.uniform3fv(loc('eye'),eye);gl.uniform1f(loc('f'),c.f*canvas.width*zoom);gl.uniform2f(loc('res'),canvas.width,canvas.height);
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,count);
 if(fb){
   gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.BLEND);gl.useProgram(resolveProgram);
   gl.drawArrays(gl.TRIANGLES,0,3);gl.useProgram(program);gl.enable(gl.BLEND);
 }
}

 render=(u,v)=>{
  const ox=dx,oy=dy;
  if(!full){dx=clamp(u,-.07,.07);dy=clamp(v,-.018,.018)}
  draw();dx=ox;dy=oy
 };
 let loading=false;
 extend=async()=>{
  if(loading||full)return;
  loading=true;

  try{
   const extra=await loadPart('more');
   const total=n+extra.n;
   const combined=new Uint32Array(Math.ceil(total/1024)*12288);
   combined.set(data.subarray(0,n*12));combined.set(extra.data.subarray(0,extra.n*12),n*12);
   data=combined;pos=new Float32Array(data.buffer);n=total;
   ids=new Uint32Array(n);bins=new Uint32Array(n);
   gl.activeTexture(gl.TEXTURE0);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32UI,3072,Math.ceil(n/1024),0,gl.RGBA_INTEGER,gl.UNSIGNED_INT,data);
   canvas.dataset.count=n;full=true;request();
  }catch(e){console.warn(e)}
  finally{loading=false}
 };
 draw();
 if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL');
 area.removeAttribute('aria-hidden');canvas.tabIndex=0;canvas.classList.add('ready');canvas.dataset.count=n;
 request()
}
})();
