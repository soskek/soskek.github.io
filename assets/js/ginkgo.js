// The 3D scene supplies a launch point. Only airborne leaves are animated.
// Each title has one static strip for its pile, independent of the leaf count.
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const header = document.getElementById("leaves");
const pick = (a,b) => a + Math.random() * (b-a);
const choose = a => a[Math.floor(Math.random()*a.length)];
const bound = (x,min,max) => Math.max(min,Math.min(max,x));
const smooth = x => bound(x,0,1)**2 * (3-2*bound(x,0,1));
const measure = document.createElement("canvas").getContext("2d");
const papers = [], flights = new Set();
const limit = 1000, stripHeight = 32, pad = 13;
let previous, timer, nextAt, total = 0;

function destination() {
    let best, score = Infinity, count = 0;
    for (const paper of papers) {
        const rect = paper.title.getBoundingClientRect();
        if (!rect.width || rect.top < Math.min(155, innerHeight*.23)) continue;
        if (++count > 10 && rect.top > innerHeight+220) break;
        const n = paper.pile.length + paper.incoming;
        if (n >= Math.max(36, Math.floor(rect.width/6))) continue;
        const weight = (rect.top < innerHeight-20 ? 1.55 : 1) /
            ((n+1)**1.8 * (paper === previous ? 8 : 1));
        const rank = -Math.log(1-Math.random())/weight;
        if (rank < score) { best = paper; score = rank; }
    }
    return best;
}

// Cache only local measurements. Document coordinates can change on scroll.
function line(paper) {
    if (paper.line) return paper.line;
    const title = paper.title, style = getComputedStyle(title);
    const bounds = title.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(title.firstChild);
    const box = range.getClientRects()[0] || bounds;
    measure.font = [style.fontWeight,style.fontSize,style.fontFamily].join(" ");
    const m = measure.measureText("H");
    const top = Number.isFinite(m.fontBoundingBoxAscent)
        ? box.top + (box.height+m.fontBoundingBoxAscent-m.fontBoundingBoxDescent)/2
            - m.actualBoundingBoxAscent
        : box.top + (box.height-parseFloat(style.fontSize)*.72)/2;
    // A run of short lowercase letters sits below the cap line. Cache the
    // taller glyphs on the first line once, including after text wraps.
    const tall = [];
    const text = title.firstChild;
    for (const match of text.data.matchAll(/[A-Z0-9bdfhijklt()]+/g)) {
        range.setStart(text,match.index);
        range.setEnd(text,match.index+match[0].length);
        const r = range.getClientRects()[0];
        if (!r) continue;
        if (r.top > box.top+1) break;
        tall.push([r.left-box.left,r.right-box.left]);
    }
    const gap = bound(m.actualBoundingBoxAscent-measure.measureText("x").actualBoundingBoxAscent,0,2.5);
    paper.line = {width:Math.max(20,box.width), top:top-bounds.top, tall, gap};
    return paper.line;
}

function landing(paper,leaf) {
    const {width,top,tall,gap} = line(paper);
    const x = 5 + leaf.slot*(width-10);
    let depth = 0;
    for (const other of paper.pile) {
        if (other === leaf) break;
        depth += Math.max(0, 1-Math.abs(other.x-x)/13);
    }
    // A fallen fan lies on its side. Project the fan's outline and stem onto
    // the vertical axis so the lowest edge touches the pile, not always the tip.
    const a = leaf.angle*Math.PI/180;
    const sin = Math.abs(Math.sin(a)), cos = Math.cos(a);
    const bottom = Math.max(8.5*cos, 9*sin-3*cos, 5*sin-8*cos, 5*sin+cos);
    const squash = leaf.squash * (depth > .6 ? .9 : 1);
    const radius = 5*leaf.size;
    const onTall = tall.some(([left,right]) => x+radius >= left && x-radius <= right);
    const overlap = 2.1 + (onTall ? 0 : gap);
    const y = top+overlap-bottom*leaf.size*squash-Math.min(7,depth*3.3);
    return {x,y,squash};
}

function target(paper,leaf) {
    const pos = landing(paper,leaf);
    const r = paper.title.getBoundingClientRect();
    return {...pos,x:pos.x+r.left+scrollX,y:pos.y+r.top+scrollY};
}

function freeSlot(paper) {
    const width = line(paper).width;
    let best, score = Infinity;
    for (let i=0; i<5; i++) {
        const slot = Math.random(), x = 5+slot*(width-10);
        let overlap = Math.random();
        for (const leaf of paper.pile) overlap += Math.max(0,1-Math.abs(leaf.x-x)/13);
        if (overlap < score) { best = slot; score = overlap; }
    }
    return best;
}

function pose(x,y,angle,size,fold=1,squash=1) {
    return 'translate3d('+(x-9).toFixed(2)+'px,'+(y-8.5).toFixed(2)+
        'px,0) scaleY('+squash.toFixed(3)+') rotate('+angle.toFixed(2)+'deg) scale('+
        size.toFixed(3)+','+(size*fold).toFixed(3)+')';
}

function node(tag) {
    const el = document.createElement(tag);
    el.setAttribute("aria-hidden","true");
    el.style.cssText = "display:block;position:absolute;top:0;left:0;width:18px;height:17px;" +
        "margin:0;padding:0;pointer-events:none;user-select:none;transform-origin:50% 50%;";
    return el;
}

function fan(rgb, detailed, leaf = node("canvas")) {
    const [r,g,b] = rgb;
    const shade = (light,amount) => 'rgb(' + [r,g,b].map(x =>
        Math.round(x + (light-x)*amount)).join(',') + ')';
    const gold = shade(255,.07), amber = shade(55,.22), stem = shade(25,.48);
    if (leaf.width !== (detailed ? 72 : 13)) leaf.width = detailed ? 72 : 13;
    if (leaf.height !== (detailed ? 68 : 12)) leaf.height = detailed ? 68 : 12;
    const ctx = leaf.getContext("2d");
    ctx.clearRect(0,0,leaf.width,leaf.height);
    if (detailed) {
        // Draw at 4x while turning, then resolve to the tiny pixel fan at rest.
        ctx.scale(4,4);
        ctx.lineCap = "round";
        ctx.strokeStyle = stem;
        ctx.lineWidth = .72;
        ctx.beginPath();
        ctx.moveTo(8.2,16.6);
        ctx.quadraticCurveTo(9.4,14.5,9,10.8);
        ctx.stroke();

        const wash = ctx.createRadialGradient(9,12,1,9,12,12);
        wash.addColorStop(0,amber);
        wash.addColorStop(.61,gold);
        wash.addColorStop(1,shade(255,.32));
        ctx.fillStyle = wash;
        ctx.beginPath();
        ctx.moveTo(9,12.1);
        ctx.bezierCurveTo(7.1,9.5,2.8,9.2,.45,5.9);
        ctx.quadraticCurveTo(.62,4.1,2.2,3.7);
        ctx.quadraticCurveTo(3,1.78,4.65,2.05);
        ctx.quadraticCurveTo(6.2,.48,7.9,1.35);
        ctx.quadraticCurveTo(8.15,4.3,9.2,5.9);
        ctx.quadraticCurveTo(9.8,3.9,10.15,1.3);
        ctx.quadraticCurveTo(11.7,.45,13.2,1.7);
        ctx.quadraticCurveTo(15.2,1.6,15.75,3.45);
        ctx.quadraticCurveTo(17.6,4.2,17.6,5.8);
        ctx.bezierCurveTo(15.7,9,11.3,8.9,9,12.1);
        ctx.closePath();
        ctx.fill();
        ctx.clip();
        ctx.strokeStyle = shade(48,.17);
        ctx.lineWidth = .68;
        ctx.stroke();
        for (const side of [-1,1]) {
            for (let i=1;i<=5;i++) {
                const dx = side*i;
                ctx.strokeStyle = i%2 ? shade(255,.41) : shade(70,.16);
                ctx.lineWidth = i%2 ? .42 : .3;
                ctx.beginPath();
                ctx.moveTo(9,11.8);
                ctx.quadraticCurveTo(9+dx*.58,7,9+dx*2.65,1);
                ctx.stroke();
            }
        }
    } else {
        leaf.style.imageRendering = "pixelated";
        const colors = {a:shade(255,.27),b:gold,c:amber,d:stem};
        [
            "...aaa.aaa...", ".aabba.bbaa..", ".abbbb.bbbba.",
            "abbbbbcbbbbba", "bbbcbbcbbcbbb", ".bbbcbbbccbc.",
            "...bbcbbcc...", ".....ccc.....", "......c......",
            "......d......", "......d......", "......d......"
        ].forEach((row,y) => [...row].forEach((k,x) => {
            if (k !== ".") { ctx.fillStyle=colors[k];ctx.fillRect(x,y,1,1); }
        }));
    }
    return leaf;
}

// Reuse tiny stamps for reflow. The four default colours cover most leaves.
const stamps = new Map();
function stamp(rgb) {
    const key = rgb.join(",");
    if (!stamps.has(key)) {
        if (stamps.size >= 48) stamps.delete(stamps.keys().next().value);
        stamps.set(key,fan(rgb,false));
    }
    return stamps.get(key);
}
function paint(paper,leaf,bitmap) {
    const ctx = paper.strip.getContext("2d");
    ctx.save();
    ctx.translate(leaf.x+pad, leaf.y+20);
    ctx.scale(leaf.size,leaf.size*leaf.flatten);
    ctx.rotate(leaf.angle*Math.PI/180);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(bitmap || stamp(leaf.rgb),-9,-8.5,18,17);
    ctx.restore();
}

function prepareStrip(paper) {
    const width = Math.ceil(line(paper).width)+2*pad;
    const strip = paper.strip ||= node("canvas");
    Object.assign(strip.style,{top:"-20px",left:-pad+"px",width:width+"px",height:stripHeight+"px"});
    const ratio = devicePixelRatio > 1 ? 2 : 1;
    if (strip.width !== width*ratio || strip.height !== stripHeight*ratio) {
        strip.width = width*ratio;
        strip.height = stripHeight*ratio;
        strip.getContext("2d").scale(ratio,ratio);
    } else strip.getContext("2d").clearRect(0,0,width,stripHeight);
    strip.style.imageRendering = "auto";
    if (!strip.isConnected) paper.title.append(strip);
}

function redraw(paper) {
    prepareStrip(paper);
    for (const leaf of paper.pile) {
        const {x,y,squash} = landing(paper,leaf);
        Object.assign(leaf,{x,y,flatten:squash});
        paint(paper,leaf);
    }
}

function settle(flight) {
    if (!flights.delete(flight)) return;
    const {paper,leaf,holder,pixel} = flight;
    paper.incoming--;
    flight.animation.cancel();
    holder.remove();
    const {x,y,squash} = landing(paper,leaf);
    Object.assign(leaf,{x,y,flatten:squash});
    if (!paper.strip) prepareStrip(paper);
    paper.pile.push(leaf);
    paint(paper,leaf,pixel);
}

// Compute a short trajectory once. Time is in seconds, velocity in CSS px/s.
// Vertical drag brings the leaf towards a terminal speed. Rolling edge-on
// reduces drag, so the speed and projected area change together.
function glide(leaf,source,end,gust) {
    const path = [];
    const direction = Math.sign(end.x-source.x) || 1;
    const period = pick(3.4,4.35), phase = pick(-.62,.62);
    const speed = pick(119,143), amplitude = pick(74,101);
    const release = source.inside ? 1.48 : 0;
    let x = source.x, y = source.y;
    let vx = source.vx ?? direction*pick(10,35), vy = source.vy ?? 35;
    let angle = source.angle ?? direction*22;
    let roll = source.spin ?? 0;
    const dt = .04, gravity = 385;
    if (release) {
        // Lift out of the canopy, then pass the outgoing velocity to the fall.
        const rise = Math.min(y-12, pick(57,79));
        const reach = direction*pick(54,78);
        for (let i=0;i<37;i++) {
            const t = i/37;
            path.push({time:t*release,x:x+reach*t*t,
                y:y-rise*Math.sin(Math.PI*t),angle:direction*(-32+54*smooth(t)),
                size:.58+1.02*smooth(t),fold:.72+.23*t,squash:1,opacity:smooth(t*4)});
        }
        x += reach;
        vx = 2*reach/release;
        vy = rise*Math.PI/release;
    }
    const start = path.length;
    if (gust) {
        // The impulse decays over a few tenths of a second. A near-horizontal
        // sweep lifts a resting leaf. A downward sweep can push it straight down.
        const up = Math.max(0,y-end.y);
        const sideways = Math.abs(gust.dx);
        const down = Math.max(0, gust.dy - (source.carry ? 88 : 0));
        const clearance = bound(44 + sideways*.39 - down*.31, 14, 142);
        // Launch even if the next ledge is lower. Preserve a downward push.
        const rise = Math.max(up+14, up+clearance - Math.max(0,vy)*.09);
        const launch = Math.sqrt(2*gravity*rise)+gravity*dt/2;
        vy = down>sideways*1.5 && end.y-y>65 ? Math.min(235,vy+down*.62) : -launch;
        roll = bound(roll*.55 + gust.dx*.14,-60,60);
    }
    const top = Math.max(0,scrollY-65);
    const frequency = 2*Math.PI/period;
    let t = 0;
    // Airborne position is integrated independently of the landing angle.
    // Keep the final partial step so a gust cannot pass through the title.
    for (let i=0;i<800;i++) {
        const wave = phase+frequency*t+.14*Math.sin(1.1*t);
        const flutter = Math.sin(wave);
        const fold = 1-.29*flutter**2;
        const open = smooth(t/.64);
        const size = source.size ?? (release ? 1.6 : leaf.size);
        path.push({time:release+t,x,y,angle,opacity:1,
            size:size+(leaf.size-size)*smooth(t/(release?1.65:.65)),
            fold:(source.fold ?? (release ? .95 : fold))*(1-open)+fold*open,
            squash:(source.squash ?? 1)*(1-open)+open});
        const oldY = y;
        const terminal = speed*(1.22-.32*fold);
        const breeze = amplitude*Math.cos(wave)*direction*(gust ? .68 : 1);
        vx += (breeze-vx)*(1-Math.exp(-dt/.38));
        vy += vy < 0 ? gravity*dt : (terminal-vy)*(1-Math.exp(-dt/.28));
        const tilt = 26*Math.cos(wave-.48)*direction + vx*.10;
        // A single broad bank per swing, without a spring overshoot.
        roll += (9*(tilt-angle)-6*roll)*dt;
        roll = bound(roll,-92,92);
        angle += roll*dt;
        x += vx*dt;
        y += vy*dt;
        if (vy > 0 && y>=end.y) {
            const part = bound((end.y-oldY)/(y-oldY),0,1);
            t += dt*part;
            x -= vx*dt*(1-part);
            break;
        }
        t += dt;
    }
    const duration = Math.max(dt,t);
    // For a normal drop, a steady wind carries the leaf across the page.
    // A mouse gust instead spends most of its momentum early in the arc.
    const drift = end.x-x;
    const tail = Math.min(1.35,duration*.8);
    // Ramp the crosswind up smoothly so a gust does not reset lateral speed.
    const travel = s => gust ? 1-(1+s/.52)*Math.exp(-s/.52)
        : s+.48*Math.expm1(-s/.48);
    const progress = s => travel(s)/travel(duration);
    const speedX = vx + drift*(1-progress(duration-.03))/.03;
    const slide = bound(speedX*.045,-5,5);
    // Let the fan settle on the side it already leans towards. Mirroring
    // leaves the contact height unchanged and avoids an abrupt half-turn.
    const lean = path.find(f=>f.time >= release+duration-tail*.65)?.angle ?? angle;
    leaf.angle = Math.abs(leaf.angle)*Math.sign(lean || leaf.angle);
    const tip = Math.sign(leaf.angle)*pick(4,9);
    for (let i=start;i<path.length;i++) {
        const frame = path[i], elapsed = frame.time-release;
        const p = progress(elapsed);
        const turn = smooth((elapsed-duration+tail)/tail);
        frame.x = bound(frame.x+(drift-slide)*p,16,innerWidth-16);
        if (gust && frame.y<top) frame.y = top-12*Math.tanh((top-frame.y)/12);
        frame.y -= .7*turn;
        frame.angle += (leaf.angle-tip-frame.angle)*turn;
        frame.squash += (end.squash+.12-frame.squash)*turn;
        frame.fold += (1-frame.fold)*turn;
    }
    const contact = release+duration;
    // Touch down on the edge, tip over and slide a few pixels. No preset bounce.
    path.push({time:contact,x:end.x-slide,y:end.y-.7,angle:leaf.angle-tip,
        size:leaf.size,fold:1,squash:end.squash+.12,opacity:1});
    for (const s of [.045,.095,.16,.24,.34]) {
        const decay = (1-s/.34)**2;
        path.push({time:contact+s,x:end.x-slide*(1-s/.34)**3,y:end.y-.7*Math.max(0,decay),
            angle:leaf.angle-tip*decay,size:leaf.size,fold:1,
            squash:end.squash+.12*decay,opacity:1});
    }
    return path;
}

function fly(paper,leaf,source,gust) {
    const holder = source.carry?.holder ?? node("span");
    const pixel = source.carry?.pixel ?? fan(leaf.rgb,false);
    if (!source.carry) {
        holder.style.zIndex = "3";
        holder.append(pixel);
        document.body.append(holder);
    }
    const path = glide(leaf,source,target(paper,leaf),gust);
    const duration = path.at(-1).time;
    // Keep the outline smooth during flight. The final turn into the paper
    // restores the same pixel art as the other little illustrations.
    const detailed = source.carry?.detailed ?? fan(leaf.rgb,true);
    if (!source.carry) holder.append(detailed);
    const initial = source.carry ? Number(getComputedStyle(detailed).opacity) :
        (gust ? 0 : 1);
    const fade = Math.min(.6, duration*.42);
    const offsets = [0, .19, 1-fade/duration, 1-.13/duration, 1];
    for (const el of [detailed,pixel]) {
        for (const animation of el.getAnimations()) animation.cancel();
        const opacity = el === detailed ? [initial,1,1,0,0] : [1-initial,0,0,1,1];
        el.animate({opacity,offset:offsets},{duration:duration*1000,fill:"forwards"});
    }
    const frames = path.map(f=>({offset:f.time/duration,opacity:f.opacity,
        transform:pose(f.x,f.y,f.angle,f.size,f.fold,f.squash)}));
    paper.incoming++;
    const animation = holder.animate(frames,{duration:duration*1000,fill:"forwards"});
    const flight = {holder,pixel,detailed,paper,leaf,animation,path};
    flights.add(flight);
    animation.onfinish = () => settle(flight);
}

// Sample the interrupted arc only when the mouse actually reaches a leaf.
function movingLeaf(f,x,y) {
    const t = f.animation.currentTime/1000;
    let i = 1;
    while (i<f.path.length-1 && f.path[i].time<t) i++;
    const a = f.path[i-1], b = f.path[i];
    const dt = Math.max(.001,b.time-a.time);
    const mix = key => a[key]+(b[key]-a[key])*bound((t-a.time)/dt,0,1);
    return {x,y,carry:f,angle:mix("angle"),fold:mix("fold"),size:mix("size"),
        squash:mix("squash"),vx:bound((b.x-a.x)/dt,-360,360),
        vy:bound((b.y-a.y)/dt,-360,360),spin:bound((b.angle-a.angle)/dt,-400,400)};
}

function drop() {
    if (total >= limit) return false;
    const paper = destination();
    if (!paper) return false;
    const slot = freeSlot(paper);
    const destX = paper.title.getBoundingClientRect().left + slot*line(paper).width;
    const rect = header.getBoundingClientRect();
    const inside = rect.bottom > 32;
    const point = inside && header.goldenPoint?.(destX);
    const side = destX < innerWidth*.5 ? 1 : -1;
    const source = {inside,x:point?.x ?? destX+side*Math.min(innerWidth*.18,pick(40,160)),
        y:inside ? (point?.y ?? rect.height*.69) : scrollY-15};
    const leaf = {slot, size:pick(.76,1.04), squash:pick(.54,.82),
        angle:pick(60,155)*(Math.random()<.5?1:-1),
        rgb:point?.rgb ?? choose([[218,151,32],[239,180,43],[223,169,67],[201,132,31]])};
    previous = paper;
    total++;
    fly(paper,leaf,source);
    return true;
}

// A mouse sweep creates one impulse, not an attraction to a stationary cursor.
// Reuse the actual leaf, so playing with a pile never increases the total.
function redirect(leaf,source,gust) {
    const aimX = source.x+gust.dx+(source.vx ?? 0)*.20;
    const aimY = source.y+gust.dy+(source.vy ?? 0)*.18;
    let best, score = Infinity;
    for (const paper of papers) {
        const rect = paper.title.getBoundingClientRect();
        if (rect.top < 10 || rect.top > innerHeight+280 || !rect.width) continue;
        const left = rect.left+scrollX, width = line(paper).width;
        const x = bound(aimX,left+5,left+width-5);
        const y = rect.top+scrollY;
        const cost = Math.abs(y-aimY)+Math.abs(x-aimX)*.55;
        if (cost < score) { best = {paper,slot:(x-left-5)/(width-10)};score=cost; }
    }
    if (!best) return false;
    leaf.slot = best.slot;
    leaf.angle = pick(67,146)*(gust.dx>0?1:-1);
    fly(best.paper,leaf,source,gust);
    return true;
}

let last, cooldown = 0, segment, windFrame;
function mouse(event) {
    if (event.pointerType !== "mouse" || event.buttons || motion.matches || !total) {
        last = null;
        return;
    }
    const point = {x:event.clientX,y:event.clientY,t:event.timeStamp};
    if (last && point.t-last.t < 150 && point.t >= cooldown) {
        segment ||= {from:last};
        segment.to = point;
        windFrame ||= requestAnimationFrame(blow);
    }
    last = point;
}

function blow() {
    windFrame = 0;
    const {from,to} = segment;
    segment = null;
    if (motion.matches || document.hidden || window.getSelection()?.type === "Range") return;
    const dx = to.x-from.x, dy = to.y-from.y;
    const length = Math.hypot(dx,dy), speed = length/Math.max(9,to.t-from.t);
    if (length < 3 || speed < .29) return;
    const distance = (x,y) => {
        const t = bound(((x-from.x)*dx+(y-from.y)*dy)/(length*length),0,1);
        return Math.hypot(x-from.x-t*dx,y-from.y-t*dy);
    };
    const impulse = (power,gravity) => {
        const travel = bound(55+speed*145,65,270)*power;
        return {dx:dx/length*travel,dy:dy/length*travel+gravity};
    };
    // The browser runs ordinary flight with keyframes. Only sample a moving
    // leaf's position when the mouse moves, never once per frame at rest.
    for (const f of flights) {
        const rect = f.holder.getBoundingClientRect();
        const x = rect.left+rect.width/2, y = rect.top+rect.height/2;
        const near = distance(x,y);
        if (near > 86 || y < 0 || y > innerHeight) continue;
        const source = movingLeaf(f,x+scrollX,y+scrollY);
        if (!redirect(f.leaf,source,impulse(1-near/120,88))) continue;
        flights.delete(f);
        f.paper.incoming--;
        f.animation.cancel();
        cooldown = to.t+570;
        return;
    }
    // A settled leaf needs a faster, direct flick. Hit-test only the nearby title.
    if (speed < .48 || length < 5) return;
    const samples = bound(Math.ceil(length/18),1,8);
    for (let i=0;i<=samples;i++) {
        const t = i/samples;
        const title = document.elementFromPoint(from.x+dx*t,from.y+dy*t+14)?.closest("h3");
        if (!title) continue;
        const paper = papers.find(p=>p.title===title);
        if (!paper?.pile.length) continue;
        const rect = title.getBoundingClientRect();
        for (let i=paper.pile.length-1;i>=0;i--) {
            const leaf = paper.pile[i], x = rect.left+leaf.x, y = rect.top+leaf.y;
            if (distance(x,y)>10) continue;
            if (!redirect(leaf,{x:x+scrollX,y:y+scrollY,angle:leaf.angle,
                squash:leaf.flatten,vx:0,vy:0},impulse(1,0))) return;
            paper.pile.splice(i,1);
            redraw(paper);
            cooldown = to.t+570;
            return;
        }
    }
}

function reflow() {
    for (const f of [...flights]) settle(f);
    for (const paper of papers) paper.line = null;
    for (const paper of papers) if (paper.pile.length) line(paper);
    for (const paper of papers) if (paper.pile.length) redraw(paper);
}

function schedule() {
    clearTimeout(timer);
    if (document.hidden || motion.matches || total >= limit) return;
    timer = setTimeout(() => {
        if (!drop()) return;
        nextAt = performance.now() + (Math.random()<.19 ? pick(2200,4400) : pick(9200,15800));
        schedule();
    },Math.max(360,nextAt-performance.now()));
}

export async function scatter() {
    await document.fonts.ready;
    for (const title of document.querySelectorAll("#publications .paper-bibliography h3")) {
        if (title.firstChild?.nodeType !== Node.TEXT_NODE) continue;
        title.style.position = "relative";
        papers.push({title,pile:[],incoming:0});
    }
    nextAt = performance.now() + 1800;
    let resizeTimer, lastWidth = innerWidth, lastRatio = devicePixelRatio;
    window.addEventListener("pointermove",mouse,{passive:true});
    window.addEventListener("scroll",schedule,{passive:true});
    window.addEventListener("resize",()=>{
        // Mobile browser chrome changes viewport height while scrolling.
        if (innerWidth === lastWidth && devicePixelRatio === lastRatio) return;
        lastWidth = innerWidth;
        lastRatio = devicePixelRatio;
        clearTimeout(resizeTimer);
        clearTimeout(timer);
        resizeTimer = setTimeout(()=>{reflow();schedule()},130);
    });
    document.addEventListener("visibilitychange",()=>{
        last = null;
        for (const f of flights) {
            for (const anim of f.holder.getAnimations({subtree:true})) {
                if (document.hidden) anim.pause();
                else if (anim.playState === "paused") anim.play();
            }
        }
        schedule();
    });
    motion.addEventListener("change",()=>{reflow();schedule()});
    schedule();
}
