#!/bin/bash
# Requires the local reader image and installed dependencies. No host settings.
set -euo pipefail
work=$(mktemp -d)
containers=()
cleanup() {
  for id in "${containers[@]}"; do docker rm -f "$id" >/dev/null; done
  rm -rf -- "$work"
}
trap cleanup EXIT
cp -R atlas bin reference examples .npmrc package.json NOTICES.md LICENSE "$work"
mkdir "$work/test"
cp test/{speech,paging}.py "$work/test"
if [[ ${LOCAL_READER:-} == code ]]; then
  cp test/{code-reader.js,synthetic.js,dispatch.py,ssml_test.py} "$work/test"
fi
ln -s "$PWD/node_modules" "$work/node_modules"
cd "$work"
npm run --silent build -- --input examples/demo.csv
npm run --silent verify
if [[ ${LOCAL_READER:-} == 1 ]]; then
  # Only in this scratch tree. Keep the verified ordinary distribution intact.
  node --input-type=module <<'JS'
import {render} from './bin/release.js'
import {readFileSync,writeFileSync,copyFileSync} from 'node:fs'
const files=await render(JSON.parse(readFileSync('dist/routes.json')),'/',true)
writeFileSync('test/local-atlas.js',files['atlas.js'])
copyFileSync('atlas/local.js','test/local.js')
JS
fi
if [[ ${LOCAL_READER:-} == file || ${LOCAL_READER:-} == *headings ]]; then
  node --input-type=module <<'JS'
import {offlineDocument} from './bin/offline.js'
import {readFileSync,writeFileSync} from 'node:fs'
const demo=JSON.parse(readFileSync('dist/routes.json'))
const group=demo.groups.find(g=>g.from==='HND' && g.to==='SIN' && g.airline==='NH')
const groups=Array.from({length:17},(_,i)=>({...group,year:2000+i}))
const {HND,SIN}=demo.airports
const html=await offlineDocument({version:2,groups,airports:{HND,SIN},carriers:{NH:demo.carriers.NH}},
  groups.map(()=>[{number:'NH007'}]))
writeFileSync('dist/synthetic.html',html)
writeFileSync('dist/broken.html',html.toString().replace('id="payload" hidden>','id="payload" hidden>AA'))
JS
fi
create_reader() {
  reader=$(docker run -d --pull=never --network=none --cap-drop=ALL \
    --security-opt=no-new-privileges --user 10001:10001 caelum-orca-reader:f02-20261215)
  containers+=("$reader")
  COPYFILE_DISABLE=1 tar -cf - dist test | docker exec -i "$reader" sh -c \
    'cd /home/reader && tar -xf - && mv dist site'
}
create_reader
baseline=$reader
if [[ ${LOCAL_READER:-} == 1 || ${LOCAL_READER:-} == file || ${LOCAL_READER:-} == *headings || ${LOCAL_READER:-} == code ]]; then
  docker exec -e LOCAL_READER=setup "$baseline" /opt/atlas-reader/start python3 test/speech.py
else
  docker exec "$baseline" /opt/atlas-reader/start python3 test/speech.py
fi
pids=()
for lang in en zh-CN; do
  create_reader
  docker exec "$baseline" cat /home/reader/.local/share/orca/user-settings.conf |
    docker exec -i -e PAGING="$lang" "$reader" python3 -c '
import json,sys,os,pathlib
s=json.load(sys.stdin)
zh=os.environ["PAGING"]=="zh-CN"
for voice in s["general"]["voices"].values():
    voice.update(family=dict(lang="zh" if zh else "en",dialect="CN" if zh else "US"),established=True,rate=70)
folder=pathlib.Path.home()/".local/share/orca"
folder.mkdir(parents=True,exist_ok=True)
(folder/"user-settings.conf").write_text(json.dumps(s))'
  if [[ ${LOCAL_READER:-} == code ]]; then
    # The code harness prints only a validated summary. Never spool arbitrary
    # reader diagnostics for this flow, even when a subprocess fails.
    node test/code-reader.js "$reader" "$lang" 2>/dev/null &
  else
    docker exec -e LOCAL_READER="${LOCAL_READER:-}" -e PAGING="$lang" "$reader" /opt/atlas-reader/start python3 test/speech.py >"$lang.log" 2>&1 &
  fi
  pids+=("$!")
  if [[ ${LOCAL_READER:-} == code && -n ${SSML_NEGATIVE:-} ]]; then
    docker exec "$reader" python3 test/ssml_test.py "$lang" "$SSML_NEGATIVE" &
    pids+=("$!")
  fi
done
status=0
for pid in "${pids[@]}"; do wait "$pid" || status=1; done
if [[ ${LOCAL_READER:-} == code ]]; then
  if ((status)); then echo "Isolated reader verification failed" >&2; fi
else
  cat en.log zh-CN.log
fi
exit "$status"
