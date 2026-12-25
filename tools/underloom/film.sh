#!/bin/bash
# Run a film script in the game and get its pictures: tools/underloom/film.sh <script.js> <out.jpg> [shot.mjs arguments, default --area sampler]
# The script returns text with data URLs in it (Film.sheet() from tools/underloom/pen.ts); they are written to out.jpg, out-1.jpg ..., the rest is printed.
cd "$(dirname "$0")/../.." || exit 1
s=$1; o=$2; shift 2
[ $# = 0 ] && set -- --area sampler
timeout 800 node tools/underloom/shot.mjs --eyes --size 960x540 --script "$s" "$@" > "$o.txt" 2>&1
python3 - "$o" <<'PY'
import sys,base64,re
t=open(sys.argv[1]+'.txt').read()
n=0
while True:
    k=t.find('data:image')
    if k<0: break
    e=re.compile(r'[^A-Za-z0-9+/=:;,]').search(t,k+20); e=e.start() if e else len(t)
    d=t[k:e]
    f=sys.argv[1] if not n else sys.argv[1].replace('.jpg',f'-{n}.jpg')
    open(f,'wb').write(base64.b64decode(d.split(',')[1])); t=t[:k]+'[pic]'+t[e:]; n+=1
print(t[:4000])
PY
