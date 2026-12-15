"""Check all pinned image hashes and publish the native baseline record."""
import sys, hashlib, json
from pathlib import Path

expected={n:h for h,n in (l.split() for l in Path('docs/production-qa/sha256.txt').read_text().splitlines())}
report={}
for mode,folder in zip(['pinned','candidate'],sys.argv[1:], strict=True):
    qa=Path(folder)
    files={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in qa.glob('rive-projects/*/*-qa-*/*.png')}
    assert files==expected and len(files)==324,mode
    report[mode]={'matched':len(files),'revisions':(qa/'revisions.txt').read_text().splitlines()}
seeks=json.loads(Path('build/native/bench/out/seek-results.json').read_text())
assert sorted(s['frame'] for s in seeks)==list(range(120))
report['seeks']=seeks
Path('docs/native/baseline.json').write_text(json.dumps(report,indent=2)+'\n')
