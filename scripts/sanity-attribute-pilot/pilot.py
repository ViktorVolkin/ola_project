"""Offline-only five-group preparation. No SDK, HTTP, credentials or subprocess.
The recovery original remains authoritative and distinct from import serialization.
"""
import argparse
import copy
import gzip
import hashlib
import io
import json
import os
from pathlib import Path, PurePosixPath
import re
import sys
import tarfile
import analyzer as a

PAGES = ('bouquetsPage', 'balloonsPage')
ALLOWED_TYPES = {*PAGES, 'product', 'sanity.imageAsset', 'sanity.fileAsset'}
ASSET_TYPES = {'sanity.imageAsset', 'sanity.fileAsset'}
SYSTEM_OMISSIONS = {'_rev', '_system'}
PRODUCT_FIELDS = {'title','description','images','category','priceCents','slug','active','collections'}
ASSET_FIELDS = {'assetId','extension','mimeType','originalFilename','path','sha1hash','size','url','metadata','label','title','description','creditLine','source','uploadId'}
TARGET = {'projectId':'zhn2ddaj','dataset':'staging'}


def guard_target(target):
    # No aliases, normalization, environment fallbacks or endpoint overrides.
    if type(target) is not dict or set(target) != set(TARGET) or target != TARGET:
        a.fail('DENIED_TARGET')


def future_write(target, operations, *, dry_run=True, transport=None):
    """Only a simulated/injected transport can be used. No live adapter ships.
    Even the valid target cannot apply at this pre-import checkpoint.
    """
    guard_target(target)
    if dry_run is not True:
        a.fail('OWNER_WRITE_APPROVAL_NOT_GRANTED')
    return {'dry_run':True, 'operations':len(operations), 'network_calls':0}


def refs(doc):
    def walk(v):
        if isinstance(v, dict):
            if '_ref' in v:
                if '_dataset' in v or '_projectId' in v: a.fail('CROSS_DATASET_REFERENCE_REQUIRES_DECISION')
                if not isinstance(v['_ref'], str) or not v['_ref']: a.fail('INVALID_REFERENCE')
                if '_weak' in v and type(v['_weak']) is not bool: a.fail('INVALID_REFERENCE_WEAK_FLAG')
                yield v['_ref'], v.get('_weak') is True
            for child in v.values(): yield from walk(child)
        elif isinstance(v, list):
            for child in v: yield from walk(child)
    # Server-owned provenance identity refs aren't Content Lake document refs.
    yield from walk({k:v for k,v in doc.items() if k != '_system'})


def subset(docs):
    by_id={d['_id']:d for d in docs}
    if len(by_id)!=len(docs): a.fail('DUPLICATE_ID')
    seeds=[]
    for page in PAGES:
        if page not in by_id or by_id[page]['_type'] != page: a.fail('PILOT_PUBLISHED_DOCUMENT_MISSING')
        seeds.append(page)
        if 'drafts.'+page in by_id: seeds.append('drafts.'+page)
    # Bounded deterministic actual product samples; no fictional IDs or content.
    for category in ('bouquets','balloons','gifts'):
        choices=sorted(d['_id'] for d in docs if d['_type']=='product' and not d['_id'].startswith('drafts.') and d.get('active') is True and d.get('category')==category)
        if not choices:
            if category == 'gifts':
                continue
            a.fail('ACTUAL_PRODUCT_SAMPLE_MISSING')
        seeds.append(choices[0])
    pending=list(seeds); chosen=set()
    while pending:
        ident=pending.pop()
        if ident in chosen: continue
        d=by_id.get(ident)
        if d is None: a.fail('HARD_REFERENCE_MISSING')
        if d['_type'] not in ALLOWED_TYPES or ident.startswith(('_.','versions.')): a.fail('SUBSET_DOCUMENT_NOT_ALLOWLISTED')
        chosen.add(ident)
        draft='drafts.'+ident
        if not ident.startswith('drafts.') and draft in by_id: pending.append(draft)
        for ref, weak in refs(d):
            if ref in by_id: pending.append(ref)
            elif not weak: a.fail('HARD_REFERENCE_MISSING')
    return [copy.deepcopy(d) for d in docs if d['_id'] in chosen]


def validate_editorial(docs):
    """Strict authoring/import readiness; analyzer roundtrip alone permits null.
    Validate the canonical old view without mutating the authoritative copy.
    """
    canonical=a.restore(docs,4)
    for d in canonical:
        if d['_type'] not in PAGES: continue
        a.check_known_schema(d)
        optional={'all','soft','bright','natural','statement','pending','selector1','selector2','selector3','selector4','selector5','seasonal'} if d['_type']=='bouquetsPage' else set()
        for kind, paths in a.SCHEMA_FAMILIES[d['_type']].items():
            for path in paths.split():
                v=a.get(d,path)
                if path in optional and (v is a.MISSING or v is None): continue
                if kind=='localized':
                    if not isinstance(v,dict) or any(not isinstance(v.get(k),str) or not v[k].strip() or len(v[k])>10000 or re.search('[<>]',v[k]) for k in a.LOCALES): a.fail('REQUIRED_LOCALES_INVALID',path=path)
                else:
                    if not isinstance(v,dict) or not isinstance(v.get('asset'),dict): a.fail('REQUIRED_IMAGE_INVALID',path=path)
                    match=re.fullmatch(r'image-([a-f0-9]{40})-([1-9]\d{0,4})x([1-9]\d{0,4})-(jpg|png|webp)',v['asset'].get('_ref',''))
                    if not match: a.fail('REQUIRED_IMAGE_INVALID',path=path)
                    for field, keys in [('crop',('top','bottom','left','right')),('hotspot',('x','y','width','height'))]:
                        if field not in v: continue
                        box=v[field]
                        if not isinstance(box,dict) or any(type(box.get(k)) not in (int,float) or not 0<=box[k]<=1 for k in keys): a.fail('IMAGE_GEOMETRY_INVALID',path=path)
                    if 'crop' in v:
                        c=v['crop']; w,h=int(match[2]),int(match[3])
                        # JS Math.round for positive values, not Python bankers rounding.
                        rnd=lambda n:int(n+0.5)
                        if c['left']+c['right']>=1 or c['top']+c['bottom']>=1 or rnd(w-c['right']*w-rnd(c['left']*w))<1 or rnd(h-c['bottom']*h-rnd(c['top']*h))<1: a.fail('IMAGE_GEOMETRY_INVALID',path=path)
                    if 'hotspot' in v and (v['hotspot']['width']==0 or v['hotspot']['height']==0): a.fail('IMAGE_GEOMETRY_INVALID',path=path)


def payload(doc):
    """Explicit preparation serialization, NOT blanket server-field replay.
    API import accepts id/type/createdAt/updatedAt. Rev/server _system are not
    assumed replayable; the private original retains them exactly. Unknown
    underscore fields fail, never silently disappear. Assets go via upload later.
    """
    if doc['_type'] not in ALLOWED_TYPES: a.fail('PAYLOAD_TYPE_NOT_ALLOWLISTED')
    if doc['_type'] in ASSET_TYPES: a.fail('ASSETS_REQUIRE_BINARY_UPLOAD_NOT_DOCUMENT_IMPORT')
    fields={'_id','_type','_createdAt','_updatedAt'}
    if doc['_type'] in PAGES:
        fields.update(path.split('.')[0] for paths in a.SCHEMA_FAMILIES[doc['_type']].values() for path in paths.split())
        fields.update(s['target'].split('.')[0] for s in a.MANIFEST if s['page']==doc['_type'])
    elif doc['_type']=='product': fields.update(PRODUCT_FIELDS)
    else: fields.update(ASSET_FIELDS)
    if set(doc)-fields-SYSTEM_OMISSIONS: a.fail('PAYLOAD_UNKNOWN_ROOT_FIELD')
    return {k:copy.deepcopy(v) for k,v in doc.items() if k in fields}


def validate_asset_source_policy(doc):
    # Asset identity/blob-derived fields MUST NOT be replayed as documents or
    # metadata patches. Installed @sanity/import/uploadAssets derives fresh
    # uploadId/size/hash from binary upload. Keep originals only for recovery.
    allowed=ASSET_FIELDS|{'_id','_type','_createdAt','_updatedAt'}|SYSTEM_OMISSIONS
    if set(doc)-allowed: a.fail('ASSET_UNKNOWN_ROOT_FIELD_REQUIRES_DECISION')


def report(docs):
    after=a.transform(docs,3)
    integrity=a.integrity(docs,after,3)
    before_paths,after_paths=a.union(docs),a.union(after)
    return after, {'measurement':'OFFLINE_FIVE_GROUP_PILOT_NOT_SERVER_PROOF', 'groups':[s['name'] for s in a.MANIFEST],
                   'before':a.stats(docs),'after':a.stats(after), 'net':len(before_paths)-len(after_paths),
                   'additive_peak_union':len(before_paths|after_paths),'rollback_union':len(before_paths|after_paths),
                   'budget':a.budget(len(after_paths)), 'integrity':integrity,
                   'note':'Full owner 19-group S3=1307 is not this pilot. id fields are included in counts.'}


def asset_binaries(backup, docs, max_bytes=512_000_000):
    """Inspect members safely and read ONLY required bytes. Never extractall.
    Accept the documented export naming: images/<asset-id-without-image->.ext,
    files/<asset-id-without-file->.ext, optionally below an export folder.
    Match by SHA1 and exact asset ID derived from its canonical dimensions/type.
    """
    assets=[d for d in docs if d['_type'] in ('sanity.imageAsset','sanity.fileAsset')]
    if not assets: return {}
    result={}
    try:
        # Bound decompression and validate every member in THIS read too; the
        # archive may not be trusted merely because read_input ran earlier.
        with Path(backup).open('rb') as stream:
            base=gzip.GzipFile(fileobj=stream) if str(backup).endswith(('.gz','.tgz')) else stream
            reader=a.BoundedReader(base,max_bytes); content=bytearray()
            while True:
                part=reader.read(1024*1024)
                if not part: break
                content.extend(part)
        with tarfile.open(fileobj=io.BytesIO(content),mode='r:') as archive:
            members=archive.getmembers()
            if len(members)>20_000: a.fail('MEMBER_LIMIT')
            total=0;names=set()
            for member in members:
                path=PurePosixPath(member.name)
                if path.is_absolute() or '..' in path.parts or '\\' in member.name: a.fail('UNSAFE_ARCHIVE_PATH')
                if not (member.isfile() or member.isdir()): a.fail('UNSAFE_ARCHIVE_MEMBER')
                if member.name in names: a.fail('DUPLICATE_ARCHIVE_MEMBER')
                names.add(member.name);total+=member.size
                if member.size<0 or total>max_bytes: a.fail('ARCHIVE_SIZE_LIMIT')
            for d in assets:
                ident=d['_id']; image=d['_type']=='sanity.imageAsset'
                pattern=r'image-([a-f0-9]{40})-([1-9]\d*)x([1-9]\d*)-(jpg|png|webp)' if image else r'file-([a-f0-9]{40})-([a-z0-9]+)'
                match=re.fullmatch(pattern,ident)
                if not match: a.fail('ASSET_ID_INVALID')
                extension=match[4] if image else match[2]
                filename=ident.removeprefix('image-' if image else 'file-').rsplit('-',1)[0]+'.'+extension
                candidates=[m for m in members if m.isfile() and len(PurePosixPath(m.name).parts)>=2 and PurePosixPath(m.name).parts[-2]==('images' if image else 'files') and PurePosixPath(m.name).name==filename]
                if not candidates:
                    # Some exports retain a noncanonical media filename.
                    for m in members:
                        if not m.isfile() or m.size > max_bytes:
                            continue
                        if d.get('size') is not None and m.size != d['size']:
                            continue
                        with archive.extractfile(m) as stream:
                            digest=hashlib.sha1()
                            for chunk in iter(lambda: stream.read(1024*1024), b''):
                                digest.update(chunk)
                        if digest.hexdigest()==match[1]:
                            candidates.append(m)
                if len(candidates)!=1 or candidates[0].size>max_bytes: a.fail('REQUIRED_BINARY_UNAVAILABLE_OR_AMBIGUOUS')
                binary=archive.extractfile(candidates[0]).read(max_bytes+1)
                if len(binary)>max_bytes or hashlib.sha1(binary).hexdigest()!=match[1]: a.fail('ASSET_BINARY_HASH_MISMATCH')
                if d.get('size') is not None and d['size']!=len(binary): a.fail('ASSET_BINARY_SIZE_MISMATCH')
                if d.get('extension')!=extension or d.get('sha1hash')!=match[1]: a.fail('ASSET_METADATA_MISMATCH')
                if image and d.get('mimeType')!='image/'+('jpeg' if extension=='jpg' else extension): a.fail('ASSET_METADATA_MISMATCH')
                result[ident]=binary
    except a.AuditError: raise
    except (OSError,EOFError,tarfile.TarError): a.fail('BINARY_ARCHIVE_UNAVAILABLE')
    return result


def patch_plan(before, after):
    """Revision-guarded future staging patch, never executed. Native no-op is
    normalized exact/idempotent; stale revisions must be rejected by the server.
    """
    if before['_id']!=after['_id'] or before['_type'] not in PAGES: a.fail('PATCH_IDENTITY_DENIED')
    if a.exact(before,after): return None
    if not isinstance(before.get('_rev'),str) or not before['_rev']: a.fail('PATCH_REV_REQUIRED')
    expected=a.transform([before],3)[0]
    if not a.exact(expected,after): a.fail('PATCH_NOT_EXACT_TRANSFORM')
    specs=[s for s in a.MANIFEST if s['page']==before['_type']]
    return {'patch':{'id':before['_id'],'ifRevisionID':before['_rev'],
                     'set':{s['target']:copy.deepcopy(a.get(after,s['target'])) for s in specs},
                     'unset':[p for s in specs for p in a.allowed_paths(s)]}}


def write_private(root, name, data):
    path=root/name
    fd=os.open(path,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600)
    with os.fdopen(fd,'wb') as stream: stream.write(data)


def prepare(backup, output, member=None, *, raw_backup=None):
    docs=a.read_input(raw_backup if raw_backup is not None else backup,member)
    selected=subset(docs)
    validate_editorial(selected)
    after,metrics=report(selected)
    # Full backup union, not the sum of five historical marginals.
    full_after,full_metrics=report(docs)
    if metrics['after']['maximum_document_attributes']>1000 or metrics['additive_peak_union']>1800: a.fail('SUBSET_ATTRIBUTE_BUDGET_NOT_SAFE')
    # Explicitly validate import payload policy even though no import is run.
    serialized=[]
    for d in after:
        if d['_type'] in ASSET_TYPES: validate_asset_source_policy(d)
        else: serialized.append(payload(d))
    binaries=asset_binaries(backup, selected)
    out=Path(output).expanduser().absolute()
    if not out.is_relative_to(a.ROOT) or '..' in Path(output).parts or out==a.ROOT: a.fail('OUTPUT_OUTSIDE_AUTHORIZED_ROOT')
    for p in (out,*out.parents):
        if p.is_symlink(): a.fail('OUTPUT_SYMLINK')
    out.mkdir(mode=0o700,parents=True,exist_ok=False)
    # Not an import-ready archive: transport wiring/upload/rebinding needs new
    # owner permission. Authoritative documents never enter the public report.
    encode=lambda ds: ('\n'.join(json.dumps(d,ensure_ascii=False) for d in ds)+'\n').encode()
    write_private(out,'recovery-original.ndjson',encode(selected))
    write_private(out,'pilot-transformed.ndjson',encode(after))
    write_private(out,'import-policy-documents.ndjson',encode(serialized))
    binary_dir=out/'binaries'; binary_dir.mkdir(mode=0o700)
    for ordinal,(ident,binary) in enumerate(binaries.items(),1): write_private(binary_dir,str(ordinal)+'.bin',binary)
    write_private(out,'private-binary-map.json',json.dumps({ident:str(i)+'.bin' for i,ident in enumerate(binaries,1)}).encode())
    safe={'status':'OFFLINE_SUBSET_PREPARED_NOT_IMPORTED','import_ready':False,'subset':metrics,'full_backup_five_groups':full_metrics,
          'asset_binary_count':len(binaries),'network_calls':0,'pending':'Creation/import/write credentials, server scope and asset upload/rebinding approval; no live importer provided. Availability provenance is external; this offline tool queries no dataset metadata.'}
    write_private(out,'report.json',json.dumps(safe,indent=2).encode())
    return safe


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--backup',required=True)
    parser.add_argument('--member')
    parser.add_argument('--output',required=True,help='NEW private directory under the authorized persistent task root')
    args=parser.parse_args()
    try:
        result=prepare(args.backup,args.output,args.member)
        print(json.dumps({'status':result['status'],'import_ready':False,'network_calls':0})); return 0
    except a.AuditError as error:
        print(json.dumps({'status':'BLOCKED','diagnostic':json.loads(str(error))})); return 2
    except (OSError,ValueError,TypeError,MemoryError,RecursionError):
        print(json.dumps({'status':'BLOCKED','diagnostic':{'code':'IO_OR_RESOURCE_FAILURE'}})); return 2
if __name__=='__main__': sys.exit(main())
