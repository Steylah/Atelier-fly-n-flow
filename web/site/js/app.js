/* ===== Modèle de séquence (stocké par personne, prêt pour un usage élèves) =====
   { id, schema:1, kind:'sequence', ownerId, title, intention, level,
     items:[{uid, poseId, dur:{v,u:'s'|'resp'|'min'}, side:''|'GD'|'G'|'D', note, transition}],
     createdAt, updatedAt,
     // prévu pour la formation : courseId, sharedWith[], fromTemplate
   }
   Stockage : ce navigateur (localStorage). */
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const byId=Object.fromEntries(POSES.map(p=>[p.id,p]));
const uidGen=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const SEC={s:1,resp:6,min:60};
const UNITS={s:'s',resp:'resp.',min:'min'};
const ICON={
  origin:'<svg viewBox="0 0 24 24"><path d="M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4z"/><path d="M20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z"/></svg>',
  intent:'<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/></svg>',
  bio:'<svg viewBox="0 0 24 24"><circle cx="5" cy="18" r="2"/><circle cx="12" cy="6" r="2"/><circle cx="19" cy="18" r="2"/><path d="M6.2 16.4 10.8 7.7M13.2 7.7l4.6 8.7"/></svg>'
};

const state={ filters:{q:'',practice:'tous',level:'tous',cat:'tous',family:'tous',equip:'tous'}, seq:null, seqs:[], mode:'memory', uid:null, saveT:null, saved:true };

/* ---------- stockage ---------- */
const Store={
  col:null,
  async init(){
    const cl=window.__ffhost;
    if(cl&&cl.use){
      try{
        const [db,user]=await Promise.all([cl.use('db'),cl.use('user')]);
        if(db&&user){ state.uid=await user.id(); if(state.uid){ this.col=db.collection('data/users/'+state.uid); this.db=db; state.mode='db'; } }
      }catch(e){}
    }
    if(state.mode!=='db'){ try{ localStorage.setItem('ff-probe','1'); state.mode='local'; }catch(e){ state.mode='memory'; } }
    Illu.init(this.db);
    if(state.mode==='db'){
      let done=false; const timer=setTimeout(()=>{ if(!done){ setStatus('La base met du temps à répondre…'); } },10000);
      this.col.onSnapshot(snap=>{ done=true; clearTimeout(timer);
        state.seqs=snap.docs.map(d=>d.data()).filter(x=>x&&x.kind==='sequence').sort((a,b)=>(b.updatedAt||'').localeCompare(a.updatedAt||''));
        onSeqsLoaded();
      },err=>{ done=true; clearTimeout(timer); setStatus('Lecture impossible ('+esc(err&&err.code)+'). Vos changements restent dans cette page.'); });
    } else {
      try{ state.seqs=JSON.parse(localStorage.getItem('ff-seqs')||'[]'); }catch(e){ state.seqs=[]; }
      onSeqsLoaded();
    }
  },
  async save(seq){
    seq.updatedAt=new Date().toISOString();
    const i=state.seqs.findIndex(s=>s.id===seq.id); if(i>=0) state.seqs[i]=clone(seq); else state.seqs.unshift(clone(seq));
    if(state.mode==='db'){ await this.col.doc(seq.id).set(clone(seq)); }
    else if(state.mode==='local'){ localStorage.setItem('ff-seqs',JSON.stringify(state.seqs)); }
  },
  async remove(id){
    state.seqs=state.seqs.filter(s=>s.id!==id);
    if(state.mode==='db') await this.col.doc(id).delete();
    else if(state.mode==='local') localStorage.setItem('ff-seqs',JSON.stringify(state.seqs));
  }
};
const clone=o=>JSON.parse(JSON.stringify(o));
function lsGet(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function lsSet(k,v){try{localStorage.setItem(k,v);}catch(e){}}

function newSeq(from){
  const base=from?clone(from):{title:'Nouvelle séquence',intention:'',level:'Débutant',items:[]};
  delete base.example;
  return Object.assign(base,{id:uidGen(),schema:1,kind:'sequence',ownerId:state.uid||null,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),
    items:(base.items||[]).map(it=>Object.assign({},it,{uid:uidGen()}))});
}
function exampleSeq(){ const s=newSeq(EXAMPLE_SEQ); s.example=true; s.title=EXAMPLE_SEQ.title; return s; }

let loadedOnce=false;
function onSeqsLoaded(){
  if(!loadedOnce){
    loadedOnce=true;
    const last=lsGet('ff-last'); const found=state.seqs.find(s=>s.id===last)||state.seqs[0];
    state.seq=found?clone(found):exampleSeq();
    renderSeq();
  } else if(state.seq && state.saved){
    const fresh=state.seqs.find(s=>s.id===state.seq.id); if(fresh && fresh.updatedAt!==state.seq.updatedAt){ state.seq=clone(fresh); renderSeq(); }
  }
  renderMes(); setStatus();
}

function touch(rerender=true){
  if(state.seq.example){ state.seq.example=false; }
  state.saved=false; setStatus();
  if(rerender) renderSeq(); else renderTotal();
  clearTimeout(state.saveT);
  state.saveT=setTimeout(async()=>{
    try{ await Store.save(state.seq); state.saved=true; lsSet('ff-last',state.seq.id); setStatus(); renderMes(); }
    catch(e){ setStatus('Enregistrement impossible ('+esc(e&&e.code||'erreur')+'). Réessayez en modifiant à nouveau.'); }
  },700);
}
function setStatus(msg){
  const el=$('#status'); if(!el) return;
  if(msg){ el.innerHTML=msg; return; }
  const where = state.mode==='db' ? 'dans votre espace privé' : state.mode==='local' ? 'dans ce navigateur uniquement' : 'nulle part (stockage indisponible ici)';
  if(state.seq&&state.seq.example) el.innerHTML='Séquence d\'exemple, non enregistrée.';
  else el.innerHTML = state.saved ? `<b>Enregistré</b> ${where}.` : 'Enregistrement…';
}

/* ---------- bibliothèque ---------- */
const uniq=a=>[...new Set(a)];
function fillSelect(id,label,vals){ $(id).innerHTML=`<option value="tous">${label}</option>`+vals.map(v=>`<option>${esc(v)}</option>`).join(''); }
function matches(p){
  const f=state.filters;
  if(f.practice!=='tous'&&p.practice!==f.practice&&p.practice!=='both') return false;
  if(f.cat!=='tous'&&p.category!==f.cat) return false;
  if(f.level!=='tous'&&p.level!==f.level) return false;
  if(f.family!=='tous'&&p.family!==f.family) return false;
  if(f.equip!=='tous'&&!p.equip.includes(f.equip)) return false;
  if(f.q){ const q=f.q.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
    const hay=[p.sk,p.fr,p.family,p.category,p.cardName||'',...(p.card?[...p.card.consignes,...p.card.objectifs,...p.card.bienfaits]:[]),...p.stretch.map(x=>x.m?MUSCLES[x.m].label:x.t),...p.engage.map(x=>x.m?MUSCLES[x.m].label:x.t)].join(' ').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
    if(!hay.includes(q)) return false; }
  return true;
}
const figCache={};
/* ---------- illustrations personnelles (une image par posture, partagée avec la bibliothèque) ----------
   db : illustrations/<poseId> = {poseId, assetId, url, updatedAt, by}. Fichier stocké dans les assets de l'atelier. */
const ILLU={}; let assetsApi=null;
const safeUrl=u=>typeof u==='string'&&(u.startsWith('/_blob/')||u.startsWith('https://'))?u:null;
const Illu={
  col:null,
  init(db){
    if(db){ this.col=db.collection('illustrations');
      this.col.onSnapshot(snap=>{ for(const k of Object.keys(ILLU)) delete ILLU[k]; for(const d of snap.docs){ const v=d.data(); if(v&&byId[v.poseId]&&safeUrl(v.url)) ILLU[v.poseId]=v; } refreshIllu(); },()=>{});
    } else { try{ Object.assign(ILLU,JSON.parse(lsGet('ff-illu')||'{}')); }catch(e){} refreshIllu(); }
  },
  async set(poseId,file){
    const old=ILLU[poseId];
    const r=await assetsApi.upload(file);
    const v={poseId,assetId:r.id,url:r.url,updatedAt:new Date().toISOString(),by:state.uid||null};
    if(this.col) await this.col.doc(poseId).set(v); else { ILLU[poseId]=v; lsSet('ff-illu',JSON.stringify(ILLU)); refreshIllu(); }
    if(old&&old.assetId&&old.assetId!==r.id){ try{ await assetsApi.delete(old.assetId); }catch(e){} }
  },
  async remove(poseId){
    const old=ILLU[poseId]; if(!old) return;
    if(this.col) await this.col.doc(poseId).delete(); else { delete ILLU[poseId]; lsSet('ff-illu',JSON.stringify(ILLU)); refreshIllu(); }
    if(old.assetId){ try{ await assetsApi.delete(old.assetId); }catch(e){} }
  }
};
function illuUrl(p){ const v=ILLU[p.id]; if(v&&safeUrl(v.url)) return safeUrl(v.url); return p.img||null; }
function thumb(p){ const u=illuUrl(p); return u?`<img src="${esc(u)}" alt="" loading="lazy">`:fig(p,{mini:true}); }
function refreshIllu(){ renderLib(); if(state.seq) renderSeq(); renderMes(); const open=$('#sheet-ov'); if(open&&!open.hidden&&curSheet) openSheet(curSheet,false); }
let curSheet=null;
function fig(p,o={}){ const k=p.id+JSON.stringify(o); return figCache[k]||(figCache[k]=renderFigure(p,Object.assign({highlights:poseHighlights(p)},o))); }
function renderLib(){
  const list=POSES.filter(matches);
  $('#lib-count').textContent=`${list.length} posture${list.length>1?'s':''} sur ${POSES.length}`;
  $('#lib-grid').innerHTML = list.length ? list.map(p=>`
    <article class="card" draggable="true" data-id="${p.id}">
      <div class="plate">${thumb(p)}${p.practice==='aerien'?'<span class="tag-air">Hamac</span>':p.practice==='both'?'<span class="tag-air">Sol + hamac</span>':''}${p.card?'<span class="tag-card">Carte</span>':''}</div>
      <div class="body">
        <div class="sk">${esc(p.sk)}</div>${p.fr!==p.sk?`<div class="fr">${esc(p.fr)}</div>`:'<div class="fr">Posture aérienne</div>'}
        <div class="tags"><span class="tag cat">${esc(p.category)}</span><span class="tag">${esc(p.level)}</span></div>
        <div class="acts"><button class="btn small flex1" data-act="sheet">Fiche</button><button class="btn small primary flex1" data-act="add">Ajouter</button></div>
      </div>
    </article>`).join('') : '<div class="empty">Aucune posture ne correspond à ces filtres.</div>';
}

/* ---------- séquence ---------- */
function itemSecs(it){ return (Number(it.dur.v)||0)*SEC[it.dur.u]*(it.side==='GD'?2:1); }
function fmtTotal(sec){ const m=Math.round(sec/60); return m<60?`${m} min`:`${Math.floor(m/60)} h ${String(m%60).padStart(2,'0')}`; }
function renderTotal(){ const t=state.seq.items.reduce((a,it)=>a+itemSecs(it),0); $('#seq-total').textContent='≈ '+fmtTotal(t); }
function renderSeq(){
  const s=state.seq;
  $('#seq-ex').hidden=!s.example;
  $('#seq-title').value=s.title; $('#seq-int').value=s.intention||''; $('#seq-level').value=s.level||'Débutant';
  renderTotal();
  const L=$('#seq-list');
  if(!s.items.length){ L.innerHTML='<li class="empty">Glissez une posture ici ou cliquez sur « Ajouter » dans la bibliothèque.</li>'; setStatus(); return; }
  L.innerHTML=s.items.map((it,i)=>{ const p=byId[it.poseId]; if(!p) return '';
    const last=i===s.items.length-1;
    return `<li class="item" draggable="true" data-i="${i}">
      <div class="handle" title="Glisser pour réordonner">${i+1}<br>⋮⋮</div>
      <button class="mini" data-act="sheet" aria-label="Fiche ${esc(p.fr)}">${thumb(p)}</button>
      <div>
        <button class="nm" data-act="sheet">${esc(p.sk)}<small>${esc(p.fr)}</small></button>
        <div class="ctl">
          <input type="number" min="0" step="1" value="${esc(it.dur.v)}" data-f="v" id="d-${it.uid}" aria-label="Durée">
          <select data-f="u" aria-label="Unité">${Object.entries(UNITS).map(([k,l])=>`<option value="${k}"${it.dur.u===k?' selected':''}>${l}</option>`).join('')}</select>
          <select data-f="side" aria-label="Côté"><option value=""${!it.side?' selected':''}>—</option><option value="GD"${it.side==='GD'?' selected':''}>G puis D</option><option value="G"${it.side==='G'?' selected':''}>Gauche</option><option value="D"${it.side==='D'?' selected':''}>Droite</option></select>
        </div>
        <textarea data-f="note" id="n-${it.uid}" placeholder="Notes, consignes, adaptation…" rows="1">${esc(it.note)}</textarea>
      </div>
      <div class="tools">
        <button class="icon" data-act="up" aria-label="Monter" ${i===0?'disabled':''}>↑</button>
        <button class="icon" data-act="down" aria-label="Descendre" ${last?'disabled':''}>↓</button>
        <button class="icon del" data-act="del" aria-label="Retirer">✕</button>
      </div>
    </li>${last?'':`<li class="trans"><span>↓</span><input data-f="transition" data-i="${i}" id="t-${it.uid}" value="${esc(it.transition)}" placeholder="Transition vers la posture suivante…" aria-label="Transition"></li>`}`; }).join('');
  setStatus();
}
function addPose(id,at){
  const p=byId[id]; const it={uid:uidGen(),poseId:id,dur:clone(p.dur),side:p.sides?'GD':'',note:'',transition:''};
  if(at==null) state.seq.items.push(it); else state.seq.items.splice(at,0,it);
  touch(); toast(`${p.fr} ajoutée à « ${state.seq.title} »`);
}

/* ---------- fiche posture ---------- */
function li(arr){ return '<ul>'+arr.map(x=>`<li>${esc(x)}</li>`).join('')+'</ul>'; }
function muscleList(arr){ return '<ul>'+arr.map(x=>`<li>${x.m?'<b>'+esc(MUSCLES[x.m].label)+'</b>':esc(x.t)}${x.note?` <small>(${esc(x.note)})</small>`:''}</li>`).join('')+'</ul>'; }
function miniStep(id,label,cur){ const p=byId[id]; if(!p) return ''; return `<button class="st${cur?' cur':''}" data-goto="${id}">${thumb(p)}<span>${esc(p.fr)}</span><small>${label}</small></button>`; }
let confirmIllu=null;
function openSheet(id,push=true){
  const p=byId[id]; if(!p) return; if(curSheet!==id) confirmIllu=null; curSheet=id;
  const integ=[...p.prep.slice(0,1).map(x=>miniStep(x,'préparation')), miniStep(p.id,'posture centrale',true), ...p.counter.slice(0,1).map(x=>miniStep(x,'intégration'))].join('<span class="arr" aria-hidden="true">→</span>');
  $('#sheet').innerHTML=`
    <div class="sheet-band"><span class="t">Étude de posture</span>
      <button class="btn primary" data-act="add" data-id="${p.id}">Ajouter à la séquence</button>
      <button class="btn" data-act="export-sheet" data-id="${p.id}">Exporter la fiche</button>
      <button class="btn" data-act="close" aria-label="Fermer">Fermer ✕</button></div>
    <div class="sheet-in">
      <div class="hero">
        <div>
          <span class="eyebrow">${p.practice==='aerien'?'Yoga aérien':p.practice==='both'?'Yoga au sol et aérien':'Yoga au sol'} · ${esc(p.category)} · ${esc(p.family)}</span>
          <h1>${esc(p.sk)}</h1><div class="fr">${esc(p.fr)}</div>
          <p class="sum">${esc(p.summary)}</p>
          <div class="keys">
            ${p.spirit.tradition?`<div class="key">${ICON.origin}<div><b>Origine</b>${esc(p.spirit.tradition)}</div></div>`:''}
            <div class="key">${ICON.intent}<div><b>Intention</b>${esc(p.intention)}</div></div>
            <div class="key">${ICON.bio}<div><b>Enjeux biomécaniques</b>${esc(p.biomeca)}</div></div>
          </div>
          <div class="tags-big"><span class="tag cat">${esc(p.category)}</span><span class="tag">${esc(p.level)}</span>${p.equip.map(e=>`<span class="tag">${esc(e)}</span>`).join('')}<span class="tag">${esc(p.dur.v)} ${UNITS[p.dur.u]}${p.sides?' par côté':''}</span></div>
        </div>
        <div>
          ${illuUrl(p)?`<div class="illu"><img src="${esc(illuUrl(p))}" alt="Illustration de ${esc(p.fr)}"></div><div class="schema-h">Schéma des muscles</div>`:''}
          <div class="figbox${illuUrl(p)?' small':''}">${fig(p,{labels:true,w:340,h:270})}<span class="prov">${illuUrl(p)?'Schéma':'Illustration schématique provisoire'}</span></div>
          <div class="legend"><span><i style="background:var(--m-stretch)"></i>◆ Muscles en étirement</span><span><i style="background:var(--m-engage)"></i>● Muscles engagés</span><span>Pointillés : colonne vertébrale</span></div>
          ${assetsApi?`<div class="illu-acts"><button class="btn small primary" data-act="illu-up" data-id="${p.id}">${illuUrl(p)?'Remplacer l\'illustration':'Importer l\'illustration'}</button>${ILLU[p.id]?`<button class="btn small ghost" data-act="illu-del" data-id="${p.id}">${confirmIllu===p.id?'Confirmer le retrait':'Retirer'}</button>`:''}<small>Ton image (PNG, JPEG, WebP), 20 Mo max</small></div>`:''}
        </div>
      </div>
      ${p.toValidate?'<div class="validate"><b>À valider :</b> nom d\'usage, réglages du hamac et consignes de cette posture aérienne sont une première proposition.</div>':''}
      ${p.card?`<section class="box carte"><h3 class="dk">Carte Flow et Fly${p.cardName&&p.cardName!==p.fr?' · '+esc(p.cardName):''}</h3><div class="c carte-g">
        <div><b>Consignes</b><ol>${p.card.consignes.map(c=>`<li><span>${esc(c)}</span></li>`).join('')}</ol></div>
        <div><b>Objectifs</b>${li(p.card.objectifs)}</div>
        <div><b>Précautions</b>${li(p.card.precautions)}</div>
        ${p.card.bienfaits.length?`<div><b>Bienfaits</b>${li(p.card.bienfaits)}</div>`:''}</div></section>`:''}
      ${false&&p.anatToValidate?'<div class="validate"><b>À valider :</b> l\'anatomie, la dimension spirituelle et la silhouette de cette posture sont des propositions. Les textes de la carte sont les tiens.</div>':''}
      <div class="cols">
        <section class="box"><h3 class="dk">Ce qui travaille</h3><div class="c mus">
          <div class="s"><h4>◆ Étirement</h4>${muscleList(p.stretch)}</div>
          <div class="e"><h4>● Engagement</h4>${muscleList(p.engage)}</div></div></section>
        <section class="box"><h3>Comprendre le mouvement</h3><div class="c"><p style="margin:0">${esc(p.biomeca)}</p></div></section>
      </div>
      <div class="cols">
        ${p.variations.length?`<section class="box"><h3>Variations et adaptations</h3><div class="c">${li(p.variations)}</div></section>`:''}
        ${p.cues.length?`<section class="box"><h3>Repères d'enseignement</h3><div class="c"><ol>${p.cues.map(c=>`<li><span>${esc(c)}</span></li>`).join('')}</ol></div></section>`:''}
        ${p.precautions.length?`<section class="box"><h3>${p.card?'Précautions complémentaires':'Précautions'}</h3><div class="c">${li(p.precautions)}</div></section>`:''}
      </div>
      <section class="box"><h3 class="dk">Dimension spirituelle et énergétique</h3><div class="c spirit">
        <div><b>Étymologie</b>${esc(p.spirit.etym)}</div>
        ${p.spirit.tradition?`<div><b>Tradition</b>${esc(p.spirit.tradition)}</div>`:''}
        <div><b>Intention intérieure</b>${esc(p.spirit.intention)}</div></div></section>
      <section class="box"><h3>Intégration dans une séquence</h3><div class="integ">${integ}</div></section>
    </div>`;
  $('#sheet-ov').hidden=false; $('#sheet-ov').scrollTop=0; document.body.style.overflow='hidden';
  if(push) history.replaceState(null,'','#fiche-'+p.id);
  $('#sheet [data-act="close"]').focus();
}
function closeOverlays(){ $('#sheet-ov').hidden=true; $('#pv-ov').hidden=true; document.body.style.overflow=''; if(location.hash.startsWith('#fiche-')) history.replaceState(null,'','#'+(curView==='mes'?'mes-sequences':'atelier')); }

/* ---------- export ---------- */
function seqDoc(s){
  const total=fmtTotal(s.items.reduce((a,it)=>a+itemSecs(it),0));
  const rows=s.items.map((it,i)=>{ const p=byId[it.poseId]; if(!p) return '';
    const side=it.side==='GD'?'G puis D':it.side==='G'?'Gauche':it.side==='D'?'Droite':'';
    return `<tr><td class="n">${i+1}</td><td class="f">${thumb(p)}</td><td><div class="nm">${esc(p.sk)}<i>${esc(p.fr)}</i></div>${it.note?`<div class="nt">${esc(it.note)}</div>`:''}</td><td class="d">${esc(it.dur.v)} ${UNITS[it.dur.u]}${side?'<br>'+side:''}</td></tr>`+
      (it.transition&&i<s.items.length-1?`<tr class="tr"><td></td><td colspan="3">↓ ${esc(it.transition)}</td></tr>`:''); }).join('');
  return `<div class="pdoc"><div class="ph"><div><span>L'Atelier Flow et Fly · Séquence</span><b>${esc(s.title)}</b></div><span>${esc(s.level||'')} · ≈ ${total}</span></div>
    ${s.intention?`<p class="pint">${esc(s.intention)}</p>`:''}<div class="pmeta">${s.items.length} postures</div>
    <table>${rows}</table><div class="foot">L'Atelier Flow et Fly</div></div>`;
}
function sheetDoc(p){
  return `<div class="pdoc"><div class="ph"><div><span>L'Atelier Flow et Fly · Étude de posture</span><b>${esc(p.sk)}</b></div><span>${esc(p.fr)}</span></div>
   <p class="pint">${esc(p.summary)}</p>
   ${illuUrl(p)?`<div class="figw"><img src="${esc(illuUrl(p))}" alt="" style="width:100%;display:block;border-radius:8px"></div><h2>Schéma des muscles</h2>`:''}<div class="figw">${fig(p,{labels:true,w:340,h:270})}</div>
   ${p.card?`<h2>Carte Flow et Fly</h2><div class="two"><div><b>Consignes</b>${li(p.card.consignes)}<br><b>Objectifs</b>${li(p.card.objectifs)}</div><div><b>Précautions</b>${li(p.card.precautions)}${p.card.bienfaits.length?'<br><b>Bienfaits</b>'+li(p.card.bienfaits):''}</div></div>`:''}
   <div class="two"><div><h2>Étirement</h2>${muscleList(p.stretch)}</div><div><h2>Engagement</h2>${muscleList(p.engage)}</div></div>
   <h2>Comprendre le mouvement</h2><p style="font-size:12px">${esc(p.biomeca)}</p>
   ${p.variations.length||p.cues.length?`<div class="two"><div>${p.variations.length?'<h2>Variations et adaptations</h2>'+li(p.variations):''}</div><div>${p.cues.length?'<h2>Repères d\'enseignement</h2>'+li(p.cues):''}</div></div>`:''}
   ${p.precautions.length?'<h2>'+(p.card?'Précautions complémentaires':'Précautions')+'</h2>'+li(p.precautions):''}
   <h2>Dimension spirituelle</h2><div class="two"><div><b>Étymologie</b><br>${esc(p.spirit.etym)}</div><div>${p.spirit.tradition?'<b>Tradition</b><br>'+esc(p.spirit.tradition)+'<br><br>':''}<b>Intention</b><br>${esc(p.spirit.intention)}</div></div>
   <div class="foot">L'Atelier Flow et Fly</div></div>`;
}
function fullHtml(title,inner){
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>${esc(title)}</title><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500&family=Allura&family=Montserrat:wght@400;600;700&display=swap">
<style>body{margin:0;background:#e9e2d8;font-family:Montserrat,system-ui,sans-serif;padding:24px}@media print{body{background:#fff;padding:0}@page{margin:14mm}}${$('#pdoc-css').textContent}</style></head><body>${inner}</body></html>`;
}
let pvPayload=null;
function openPreview(kind,id){
  let title,inner,file;
  if(kind==='seq'){ title=state.seq.title; inner=seqDoc(state.seq); file='sequence-'+slug(title)+'.html'; }
  else { const p=byId[id]; title=p.sk; inner=sheetDoc(p); file='fiche-'+p.id+'.html'; }
  pvPayload={title,inner,file};
  $('#pv').innerHTML=`<div class="sheet-band"><span class="t">Aperçu · ${esc(title)}</span>
    <button class="btn primary" data-act="dl" id="btn-dl">Télécharger pour imprimer</button><button class="btn" data-act="close">Fermer ✕</button></div>
    <p class="pv-note">Le fichier s'ouvre dans votre navigateur : choisissez <b>Imprimer</b>, puis <b>Enregistrer en PDF</b>.</p>
    <div class="pv-page">${inner}</div>`;
  $('#sheet-ov').hidden=true; $('#pv-ov').hidden=false; document.body.style.overflow='hidden';
  
}
const slug=s=>String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'sequence';
let downloads=null;
async function ffSave(name,data){ if(downloads) return downloads.save({filename:name,data}); const u=URL.createObjectURL(new Blob([data],{type:'text/html'})); const l=document.createElement('a'); l.href=u; l.download=name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(()=>URL.revokeObjectURL(u),30000); }
async function doDownload(){
  if(!pvPayload) return;
  let inner=pvPayload.inner;
  const urls=[...new Set([...Object.values(ILLU).map(v=>safeUrl(v.url)),...POSES.map(p=>p.img)].filter(Boolean))];
  for(const u of urls){ if(!inner.includes(esc(u))) continue;
    try{ const b=await (await fetch(u)).blob(); const data=await new Promise((ok,ko)=>{const r=new FileReader(); r.onload=()=>ok(r.result); r.onerror=ko; r.readAsDataURL(b);}); inner=inner.split(esc(u)).join(data); }catch(e){} }
  try{ await ffSave(pvPayload.file,fullHtml(pvPayload.title,inner)); toast('Fichier prêt : ouvrez-le puis Imprimer → PDF'); }
  catch(e){ toast(e&&e.code==='declined'?'Téléchargement annulé':'Téléchargement impossible ('+(e&&e.code||'erreur')+')'); }
}

/* ---------- mes séquences ---------- */
let confirmDel=null;
function renderMes(){
  const g=$('#mes-grid'); if(!g) return;
  $('#mes-count').textContent=state.seqs.length?`${state.seqs.length} enregistrée${state.seqs.length>1?'s':''}`:'';
  if(!state.seqs.length){ g.innerHTML='<div class="empty">Aucune séquence enregistrée pour l\'instant. Modifiez l\'exemple ou créez une nouvelle séquence dans l\'Atelier : elle apparaîtra ici.</div>'; return; }
  g.innerHTML=state.seqs.map(s=>`<article class="sq" data-id="${esc(s.id)}">
    <h3>${esc(s.title)}</h3>
    <div class="strip">${(s.items||[]).slice(0,7).map(it=>byId[it.poseId]?thumb(byId[it.poseId]):'').join('')}</div>
    <div class="m">${(s.items||[]).length} postures · ≈ ${fmtTotal((s.items||[]).reduce((a,it)=>a+itemSecs(it),0))} · ${esc(s.level||'')}<br>Modifiée le ${new Date(s.updatedAt).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'})}</div>
    <div class="acts"><button class="btn primary small" data-act="open">Ouvrir</button><button class="btn small" data-act="dup">Dupliquer</button>
      <button class="btn small ghost" data-act="del">${confirmDel===s.id?'Confirmer la suppression':'Supprimer'}</button></div></article>`).join('');
}

/* ---------- vues ---------- */
let curView='atelier';
function show(v){
  curView=v; $('#view-atelier').hidden=v!=='atelier'; $('#view-mes').hidden=v!=='mes';
  $('#nav-atelier').setAttribute('aria-current',v==='atelier'); $('#nav-mes').setAttribute('aria-current',v==='mes');
  history.replaceState(null,'','#'+(v==='mes'?'mes-sequences':'atelier'));
  if(v==='mes') renderMes();
}
function route(){
  const h=location.hash.slice(1);
  if(h.startsWith('fiche-')&&byId[h.slice(6)]){ openSheet(h.slice(6),false); return; }
  if(h==='mes-sequences') show('mes'); else if(h==='atelier'||!h){ curView='atelier'; }
}
let toastT;
function toast(m){ const t=$('#toast'); t.textContent=m; t.hidden=false; clearTimeout(toastT); toastT=setTimeout(()=>t.hidden=true,2600); }

/* ---------- événements ---------- */
function bind(){
  const lv=uniq(POSES.map(p=>p.level)), fm=uniq(POSES.map(p=>p.family)).sort(), eq=uniq(POSES.flatMap(p=>p.equip)).sort();
  fillSelect('#f-level','Tous niveaux',lv.sort()); fillSelect('#f-cat','Toutes catégories',CATS.filter(c=>POSES.some(p=>p.category===c))); fillSelect('#f-family','Toutes familles',fm); fillSelect('#f-equip','Tout matériel',eq);
  $('#f-q').addEventListener('input',e=>{state.filters.q=e.target.value.trim();renderLib();});
  for(const k of ['level','cat','family','equip']) $('#f-'+k).addEventListener('change',e=>{state.filters[k]=e.target.value;renderLib();});
  $('#f-practice').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;state.filters.practice=b.dataset.v;for(const x of $('#f-practice').children)x.setAttribute('aria-pressed',x===b);renderLib();});
  $('#lib-grid').addEventListener('click',e=>{const b=e.target.closest('[data-act]'), c=e.target.closest('.card'); if(!c)return; const id=c.dataset.id;
    if(b&&b.dataset.act==='add') addPose(id); else openSheet(id); });
  $('#lib-grid').addEventListener('dragstart',e=>{const c=e.target.closest('.card'); if(!c)return; e.dataTransfer.setData('text/x-pose',c.dataset.id); e.dataTransfer.setData('text/plain',c.dataset.id); e.dataTransfer.effectAllowed='copy';});
  // séquence : champs
  $('#seq-title').addEventListener('input',e=>{state.seq.title=e.target.value||'Sans titre';touch(false);});
  $('#seq-int').addEventListener('input',e=>{state.seq.intention=e.target.value;touch(false);});
  $('#seq-level').addEventListener('change',e=>{state.seq.level=e.target.value;touch(false);});
  const L=$('#seq-list');
  L.addEventListener('input',e=>{const f=e.target.dataset.f; if(!f)return; const li=e.target.closest('[data-i]')||e.target; const i=+(e.target.dataset.i??li.dataset.i); const it=state.seq.items[i]; if(!it)return;
    if(f==='v') it.dur.v=Math.max(0,Number(e.target.value)||0); else if(f==='u') it.dur.u=e.target.value; else it[f]=e.target.value; touch(false);});
  L.addEventListener('change',e=>{const f=e.target.dataset.f; if(f==='u'||f==='side'){ const i=+e.target.closest('[data-i]').dataset.i; const it=state.seq.items[i]; if(f==='u') it.dur.u=e.target.value; else it.side=e.target.value; touch(false);} });
  L.addEventListener('click',e=>{const b=e.target.closest('[data-act]'); if(!b)return; const i=+b.closest('[data-i]').dataset.i; const items=state.seq.items;
    if(b.dataset.act==='sheet') openSheet(items[i].poseId);
    else if(b.dataset.act==='up'&&i>0){[items[i-1],items[i]]=[items[i],items[i-1]];touch();}
    else if(b.dataset.act==='down'&&i<items.length-1){[items[i+1],items[i]]=[items[i],items[i+1]];touch();}
    else if(b.dataset.act==='del'){const p=byId[items[i].poseId]; items.splice(i,1); touch(); toast(`${p.fr} retirée`);} });
  // glisser-déposer
  let dragI=null;
  L.addEventListener('dragstart',e=>{const it=e.target.closest('.item'); if(!it)return; if(e.target.closest('input,textarea,select')){e.preventDefault();return;} dragI=+it.dataset.i; it.classList.add('dragging'); e.dataTransfer.effectAllowed='move'; e.dataTransfer.setData('text/x-item',String(dragI));});
  L.addEventListener('dragend',()=>{dragI=null; L.querySelectorAll('.dragging,.over').forEach(x=>x.classList.remove('dragging','over')); L.classList.remove('drop');});
  L.addEventListener('dragover',e=>{e.preventDefault(); L.classList.add('drop'); L.querySelectorAll('.over').forEach(x=>x.classList.remove('over')); const it=e.target.closest('.item'); if(it) it.classList.add('over');});
  L.addEventListener('dragleave',e=>{ if(!L.contains(e.relatedTarget)) {L.classList.remove('drop'); L.querySelectorAll('.over').forEach(x=>x.classList.remove('over'));} });
  L.addEventListener('drop',e=>{e.preventDefault(); L.classList.remove('drop'); const it=e.target.closest('.item'); let to=it?+it.dataset.i:state.seq.items.length;
    const pose=e.dataTransfer.getData('text/x-pose');
    if(pose&&byId[pose]){ addPose(pose,to); return; }
    if(dragI!=null&&dragI!==to){ const items=state.seq.items; const [m]=items.splice(dragI,1); if(to>dragI) to--; items.splice(it?to:items.length,0,m); touch(); } });
  // pied
  $('#btn-new').onclick=$('#btn-new2').onclick=()=>{ state.seq=newSeq(); touch(); show('atelier'); $('#seq-title').focus(); $('#seq-title').select(); };
  $('#btn-dup').onclick=()=>{ const t=state.seq.title; state.seq=newSeq(state.seq); state.seq.title=t+' (copie)'; touch(); toast('Copie créée'); };
  $('#btn-print').onclick=()=>openPreview('seq');
  $('#nav-atelier').onclick=()=>show('atelier'); $('#nav-mes').onclick=()=>show('mes');
  // mes séquences
  $('#mes-grid').addEventListener('click',e=>{const b=e.target.closest('[data-act]'); if(!b)return; const id=b.closest('[data-id]').dataset.id; const s=state.seqs.find(x=>x.id===id); if(!s)return;
    if(b.dataset.act==='open'){ state.seq=clone(s); state.saved=true; lsSet('ff-last',s.id); renderSeq(); show('atelier'); }
    else if(b.dataset.act==='dup'){ state.seq=newSeq(s); state.seq.title=s.title+' (copie)'; touch(); show('atelier'); }
    else if(b.dataset.act==='del'){ if(confirmDel!==id){ confirmDel=id; renderMes(); return; } confirmDel=null;
      Store.remove(id).then(()=>{ if(state.seq.id===id){ state.seq=state.seqs[0]?clone(state.seqs[0]):exampleSeq(); renderSeq(); } renderMes(); toast('Séquence supprimée'); }).catch(()=>toast('Suppression impossible')); } });
  // overlays
  for(const ov of ['#sheet-ov','#pv-ov']) $(ov).addEventListener('click',e=>{ if(e.target===e.currentTarget) closeOverlays();
    const b=e.target.closest('[data-act],[data-goto]'); if(!b) return;
    if(b.dataset.goto){ openSheet(b.dataset.goto); return; }
    const a=b.dataset.act;
    if(a==='illu-up'){ illuTarget=b.dataset.id; $('#illu-file').value=''; $('#illu-file').click(); return; }
    if(a==='illu-del'){ const id=b.dataset.id; if(confirmIllu!==id){ confirmIllu=id; openSheet(id,false); return; } confirmIllu=null; Illu.remove(id).then(()=>toast('Illustration retirée')).catch(()=>toast('Retrait impossible')); return; }
    if(a==='close') closeOverlays(); else if(a==='add'){ addPose(b.dataset.id); } else if(a==='export-sheet') openPreview('sheet',b.dataset.id); else if(a==='dl') doDownload(); });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape') closeOverlays(); });
  window.addEventListener('hashchange',route);
  $('#illu-file').addEventListener('change',async e=>{ const f=e.target.files&&e.target.files[0]; if(!f||!illuTarget) return;
    if(!/^image\/(png|jpeg|webp|gif)$/.test(f.type)){ toast('Choisis une image PNG, JPEG ou WebP'); return; }
    if(f.size>20*1024*1024){ toast('Image trop lourde : 20 Mo maximum'); return; }
    toast('Import en cours…');
    try{ await Illu.set(illuTarget,f); toast('Illustration ajoutée à la fiche'); }
    catch(err){ toast(err&&err.code==='too_large'?'Image trop lourde':err&&err.code==='unsupported_type'?'Format non accepté':'Import impossible ('+(err&&err.code||'erreur')+')'); } });
}

bind(); renderLib();
state.seq=exampleSeq(); renderSeq(); route();
Store.init();
let illuTarget=null;
(async()=>{ try{ assetsApi=window.__ffhost&&window.__ffhost.use?await window.__ffhost.use('assets'):null; }catch(e){ assetsApi=null; } if(assetsApi&&curSheet&&!$('#sheet-ov').hidden) openSheet(curSheet,false); })();
(async()=>{ try{ downloads=window.__ffhost&&window.__ffhost.use?await window.__ffhost.use('downloads'):null; }catch(e){ downloads=null; } const b=$('#btn-dl'); if(b&&downloads){ b.disabled=false; b.textContent='Télécharger pour imprimer'; } })();
