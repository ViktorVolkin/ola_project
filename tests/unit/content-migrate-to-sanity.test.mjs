import vm from 'node:vm';
import ts from 'typescript';
import {createRequire} from 'node:module';
import {readerCoverage} from '../../scripts/content-migrate-to-sanity/readers.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {sourceFiles,imageConstants,localImage} from '../../scripts/content-migrate-to-sanity/sources.mjs';
import {createClient} from '@sanity/client';
import config from '../../studio/sanity.config.js';
import {pages} from '../../scripts/content-diff/core.mjs';
import {argumentsFor,readOnlyTransport,planMigration,human} from '../../scripts/content-migrate-to-sanity.mjs';
import {classifyText,inspectPath,classifyImage,exactAsset,inventorySchema,proposalFor,guardAltImage,assertFrozen,hash,validateDocuments} from '../../scripts/content-migrate-to-sanity/core.mjs';

const local = {sha1:'a'.repeat(40),sha256:'b'.repeat(64),size:100,mime:'image/jpeg',width:100,height:80};
const asset = {_id:`image-${local.sha1}-100x80-jpg`,_type:'sanity.imageAsset',sha1hash:local.sha1,size:100,mimeType:'image/jpeg',metadata:{dimensions:{width:100,height:80}}};
const docs = () => pages.map(p=>({_id:`${p}Page`,_type:`${p}Page`,_rev:'revision-1',_updatedAt:'2026-01-01T00:00:00Z'}));
function mocked({documents=docs(),assets=[],drafts=[],fail=false,status=200,onRead}={}) {
  const requests = [];
  const fetcher = async (url, options) => {
    assert.equal(options.method,'GET');
    assert.equal(options.redirect,'error');
    assert.equal(options.body,undefined);
    const u = new URL(url); assert.match(u.pathname,/\/data\/query\//);
    requests.push({url:u,options});
    if(onRead) await onRead(requests.length);
    if(fail) throw Error('redacted network failure');
    const q = u.searchParams.get('query');
    return {ok:status===200,status,json:async()=>({result:q.includes('sanity.imageAsset')?assets:u.searchParams.get('perspective')==='raw'?drafts:documents})};
  };
  return {requests,fetcher};
}

test('filled localized leaves are preserved, including non-string values 0/false', () => {
  assert.equal(classifyText({title:{ru:'CMS',en:'English'}},'title.ru','Local').status,'FILLED_DIFFERENT');
  assert.equal(classifyText({title:{ru:'Local'}},'title.ru','Local').status,'FILLED_MATCH');
  for(const value of [0,false,[],{unexpected:'value'}]) assert.equal(classifyText({title:{ru:value}},'title.ru','Local').status,'INVALID_EXISTING');
  for(const value of [null,'','  ']) assert.equal(classifyText({title:{ru:value}},'title.ru','Local').status,'EMPTY_FILLABLE');
});
test('only the missing locale is proposed; siblings/unknown keys survive a hypothetical transaction', () => {
  const doc = {_id:'homePage',_rev:'r1',title:{en:'filled',ru:null,xx:'unknown'}};
  const row = {path:'title.ru',localValue:'Локально',kind:'text',...classifyText(doc,'title.ru','Локально')};
  const p = proposalFor(doc,[row],'verified_absent');
  assert.deepEqual(p.transaction,[{patch:{id:'homePage',set:{'title.ru':'Локально'},ifRevisionID:'r1'}}]);
  const simulated = structuredClone(doc); simulated.title.ru = p.transaction[0].patch.set['title.ru'];
  assert.equal(simulated.title.en,'filled');assert.equal(simulated.title.xx,'unknown');
  const second = {...row,...classifyText(simulated,'title.ru','Локально')};
  assert.equal(proposalFor(simulated,[second],'verified_absent'),null);
  assert.equal(doc.title.ru,null);
});
test('absent/null object ancestors initialize in separate ordered patches, never populated objects', () => {
  const doc = {_id:'homePage',_rev:'r',hero:null,other:'keep'};
  const row = {path:'hero.title.ru',localValue:'Title',kind:'text',...classifyText(doc,'hero.title.ru','Title')};
  assert.deepEqual(row.parents,['hero','hero.title']);
  const proposal = proposalFor(doc,[row],'verified_absent');
  assert.deepEqual(proposal.transaction.map(t=>t.patch.set),[{hero:{}},{'hero.title':{}},{'hero.title.ru':'Title'}]);
  assert.equal(proposal.transaction[0].patch.ifRevisionID,'r');
  assert.equal(proposal.executable,false);
});
test('invalid existing parent and non-string leaves cannot be auto-fixed', () => {
  for(const hero of [false,0,'filled',[],[{_key:'stable',title:'do not index'}]]) {
    assert.equal(classifyText({hero},'hero.title.ru','Local').status,'INVALID_EXISTING');
  }
  for(const p of ['hero.0.title','items[_key=="x"].title','hero.__proto__.x','constructor.x']) assert.throws(()=>inspectPath({},p));
});
test('schema CMS arrays/rich text are explicitly unsupported, not guessed by index', () => {
  const schema = inventorySchema({type:'document',fields:[{name:'items',type:'array',of:[{type:'object'}]},{name:'body',type:'block'}]});
  assert.deepEqual(schema.unsupported,['items','body']);assert.equal(schema.text.length,0);
});
test('empty/invalid local values never erase anything or yield empty proposals', () => {
  for(const value of ['',null,' ',false,0,'<markup>', 'x'.repeat(10001)]) {
    const c = classifyText({},'title.ru',value);assert.equal(c.status,'NO_LOCAL_VALUE');
    assert.equal(proposalFor({_id:'homePage',_rev:'r'},[{...c,path:'title.ru',localValue:value}],'verified_absent'),null);
  }
});
test('asset identity requires exact bytes hash AND metadata, not filename or fuzzy match', () => {
  assert.equal(exactAsset(local,[asset])._id,asset._id);
  for(const changed of [{sha1hash:'c'.repeat(40)},{size:99},{mimeType:'image/png'},{metadata:{dimensions:{width:101,height:80}}}]) assert.equal(exactAsset(local,[{...asset,...changed}]),null);
  assert.equal(exactAsset(local,[asset,asset]),null);
});
test('image reuse vs upload is a plan only, no transport or upload method', () => {
  assert.equal(classifyImage({},'hero.photo',local,[asset]).status,'EMPTY_REUSE_ASSET');
  assert.equal(classifyImage({},'hero.photo',local,[]).status,'UPLOAD_NEEDED');
  assert.equal(classifyImage({},'hero.photo',local,[],false).status,'NETWORK_UNAVAILABLE');
  assert.equal(classifyImage({},'hero.photo',null,[]).status,'NO_LOCAL_VALUE');
});
test('filled image reference/crop/hotspot and intentional empty alt are never replaced', () => {
  const image = {_type:'image',asset:{_type:'reference',_ref:asset._id},crop:{left:0.2,right:0,top:0,bottom:0},hotspot:{x:0.7,y:0.5,width:0.5,height:0.5}};
  assert.equal(classifyImage({hero:image},'hero',local,[asset]).status,'FILLED_MATCH');
  assert.equal(classifyImage({hero:image},'hero',{...local,sha1:'c'.repeat(40)},[asset]).status,'FILLED_DIFFERENT');
  assert.equal(classifyImage({hero:image},'hero',null,[asset]).status,'FILLED_NO_LOCAL_SOURCE');
  for(const value of [{crop:{left:0.2}},{asset:false},{asset:{_ref:'nonempty-invalid'}},'filled']) assert.equal(classifyImage({hero:value},'hero',local,[]).status,'INVALID_EXISTING');
  assert.equal(classifyText({},'alt.ru','').status,'NO_LOCAL_VALUE');
});
test('local alt for a different published photo is held for review, never a missing-only proposal', () => {
  const row=guardAltImage({page:'home',path:'hero.alt.en',kind:'alt',status:'EMPTY_FILLABLE',localValue:'Local photo description',parents:[]},[{page:'home',path:'hero.photo',status:'FILLED_DIFFERENT'}]);
  assert.equal(row.migrationEligible,false);
  assert.equal(proposalFor({_id:'homePage',_rev:'r'},[row],'verified_absent'),null);
  assert.equal(guardAltImage(row,[{page:'home',path:'hero.photo',status:'FILLED_MATCH'}]).migrationEligible,true);
});
test('draft visibility unknown or existing draft blocks all mutation-payload examples', () => {
  const row = {path:'title.ru',localValue:'Text',kind:'text',...classifyText({},'title.ru','Text')};
  for(const state of ['unknown','conflict','unavailable']) assert.equal(proposalFor({_id:'homePage',_rev:'r'},[row],state),null);
  assert.equal(proposalFor(null,[row],'verified_absent'),null);
});
test('GET-only allowlist refuses mutation/upload endpoints, redirects, bodies and untrusted hosts', async () => {
  let calls=0; const transport = readOnlyTransport(config,async()=>{calls++;return {ok:true};});
  const valid = `https://${config.projectId}.api.sanity.io/v2025-02-19/data/query/${config.dataset}?perspective=published`;
  for(const [url,options] of [[valid,{method:'POST'}],[valid,{method:'GET',body:'x'}],[valid.replace('/query/','/mutate/'),{method:'GET'}],[valid.replace('/data/query/','/assets/images/'),{method:'GET'}],[valid.replace(config.projectId,'other'),{method:'GET'}],[valid.replace('https:','http:'),{method:'GET'}],[valid.replace('published','drafts'),{method:'GET'}]]) await assert.rejects(()=>transport(url,options));
  assert.equal(calls,0);await transport(valid,{method:'GET'});assert.equal(calls,1);
});
test('write, cohort changes and incomplete approval flags reject before network', () => {
  assert.deepEqual(argumentsFor([]),argumentsFor(['--dry-run']));
  for(const args of [['--write'],['--locale','en'],['--page','home'],['--dry-run','--dry-run'],['--approved-plan','x'],['--approved-sha256','bad']]) assert.throws(()=>argumentsFor(args));
});
test('invalid/duplicate/wrong-type/draft/revisionless published results fail closed', () => {
  const d = docs();
  for(const cohort of [[...d,d[0]],[{...d[0],_type:'other'}],[{...d[0],_id:'drafts.homePage'}],[{...d[0],_rev:null}]]) assert.throws(()=>validateDocuments(cohort,pages));
});
test('frozen approval rejects hashes, source/schema/asset/revision/project/value and draft drift even at equal counts', () => {
  const plan = {version:1,target:{projectId:'p',dataset:'d'},selection:pages,locales:['en','ru','sr'],source:{files:{schema:'sha'},assets:{image:'sha'}},remote:{documents:[{revision:'r'}],draftsStatus:'unknown'},records:[{status:'EMPTY_FILLABLE',localValue:'a'}],images:[],coverage:{},proposals:[],blockers:[]};
  const bytes = Buffer.from(JSON.stringify(plan)),digest=hash(bytes);
  assert.equal(assertFrozen(plan,structuredClone(plan),digest,bytes),true);
  assert.throws(()=>assertFrozen(plan,plan,'0'.repeat(64),bytes));
  for(const mutate of [p=>p.source.files.schema='new',p=>p.source.assets.image='new',p=>p.remote.documents[0].revision='new',p=>p.target.dataset='new',p=>p.records[0].localValue='b',p=>p.remote.draftsStatus='authenticated_read']) {
    const current=structuredClone(plan);mutate(current);assert.throws(()=>assertFrozen(plan,current,digest,bytes));
  }
});
test('installed SDK serialization agrees with inert revision-CAS HTTP property', () => {
  const client = createClient({projectId:config.projectId,dataset:config.dataset,apiVersion:'2025-02-19',useCdn:false});
  const patch=client.patch('homePage').ifRevisionId('r').set({'title.ru':'text'}).serialize();
  assert.equal(patch.ifRevisionID,'r');assert.equal(patch.set['title.ru'],'text');
});
test('mocked six-by-three audit accounts for every schema field and shared images separately', async () => {
  const m=mocked();const {report}=await planMigration({config,fetcher:m.fetcher,readToken:''});
  assert.equal(report.matrix.length,18);assert.equal(new Set(report.matrix.map(r=>`${r.page}:${r.locale}`)).size,18);
  assert.equal(report.records.length,Object.values(report.coverage.schema).reduce((n,s)=>n+s.text.length*3,0));
  assert.equal(report.images.length,Object.values(report.coverage.schema).reduce((n,s)=>n+s.images.length,0));
  assert.equal(report.records.filter(r=>r.status==='EMPTY_FILLABLE').length,846);
  assert.equal(report.records.filter(r=>r.kind==='alt' && r.status==='EMPTY_FILLABLE' && !r.migrationEligible).length,0);
  assert.ok(report.records.filter(r=>r.kind==='alt').every(r=>r.relatedImagePaths.every(p=>report.images.some(i=>i.page===r.page && i.path===p))));
  assert.equal(report.images.length,72);assert.equal(report.coverage.seo.length,54);
  assert.ok(report.coverage.seo.every(r=>r.status==='BLOCKED_SCHEMA'));
  assert.equal(report.coverage.sharedEditorial.filter(r=>r.status==='UNMAPPED_EDITORIAL').length,3);
  assert.ok(report.coverage.decorativeAlts.every(r=>r.value===''));
  assert.equal(report.proposals.length,0);assert.equal(m.requests.length,2);
  assert.ok(!JSON.stringify(report).includes('Authorization'));
});
test('network/auth failure is unknown, never 846 fillable fields, and no follow-up API calls', async () => {
  for(const failure of [{fail:true},{status:401}]) {
    const m=mocked(failure);const {report}=await planMigration({config,fetcher:m.fetcher,readToken:''});
    assert.equal(report.remote.status,'NETWORK_UNAVAILABLE');assert.equal(m.requests.length,1);
    assert.equal(report.records.filter(r=>r.status==='EMPTY_FILLABLE').length,0);
    assert.ok(report.records.every(r=>r.status==='NETWORK_UNAVAILABLE'));assert.equal(report.proposals.length,0);
  }
});
test('missing singleton is distinct from network failure and never implicitly created', async () => {
  const m=mocked({documents:docs().filter(d=>d._id!=='homePage')});
  const {report}=await planMigration({config,fetcher:m.fetcher,readToken:''});
  assert.equal(report.remote.status,'ok');assert.ok(report.records.filter(r=>r.page==='home').every(r=>r.status==='MISSING_DOCUMENT'));
  assert.equal(report.proposals.length,0);
});
test('authenticated synthetic draft blocks its entire document and records exact raw revision', async () => {
  const draft = {_id:'drafts.homePage',_type:'homePage',_rev:'draft-r',hero:{title:{en:'Draft intent'}}};
  const m=mocked({drafts:[draft]});const {report}=await planMigration({config,fetcher:m.fetcher,readToken:'synthetic-fixture-token-not-real'});
  assert.equal(m.requests.length,3);assert.equal(report.remote.drafts[0].revision,'draft-r');
  assert.equal(report.proposals.some(p=>p.id==='homePage'),false);
  assert.ok(report.records.filter(r=>r.page==='home').every(r=>r.draftGuard==='DRAFT_CONFLICT'));
  assert.ok(!JSON.stringify(report).includes('synthetic-fixture-token-not-real'));
});
test('invalid remote cohort is distinct from missing and network; no partial proposals', async () => {
  const m=mocked({documents:[...docs(),docs()[0]]});
  const {report}=await planMigration({config,fetcher:m.fetcher,readToken:''});
  assert.equal(report.remote.status,'INVALID_COHORT');assert.equal(m.requests.length,1);
  assert.ok(report.records.every(r=>r.status==='INVALID_COHORT'));assert.equal(report.proposals.length,0);
});
test('stale source and asset bytes are detected during a captured mocked cohort in disposable roots', async () => {
  const root=await fs.mkdtemp(path.join(os.tmpdir(),'ola-migration-'));
  try {
    const files=await sourceFiles(process.cwd());
    const mapping=JSON.parse(await fs.readFile('scripts/content-migrate-to-sanity/images.json','utf8'));
    for(const page of pages) {
      const constants=imageConstants(await fs.readFile(`src/content/${page}.ts`,'utf8'),page==='bouquets'?'bouquetImages':`${page}Images`);
      for(const selector of Object.values(mapping[page])) {
        const value=localImage(constants,selector), src=typeof value==='string'?value:value.src;
        files.push(`public${src}`);
      }
    }
    for(const p of new Set(files)) {
      await fs.mkdir(path.dirname(path.join(root,p)),{recursive:true});
      await fs.copyFile(p,path.join(root,p));
    }
    const m=mocked({onRead:async count=>{if(count===1) await fs.appendFile(path.join(root,'studio/sanity.config.js'),'\n// fixture concurrent source change\n');}});
    const a=await planMigration({root,config,fetcher:m.fetcher,readToken:''});
    assert.ok(a.report.blockers.some(b=>b.kind==='STALE_SOURCE'));assert.equal(a.report.proposals.length,0);
    const assetPath=Object.keys(a.report.source.assets)[0];
    const n=mocked({onRead:async count=>{if(count===1) await fs.appendFile(path.join(root,assetPath),Buffer.from([0]));}});
    const b=await planMigration({root,config,fetcher:n.fetcher,readToken:''});
    assert.ok(b.report.blockers.some(x=>x.kind==='STALE_ASSET'));assert.equal(b.report.proposals.length,0);
  } finally {await fs.rm(root,{recursive:true,force:true});}
});
test('SANITY-FIRST-R1: schema/local coverage is separate from all twelve ignored reader leaves', async () => {
  const m=mocked(); const {report}=await planMigration({config,fetcher:m.fetcher,readToken:''});
  assert.ok(report.coverage.readers, 'Missing schema-to-reader coverage (SANITY-FIRST-R1)');
  const gaps=report.coverage.readers.records.filter(r=>r.status==='CMS_VALUE_IGNORED');
  const expected=['en','ru','sr'].flatMap(l=>['weddings','private','corporate','rentals'].map(id=>`categories.${id}.description.${l}`)).sort();
  assert.deepEqual(gaps.map(r=>r.path).sort(),expected);
  assert.ok(gaps.every(r=>r.page==='weddings' && r.cmsStatus==='EMPTY_FILLABLE'));
  assert.equal(report.records.length,846); assert.equal(report.images.length,72);
  assert.ok(report.blockers.some(b=>b.kind==='READER_COVERAGE_GAP' && b.page==='weddings'));
  const rendered=human(report);
  assert.match(rendered,/CMS_VALUE_IGNORED/);
  for(const p of expected) assert.ok(rendered.includes(p));
  assert.match(rendered,/separate owner permission/i);
});
test('filled ignored CMS descriptions stay filled-owned and outside missing-only examples', async () => {
  const documents=docs(),w=documents.find(d=>d._id==='weddingsPage');w.categories={};
  for(const id of ['weddings','private','corporate','rentals']) w.categories[id]={description:{en:'Authoritative CMS EN',ru:'Authoritative CMS RU',sr:'Authoritative CMS SR'}};
  const m=mocked({documents});const {report}=await planMigration({config,fetcher:m.fetcher,readToken:'synthetic-fixture-token-not-real'});
  const gaps=report.coverage.readers.records.filter(r=>r.status==='CMS_VALUE_IGNORED');
  assert.equal(gaps.length,12);assert.ok(gaps.every(r=>r.cmsStatus==='FILLED_DIFFERENT'));
  assert.equal(report.totals.text.FILLED_DIFFERENT,12);
  for(const p of report.proposals) for(const t of p.transaction) for(const key of Object.keys(t.patch.set)) assert.ok(!gaps.some(r=>`${r.page}Page`===p.id && r.path===key));
});
test('all six actual published parsers consume markers except the twelve explicitly reported descriptions', async () => {
  // Test-only transpilation of the inspected modules, no frontend writes, network,
  // Next server boot or stubbed content getters. Real JSON and image SDK are used.
  const sources=new Map(),cache=new Map(),require=createRequire(import.meta.url);
  for(const page of pages) {
    for(const p of [`src/content/sanity/${page}.ts`,...(!['contact','bouquets'].includes(page)?[`src/content/${page}.ts`]:[])]) sources.set(p,await fs.readFile(p,'utf8'));
    for(const l of ['en','ru','sr']) sources.set(`src/i18n/messages/${page}/${l}.json`,JSON.parse(await fs.readFile(`src/i18n/messages/${page}/${l}.json`,'utf8')));
  }
  function load(file) {
    if(cache.has(file)) return cache.get(file).exports;
    assert.ok(sources.has(file),`Unexpected runtime dependency ${file}`);
    if(file.endsWith('.json')) return sources.get(file);
    const loaded={exports:{}}; cache.set(file,loaded);
    const resolve=id=>{
      if(id==='@sanity/image-url') return require(id);
      if(id==='next-intl/server') return {getMessages:()=>{throw Error('No server calls permitted');}};
      const target=id.startsWith('@/')?`src/${id.slice(2)}`:path.posix.normalize(path.posix.join(path.posix.dirname(file),id));
      return load(target.endsWith('.json')?target:`${target}.ts`);
    };
    const code=ts.transpileModule(sources.get(file),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
    new vm.Script(`(function(require,module,exports){${code}\n})`,{filename:file}).runInNewContext({structuredClone,URL})(resolve,loaded,loaded.exports);
    return loaded.exports;
  }
  const manifest=JSON.parse(await fs.readFile('scripts/content-migrate-to-sanity/readers.json','utf8'));
  const values=node=>node && typeof node==='object'?Object.values(node).flatMap(values):[node];
  function set(doc,p,value) {const parts=p.split('.'),key=parts.pop();let n=doc;for(const k of parts) n=n[k]??={};n[key]=value;}
  let checked=0,ignored=0,imageChecks=0;
  for(const page of pages) for(const locale of ['en','ru','sr']) {
    const schema=inventorySchema(config.schema.types.find(t=>t.name===`${page}Page`));
    const doc={_id:`${page}Page`,_type:`${page}Page`};
    for(const field of schema.text) set(doc,`${field}.${locale}`,`CMS_MARKER_${page}_${field}_${locale}`);
    for(const [i,field] of schema.images.entries()) set(doc,field,{_type:'image',asset:{_type:'reference',_ref:`image-${(i+1).toString(16).padStart(40,'0')}-100x80-jpg`}});
    const name=`parse${page[0].toUpperCase()+page.slice(1)}`;
    const local=sources.get(`src/i18n/messages/${page}/${locale}.json`);
    const result=load(`src/content/sanity/${page}.ts`)[name](doc,locale,local);
    assert.ok(result);const output=values({content:result.content,labels:result.labels});
    for(const field of schema.text) {
      const missing=manifest.pages[page].ignoredText.includes(field);
      assert.equal(output.includes(`CMS_MARKER_${page}_${field}_${locale}`),!missing,`${page}:${field}.${locale}`);
      checked++; if(missing) ignored++;
    }
    for(const [i,field] of schema.images.entries()) {
      assert.ok(values(result.images).some(v=>typeof v==='string' && v.includes((i+1).toString(16).padStart(40,'0'))),`${page}:${field}`);
      imageChecks++;
    }
    if(page==='weddings') for(const item of result.content.categories) assert.equal(item.description,local.content.categories[result.content.categories.indexOf(item)].description);
  }
  assert.equal(checked,846);assert.equal(ignored,12);assert.equal(imageChecks,216);
});
test('reader claims invalidate on source or schema drift without changing CMS fill classifications', async () => {
  const m=mocked();const {report}=await planMigration({config,fetcher:m.fetcher,readToken:''});
  const manifest=JSON.parse(await fs.readFile('scripts/content-migrate-to-sanity/readers.json','utf8'));
  const files={...report.source.files,'src/content/sanity/home.ts':'changed'};
  const changed=readerCoverage(manifest,report.coverage.schema,files,report.records,report.images);
  assert.ok(changed.records.filter(r=>r.page==='home').every(r=>r.status==='READER_NOT_VERIFIED'));
  const schemas=structuredClone(report.coverage.schema);schemas.about.text.push('newField');
  const drift=readerCoverage(manifest,schemas,report.source.files,report.records,report.images);
  assert.ok(drift.records.filter(r=>r.page==='about').every(r=>r.status==='READER_NOT_VERIFIED'));
  assert.equal(report.records.length,846);assert.equal(report.records[0].status,'EMPTY_FILLABLE');
  const original=structuredClone(report),bytes=Buffer.from(JSON.stringify(report));
  original.coverage.readers.records[0].status='CMS_VALUE_IGNORED';
  assert.throws(()=>assertFrozen(original,report,hash(bytes),bytes));
});
test('script has no mutation/upload transport implementation', async () => {
  const text=await fs.readFile(new URL('../../scripts/content-migrate-to-sanity.mjs',import.meta.url),'utf8');
  assert.doesNotMatch(text,/\.mutate\(|\.commit\(|\.upload\(/);
});
