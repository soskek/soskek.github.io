(() => {
 const hero = document.querySelector('#leaves');
 const reduce = matchMedia('(prefers-reduced-motion: reduce)');
 const desktop = matchMedia('(min-width: 981px)');
 const layer = document.createElement('canvas');
 layer.id = 'flurries';
 layer.setAttribute('aria-hidden','true');
 layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;width:100%;height:100%;z-index:5;';
 const ctx = layer.getContext('2d');
 if (!ctx) return;
 const TAU = 2*Math.PI;
 const rand = (a,b) => a+(b-a)*Math.random();
 const clamp = (x,l,h) => Math.max(l,Math.min(h,x));
 let snow = [], ledges = [], piles = [], W,H,ratio,sky,prev=0,raf=0,time=0,measure=true;
 let next=0, lull=0, seeded=false;
 let enabled = !reduce.matches;
 const mouse = {x:-999,y:-999,v:0,last:-1};
 // A soft-edged flake for distant snow and two branching crystals for the near plane.
 function sprite(shape, paper) {
  const c=document.createElement('canvas'); c.width=c.height=96;
  const g=c.getContext('2d');g.translate(48,48);
  const rgb=paper?'117,161,190':'255,255,255';
  if(shape===0||shape===3) {
   let grad=g.createRadialGradient(0,0,0,0,0,46);
   grad.addColorStop(0,'rgba('+rgb+',1)');
   grad.addColorStop(shape===3 ? .18 : .50,'rgba('+rgb+',.9)');
   grad.addColorStop(1,'rgba('+rgb+',0)');
   g.fillStyle=grad;g.fillRect(-47,-47,94,94);
  } else {
   g.strokeStyle='rgb('+rgb+')';g.lineCap='round';g.lineWidth=shape===1?6:5;
   g.beginPath();
   for(let i=0;i<6;i++){
    g.moveTo(0,0);g.lineTo(0,-42);
    for(const u of (shape===1?[24]:[18,29])){
     const r=shape===1?10:8;g.moveTo(-r,-u-r*.86);g.lineTo(0,-u);g.lineTo(r,-u-r*.86);
    }
    g.rotate(TAU/6);
   }
   g.stroke();
  }
  return c;
 }
 const sprites=[false,true].map(p=>[0,1,2,3].map(i=>sprite(i,p)));
 const heads=[...document.querySelectorAll('#publications .paper-bibliography h3')];
 // A flake can catch only on ink. Read the upper contour of the first
 // line at twice CSS resolution and cache the result across scrolls.
 const mask=document.createElement('canvas');
 const ink=mask.getContext('2d',{willReadFrequently:true});
 function surface(el,i){
  const text=el.firstChild;
  if(!text||text.nodeType!==3)return null;
  const style=getComputedStyle(el),range=document.createRange();
  range.selectNodeContents(text);
  const r=range.getClientRects()[0];
  if(!r||r.width<5)return null;
  const w=Math.ceil(r.width*2),h=Math.ceil(r.height*2);
  mask.width=w;mask.height=h;
  ink.scale(2,2);
  ink.font=[style.fontWeight,style.fontSize,style.fontFamily].join(' ');
  ink.letterSpacing=style.letterSpacing==='normal'?'0px':style.letterSpacing;
  const m=ink.measureText('H');
  const asc=m.fontBoundingBoxAscent??parseFloat(style.fontSize)*.85;
  const desc=m.fontBoundingBoxDescent??parseFloat(style.fontSize)*.22;
  const baseline=(r.height+asc-desc)/2;
  ink.fillText(text.data.trim().replace(/\s+/g,' '),0,baseline);
  const rgba=ink.getImageData(0,0,w,h).data;
  const edge=new Int16Array(w).fill(-1);
  for(let x=1;x<w-1;x++)for(let y=0;y<baseline*2-5;y++){
   if(rgba[4*(x+w*y)+3]<82)continue;
   edge[x]=y;break
  }
  return {x:r.left,y:r.top+scrollY,w,edge,i}
 }
 function perch(line,k){
  const {edge,w}=line;
  if(k<1||k>=w-1||edge[k]<0)return;
  let a=k,b=k;
  while(a>0&&k-a<7&&edge[a-1]>=0&&Math.abs(edge[a-1]-edge[k])<=2)a--;
  while(b<w-1&&b-k<7&&edge[b+1]>=0&&Math.abs(edge[b+1]-edge[k])<=2)b++;
  if(b-a<2)return;
  return {x:(a+b)*.25,y:Math.min(...edge.subarray(a,b+1))*.5,r:Math.min(3.9,(b-a+1)*.25+.5)}
 }
 function deposit(x,y,r,a,depth){
  ctx.save();ctx.translate(x,y+.32);ctx.scale(r,depth);
  ctx.globalAlpha=a*.78;
  ctx.fillStyle='#9dbed2';
  ctx.beginPath();ctx.moveTo(-1,0);ctx.quadraticCurveTo(-.82,-.82,-.23,-.92);
  ctx.bezierCurveTo(.45,-1.1,.79,-.65,1,-.02);
  ctx.quadraticCurveTo(.34,.33,-1,0);ctx.fill();
  ctx.fillStyle='#eefaff';
  ctx.beginPath();ctx.moveTo(-1,-.19);ctx.bezierCurveTo(-.72,-1.4,.56,-1.45,.98,-.21);
  ctx.quadraticCurveTo(.08,-.5,-1,-.19);ctx.fill();
  ctx.restore()
 }
 function geometry() {
  W=document.documentElement.clientWidth;H=innerHeight;ratio=Math.min(2,devicePixelRatio||1);
  layer.width=Math.floor(W*ratio);layer.height=Math.floor(H*ratio);
  ctx.setTransform(ratio,0,0,ratio,0,0);
  sky=hero.getBoundingClientRect().bottom+scrollY;
  ledges=heads.map(surface);
  piles=[];
  measure=false;
 }
 function flake(seed=false){
  const z=Math.random(), kind=Math.random();
  // Keep the soft foreground flakes at 8.5%, with at most one crystal in flight.
  const crystal=kind<.005&&!snow.some(s=>s.shape===1||s.shape===2);
  const soft=kind>=.005&&kind<.09;
  const size=crystal?rand(10,16):soft?rand(7,12):2+4.5*z*z;
  const shape=crystal?(Math.random()<.55?1:2):soft?3:0;
  const phase=rand(0,TAU);
  return {x:rand(-36,W+36),y:seed?rand(0,H):-18,phase,shape,size,z,
   v:23+z*28+rand(0,14),spin:rand(-.54,.54),a:rand(.66,1),speed:rand(.7,1.6),
   fade:rand(.68,1),u:0,up:0};
 }
 function puff(p){
   const s=flake();
   s.x=p.x;s.y=p.y;s.u=rand(-62,62)+mouse.v*.23;s.up=rand(47,86);
   s.size=rand(3,6);s.shape=0;s.fade=1;s.life=rand(.6,1.4);
   snow.push(s);
 }
 function advance(dt) {
  const top=sky-scrollY, fluid=Math.sin(time*.69)*5+Math.sin(time*.31+.7)*9;
  const visible=ledges.filter(t=>t&&t.y>scrollY&&t.y<scrollY+H);
  const cursor=time-mouse.last<.35;
  for(let i=piles.length-1;i>=0;i--){
   const p=piles[i],l=ledges[p.i];
   const x=l.x+p.x,y=l.y+p.y-scrollY;
   const sweep=cursor&&Math.hypot(mouse.x-x,mouse.y-y)<48;
   if(sweep||time>p.end){
    if(sweep&&snow.length<85)puff({x,y});
    piles.splice(i,1);continue
   }
   if(y<0||y>H)continue;
   const a=clamp((p.end-time)/4,0,1),growth=clamp((time-p.start)/.42,0,1);
   deposit(x,y,p.r*(.68+.32*growth),a,p.height*(.7+.3*growth)*Math.sqrt(a));
  }
  for(let i=snow.length-1;i>=0;i--){
   const s=snow[i],phase=s.phase+time*s.speed;
   const oldY=s.y;
   if(cursor){
    const r=Math.hypot(mouse.x-s.x,mouse.y-s.y);
    if(r<96)s.u+=dt*(1-r/96)*(mouse.v+3*(s.x-mouse.x));
   }
   s.x+=dt*(fluid*(.7+s.z)+Math.sin(phase)*12+Math.cos(.42*phase)*7+s.u);
   s.u*=Math.exp(-2.4*dt);s.up*=Math.exp(-1.7*dt);
   s.y+=dt*(s.v+Math.sin(1.33*phase)*4-s.up);
   if(s.x<-42)s.x+=W+84;if(s.x>W+42)s.x-=W+84;
   if(s.life!==undefined){s.life-=dt;if(s.life<0){snow.splice(i,1);continue}}
   let landed=false;
   if(s.life===undefined&&piles.length<72){
    for(const l of visible){
     const y=l.y-scrollY;
     if(s.y<y-3||oldY>y+22)continue;
     const k=Math.round(2*(s.x-l.x));
     const spot=perch(l,k);
     if(!spot)continue;
     const contact=y+spot.y-Math.min(2,s.size*.23);
     if(oldY<=contact&&contact<s.y){
      const patch=piles.find(p=>p.i===l.i&&Math.abs(p.x-spot.x)<p.r+spot.r);
      if(patch){
       patch.height=Math.min(2.4,patch.height+.34);
       patch.end=time+rand(11,18);
      }else{
       piles.push({...spot,i:l.i,height:rand(.9,1.55),start:time,end:time+rand(11,18)});
      }
      landed=true;break
     }
    }
   }
   if(s.y>H+18||landed){snow.splice(i,1);continue}
   const onPage=clamp((s.y-top+4)/22,0,1);
   const opacity=onPage*(s.shape===1||s.shape===2 ? .45 : .28)*clamp((s.fade-.58)*3.3,0,1);
   const amount=(1-onPage)*(.71+.17*s.z)+opacity;
   if(amount<.01)continue;
   const size=s.size*(1.06-.16*onPage);
   ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.phase+s.spin*time);
   if(s.shape===1||s.shape===2)ctx.scale(.84+.16*Math.cos(phase*1.3),1);
   ctx.globalAlpha=amount*s.a*clamp((s.life??2)*2,0,1);
   ctx.drawImage(sprites[onPage>.28?1:0][s.shape],-size/2,-size/2,size,size);ctx.restore();
  }
  if(layer.dataset.settled!==String(piles.length))layer.dataset.settled=piles.length;
 }
 function paint(now){
  if(!enabled||document.hidden||!desktop.matches)return;
  raf=requestAnimationFrame(paint);
  if(now-prev<31&&prev)return;
  const dt=prev?Math.min(.07,(now-prev)/1000):0;prev=now;time+=dt;
  if(measure)geometry();
  // A light shower crossing the whole page. A landing no longer
  // spawns another flake immediately above the photograph.
  const count=clamp(Math.round(W*H/39000),14,48);
  if(!seeded){
   for(let i=0;i<count;i++)snow.push(flake(true));
   seeded=true;next=time+rand(.18,.55);lull=time+rand(7,12);
  }
  if(time>=lull){
   next=time+rand(3.5,5.5);
   lull=next+rand(9,15);
  }
  if(time>=next){
   if(snow.length<count*1.4)snow.push(flake());
   const rate=clamp(W/1440,.68,1.35)*(sky>scrollY?1:.78);
   next=time+rand(.25,.56)/rate;
  }
  ctx.clearRect(0,0,W,H);
  advance(dt);
 }
 function sync(){
  cancelAnimationFrame(raf);prev=0;
  if(!desktop.matches||!enabled){layer.remove();piles=[];snow=[];seeded=false;return}
  if(document.hidden)return;
  if(!layer.isConnected)document.body.append(layer);
  measure=true;raf=requestAnimationFrame(paint);
 }
 window.addEventListener('pointermove',e=>{
   mouse.v=clamp(e.movementX*16,-220,220);mouse.x=e.clientX;mouse.y=e.clientY;mouse.last=time
 },{passive:true});
 window.addEventListener('resize',()=>{measure=true},{passive:true});
 document.fonts.ready.then(()=>{measure=true});
 new ResizeObserver(()=>{measure=true}).observe(document.getElementById('main'));
 document.addEventListener('visibilitychange',sync);
 desktop.addEventListener('change',sync);
 reduce.addEventListener('change',()=>{enabled=!reduce.matches;sync()});
 sync();
})();
