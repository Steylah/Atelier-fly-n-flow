import json,re,sys
d=json.load(open(sys.argv[1]))
# n: id, fr, family, cat, base figure id, practice, equip, fig overrides
T={
49:('urdhva-prasarita-eka-padasana',"L'écart debout",'Équilibre','Ouverture','uttanasana','both',['Tapis','Brique','Hamac'],{'legF':[-115,-115,-200]}),
50:('parivrtta-janu-sirsasana','La demi-pince en torsion','Assise','Ouverture','paschimottanasana','both',['Tapis','Couverture','Hamac'],{'legF':[-15,160,180],'armN':[-60,-80,-80]}),
51:('ustrasana-sol','Le chameau (sol et hamac)','Extension','Ouverture','ustrasana','both',['Tapis','Couverture','Hamac'],{}),
52:('supta-padangusthasana','La jambe tendue sur le dos','Au sol','Douceur','savasana','both',['Tapis','Sangle','Hamac'],{'legF':[-88,-88,-170],'armF':[-80,-85,-85]}),
53:('matsyasana-soutenu','Le poisson soutenu','Repos','Douceur','savasana','both',['Tapis','Bolster','Hamac'],{'trunk':168,'neck':200,'head':210}),
54:('adho-mukha-vrksasana',"L'équilibre sur les mains",'Inversion','Force','tadasana','both',['Tapis','Hamac'],{'trunk':90,'neck':90,'head':90,'legN':[-90,-90,-90],'legF':[-90,-90,-90],'armN':[90,90,0],'armF':[90,90,0]}),
55:('hippocampe',"L'hippocampe",'Figure suspendue','Lâcher-prise','grenouille-inversee','aerien',['Hamac'],{}),
56:('sirene-hamac','La sirène au hamac','Figure suspendue','Lâcher-prise','papillon-inverse','aerien',['Hamac'],{'legF':[-120,-120,-110]}),
57:('raie-manta','La raie manta','Figure suspendue','Lâcher-prise','arc-flottant','aerien',['Hamac'],{}),
58:('deesse-suspendue','La déesse suspendue','Figure suspendue','Ouverture','grenouille-inversee','aerien',['Hamac','Tapis'],{}),
59:('grand-angle-suspendu','Le grand angle assis en suspension','Assise','Ouverture','baddha-konasana','aerien',['Hamac'],{'legN':[-10,-10,-80],'legF':[-10,-10,-80]}),
60:('chien-trois-pattes-hamac','Le chien à trois pattes au hamac','Inversion','Force','chien-suspendu','aerien',['Hamac','Tapis'],{'legF':[180,180,180]}),
61:('torsion-inversee','La torsion inversée au hamac','Inversion','Lâcher-prise','inversion-ciseaux','aerien',['Hamac'],{}),
62:('charrue-hamac','La charrue au hamac','Inversion','Lâcher-prise','chandelle-aerienne','aerien',['Hamac','Tapis'],{'legN':[-200,-200,-200],'legF':[-200,-200,-200]}),
63:('pigeon-inverse','Le pigeon inversé','Inversion','Ouverture','inversion-ciseaux','aerien',['Hamac'],{'legF':[-60,-170,-170]}),
64:('enfant-hamac-bas',"L'enfant au hamac bas",'Repos','Douceur','balasana','aerien',['Hamac','Tapis'],{}),
65:('skandasana','La fente latérale','Debout','Ouverture','utkatasana','sol',['Tapis','Brique'],{'legF':[0,0,-90],'trunk':-70,'armN':[60,80,0],'armF':[60,80,0]}),
66:('lezard','Le lézard','Debout','Ouverture','anjaneyasana','sol',['Tapis','Couverture','Brique'],{'trunk':-20,'neck':-20,'head':-20,'armN':[90,90,0],'armF':[90,90,0]}),
67:('boussole','La boussole assise','Assise','Ouverture','paschimottanasana','sol',['Tapis','Sangle'],{'trunk':-90,'neck':-90,'head':-90,'legF':[-110,-110,-110],'armN':[-120,-110,-110]}),
68:('dauphin','Le dauphin','Inversion','Force','adho-mukha','sol',['Tapis'],{'armN':[80,0,0],'armF':[80,0,0]}),
69:('kakasana','Le corbeau, bras fléchis','Équilibre','Force','balasana','sol',['Tapis','Brique'],{'trunk':20,'legN':[-60,100,170],'legF':[-60,100,170],'armN':[90,80,0],'armF':[90,80,0]}),
70:('pincha-mayurasana',"L'équilibre sur les avant-bras",'Inversion','Force','tadasana','sol',['Tapis'],{'trunk':90,'neck':90,'head':90,'legN':[-90,-90,-90],'legF':[-90,-90,-90],'armN':[90,0,0],'armF':[90,0,0]}),
71:('fil-aiguille',"Le fil dans l'aiguille",'Au sol','Douceur','balasana','sol',['Tapis','Couverture'],{'trunk':0,'legN':[90,180,180],'legF':[90,180,180],'armN':[90,90,0],'armF':[100,110,110]}),
72:('parighasana','La porte','Au sol','Ouverture','anjaneyasana','sol',['Tapis','Couverture'],{'legN':[90,180,180],'legF':[60,60,0],'trunk':-120,'armN':[-150,-150,-150],'armF':[40,40,40]}),
73:('urdhva-dhanurasana','La roue','Extension','Ouverture','setu-bandha','sol',['Tapis'],{'trunk':-160,'neck':150,'head':120,'legN':[50,95,0],'legF':[50,95,0],'armN':[100,95,0],'armF':[100,95,0]}),
74:('cerf','Le cerf','Repos','Douceur','baddha-konasana','sol',['Tapis','Coussin'],{'legF':[0,160,180]}),
75:('bananasana','La banane allongée','Repos','Douceur','savasana','sol',['Tapis'],{'armN':[160,170,170],'armF':[160,170,170]}),
76:('sphinx','Le sphinx','Extension','Douceur','bhujangasana','sol',['Tapis'],{'trunk':-25,'neck':-35,'head':-40,'armN':[90,0,0],'armF':[90,0,0]}),
}
LV={'Fondations':1,'Intermédiaire':2,'Avancé':3,'Selon la variante':2}
MK=[('ischio','ischios'),('quadriceps','quadriceps'),('fessier','fessiers'),('fléchisseurs de hanche','psoas'),('psoas','psoas'),('adducteur','adducteurs'),('gastrocn','mollets'),('mollet','mollets'),('soléaire','mollets'),('tibial','tibial'),('érecteur','erecteurs'),('extenseurs du dos','erecteurs'),('muscles du dos','erecteurs'),('para-vert','erecteurs'),('grand dorsal','dorsaux'),('abdomin','abdos'),('grand droit','abdos'),('transverse','abdos'),('tronc','abdos'),('oblique','obliques'),('pectora','pectoraux'),('trapèze','trapezes'),('deltoïde','deltoides'),('biceps','biceps'),('triceps','triceps'),('avant-bras','avantbras'),('poignet','avantbras')]
def muscles(t):
  tl=t.lower(); ms=[]
  for k,m in MK:
    if k in tl and m not in ms: ms.append(m)
  return [{'m':m} for m in ms] if ms else [{'t':t}]
def sents(t):
  t=t.replace('’',"'")
  return [x.strip() for x in re.split(r'(?<=[.!?])\s+',t) if x.strip()]
def clean(t): return (t or '').replace('’',"'").strip()
def nodot(x): return x[:-1] if x.endswith('.') else x
def dur(t):
  m=re.search(r'(\d+)\s*(?:à\s*(\d+))?\s*(respirations?|minutes?|min)',t)
  if not m: return {'v':5,'u':'resp'}
  v=int(m.group(2) or m.group(1)); u='min' if m.group(3).startswith('min') else 'resp'
  return {'v':v,'u':u}
cards={};poses={}
for n,(pid,fr,fam,cat,base,prac,equip,ov) in T.items():
  c=d[str(n)]; h=c['hdr']
  name=h[1]; sk=h[2].split(' / ')[0].strip(); meta=h[3]; etym=clean(h[4]); obj=clean(' '.join(h[5:]))
  lvl=LV[meta.split('•')[-1].strip()]
  plac=c['placement']; mat=c.get('materiel','')
  if ' Matériel ' in plac: plac,mat=plac.split(' Matériel ',1)
  inten=re.sub(r'\s*Référence au (sol|hamac)\s*$','',c['intention'])
  if sk==name or not re.search(r'[a-z]asana|asana|Matsy',sk): skc=name
  else: skc=sk
  ps=sents(plac)
  cards[n]={'n':n,'fr':fr,'sk':skc+' · '+('Posture aérienne' if prac!='sol' else 'Posture au sol'),'cat':cat,'niv':lvl,'consignes':[nodot(x) for x in ps],'objectifs':[nodot(obj)],'precautions':[nodot(x) for x in sents(c['vigilance'])],'bienfaits':[]}
  cues=ps+['Respiration : '+clean(c['respiration'])]
  if mat: cues.append('Matériel : '+clean(mat))
  if c.get('hamac'): cues.append('Hamac : '+clean(c['hamac']))
  var=['Plus douce : '+clean(c['douce'])]
  if c.get('aerienne'): var.append('Aérienne : '+clean(c['aerienne']))
  du=dur(c['duree'])
  poses[n]={'id':pid,'sk':skc,'fr':fr,'family':fam,'practice':prac,'equip':equip,'sides':'chaque côté' in c['duree'],'dur':du,
    'summary':clean(c['position']),'intention':obj,
    'biomeca':'Muscles étirés : '+clean(c['etires'])+' Muscles engagés : '+clean(c['engages'])+(' Durée proposée : '+clean(c['duree']) if du['u']=='resp' and not re.match(r'\d',c['duree']) else ''),
    'stretch':muscles(c['etires']),'engage':muscles(c['engages']),'cues':cues,'variations':var,'precautions':[],
    'spirit':{'etym':etym,'tradition':'','intention':clean(inten)},'anatToValidate':False,
    '_base':base,'_ov':ov,'_dureeTxt':clean(c['duree']),'_apreciser':clean(c.get('apreciser',''))}
J=lambda o:json.dumps(o,ensure_ascii=False)
out=['/* cartes 49 à 76 : textes des descriptifs de Stella (PDF du 3 déc. 2026), silhouettes provisoires dérivées de postures proches */']
out.append('const PDF_CARDS='+J(cards)+';')
pl=[]
for n,p in poses.items():
  base=p.pop('_base');ov=p.pop('_ov');p.pop('_dureeTxt');ap=p.pop('_apreciser')
  if ap: p['figNote']='À préciser : '+ap
  pl.append(f"{n}:Object.assign({J(p)},{{_base:{J(base)},_ov:{J(ov)}}})")
out.append('const PDF_POSES={'+',\n'.join(pl)+'};')
out.append('''for(const [n,c] of Object.entries(PDF_CARDS)){ if(!CARDS[n]) CARDS[n]=c; }
for(const [n,d] of Object.entries(PDF_POSES)){
  if(POSES.some(x=>x.id===d.id)) continue;
  const b=POSES.find(x=>x.id===d._base)||{};
  const p=Object.assign({level:'',levelN:CARDS[n].niv,category:CARDS[n].cat,card:CARDS[n],cardName:CARDS[n].fr,prep:[],counter:[]},d);
  p.fig=Object.assign({},b.fig,d._ov);
  if(d.practice!=='sol'&&b.hammock) p.hammock=JSON.parse(JSON.stringify(b.hammock));
  if(b.floor||d.practice!=='aerien') p.floor=b.floor||undefined;
  delete p._base; delete p._ov;
  POSES.push(p);
}''')
open(sys.argv[2],'w',encoding='utf-8').write('\n'.join(out)+'\n')
for n in (55,66,73): print(n,J(cards[n])[:600]); print(J(poses[n])[:900])
