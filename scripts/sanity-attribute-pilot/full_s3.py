#!/usr/bin/env python3
"""Full S3 local simulation. No writes, network, credentials or import."""
import argparse
import copy
import json
import sys
from pathlib import Path

import analyzer as a

def specs():
    # Shared source for all 19 groups; verified identities are not inferred from copy.
    manifest = Path(__file__).resolve().parents[2] / "studio/schemaTypes/shared/s3-manifest.json"
    result = json.loads(manifest.read_text(encoding="utf-8"))
    existing = {s['name']: s for s in a.MANIFEST + a.HOME_MANIFEST}
    assert len(result) == 19 and len({s['name'] for s in result}) == 19
    for spec in result:
        if spec['name'] in existing and not a.exact(spec, existing[spec['name']]):
            raise ValueError('Manifest differs from accepted group: ' + spec['name'])
    return result


def has_export_marker(v):
    if isinstance(v, dict):
        return '_sanityAsset' in v or any(has_export_marker(x) for x in v.values())
    if isinstance(v, list):
        return any(has_export_marker(x) for x in v)
    return False


def run(docs):
    full_specs = specs()
    if any(has_export_marker(d) for d in docs):
        raise ValueError('CLI_ASSET_SERIALIZATION_NOT_RAW: supply raw NDJSON with asset._ref')
    pages = {s['page'] for s in full_specs}
    for page in pages:
        if not any(d['_id'] == page and d['_type'] == page for d in docs):
            raise ValueError('MISSING_PUBLISHED_PAGE: ' + page)
    coverage = {}
    for spec in full_specs:
        relevant = [d for d in docs if d['_type'] == spec['page']]
        coverage[spec['name']] = {'documents': len(relevant), 'complete_old_groups': 0}
        for d in relevant:
            if a.get(d, spec['target']) is not a.MISSING:
                raise ValueError('INPUT_NOT_ORIGINAL: ' + spec['name'])
            if not all(a.get(d, p) is not a.MISSING for p in a.allowed_paths(spec)):
                raise ValueError('INCOMPLETE_SOURCE_GROUP: ' + spec['name'])
            coverage[spec['name']]['complete_old_groups'] += 1
    pilot = a.transform(docs, 3)
    full = a.transform(docs, 3, full_specs)
    integrity = a.integrity(docs, full, 3, full_specs)
    for before, after in zip(docs, full):
        if before['_type'] not in pages and not a.exact(before, after):
            raise ValueError('NON_EDITORIAL_CHANGED')
    for spec in full_specs:
        for d in full:
            if d['_type'] == spec['page']:
                if len(a.get(d, spec['target'])) != len(spec['entries']):
                    raise ValueError('TARGET_CARDINALITY: ' + spec['name'])
    b, p, f = a.union(docs), a.union(pilot), a.union(full)
    return {'measurement': 'LOCAL_SIMULATION_NOT_SERVER_PROOF',
            'documents': len(docs), 'groups': len(full_specs),
            'original_attributes': len(b), 'five_group_pilot': len(p),
            'full_s3_attributes': len(f), 'total_savings': len(b)-len(f),
            'additional_savings': len(p)-len(f), 'additive_peak_union': len(b|f),
            'max_document_attributes': a.stats(full)['maximum_document_attributes'],
            'target_1500_met': len(f)<=1500, 'peak_over_2000': len(b|f)>2000,
            'integrity': integrity, 'non_editorial_unchanged': True,
            'coverage': coverage, 'network_calls': 0}


def self_test():
    image = {'_type':'image','asset':{'_type':'reference','_ref':'image-'+'a'*40+'-1200x800-jpg'},'crop':{'top':0,'bottom':0.1,'left':0,'right':0}}
    docs = []
    for page, kinds in a.SCHEMA_FAMILIES.items():
        d = {'_id':page,'_type':page,'_rev':'synthetic','_system':{'values':[None,0,False,1.0]}}
        for kind, paths in kinds.items():
            for path in paths.split():
                a.put(d,path,copy.deepcopy(image) if kind=='image' else {k:path+':'+k for k in a.LOCALES})
        docs.append(d)
        draft = copy.deepcopy(d); draft['_id']='drafts.'+page; docs.append(draft)
    docs.append({'_id':'synthetic-product','_type':'product','active':False,'priceCents':0})
    r=run(docs)
    assert r['groups']==19 and all(v['complete_old_groups']==2 for v in r['coverage'].values())
    assert r['non_editorial_unchanged'] and r['integrity'].startswith('PASS')
    # Every group: missing source and dual representation must fail closed.
    for spec in specs():
        for fault in ('missing','mixed'):
            broken=copy.deepcopy(docs)
            d=next(x for x in broken if x['_id']==spec['page'])
            if fault=='missing': a.remove(d,a.allowed_paths(spec)[0])
            else: a.put(d,spec['target'],[])
            try: run(broken)
            except ValueError: pass
            else: raise AssertionError('Accepted invalid source: '+spec['name'])
    broken=copy.deepcopy(docs); broken[0]['hero']['photo']['_sanityAsset']='image@synthetic'
    try: run(broken)
    except ValueError as exc: assert str(exc).startswith('CLI_ASSET_SERIALIZATION_NOT_RAW')
    else: raise AssertionError('Accepted CLI asset marker')
    print('SELF-TEST PASS: 19 groups, six published/draft pairs, 38 invalid-group cases, export marker rejected')


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    group=parser.add_mutually_exclusive_group(required=True)
    group.add_argument('--self-test',action='store_true')
    group.add_argument('--input',type=Path)
    args=parser.parse_args()
    try:
        if args.self_test: self_test()
        else: print(json.dumps(run(a.read_input(args.input)),indent=2))
    except (ValueError,a.AuditError) as exc:
        print('BLOCKED:',str(exc),file=sys.stderr)
        sys.exit(2)
