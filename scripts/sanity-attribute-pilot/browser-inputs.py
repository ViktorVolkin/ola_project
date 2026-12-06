"""Create explicitly synthetic browser inputs, outside the versioned tree."""
import json
from pathlib import Path
import analyzer as a
from test_pilot import fixtures
root=Path('/root/deliverables/ola-sanity-attribute-optimization-002-pilot')
docs,binary=fixtures()
published=[d for d in docs if d['_type'] in ('bouquetsPage','balloonsPage') and not d['_id'].startswith('drafts.')]
for mode,values in [('before',published),('after',a.transform(published,3))]:
    p=Path('/tmp/ola-attribute-pilot-'+mode+'-fixture.json')
    with p.open('x') as out: json.dump({d['_type']:d for d in values},out)
(root/'synthetic-browser-image.png').write_bytes(binary)
print('Created SYNTHETIC before/after inputs, not real CMS content')
