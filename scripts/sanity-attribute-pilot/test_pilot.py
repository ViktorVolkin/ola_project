"""SYNTHETIC fixtures only. No owner content, cloud client or credentials."""
import copy
import hashlib
import io
import json
from pathlib import Path
import struct
import tarfile
import tempfile
import unittest
from unittest.mock import Mock
import zlib
import analyzer as a
import pilot as p


def fixtures():
    def chunk(kind,data): return struct.pack('!I',len(data))+kind+data+struct.pack('!I',zlib.crc32(kind+data)&0xffffffff)
    binary=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('!2I5B',1200,800,8,2,0,0,0))+chunk(b'IDAT',zlib.compress((b'\0'+b'\x78\xb4\x8c'*1200)*800))+chunk(b'IEND',b'')
    sha=hashlib.sha1(binary).hexdigest(); ident=f'image-{sha}-1200x800-png'
    image={'_type':'image','asset':{'_type':'reference','_ref':ident},'crop':{'_type':'sanity.imageCrop','top':0,'bottom':0.125,'left':0.0,'right':0},'hotspot':{'_type':'sanity.imageHotspot','x':0.5,'y':0.5,'width':0.8,'height':0.9}}
    docs=[]
    for page in p.PAGES:
        d={'_id':page,'_type':page,'_rev':'SYNTHETIC-REV','_system':{'base':{'id':'SYNTHETIC'},'variants':[None,1,1.0,True]}}
        for kind,paths in a.SCHEMA_FAMILIES[page].items():
            for path in paths.split(): a.put(d,path,copy.deepcopy(image if kind=='image' else {k:'SYNTHETIC '+k+' '+path for k in a.LOCALES}))
        docs.append(d)
        draft=copy.deepcopy(d);draft['_id']='drafts.'+page;draft['_rev']='SYNTHETIC-DRAFT';docs.append(draft)
    for category in ('bouquets','balloons','gifts'):
        docs.append({'_id':'SYNTHETIC-'+category,'_type':'product','_rev':'product-rev','active':True,'category':category,'slug':{'_type':'slug','current':'synthetic-'+category},'collections':['unchanged-membership'],'images':[copy.deepcopy(image)],'title':{k:'SYNTHETIC' for k in a.LOCALES},'description':{k:'SYNTHETIC' for k in a.LOCALES},'priceCents':1234})
    docs.append({'_id':ident,'_type':'sanity.imageAsset','_rev':'asset-rev','sha1hash':sha,'extension':'png','mimeType':'image/png','size':len(binary),'assetId':sha,'metadata':{'_type':'sanity.imageMetadata','dimensions':{'_type':'sanity.imageDimensions','width':1200,'height':800,'aspectRatio':1.5}}})
    return docs,binary


class Pilot(unittest.TestCase):
    def test_exact_five_groups(self):
        self.assertEqual({s['name'] for s in a.MANIFEST},{'bouquetsPage.cards','bouquetsPage.seasons','balloonsPage.categories','balloonsPage.favourites','balloonsPage.personalisation'})
    def test_roundtrip_idempotent_each_group_and_all(self):
        docs,_=fixtures()
        for specs in [[s] for s in a.MANIFEST]+[a.MANIFEST]:
            with self.subTest(groups=len(specs)):
                after=a.transform(docs,3,specs)
                self.assertIn('PASS',a.integrity(docs,after,3,specs))
                self.assertTrue(a.exact(docs,a.restore(after,3,specs)))
                self.assertTrue(a.exact(docs[-4:],after[-4:]))
    def test_system_root_all_types_count_and_exact(self):
        docs,_=fixtures();after,report=p.report(docs)
        self.assertTrue(a.exact(docs[0]['_system'],after[0]['_system']))
        self.assertGreater(len(a.union(docs)),len(a.union([{k:v for k,v in d.items() if k!='_system'} for d in docs])))
        self.assertEqual(report['additive_peak_union'],len(a.union(docs)|a.union(after)))
        self.assertTrue(a.exact(docs,a.restore(after,3)))
    def test_nested_system_and_other_unknown_rejected(self):
        for path in ('hero._system','other'):
            docs,_=fixtures(); a.put(docs[2],path,{'opaque':None})
            with self.assertRaises(a.AuditError): a.transform(docs,3)
    def test_domain_id_key_order_type_cardinality_rejected(self):
        for fault in ('id','key','order','type','missing','unknown'):
            docs,_=fixtures();after=a.transform(docs,3);items=after[0]['cards']
            if fault=='id':items[1]['id']=items[0]['id']
            if fault=='key':items[1]['_key']=items[0]['_key']
            if fault=='order':items.reverse()
            if fault=='type':items[0]['_type']='unexpected'
            if fault=='missing':items.pop()
            if fault=='unknown':items[0]['unknown']=None
            with self.subTest(fault=fault),self.assertRaises(a.AuditError): a.transform(after,3)
    def test_mixed_and_partial_rejected(self):
        docs,_=fixtures();docs[0]['cards']=[]
        with self.assertRaises(a.AuditError):a.transform(docs,3)
        docs,_=fixtures();del docs[0]['card1']
        with self.assertRaises(a.AuditError):a.transform(docs,3)
    def test_null_not_invented_and_import_readiness_rejects(self):
        docs,_=fixtures();docs[0]['cardSoft']['en']=None
        after=a.transform(docs,3)
        self.assertTrue(a.exact(docs,a.restore(after,3)))
        self.assertIsNone(after[0]['cards'][0]['title']['en'])
        with self.assertRaises(a.AuditError):p.validate_editorial(docs)
    def test_missing_locale_and_invalid_crop_rejected(self):
        for fault in ('locale','crop','hotspot'):
            docs,_=fixtures()
            if fault=='locale':del docs[0]['cardSoft']['sr']
            if fault=='crop':docs[0]['card1']['crop']['left']=1
            if fault=='hotspot':docs[0]['card1']['hotspot']['width']=0
            with self.subTest(fault=fault),self.assertRaises(a.AuditError):p.validate_editorial(docs)
    def test_payload_preserves_recovery_but_omits_explicit_system_fields(self):
        docs,_=fixtures();after=a.transform(docs,3);original=copy.deepcopy(after)
        for d in after:
            if d['_type'] in p.ASSET_TYPES:
                with self.assertRaises(a.AuditError):p.payload(d)
                p.validate_asset_source_policy(d)
                continue
            serialized=p.payload(d)
            self.assertNotIn('_rev',serialized);self.assertNotIn('_system',serialized)
            self.assertEqual(serialized['_id'],d['_id'])
        self.assertTrue(a.exact(after,original))
        after[0]['_unknownServiceMetadata']={}
        with self.assertRaises(a.AuditError):p.payload(after[0])
    def test_secret_plugin_never_selected_or_serialized(self):
        docs,_=fixtures();docs.append({'_id':'SYNTHETIC-PLUGIN','_type':'sanity.studio.sanity.preview-url-secret','secret':'SYNTHETIC-NOT-A-REAL-SECRET'})
        self.assertFalse(any(d['_type'] not in p.ALLOWED_TYPES for d in p.subset(docs)))
        with self.assertRaises(a.AuditError):p.payload(docs[-1])
        docs[0]['dependency']={'_ref':'SYNTHETIC-PLUGIN'}
        with self.assertRaises(a.AuditError):p.subset(docs)
    def test_reference_closure_published_and_draft_separate(self):
        docs,_=fixtures();selected=p.subset(docs)
        self.assertEqual(len(selected),8)
        self.assertEqual(sum(d['_id'].startswith('drafts.') for d in selected),2)
        for d in selected:
            for ref,weak in p.refs(d):self.assertTrue(weak or ref in {x['_id'] for x in selected})
    def test_missing_hard_reference_and_cross_dataset_reject(self):
        docs,_=fixtures()
        with self.assertRaises(a.AuditError):p.subset(docs[:-1])
        docs[0]['card1']['asset']['_dataset']='production'
        with self.assertRaises(a.AuditError):p.subset(docs)
    def test_transitive_product_and_draft_closure(self):
        docs,_=fixtures();docs[4]['images'][0]['related']={'_ref':'SYNTHETIC-extra'}
        docs.extend([{'_id':'SYNTHETIC-extra','_type':'product','category':'gifts'},{'_id':'drafts.SYNTHETIC-extra','_type':'product','category':'gifts'}])
        self.assertEqual(len(p.subset(docs)),10)
    def test_zero_transport_for_all_rejected_targets_and_dryrun(self):
        transport=Mock()
        targets=[{},None,{'projectId':'other','dataset':'staging'}]+[{'projectId':'zhn2ddaj','dataset':d} for d in ('production','Production','STAGING',' staging','staging ','','~staging')]+[{**p.TARGET,'url':'https://production.invalid'},{**p.TARGET,'apiHost':'https://production.invalid'},{**p.TARGET,'datasetAlias':'staging'}]
        for target in targets:
            with self.subTest(target=target),self.assertRaises(a.AuditError):p.future_write(target,[],dry_run=False,transport=transport)
        self.assertEqual(p.future_write(p.TARGET,[{}],transport=transport)['network_calls'],0)
        with self.assertRaises(a.AuditError):p.future_write(p.TARGET,[{}],dry_run=False,transport=transport)
        transport.assert_not_called()
    def test_revision_guarded_idempotent_plan(self):
        docs,_=fixtures();after=a.transform(docs,3)
        plan=p.patch_plan(docs[0],after[0]);self.assertEqual(plan['patch']['ifRevisionID'],docs[0]['_rev'])
        self.assertEqual(set(plan['patch']['set']),{'cards','seasons'})
        self.assertIsNone(p.patch_plan(after[0],a.transform(after,3)[0]))
        del docs[0]['_rev']
        with self.assertRaises(a.AuditError):p.patch_plan(docs[0],after[0])
    def test_union_datatypes_not_type_sum_and_includes_domain_id_cost(self):
        docs,_=fixtures();after,metrics=p.report(docs)
        self.assertEqual(metrics['after']['global_attributes'],len(a.union(after)))
        self.assertNotEqual(metrics['after']['global_attributes'],metrics['after']['type_scoped_sum'])
        no_ids=copy.deepcopy(after)
        for d in no_ids:
            for spec in a.MANIFEST:
                if d['_type']==spec['page']:
                    for item in a.get(d,spec['target']):del item['id']
        self.assertEqual(len(a.union(after))-len(a.union(no_ids)),5)
    def test_business_video_poster_media_unchanged(self):
        docs,_=fixtures();docs[4]['images'].append({'_type':'video','asset':{'_ref':'file-'+'b'*40+'-mp4'},'poster':copy.deepcopy(docs[0]['card1']),'description':{k:'SYNTHETIC' for k in a.LOCALES}})
        after=a.transform(docs,3)
        self.assertTrue(a.exact(docs[4],after[4]))
    def test_confidential_values_not_reported(self):
        docs,_=fixtures();docs[0]['cardSoft']['en']='SYNTHETIC-CONFIDENTIAL-MARKER'
        _,metrics=p.report(docs)
        self.assertNotIn('SYNTHETIC-CONFIDENTIAL-MARKER',json.dumps(metrics))


class Archive(unittest.TestCase):
    def setUp(self):self.tmp=tempfile.TemporaryDirectory();self.root=Path(self.tmp.name)
    def tearDown(self):self.tmp.cleanup()
    def archive(self,docs,binary,include=True):
        path=self.root/'synthetic.tar.gz'
        with tarfile.open(path,'w:gz') as archive:
            values={'export/data.ndjson':('\n'.join(json.dumps(d) for d in docs)+'\n').encode()}
            asset=docs[-1];name=asset['_id'].removeprefix('image-').removesuffix('-png')+'.png'
            if include:values['export/images/'+name]=binary
            for name,data in values.items():
                member=tarfile.TarInfo(name);member.size=len(data);archive.addfile(member,io.BytesIO(data))
        return path
    def test_actual_synthetic_png_binary_complete(self):
        docs,binary=fixtures();backup=self.archive(docs,binary)
        self.assertEqual(p.asset_binaries(backup,a.read_input(backup)),{docs[-1]['_id']:binary})
    def test_unavailable_binary_fails_no_fabrication(self):
        docs,binary=fixtures();backup=self.archive(docs,binary,False)
        with self.assertRaises(a.AuditError):p.asset_binaries(backup,docs)
    def test_wrong_binary_hash_fails(self):
        docs,binary=fixtures();backup=self.archive(docs,binary+b'WRONG')
        with self.assertRaises(a.AuditError):p.asset_binaries(backup,docs)
    def test_unsafe_archive_rejected(self):
        path=self.root/'unsafe.tar.gz'
        with tarfile.open(path,'w:gz') as archive:
            member=tarfile.TarInfo('../data.ndjson');member.size=2;archive.addfile(member,io.BytesIO(b'{}'))
        with self.assertRaises(a.AuditError):a.read_input(path)
    def test_private_preparation_end_to_end_and_no_overwrite(self):
        docs,binary=fixtures();backup=self.archive(docs,binary)
        with tempfile.TemporaryDirectory(prefix='synthetic-preparation-',dir=a.ROOT) as folder:
            output=Path(folder)/'private';report=p.prepare(backup,output)
            self.assertFalse(report['import_ready']);self.assertEqual(report['network_calls'],0)
            self.assertEqual(report['asset_binary_count'],1)
            import_docs=a.read_input(output/'import-policy-documents.ndjson')
            self.assertFalse(any(d['_type'] in p.ASSET_TYPES for d in import_docs))
            original=a.read_input(output/'recovery-original.ndjson')
            self.assertTrue(a.exact(docs,original))
            self.assertEqual((output/'recovery-original.ndjson').stat().st_mode & 0o777,0o600)
            self.assertEqual(output.stat().st_mode & 0o777,0o700)
            with self.assertRaises(FileExistsError):p.prepare(backup,output)
if __name__=='__main__':unittest.main(verbosity=2)
