import pdfplumber,json,sys,re
F=sys.argv[1]
SINGLE=['Position du corps','Placement et consignes clés','Variante aérienne','Repère pour l’illustration','Variante à préciser','Intention']
PAIRS=[('Matériel et réglage','Hamac','materiel','hamac'),('Muscles étirés','Muscles engagés','etires','engages'),('Respiration','Durée proposée','respiration','duree'),('Point de vigilance','Variante plus douce','vigilance','douce')]
KEY={'Position du corps':'position','Placement et consignes clés':'placement','Variante aérienne':'aerienne','Repère pour l’illustration':'repere','Variante à préciser':'apreciser','Intention':'intention'}
def norm(t): return re.sub(r'\s+',' ',t or '').strip()
res={}
with pdfplumber.open(F) as pdf:
  for pi,page in enumerate(pdf.pages[1:],start=2):
    W=page.width; lines=page.extract_text_lines()
    tops=[]
    for l in lines:
      t=l['text'].strip()
      for a,b,ka,kb in PAIRS:
        if t.startswith(a): 
          # find x of b
          xb=[w for w in page.extract_words() if abs(w['top']-l['top'])<3 and w['text']==b.split()[0]]
          tops.append((l['top'],'pair',(ka,kb),xb[-1]['x0'] if xb else W/2, l['bottom']))
      for h in SINGLE:
        if t==h or (h=='Intention' and t=='Intention'):
          tops.append((l['top'],'single',KEY[h],None,l['bottom']))
      if t.startswith('Référence au sol') or t.startswith('Illustration de la carte') or t.startswith('Retour au répertoire'):
        tops.append((l['top'],'end',None,None,l['bottom']))
    tops.sort()
    d={}
    # header block
    hdr=[l['text'].strip() for l in lines if l['top']<tops[0][0]-1]
    d['hdr']=hdr
    for i,(top,kind,k,xb,bot) in enumerate(tops):
      if kind=='end': continue
      nxt=tops[i+1][0]-1 if i+1<len(tops) else page.height-40
      if kind=='single':
        d[k]=norm(page.crop((0,bot+1,W,nxt)).extract_text())
      else:
        d[k[0]]=norm(page.crop((0,bot+1,xb-4,nxt)).extract_text())
        d[k[1]]=norm(page.crop((xb-4,bot+1,W,nxt)).extract_text())
    res[pi+45]=d
json.dump(res,open(sys.argv[2],'w'),ensure_ascii=False,indent=1)
