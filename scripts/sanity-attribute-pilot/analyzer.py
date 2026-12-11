#!/usr/bin/env python3
"""Offline audit only. Stdlib; no network, CMS client, extraction or raw output.
Counts all JSON paths/types, globally (not by document type). See README.
"""
import argparse
import copy
import gzip
import io
import json
import math
import os
from pathlib import Path, PurePosixPath
import sys
import tarfile

ROOT = Path('/root/deliverables/ola-sanity-attribute-optimization-002-pilot')
LOCALES = ('en', 'ru', 'sr')
MISSING = object()
class AuditError(Exception):
    pass

def fail(code, ordinal=None, path=None):
    # Never include values, IDs, revisions, archive names or parser exceptions.
    raise AuditError(json.dumps(dict(code=code, document_ordinal=ordinal, path=path)))

def dtype(v):
    if v is None: return 'null'
    if isinstance(v, bool): return 'boolean'
    if isinstance(v, int): return 'integer'
    if isinstance(v, float):
        if not math.isfinite(v): fail('NON_FINITE_NUMBER')
        return 'float'
    if isinstance(v, str): return 'string'
    if isinstance(v, dict): return 'object'
    if isinstance(v, list): return 'array'
    fail('NOT_JSON')

def exact(a, b):
    if type(a) is not type(b): return False
    if isinstance(a, dict): return a.keys() == b.keys() and all(exact(a[k], b[k]) for k in a)
    if isinstance(a, list): return len(a) == len(b) and all(exact(x,y) for x,y in zip(a,b))
    return a == b

def attributes(value):
    result = set()
    def walk(v, p, depth):
        if depth > 64: fail('MAX_DEPTH')
        t = dtype(v)
        if p: result.add((p,t))
        if isinstance(v, dict):
            for k, x in v.items():
                walk(x,p+'['+json.dumps(k, ensure_ascii=True)+']',depth+1)
        elif isinstance(v, list):
            for x in v: walk(x,p+'[]',depth+1)
    walk(value,'',0)
    return result

def union(docs):
    s=set()
    for d in docs: s.update(attributes(d))
    return s

def stats(docs):
    # Do not expose arbitrary _type values; opaque stable ordinal types instead.
    kinds={}
    for d in docs: kinds.setdefault(d['_type'],[]).append(d)
    return dict(documents=len(docs), drafts=sum(d['_id'].startswith('drafts.') for d in docs),
                global_attributes=len(union(docs)),
                maximum_document_attributes=max((len(attributes(d)) for d in docs),default=0),
                over_1000_document_ordinals=[i for i,d in enumerate(docs,1) if len(attributes(d))>1000],
                type_scoped=[dict(type_ordinal=i+1,documents=len(ds),attributes=len(union(ds))) for i,ds in enumerate(kinds.values())],
                type_scoped_sum=sum(len(union(ds)) for ds in kinds.values()))

def pairs_no_duplicates(entries):
    d={}
    for k,v in entries:
        if k in d: fail('DUPLICATE_JSON_KEY')
        d[k]=v
    return d

def parse_json(raw):
    try:
        return json.loads(raw, object_pairs_hook=pairs_no_duplicates,
                          parse_constant=lambda _: fail('NON_FINITE_NUMBER'))
    except AuditError: raise
    except (ValueError, UnicodeError, RecursionError): fail('INVALID_JSON')

class BoundedReader:
    def __init__(self, base, limit): self.base,self.limit,self.used=base,limit,0
    def read(self, n=-1):
        n=min(n if n>=0 else self.limit+1,self.limit-self.used+1)
        data=self.base.read(n);self.used+=len(data)
        if self.used>self.limit: fail('DECOMPRESSED_LIMIT')
        return data

def read_input(path, member=None, max_bytes=512_000_000, max_line=32_000_000,
               max_docs=100_000, max_members=20_000):
    path=Path(path)
    docs=[]; ids={}; revs={}
    def lines(stream):
        used=0
        while True:
            raw=stream.readline(max_line+1)
            if not raw: break
            used+=len(raw)
            if len(raw)>max_line: fail('LINE_LIMIT',len(docs)+1)
            if used>max_bytes: fail('DOCUMENT_BYTES_LIMIT')
            if not raw.strip(): continue
            d=parse_json(raw)
            n=len(docs)+1
            if not isinstance(d,dict): fail('DOCUMENT_NOT_OBJECT',n)
            if not isinstance(d.get('_id'),str) or not d['_id'] or not isinstance(d.get('_type'),str) or not d['_type']:
                fail('DOCUMENT_ID_TYPE_REQUIRED',n)
            if '_rev' in d and not isinstance(d['_rev'],str): fail('REV_TYPE',n)
            if d['_id'] in ids:
                previous=docs[ids[d['_id']]]
                fail('DUPLICATE_ID_IDENTICAL' if exact(previous,d) else 'DUPLICATE_ID_REV_CONFLICT',n)
            # Revisions are document-local; same revision across different IDs is not an error.
            ids[d['_id']]=len(docs)
            attributes(d)  # Depth/type validation before storing.
            docs.append(d)
            if len(docs)>max_docs: fail('DOCUMENT_LIMIT')
    if path.name.endswith(('.tar.gz','.tgz','.tar')):
        # Bounded decompression spool in RAM only; avoids getmembers() scanning a bomb.
        try:
            with path.open('rb') as f:
                base=gzip.GzipFile(fileobj=f) if path.name.endswith(('.gz','.tgz')) else f
                reader=BoundedReader(base,max_bytes)
                data=bytearray()
                while True:
                    chunk=reader.read(1024*1024)
                    if not chunk: break
                    data.extend(chunk)
            with tarfile.open(fileobj=io.BytesIO(data),mode='r:') as tf:
                members=tf.getmembers()
                if len(members)>max_members: fail('MEMBER_LIMIT')
                candidates=[]
                total=0
                for m in members:
                    p=PurePosixPath(m.name)
                    if p.is_absolute() or '..' in p.parts or '\\' in m.name: fail('UNSAFE_ARCHIVE_PATH')
                    if not (m.isfile() or m.isdir()): fail('UNSAFE_ARCHIVE_MEMBER')
                    total+=m.size
                    if m.size<0 or total>max_bytes: fail('ARCHIVE_SIZE_LIMIT')
                    if m.isfile() and (m.name==member if member else p.name=='data.ndjson'):
                        candidates.append(m)
                if len(candidates)!=1: fail('SELECT_EXACTLY_ONE_NDJSON_MEMBER')
                with tf.extractfile(candidates[0]) as stream: lines(stream)
        except AuditError: raise
        except (tarfile.TarError, OSError, EOFError): fail('INVALID_ARCHIVE')
    else:
        if member: fail('MEMBER_REQUIRES_TAR')
        try:
            if path.stat().st_size>max_bytes: fail('INPUT_SIZE_LIMIT')
            with path.open('rb') as stream: lines(stream)
        except OSError: fail('INPUT_UNAVAILABLE')
    if not docs: fail('EMPTY_EXPORT')
    return docs

def get(node,path):
    for k in path.split('.') if path else []:
        if not isinstance(node,dict) or k not in node:return MISSING
        node=node[k]
    return node

def put(node,path,value):
    keys=path.split('.')
    for k in keys[:-1]:
        if k not in node: node[k]={}
        if not isinstance(node[k],dict): fail('PARENT_NOT_OBJECT',path=path)
        node=node[k]
    node[keys[-1]]=value

def remove(node,path):
    keys=path.split('.');p=get(node,'.'.join(keys[:-1]))
    if isinstance(p,dict): p.pop(keys[-1],None)

# Explicit schema-derived source correspondences. No recursive generic normalization.
# Each mapping consumes whole named slot objects, or explicitly paired flat leaves.
# S1 deliberately has no deletion candidates confirmed by a current raw export.
CLEANUP_ALLOWLIST = []
MANIFEST=[]
def group(page,parent,ids,fields,level=3,keep=(),*,manifest=None):
    mapping=[dict(key=k,fields={'value': (parent+'.' if parent else '')+k}) for k in ids]
    semantic_types = {
        ('balloonsPage','categories'):'editorialCategoryCard',
        ('balloonsPage','favourites'):'editorialFavouriteCard',
        ('balloonsPage','personalisation'):'editorialGiftOption',
        ('homePage','services'):'editorialServiceCard',
        ('homePage','moods'):'editorialMoodCard',
        ('homePage','extras'):'editorialExtraCard',
        ('weddingsPage','categories'):'editorialCategoryCard',
        ('weddingsPage','process'):'editorialProcessStep',
        ('weddingsPage','inspiration'):'editorialInspirationCard',
        ('aboutPage','principles'):'editorialPrinciple',
        ('aboutPage','why'):'editorialReason',
    }
    (MANIFEST if manifest is None else manifest).append(dict(name=page+'.'+parent, page=page, target=parent+'.items',
                         item_type=semantic_types[page,parent],level=level,
                         entries=mapping,whole_fields=fields.split(),keep=list(keep)))
def flat(page,name,target,entries,level=3):
    MANIFEST.append(dict(name=page+'.'+name,page=page,target=target,entries=entries,
                         item_type='editorial'+name.title()+'Item',level=level,whole_fields=None,keep=[]))
def entry(key,**fields):return dict(key=key,fields=fields)
group('balloonsPage','categories',['sets','balloons','gifts','personalised'],'title description imageAlt photo',2)
group('balloonsPage','favourites',['blush','birthday','colourful','neutral'],'title imageAlt photo',2,('eyebrow','title'))
group('balloonsPage','personalisation',['chocolates','teddy','card','personalisation'],'title imageAlt photo',2,('eyebrow','title','body','imageAlt','photo'))

card_names=['cardSoft','cardNatural','cardPeachy','cardWild','cardSunset','cardLavender','cardGarden','cardBeauty']
flat('bouquetsPage','cards','cards',[entry(k,title=k,photo='card'+str(i+1)) for i,k in enumerate(card_names)])
flat('bouquetsPage','seasons','seasons',[entry(k,title=k,photo='seasonal'+k.title()) for k in ('spring','summer','autumn','winter')])
# Home candidates are opt-in until the schema, runtime and editing paths land.
# Default five-group preparation and its staging allowlist remain unchanged.
HOME_MANIFEST = []
group('homePage','services',['flowers','balloons','weddings'],'title description alt photo',keep=('weddingsMobile',),manifest=HOME_MANIFEST)
group('homePage','moods',['romantic','bright','natural'],'title alt photo',manifest=HOME_MANIFEST)
group('homePage','extras',['balloons','card','chocolates'],'title alt photo',keep=('title','description'),manifest=HOME_MANIFEST)
# Explicit domain identity is separate from the technical source key.
# Bouquet collection IDs are proven by src/content/bouquets.ts; balloons IDs
# are existing semantic IDs in balloonsShape. Seasons use the existing seasons.
for spec in MANIFEST + HOME_MANIFEST:
    ids = ['bouquet-soft-romance','bouquet-natural-airy','bouquet-peachy-mood',
           'bouquet-wild-beauty','bouquet-sunset','bouquet-lavender-haze',
           'bouquet-garden-style','bouquet-natural-beauty'] if spec['target']=='cards' else [e['key'] for e in spec['entries']]
    for e, domain_id in zip(spec['entries'], ids): e['id'] = domain_id

def allowed_paths(spec):
    return [p for e in spec['entries'] for p in e['fields'].values()]

def validate_item_payload(v,allowed,path):
    if not isinstance(v,dict): fail('SLOT_NOT_OBJECT',path=path)
    if set(v)-set(allowed)-{'_type'}: fail('UNKNOWN_SLOT_FIELDS',path=path)
    if '_type' in v and not isinstance(v['_type'],str):fail('SLOT_TYPE_NOT_STRING',path=path)
    # Subtrees are moved byte/value-exact, never reconstructed. Null/mixed values retained.

def apply_spec(doc,spec,inverse=False):
    sources=allowed_paths(spec)
    old=[get(doc,p) is not MISSING for p in sources]
    target=get(doc,spec['target'])
    if target is not MISSING and any(old): fail('DUAL_REPRESENTATION',path=spec['name'])
    if target is not MISSING:
        if not isinstance(target,list):fail('TARGET_NOT_ARRAY',path=spec['name'])
        expected=[e['key'] for e in spec['entries']]
        if len(target)!=len(expected): fail('TARGET_CARDINALITY',path=spec['name'])
        if [x.get('_key') if isinstance(x,dict) else None for x in target]!=expected:
            fail('TARGET_KEY_ORDER_OR_DUPLICATE',path=spec['name'])
        for item,e in zip(target,spec['entries']):
            allowed=set(e['fields'])|{'_key','_type','id'}
            if set(item)!=allowed or item['_type']!=spec['item_type'] or item['id']!=e['id']:fail('UNKNOWN_TARGET_FIELDS_OR_TYPE',path=spec['name'])
            if spec['whole_fields']:validate_item_payload(item['value'],spec['whole_fields'],spec['name'])
        if not inverse:return
        remove(doc,spec['target'])
        for item,e in zip(target,spec['entries']):
            for k,p in e['fields'].items():put(doc,p,copy.deepcopy(item[k]))
        return
    if inverse or not any(old):return
    # Partial optional groups cannot silently create absent values; fail closed.
    if not all(old):fail('PARTIAL_GROUP_REQUIRES_DECISION',path=spec['name'])
    if spec['whole_fields']:
        parent=spec['target'].rsplit('.',1)[0];p=get(doc,parent)
        allowed={e['key'] for e in spec['entries']}|set(spec['keep'])|{'_type'}
        if not isinstance(p,dict) or set(p)-allowed:fail('UNKNOWN_GROUP_FIELDS',path=spec['name'])
    items=[]
    for e in spec['entries']:
        item={'_key':e['key'],'_type':spec['item_type'],'id':e['id']}
        for k,p in e['fields'].items():
            value=get(doc,p)
            if spec['whole_fields']:validate_item_payload(value,spec['whole_fields'],p)
            item[k]=copy.deepcopy(value)
        items.append(item)
    for p in sources:remove(doc,p)
    put(doc,spec['target'],items)

# Exhaustive custom leaf families from the six inspected schemas. Builtin image
# internals are validated structurally below, never rewritten or printed.
SCHEMA_FAMILIES = {
 'homePage': {
 'localized': 'hero.eyebrow hero.title hero.description hero.alt hero.handwritten custom.eyebrow custom.title custom.description custom.alt meet.eyebrow meet.title meet.description meet.alt meet.handwritten events.eyebrow events.title events.description events.alt services.flowers.title services.flowers.description services.flowers.alt services.balloons.title services.balloons.description services.balloons.alt services.weddings.title services.weddings.description services.weddings.alt mood.eyebrow mood.title mood.description moods.romantic.title moods.romantic.alt moods.bright.title moods.bright.alt moods.natural.title moods.natural.alt extras.title extras.description extras.balloons.title extras.balloons.alt extras.card.title extras.card.alt extras.chocolates.title extras.chocolates.alt labels.shopBouquets labels.letOlaChoose labels.servicesLabel labels.viewAllBouquets labels.viewBouquet labels.moodRailLabel labels.letOlaCreate labels.aboutOla labels.exploreEvents',
 'image': 'hero.photo custom.photo meet.photo events.photo services.flowers.photo services.balloons.photo services.weddings.photo services.weddingsMobile moods.romantic.photo moods.bright.photo moods.natural.photo extras.balloons.photo extras.card.photo extras.chocolates.photo'},
 'aboutPage': {
 'localized': 'hero.eyebrow hero.title hero.body hero.handwritten hero.alt story.eyebrow story.title story.paragraph1 story.paragraph2 story.signature story.imageAlt principles.item1.label principles.item2.label principles.item3.label principles.item4.label style.eyebrow style.title style.body style.alt1 style.alt2 style.alt3 why.eyebrow why.title why.body why.imageOverlay why.imageAlt why.reason1.title why.reason1.description why.reason2.title why.reason2.description why.reason3.title why.reason3.description why.reason4.title why.reason4.description cta.eyebrow cta.title cta.body cta.imageOverlay cta.imageAlt labels.ourStory labels.exploreBouquets labels.messageUs labels.principlesLabel',
 'image': 'hero.photo story.photo style.photo1 style.photo2 style.photo3 why.photo cta.photo'},
 'balloonsPage': {
 'localized': 'pageTitle hero.title hero.titleTablet hero.titleDesktop hero.body hero.imageAlt categories.sets.title categories.sets.description categories.sets.imageAlt categories.balloons.title categories.balloons.description categories.balloons.imageAlt categories.gifts.title categories.gifts.description categories.gifts.imageAlt categories.personalised.title categories.personalised.description categories.personalised.imageAlt favourites.eyebrow favourites.title favourites.blush.title favourites.blush.imageAlt favourites.birthday.title favourites.birthday.imageAlt favourites.colourful.title favourites.colourful.imageAlt favourites.neutral.title favourites.neutral.imageAlt personalisation.eyebrow personalisation.title personalisation.body personalisation.imageAlt personalisation.chocolates.title personalisation.chocolates.imageAlt personalisation.teddy.title personalisation.teddy.imageAlt personalisation.card.title personalisation.card.imageAlt personalisation.personalisation.title personalisation.personalisation.imageAlt cta.title cta.body cta.imageAlt labels.home labels.exploreSets labels.categoriesLabel labels.enquire labels.askSets labels.createGift',
 'image': 'hero.photo categories.sets.photo categories.balloons.photo categories.gifts.photo categories.personalised.photo favourites.blush.photo favourites.birthday.photo favourites.colourful.photo favourites.neutral.photo personalisation.photo personalisation.chocolates.photo personalisation.teddy.photo personalisation.card.photo personalisation.personalisation.photo cta.photo'},
 'weddingsPage': {
 'localized': 'hero.title hero.lead hero.body hero.handwritten hero.imageAlt categories.weddings.title categories.weddings.description categories.weddings.imageAlt categories.private.title categories.private.description categories.private.imageAlt categories.corporate.title categories.corporate.description categories.corporate.imageAlt categories.rentals.title categories.rentals.description categories.rentals.imageAlt approach.eyebrow approach.title approach.body approach.imageAlt process.eyebrow process.title process.step1.title process.step1.description process.step2.title process.step2.description process.step3.title process.step3.description process.step4.title process.step4.description inspiration.eyebrow inspiration.title inspiration.ceremony.caption inspiration.ceremony.imageAlt inspiration.dinner.caption inspiration.dinner.imageAlt inspiration.engagement.caption inspiration.engagement.imageAlt inspiration.gathering.caption inspiration.gathering.imageAlt cta.eyebrow cta.title cta.body cta.handwritten cta.imageAlt labels.home labels.planEvent labels.ourProcess labels.discussEvent labels.contactWhatsapp labels.categoriesLabel',
 'image': 'hero.photo categories.weddings.photo categories.private.photo categories.corporate.photo categories.rentals.photo approach.photo inspiration.ceremony.photo inspiration.dinner.photo inspiration.engagement.photo inspiration.gathering.photo'},
 'bouquetsPage': {
 'localized': 'breadcrumb title subtitle body script explore heading cardSoft cardNatural cardPeachy cardWild cardSunset cardLavender cardGarden cardBeauty enquire customEyebrow customTitle customBody customAction seasonalEyebrow seasonalTitle seasonalBody spring summer autumn winter all soft bright natural statement pending',
 'image': 'hero selector1 selector2 selector3 selector4 selector5 card1 card2 card3 card4 card5 card6 card7 card8 custom seasonal seasonalSpring seasonalSummer seasonalAutumn seasonalWinter'},
 'contactPage': {
 'localized': 'home page heroTitle heroBody heroAction heroScript geoEyebrow geoTitle geoBody row1Title row1Body row2Title row2Body row3Title row3Body panelEyebrow panelTitle panelBody panelAction topic1Title topic1Body topic2Title topic2Body topic3Title topic3Body processEyebrow processTitle step1Title step1Body step2Title step2Body step3Title step3Body step4Title step4Body caption faqEyebrow faqTitle q1 a1 q2 a2 q3 a3 q4 a4 q5 a5 q6 a6 q7 a7',
 'image': 'hero.photo geography.photo question.photo custom.photo events.photo editorial.photo'}}

def check_known_schema(doc):
    page=doc['_type']
    if page not in SCHEMA_FAMILIES:return
    tree={}
    for kind,paths in SCHEMA_FAMILIES[page].items():
        for path in paths.split():put(tree,path,kind)
    def walk(v,shape,path):
        if v is None:return  # Preserve explicit JSON null, not a missing value.
        if shape=='localized':
            if not isinstance(v,dict):fail('AMBIGUOUS_LOCALIZED_DATATYPE',path=path)
            if set(v)-set(LOCALES)-{'_type'}:fail('UNKNOWN_LOCALIZED_FIELDS',path=path)
            if any(x is not None and not isinstance(x,str) for x in v.values()):fail('AMBIGUOUS_LOCALIZED_DATATYPE',path=path)
            return
        if shape=='image':
            if not isinstance(v,dict):fail('AMBIGUOUS_IMAGE_DATATYPE',path=path)
            allowed={'_type','_key','asset','crop','hotspot'}
            if set(v)-allowed:fail('UNKNOWN_IMAGE_FIELDS',path=path)
            for k,fields in [('asset',{'_type','_ref','_weak'}),('crop',{'_type','top','bottom','left','right'}),('hotspot',{'_type','x','y','width','height'})]:
                child=v.get(k)
                if child is not None and (not isinstance(child,dict) or set(child)-fields):fail('UNKNOWN_IMAGE_SUBFIELDS',path=path+'.'+k)
            return
        if not isinstance(v,dict):fail('AMBIGUOUS_OBJECT_DATATYPE',path=path)
        for k,child in v.items():
            if k in ('_type','_key'):continue
            # Only the root server-owned subtree is exempt from the custom
            # schema whitelist. It is NOT removed from data/count/roundtrip.
            if path=='' and k in ('_id','_rev','_createdAt','_updatedAt','_system'):continue
            if k not in shape:fail('UNKNOWN_SCHEMA_FIELD',path=path or 'ROOT')
            walk(child,shape[k],path+'.'+k if path else k)
    walk(doc,tree,'')

def transform(docs,level,specs=None):
    specs=MANIFEST if specs is None else specs
    # Canonical validation must recognize explicitly enabled specs as well as
    # the default pilot groups (including previously normalized documents).
    canonical_specs = {s['name']: s for s in MANIFEST}
    canonical_specs.update((s['name'], s) for s in specs)
    result=copy.deepcopy(docs)
    for n,d in enumerate(result,1):
        try:
            if level >= 2:
                # Validate canonical inverse view so already-normalized native arrays
                # remain idempotent while unknown dataset-only fields fail closed.
                canonical = restore([d], 4,list(canonical_specs.values()))[0]
                check_known_schema(canonical)
            for spec in specs:
                if level>=spec['level'] and d['_type']==spec['page']:
                    if d['_id'] not in (spec['page'],'drafts.'+spec['page']):
                        fail('NONCANONICAL_EDITORIAL_ID',n)
                    apply_spec(d,spec)
        except AuditError as exc:
            diag=json.loads(str(exc));diag['document_ordinal']=n
            raise AuditError(json.dumps(diag)) from None
    return result

def restore(docs,level,specs=None):
    out=copy.deepcopy(docs)
    for d in out:
        for spec in reversed(MANIFEST if specs is None else specs):
            if level>=spec['level'] and d['_type']==spec['page']:apply_spec(d,spec,True)
    return out

def integrity(before,after,level,specs=None):
    restored=restore(after,level,specs)
    if not exact(before,restored):fail('ROUNDTRIP_NOT_EXACT')
    if not exact(after,transform(after,level,specs)):fail('NOT_IDEMPOTENT')
    if [(d['_id'],d.get('_rev')) for d in before]!=[(d['_id'],d.get('_rev')) for d in after]:fail('MEMBERSHIP_OR_REV_CHANGED')
    return 'PASS_EXACT_TYPED_ROUNDTRIP_AND_IDEMPOTENCE'

def budget(n,limit=2000):
    return dict(count=n,reserve=limit-n,reserve_percent=round(100*(limit-n)/limit,4),
                level='HEALTHY' if n<=1200 else 'ACCEPTABLE' if n<=1400 else 'WARNING' if n<=1600 else 'HIGH_RISK' if n<=1800 else 'CRITICAL')

def simulate(docs,expected=2080,reserve=0):
    before=union(docs);out={'measurement':'LOCAL_EXPORT_NOT_SERVER_PROOF','baseline':stats(docs),
        'path_type_histogram':{t:sum(typ==t for _,typ in before) for t in ('object','array','string','integer','float','boolean','null')},
        'normalized_path_examples':['["categories"]["items"][]','["categories"]["items"][]["_key"]'],
        'path_output_policy':'Only schema-known mapping paths and datatype histogram are emitted; arbitrary dataset key names and all values stay private.',
        'expected_baseline':expected,'baseline_reproduced':'PASS' if len(before)==expected else 'FAIL',
        'baseline_mismatch_note':'No algorithm tuning or hidden/system exclusions; snapshot/server/perspective/export coverage may differ.',
        'scenarios':{},'groups':[],'plugin_unknown_reserve':reserve,
        'schema_presence':[]}
    for page,kinds in SCHEMA_FAMILIES.items():
        page_docs=[d for d in docs if d['_type']==page]
        for kind,paths in kinds.items():
            for path in paths.split():
                values=[get(d,path) for d in page_docs]
                present=[v for v in values if v is not MISSING]
                out['schema_presence'].append(dict(page=page,path=path,kind=kind,
                    documents_with_path=len(present),documents_of_type=len(page_docs),
                    json_datatypes=sorted({dtype(v) for v in present})))
    for name,level in [('S0',0),('S1',1),('S2',2),('S3',3),('S4',4)]:
        try:
            after=transform(docs,level);attrs=union(after)
            verified=integrity(docs,after,level)
            # Forward and rollback union includes every retained old/published/draft path.
            peak=len(before|attrs)+reserve
            out['scenarios'][name]=dict(status='PASS',before=len(before),after=len(attrs),net=len(before)-len(attrs),
                reduction_percent=round(100*(len(before)-len(attrs))/len(before),4),budget=budget(len(attrs)),
                additive_peak_union=peak,rollback_union=peak,integrity=verified,
                note='S1 explicit empty cleanup allowlist; S4 no additional justified reuse beyond S3' if name in ('S1','S4') else '')
        except AuditError as exc:out['scenarios'][name]=dict(status='FAIL',diagnostic=json.loads(str(exc)))
    # Standalone ablation and sequential marginal: never sum standalone contributions.
    running=copy.deepcopy(docs);previous=before;peak=before.copy()
    for spec in MANIFEST:
        try:
            alone=transform(docs,4,[spec]);stand=union(alone)
            step=transform(running,4,[spec]);current=union(step)
            # During each step old and new representations can coexist across docs/drafts.
            peak.update(current)
            out['groups'].append(dict(group=spec['name'],standalone_global_net=len(before)-len(stand),
                ordered_marginal_net=len(previous)-len(current),remaining_global=len(current),
                retained_old_new_peak=len(previous|current)+reserve,all_steps_union_upper_bound=len(peak)+reserve,
                integrity=integrity(running,step,4,[spec])))
            running,previous=step,current
        except AuditError as exc:out['groups'].append(dict(group=spec['name'],status='FAIL',diagnostic=json.loads(str(exc))))
    return out

def mapped_path(page,path,specs=None):
    """Manual annotation map; _key selector, never numeric identity."""
    for spec in MANIFEST if specs is None else specs:
        if spec['page']!=page:continue
        for e in spec['entries']:
            for field,old in e['fields'].items():
                if path==old or path.startswith(old+'.'):
                    suffix=path[len(old):]
                    return spec['target']+'[_key=='+json.dumps(e['key'])+'].'+field+suffix
    return path

def locale_scenario(docs,paths):
    # Explicit known schema-localized paths only, entirely separate from S0-S4.
    result=copy.deepcopy(docs)
    for doc in result:
        for path in paths.get(doc['_type'],[]):
            v=get(doc,path)
            if v is MISSING:continue
            if not isinstance(v,dict) or set(v)-set(LOCALES)-{'_type'} or not all(k in v for k in LOCALES):
                fail('LOCALE_ARRAY_REQUIRES_COMPLETE_KNOWN_OBJECT',path=path)
            if '_type' in v:fail('LOCALE_OBJECT_TYPE_REQUIRES_DECISION',path=path)
            put(doc,path,[{'_key':k,'_type':'localizedStringValue','language':k,'value':copy.deepcopy(v[k])} for k in LOCALES])
    return dict(measurement='SEPARATE_LOCALE_SCENARIO',before=len(union(docs)),after=len(union(result)),
                net=len(union(docs))-len(union(result)),note='3 locales may cost more; not recommended by default',
                integrity='PASS_EXPLICIT_LOCALE_CORRESPONDENCE' if locale_inverse_exact(docs,result,paths) else 'FAIL')

def locale_inverse_exact(before, after, paths):
    restored=copy.deepcopy(after)
    for doc in restored:
        for path in paths.get(doc['_type'],[]):
            v=get(doc,path)
            if v is MISSING:continue
            if not isinstance(v,list) or [item.get('language') for item in v]!=list(LOCALES):return False
            put(doc,path,{item['language']:copy.deepcopy(item['value']) for item in v})
    return exact(before,restored)

def safe_output(path,data):
    p=Path(os.path.abspath(os.path.expanduser(path)))
    if not p.is_relative_to(ROOT) or p==ROOT:fail('OUTPUT_OUTSIDE_AUTHORIZED_ROOT')
    # Reject symlink parents and existing files to avoid overwrites/input collision.
    for parent in (p,*p.parents):
        if parent.is_symlink():fail('OUTPUT_SYMLINK')
    p.parent.mkdir(parents=True,exist_ok=True)
    with p.open('x',encoding='utf-8') as f:json.dump(data,f,ensure_ascii=False,indent=2)

def main(argv=None):
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--input',required=True)
    ap.add_argument('--member',help='exact tar member; default exactly one basename data.ndjson')
    ap.add_argument('--report',required=True)
    ap.add_argument('--expected-baseline',type=int,default=2080)
    ap.add_argument('--max-bytes',type=int,default=512_000_000)
    ap.add_argument('--max-line',type=int,default=32_000_000)
    ap.add_argument('--max-docs',type=int,default=100_000)
    ap.add_argument('--plugin-unknown-reserve',type=int,default=0)
    ap.add_argument('--locale-paths',help='optional sanitized schema-derived JSON {pageType:[path]}')
    args=ap.parse_args(argv)
    try:
        if min(args.max_bytes,args.max_line,args.max_docs)<=0 or args.plugin_unknown_reserve<0:fail('INVALID_LIMIT')
        docs=read_input(args.input,args.member,args.max_bytes,args.max_line,args.max_docs)
        result=simulate(docs,args.expected_baseline,args.plugin_unknown_reserve)
        if args.locale_paths:
            paths=parse_json(Path(args.locale_paths).read_bytes())
            result['locale_scenario']=locale_scenario(docs,paths)
        safe_output(args.report,result)
        print(json.dumps({'report_written':True,'baseline_reproduced':result['baseline_reproduced'],
              'scenarios':{k:v['status'] for k,v in result['scenarios'].items()}}))
        return 0 if result['baseline_reproduced']=='PASS' and all(v['status']=='PASS' for v in result['scenarios'].values()) else 2
    except AuditError as exc:
        print(json.dumps({'status':'FAIL','diagnostic':json.loads(str(exc))}));return 2
    except (OSError,ValueError,RecursionError,MemoryError):
        print(json.dumps({'status':'FAIL','diagnostic':{'code':'IO_OR_RESOURCE_FAILURE'}}));return 2
if __name__=='__main__':sys.exit(main())
