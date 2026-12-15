cd "$(dirname "$0")"
{ cat head.html; cat body.html; echo '<script>'; printf 'const CARDS_RAW=%s;\n' "$(python3 -c 'import json;print(json.dumps(open("sources/cartes-yoga-aerien-30.txt").read()))')"; sed 's#</script#<\\/script#g' poses.js poses2.js figure.js app.js; echo '</script>'; } > atelier-fly-and-flow.html
