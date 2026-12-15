/* ===== Silhouettes anatomiques (SVG généré) =====
   Une posture = des angles absolus (degrés, 0 = droite, 90 = bas) pour le tronc, la tête et chaque segment.
   La face antérieure de chaque segment est déduite de sa direction, ce qui place les muscles automatiquement. */
const MUSCLES = {
  ischios:   {label:'Ischio-jambiers', seg:'thigh', side:'post', t:[0.12,0.9], w:0.8, off:0.45},
  quadriceps:{label:'Quadriceps', seg:'thigh', side:'ant', t:[0.1,0.9], w:0.85, off:0.45},
  fessiers:  {label:'Grand fessier', seg:'trunk', side:'post', t:[-0.06,0.2], w:0.75, off:0.55},
  psoas:     {label:'Ilio-psoas', seg:'trunk', side:'ant', t:[0.0,0.42], w:0.45, off:0.2},
  adducteurs:{label:'Adducteurs', seg:'thigh', side:'mid', t:[0.04,0.65], w:0.7, off:0},
  mollets:   {label:'Triceps sural', seg:'shin', side:'post', t:[0.05,0.62], w:0.85, off:0.45},
  tibial:    {label:'Tibial antérieur', seg:'shin', side:'ant', t:[0.1,0.85], w:0.55, off:0.45},
  erecteurs: {label:'Érecteurs du rachis', seg:'trunk', side:'post', t:[0.12,0.96], w:0.38, off:0.62},
  dorsaux:   {label:'Grand dorsal', seg:'trunk', side:'post', t:[0.42,0.86], w:0.6, off:0.2},
  abdos:     {label:'Grand droit (abdominaux)', seg:'trunk', side:'ant', t:[0.2,0.66], w:0.42, off:0.62},
  obliques:  {label:'Obliques', seg:'trunk', side:'mid', t:[0.22,0.62], w:0.6, off:0},
  pectoraux: {label:'Pectoraux', seg:'trunk', side:'ant', t:[0.68,0.95], w:0.55, off:0.55},
  trapezes:  {label:'Trapèzes', seg:'trunk', side:'post', t:[0.8,1.06], w:0.55, off:0.6},
  deltoides: {label:'Deltoïdes', seg:'uarm', side:'mid', t:[-0.08,0.38], w:1.05, off:0},
  biceps:    {label:'Biceps brachial', seg:'uarm', side:'ant', t:[0.22,0.88], w:0.7, off:0.4},
  triceps:   {label:'Triceps brachial', seg:'uarm', side:'post', t:[0.15,0.88], w:0.75, off:0.4},
  avantbras: {label:"Fléchisseurs de l'avant-bras", seg:'farm', side:'ant', t:[0.05,0.7], w:0.7, off:0.35}
};
const SEGL = {trunk:72, shoulderAt:64, neck:12, thigh:56, shin:53, foot:20, uarm:40, farm:34, hand:13};
const PROF = {
  trunk:[[0,13,16],[0.15,12,15],[0.45,11,11.5],[0.72,15,12.5],[0.92,13,12],[1,9.5,10]],
  thigh:[[0,10,10.5],[0.35,9.5,9.5],[1,6.5,6.5]],
  shin:[[0,6,6.5],[0.28,5.5,7.5],[1,3.8,3.8]],
  foot:[[-0.22,3.4,3.6],[0,3.8,3.6],[1,2.4,2.2]],
  uarm:[[0,6.6,6.6],[0.3,6,6],[1,4.4,4.4]],
  farm:[[0,4.5,4.5],[0.3,4.5,4.2],[1,3,3]],
  hand:[[0,3,3],[1,2.4,2.4]],
  neck:[[0,5.5,5.5],[1,5,5]]
};
const FIG_UP = {trunk:1, neck:1};
const fv = {
  dir:a=>{const r=a*Math.PI/180;return [Math.cos(r),Math.sin(r)];},
  add:(a,b)=>[a[0]+b[0],a[1]+b[1]], mul:(a,k)=>[a[0]*k,a[1]*k], sub:(a,b)=>[a[0]-b[0],a[1]-b[1]]
};
function figSeg(kind,A,ang,len,layer,limb){
  const d=fv.dir(ang); const B=fv.add(A,fv.mul(d,len));
  const n = FIG_UP[kind] ? [-d[1],d[0]] : [d[1],-d[0]];
  return {kind,A,B,d,n,len,layer,limb};
}
function figBuild(p){
  const H=[0,0], segs=[], J={hip:H}, FO=[-2.5,-1.5];
  const tr=figSeg('trunk',H,p.trunk,SEGL.trunk,'body'); segs.push(tr);
  const S=fv.add(H,fv.mul(tr.d,SEGL.shoulderAt)); J.shoulder=S;
  const nb=fv.add(H,fv.mul(tr.d,SEGL.trunk-3));
  const nk=figSeg('neck',nb,p.neck??p.trunk,SEGL.neck,'body'); segs.push(nk);
  const ha=p.head??p.neck??p.trunk; const hd=fv.dir(ha);
  const hc=fv.add(nk.B,fv.mul(hd,8)); J.head=hc;
  const head={c:hc,ang:ha,d:hd,n:[-hd[1],hd[0]]};
  for(const side of ['n','f']){
    const off = side==='f'?FO:[0,0], layer = side==='f'?'far':'near';
    const lg=p['leg'+side.toUpperCase()]; let A=fv.add(H,off);
    const th=figSeg('thigh',A,lg[0],SEGL.thigh,layer,side); const sh=figSeg('shin',th.B,lg[1],SEGL.shin,layer,side); const ft=figSeg('foot',sh.B,lg[2],SEGL.foot,layer,side);
    segs.push(th,sh,ft); J['knee_'+side]=th.B; J['ankle_'+side]=sh.B; J['toe_'+side]=ft.B;
    const am=p['arm'+side.toUpperCase()]; A=fv.add(S,off);
    const ua=figSeg('uarm',A,am[0],SEGL.uarm,layer,side); const fa=figSeg('farm',ua.B,am[1],SEGL.farm,layer,side); const hn=figSeg('hand',fa.B,am[2],SEGL.hand,layer,side);
    segs.push(ua,fa,hn); J['elbow_'+side]=ua.B; J['wrist_'+side]=fa.B;
  }
  return {segs,J,head};
}
function profAt(kind,t){
  const P=PROF[kind]; if(t<=P[0][0]) return P[0]; if(t>=P[P.length-1][0]) return P[P.length-1];
  for(let i=1;i<P.length;i++){ if(t<=P[i][0]){ const a=P[i-1],b=P[i],k=(t-a[0])/(b[0]-a[0]); return [t,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]; } }
}
function segShape(s){
  const P=PROF[s.kind], ant=[], post=[];
  for(const [t,ra,rp] of P){ const c=fv.add(s.A,fv.mul(s.d,s.len*t)); ant.push(fv.add(c,fv.mul(s.n,ra))); post.push(fv.sub(c,fv.mul(s.n,rp))); }
  const pts=ant.concat(post.reverse());
  const r0=(P[0][1]+P[0][2])/2, r1=(P[P.length-1][1]+P[P.length-1][2])/2;
  const c0=fv.add(s.A,fv.mul(s.d,s.len*P[0][0])), c1=fv.add(s.A,fv.mul(s.d,s.len*P[P.length-1][0]));
  return {pts, circles: s.kind==='trunk' ? [[c0,r0*1.05],[c1,r1]] : [[c0,r0],[c1,r1]]};
}
function muscleShape(s,m){
  const sideSign = m.side==='ant'?1:m.side==='post'?-1:0;
  const pt=t=>{const pr=profAt(s.kind,t); const r=sideSign>0?pr[1]:sideSign<0?pr[2]:(pr[1]+pr[2])/2; return {c:fv.add(fv.add(s.A,fv.mul(s.d,s.len*t)),fv.mul(s.n,sideSign*r*m.off)), r};};
  const a=pt(m.t[0]), b=pt(m.t[1]), mid=pt((m.t[0]+m.t[1])/2);
  const hw=mid.r*m.w*0.5;
  return {p0:a.c,p1:b.c,mid:mid.c,n:s.n,hw};
}
const f2=v=>Math.round(v*10)/10;
function segRange(s,t0,t1){
  const ts=[t0,...PROF[s.kind].map(x=>x[0]).filter(t=>t>t0&&t<t1),t1], ant=[], post=[];
  for(const t of ts){ const pr=profAt(s.kind,t); const c=fv.add(s.A,fv.mul(s.d,s.len*t)); ant.push(fv.add(c,fv.mul(s.n,pr[1]*1.03))); post.push(fv.sub(c,fv.mul(s.n,pr[2]*1.03))); }
  return ant.concat(post.reverse());
}
function smoothD(pts,closed=true){
  const n=pts.length; if(n<3) return 'M'+pts.map(P).join('L')+(closed?'Z':'');
  let d='M'+P(pts[0]);
  const g=i=>pts[(i+n)%n];
  for(let i=0;i<(closed?n:n-1);i++){ const p0=g(i-1),p1=g(i),p2=g(i+1),p3=g(i+2);
    const c1=[p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6], c2=[p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6];
    d+=`C${P(c1)} ${P(c2)} ${P(p2)}`; }
  return d+(closed?'Z':'');
}
function P(p){return f2(p[0])+','+f2(p[1]);}

/* opts: {w,h,labels,mini,highlights:[{m,type:'s'|'e'}]} */
function renderFigure(pose,opts={}){
  const w=opts.w||320, h=opts.h||260, labels=!!opts.labels, mx=labels?124:0;
  const g=figBuild(pose.fig);
  const hl=opts.highlights||[];
  // transform
  const shapes=g.segs.map(s=>({s,sh:segShape(s)}));
  let xs=[],ys=[];
  for(const {sh} of shapes){ for(const p of sh.pts){xs.push(p[0]);ys.push(p[1]);} for(const [c,r] of sh.circles){xs.push(c[0]-r,c[0]+r);ys.push(c[1]-r,c[1]+r);} }
  xs.push(g.head.c[0]-12,g.head.c[0]+12); ys.push(g.head.c[1]-12,g.head.c[1]+12);
  const hm=pose.hammock; let hpts=[];
  if(hm){ hpts=hm.pts.map(([j,dx,dy])=>fv.add(g.J[j],[dx,dy])); for(const p of hpts){xs.push(p[0]);ys.push(p[1]);} }
  const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
  const bw=maxX-minX,bh=maxY-minY;
  const aerial=!!hm, floor=!aerial||pose.floor;
  const topPad = aerial?52:16, botPad = floor?20:18;
  const s=Math.min(1.2,(w-28)/bw,(h-topPad-botPad)/bh);
  let tx=mx+(w-bw*s)/2-minX*s, ty;
  if(floor) ty=(h-botPad)-maxY*s; else ty=topPad+((h-topPad-botPad)-bh*s)/2-minY*s;
  const T=p=>[p[0]*s+tx,p[1]*s+ty];
  const out=[];
  const W=w+2*mx;
  const vy0 = (labels&&!aerial) ? Math.max(0, Math.floor(minY*s+ty-40)) : 0;
  out.push(`<svg class="fig" viewBox="0 ${vy0} ${W} ${h-vy0}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${pose.fr}">`);
  // floor
  if(floor){ const gy=h-botPad+1; out.push(`<ellipse cx="${f2(mx+w/2)}" cy="${f2(gy+2)}" rx="${f2(Math.min(w*0.42,bw*s*0.6))}" ry="4" fill="var(--fig-shadow)"/>`); out.push(`<line x1="${mx+10}" y1="${f2(gy)}" x2="${mx+w-10}" y2="${f2(gy)}" stroke="var(--fig-ground)" stroke-width="1.2"/>`); }
  // hammock lines (behind)
  let hT=[];
  if(hm){
    hT=hpts.map(T); const a=hT[0], b=hT[hT.length-1]; const ax=(a[0]+b[0])/2; const ay=6;
    out.push(`<circle cx="${f2(ax)}" cy="${ay}" r="3" fill="var(--fig-outline)"/>`);
    for(const q of [a,b]) out.push(`<path d="M${f2(ax-1.2)},${ay} L${f2(ax+1.2)},${ay} L${f2(q[0]+3)},${f2(q[1])} L${f2(q[0]-3)},${f2(q[1])}Z" fill="var(--fabric)" opacity=".9"/>`);
  }
  const segPath=sh=>{ const tp=sh.pts.map(T); let d=`<path d="${smoothD(tp)}"/>`; for(const [c,r] of sh.circles){ const tc=T(c); d+=`<circle cx="${f2(tc[0])}" cy="${f2(tc[1])}" r="${f2(r*s)}"/>`; } return d; };
  const headPath=()=>{ const c=T(g.head.c); return {c, rx:11.5*s, ry:10*s, rot:g.head.ang}; };
  const muscleSvg=(seg,key,type,op)=>{
    const m=MUSCLES[key]; const ms=muscleShape(seg,m);
    const p0=T(ms.p0),p1=T(ms.p1),mid=T(ms.mid),hw=ms.hw*s, n=ms.n;
    const c1=[mid[0]+n[0]*hw*2,mid[1]+n[1]*hw*2], c2=[mid[0]-n[0]*hw*2,mid[1]-n[1]*hw*2];
    const col=type==='s'?'var(--m-stretch)':'var(--m-engage)', fib=type==='s'?'var(--m-stretch-l)':'var(--m-engage-l)';
    let svg=`<g opacity="${op}"><path d="M${P(p0)}Q${P(c1)} ${P(p1)}Q${P(c2)} ${P(p0)}Z" fill="${col}" stroke="var(--m-edge)" stroke-width="${f2(Math.max(.5,.7*s))}"/>`;
    if(!opts.mini){ for(const k of [-0.55,0,0.55]){ const c=[mid[0]+n[0]*hw*2*k,mid[1]+n[1]*hw*2*k]; svg+=`<path d="M${P(p0)}Q${P(c)} ${P(p1)}" fill="none" stroke="${fib}" stroke-width="${f2(.6*s)}" opacity=".8"/>`; } }
    return svg+'</g>';
  };
  const labelPts=[];
  const layer=(name,skin)=>{
    const L=shapes.filter(x=>x.s.layer===name);
    const order=['thigh','shin','foot','uarm','farm','hand'];
    if(name!=='body') L.sort((a,b)=>{const la=a.s.kind==='uarm'||a.s.kind==='farm'||a.s.kind==='hand'; const lb=b.s.kind==='uarm'||b.s.kind==='farm'||b.s.kind==='hand'; return (la-lb)||order.indexOf(a.s.kind)-order.indexOf(b.s.kind);});
    // legs first, then muscles of legs, then arms
    const groups = name==='body' ? [L] : [L.filter(x=>['thigh','shin','foot'].includes(x.s.kind)), L.filter(x=>['uarm','farm','hand'].includes(x.s.kind))];
    for(const G of groups){
      if(!G.length) continue;
      const d=G.map(x=>segPath(x.sh)).join('');
      let extra='';
      if(name==='body'){ const hp=headPath(); extra=`<ellipse cx="${f2(hp.c[0])}" cy="${f2(hp.c[1])}" rx="${f2(hp.rx)}" ry="${f2(hp.ry)}" transform="rotate(${f2(hp.rot)} ${f2(hp.c[0])} ${f2(hp.c[1])})"/>`; }
      out.push(`<g fill="var(--fig-outline)" stroke="var(--fig-outline)" stroke-width="${f2(1.9*s)}" stroke-linejoin="round">${d}${extra}</g>`);
      out.push(`<g fill="${skin}">${d}${extra}</g>`);
      // tenue : legging chocolat taille haute, brassière orange
      const cloth=[];
      for(const x of G){ const k=x.s.kind;
        if(k==='thigh'){ cloth.push(['var(--fig-pants)',segRange(x.s,-0.02,1)]); const c=T(x.s.B); cloth.push(['var(--fig-pants)',null,c,profAt('thigh',1)[1]*s*1.02]); }
        if(k==='shin') cloth.push(['var(--fig-pants)',segRange(x.s,0,0.8)]);
        if(k==='trunk'){ cloth.push(['var(--fig-pants)',segRange(x.s,-0.04,0.4)]); const c=T(x.s.A); cloth.push(['var(--fig-pants)',null,c,15*s]); cloth.push(['var(--fig-top)',segRange(x.s,0.52,0.95)]); }
      }
      for(const [col,pts,c,r] of cloth){ if(pts) out.push(`<path d="${smoothD(pts.map(T))}" fill="${col}"/>`); else out.push(`<circle cx="${f2(c[0])}" cy="${f2(c[1])}" r="${f2(r)}" fill="${col}"/>`); }
      if(name==='body'){
        // bun + nose + spine
        const c=g.head.c, hd=g.head.d, hn=g.head.n;
        // cheveux courts bouclés : grappe de boucles sur le sommet et l'arrière du crâne
        const curls=[];
        for(let ph=-165;ph<=55;ph+=20){ const r=ph*Math.PI/180; for(const [R,rr] of [[9.6,3.6],[6.2,3.4]]){ const q=T(fv.add(c,fv.add(fv.mul(hd,Math.cos(r)*R+1.5),fv.mul(hn,Math.sin(r)*R-1)))); curls.push(`<circle cx="${f2(q[0])}" cy="${f2(q[1])}" r="${f2(rr*s)}"/>`); } }
        const hc=T(fv.add(fv.add(c,fv.mul(hn,-2.5)),fv.mul(hd,2.5)));
        out.push(`<g fill="var(--fig-hair)" stroke="var(--fig-hair-l)" stroke-width="${f2(.5*s)}"><circle cx="${f2(hc[0])}" cy="${f2(hc[1])}" r="${f2(8.5*s)}" stroke="none"/>${curls.join('')}</g>`);
        const face=T(fv.add(fv.add(c,fv.mul(hn,3.4)),fv.mul(hd,-1.6))); out.push(`<ellipse cx="${f2(face[0])}" cy="${f2(face[1])}" rx="${f2(7.4*s)}" ry="${f2(8*s)}" transform="rotate(${f2(g.head.ang)} ${f2(face[0])} ${f2(face[1])})" fill="${skin}"/>`);
        const ear=T(fv.add(c,fv.mul(hn,-1))); out.push(`<circle cx="${f2(ear[0])}" cy="${f2(ear[1])}" r="${f2(1.6*s)}" fill="var(--fig-skin2)"/>`);
      }
      // muscles on this group
      for(const x of G){
        for(const h of hl){ const m=MUSCLES[h.m]; if(!m||m.seg!==x.s.kind) continue;
          out.push(muscleSvg(x.s,h.m,h.type,name==='far'?0.45:0.82));
          if(name!=='far'){ const ms=muscleShape(x.s,m); labelPts.push({key:h.m,type:h.type,p:T(ms.mid)}); }
        }
      }
      if(name==='body'&&labels){
        const tr=g.segs[0]; const dots=[];
        for(let i=0;i<14;i++){ const t=0.06+i*0.068; const pr=profAt('trunk',t); const c=fv.sub(fv.add(tr.A,fv.mul(tr.d,tr.len*t)),fv.mul(tr.n,pr[2]*0.78)); const q=T(c); dots.push(`<circle cx="${f2(q[0])}" cy="${f2(q[1])}" r="${f2(1.35*s)}"/>`); }
        out.push(`<g fill="var(--fig-bone)" stroke="var(--fig-outline)" stroke-width="${f2(.35*s)}" opacity=".85">${dots.join('')}</g>`);
      }
    }
  };
  layer('far','var(--fig-skin2)');
  layer('body','var(--fig-skin)');
  layer('near','var(--fig-skin)');
  // joints
  if(labels) for(const j of ['hip','knee_n','elbow_n']){ const q=T(g.J[j]); out.push(`<circle cx="${f2(q[0])}" cy="${f2(q[1])}" r="${f2(1.6*s)}" fill="var(--fig-bone)" stroke="var(--fig-outline)" stroke-width="${f2(.4*s)}" opacity=".7"/>`); }
  // hammock sling (front)
  if(hm){
    let d='M'+P(hT[0]); for(let i=1;i<hT.length-1;i++){ const m=[(hT[i][0]+hT[i+1][0])/2,(hT[i][1]+hT[i+1][1])/2]; d+=`Q${P(hT[i])} ${P(i===hT.length-2?hT[i+1]:m)}`; }
    if(hT.length===2) d+='L'+P(hT[1]);
    out.push(`<path d="${d}" fill="none" stroke="var(--fabric)" stroke-width="${f2(6.5*s)}" stroke-linecap="round" stroke-linejoin="round" opacity="${hm.wrap?.95:.88}"/>`);
    out.push(`<path d="${d}" fill="none" stroke="var(--fabric-l)" stroke-width="${f2(1*s)}" stroke-linecap="round" opacity=".7"/>`);
    if(hm.wrap){ const up=hT.map(p=>[p[0],p[1]-16*s]); let d2='M'+P(up[0]); for(let i=1;i<up.length;i++) d2+='L'+P(up[i]); out.push(`<path d="${d2}" fill="none" stroke="var(--fabric)" stroke-width="${f2(24*s)}" stroke-linecap="round" stroke-linejoin="round" opacity=".3"/>`); }
  }
  // labels
  if(labels && labelPts.length){
    const seen=new Set(), L=[], R=[];
    for(const lp of labelPts){ if(seen.has(lp.key)) continue; seen.add(lp.key); (lp.p[0]<mx+w/2?L:R).push(lp); }
    const place=(arr,left)=>{ arr.sort((a,b)=>a.p[1]-b.p[1]); let y=vy0+12-22; for(const a of arr){ a.ly=Math.max(a.p[1],y+22); y=a.ly; }
      const over=(arr.length?arr[arr.length-1].ly:0)-(h-10); if(over>0) for(const a of arr) a.ly-=over;
      for(const a of arr){ const x=left?mx-6:mx+w+6; const col=a.type==='s'?'var(--m-stretch)':'var(--m-engage)';
        out.push(`<path d="M${P(a.p)}L${f2(left?x+8:x-8)},${f2(a.ly)}L${f2(x)},${f2(a.ly)}" fill="none" stroke="var(--fig-label)" stroke-width=".7"/><circle cx="${P(a.p).split(',')[0]}" cy="${P(a.p).split(',')[1]}" r="1.8" fill="var(--fig-label)"/>`);
        const words=MUSCLES[a.key].label;
        out.push(`<text x="${f2(left?x-2:x+2)}" y="${f2(a.ly-1)}" text-anchor="${left?'end':'start'}" class="figlbl"><tspan fill="${col}" font-weight="700">${a.type==='s'?'◆':'●'}</tspan> ${words}</text>`);
        out.push(`<text x="${f2(left?x-2:x+2)}" y="${f2(a.ly+9)}" text-anchor="${left?'end':'start'}" class="figsub">${a.type==='s'?'étirement':'engagement'}</text>`);
      } };
    place(L,true); place(R,false);
  }
  out.push('</svg>');
  return out.join('');
}
function poseHighlights(p){
  const r=[]; for(const x of p.stretch) if(x.m&&MUSCLES[x.m]) r.push({m:x.m,type:'s'});
  for(const x of p.engage) if(x.m&&MUSCLES[x.m]&&!r.find(y=>y.m===x.m)) r.push({m:x.m,type:'e'});
  return r;
}
