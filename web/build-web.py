#!/usr/bin/env python3
"""Version « site web » de L'Atelier Flow et Fly (hébergée sur Wix, site dédié).

Lit directement les sources (head.html, body.html, poses.js, poses2.js, figure.js,
app.js, sources/cartes-yoga-aerien-30.txt, illustrations/*.jpg) et écrit web/site/ :
  index.html            HTML + CSS
  js/cards.js           texte des 30 cartes
  js/poses.js, js/poses2.js, js/figure.js, js/app.js
  illustrations/*.webp  copies allégées (540 px de large, 720 px si paysage)
Modifications par rapport à la version Claude :
  - aucune mention de Claude / de l'hébergeur d'origine,
  - encadré « À valider » masqué (réservé à Stella),
  - téléchargement navigateur classique,
  - séquences gardées dans le navigateur de chaque élève (localStorage).
Le script s'arrête si un motif à remplacer a disparu des sources.
Mise à jour sur Wix : n'envoyer que les fichiers de web/site/ qui ont changé
(siteId f9b913ee-a808-4cab-bfe4-3967d7572810)."""
import os, re, sys, json, hashlib
from PIL import Image

here = os.path.dirname(os.path.abspath(__file__))
root = os.path.join(here, '..')
dst = os.path.join(here, 'site')
os.makedirs(os.path.join(dst, 'js'), exist_ok=True)
os.makedirs(os.path.join(dst, 'illustrations'), exist_ok=True)

def rd(p):
    return open(os.path.join(root, p), encoding='utf-8').read()

def rep(s, old, new, name):
    if old not in s:
        sys.exit(f'motif introuvable dans {name} : {old[:80]}')
    return s.replace(old, new)

head, body = rd('head.html'), rd('body.html')
head = rep(head, '<meta name="claude:viewport-fit-sides" content="cover">\n', '', 'head.html')

js = {
    'cards.js': 'const CARDS_RAW=' + json.dumps(rd('sources/cartes-yoga-aerien-30.txt'), ensure_ascii=False) + ';\n',
    'poses.js': rd('poses.js'),
    'poses2.js': rd('poses2.js'),
    'figure.js': rd('figure.js'),
    'app.js': rd('app.js'),
}
a = js['app.js']
a = rep(a, "${p.anatToValidate?'<div class=\"validate\">", "${false&&p.anatToValidate?'<div class=\"validate\">", 'app.js')
a = rep(a, "propositions de Claude", "propositions", 'app.js')
a = rep(a, "if(!downloads){ $('#btn-dl').disabled=true; $('#btn-dl').textContent='Téléchargement indisponible ici'; }", "", 'app.js')
a = rep(a, "if(!downloads||!pvPayload) return;", "if(!pvPayload) return;", 'app.js')
a = rep(a, "await downloads.save({filename:pvPayload.file,data:fullHtml(pvPayload.title,inner)});",
        "await ffSave(pvPayload.file,fullHtml(pvPayload.title,inner));", 'app.js')
a = rep(a, "let downloads=null;", "let downloads=null;\nasync function ffSave(name,data){ if(downloads) return downloads.save({filename:name,data}); const u=URL.createObjectURL(new Blob([data],{type:'text/html'})); const l=document.createElement('a'); l.href=u; l.download=name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(()=>URL.revokeObjectURL(u),30000); }", 'app.js')
a = a.replace("Stockage : base privée de l'artefact sous data/users/<id>/ (chaque élève aura la sienne),\n   sinon ce navigateur (localStorage).", "Stockage : ce navigateur (localStorage).")
js['app.js'] = a
js['poses2.js'] = rep(js['poses2.js'], 'propositions de Claude', 'propositions', 'poses2.js')
# illustrations : .jpg -> .webp
js['poses2.js'] = re.sub(r"'illustrations/([a-z0-9-]+)\.jpg'", r"'illustrations/\1.webp'", js['poses2.js'])
for k in js:
    js[k] = js[k].replace('window.claude', 'window.__ffhost')

scripts = ''.join(f'<script src="js/{k}?v={hashlib.sha1(v.encode()).hexdigest()[:8]}"></script>\n' for k, v in js.items())
html = ('<!doctype html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
        + head + '\n' + body + '\n' + scripts + '</html>\n')

files = {'index.html': html}
files.update({'js/' + k: v for k, v in js.items()})
for name, content in files.items():
    m = re.search(r'(?i)claude|anthropic', content)
    if m:
        sys.exit(f'mention restante dans {name} : ' + content[max(0, m.start()-40):m.start()+40])
    open(os.path.join(dst, name), 'w', encoding='utf-8').write(content)

used = sorted(set(re.findall(r"illustrations/([a-z0-9-]+)\.webp", js['poses2.js'])))
for n in used:
    srcp = os.path.join(root, 'illustrations', n + '.jpg')
    outp = os.path.join(dst, 'illustrations', n + '.webp')
    if not os.path.exists(srcp):
        print('ATTENTION illustration manquante :', srcp); continue
    if os.path.exists(outp) and os.path.getmtime(outp) >= os.path.getmtime(srcp):
        continue
    im = Image.open(srcp).convert('RGB'); w, h = im.size
    nw = 720 if w > h else 540
    im.resize((nw, round(h * nw / w)), Image.LANCZOS).save(outp, 'WEBP', quality=55, method=6)

for dp, _, fs in os.walk(dst):
    for f in sorted(fs):
        p = os.path.join(dp, f)
        print(f'{os.path.relpath(p, dst):40s} {os.path.getsize(p):8d}  {hashlib.sha256(open(p,"rb").read()).hexdigest()[:16]}')
