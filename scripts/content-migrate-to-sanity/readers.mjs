import {countBy} from './core.mjs';

// Explicit inspected bindings, not an inferred schema→reader equivalence or a
// general static-analysis engine. Any source/schema drift invalidates the claim.
export function readerCoverage(manifest, schemas, files, records, images) {
  const result = {version:manifest.version,scope:manifest.scope,pages:[],records:[],totals:{}};
  for (const [page,schema] of Object.entries(schemas)) {
    const binding = manifest.pages?.[page];
    const current = binding && manifest.version === 1 &&
      Object.entries(binding.files).every(([p,digest])=>files[p]===digest) &&
      JSON.stringify(schema.text)===JSON.stringify(binding.text) &&
      JSON.stringify(schema.images)===JSON.stringify(binding.images);
    result.pages.push({page,status:current?'INSPECTED_BINDINGS':'REINSPECTION_REQUIRED',files:binding?.files ?? {},evidence:binding?.evidence ?? null,limitations:binding?.limitations ?? null});
    for (const row of [...records,...images].filter(r=>r.page===page)) {
      const field = row.kind==='image'?row.path:row.path.split('.').slice(0,-1).join('.');
      const status = !current?'READER_NOT_VERIFIED':row.kind!=='image' && binding.ignoredText.includes(field)?'CMS_VALUE_IGNORED':'CMS_BINDING_PRESENT';
      result.records.push({page,locale:row.locale ?? null,kind:row.kind,path:row.path,status,cmsStatus:row.status,
        reason:status==='CMS_VALUE_IGNORED'?'SANITY-FIRST-R1: local description survives item spread; CMS description never read, including when filled. Future adapter correction requires separate owner permission; do not change frontend in stage one.':status==='READER_NOT_VERIFIED'?'Source/schema changed since explicit inspection; no consumption assertion.':'Binding present for valid values in inspected published parser; not proof of live source selection, current fill, rendering or visual parity.'});
    }
  }
  result.totals=countBy(result.records);
  return result;
}
