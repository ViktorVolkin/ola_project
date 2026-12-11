import {describe, expect, it} from 'vitest';
import {existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {allowedSourcePath, copySourceInputs, sourceInputs} from '../../scripts/qa/source-export.mjs';

describe('private QA source export', () => {
  it('does not expose the three retired maintenance commands', () => {
    const {scripts} = JSON.parse(readFileSync('package.json','utf8')) as {scripts: Record<string, string>};
    for (const name of ['content:diff','content:sync','content:migrate']) expect(scripts).not.toHaveProperty(name);
  });
  it('copies explicit current unit and Studio dependencies without secret or generated inputs', () => {
    const base=mkdtempSync(path.join(tmpdir(),'ola-export-test-')); const root=path.join(base,'source'), out=path.join(base,'out');
    try {
      for(const name of sourceInputs) {
        const target=path.join(root,name);
        if(['src','public','tests'].includes(name)) mkdirSync(target,{recursive:true});
        else {mkdirSync(path.dirname(target),{recursive:true});writeFileSync(target,`fixture ${name}`);}
      }
      for(const name of ['src/.env.local','src/credentials.json','src/auth.key','src/token.json','src/secret.txt','src/node_modules/dependency.js','src/dist/generated.js','src/.next/result.js','tests/.npmrc']) {
        const target=path.join(root,name);mkdirSync(path.dirname(target),{recursive:true});writeFileSync(target,'sensitive fixture');
      }
      for(const name of ['scripts/content-diff.mjs','scripts/content-diff/core.mjs','scripts/content-sync.mjs','scripts/content-sync/json.mjs','scripts/content-migrate-to-sanity.mjs']) {
        const target=path.join(root,name);mkdirSync(path.dirname(target),{recursive:true});writeFileSync(target,'retired fixture');
      }
      writeFileSync(path.join(root,'next-env.d.ts'),'generated fixture');
      copySourceInputs(root,out);
      expect(existsSync(path.join(out,'next-env.d.ts'))).toBe(false);
      for(const name of ['studio/schemaTypes/shared/pilotArrays.js','studio/schemaTypes/shared/s3-manifest.json','studio/schemaTypes/shared/s3Fields.js','studio/schemaTypes/shared/seoSettings.js','studio/components/ProductSeoInput.js','studio/lib/seo-copy.js','studio/lib/image-quality.mjs']) expect(existsSync(path.join(out,name)),name).toBe(true);
      for(const name of ['scripts/content-diff/mapping.json','studio/sanity.config.js','studio/schemaTypes/pages/productItem.js','studio/schemaTypes/shared/fields.js','studio/components/PriceInput.js','studio/presentation/index.js','studio/structure/index.js']) expect(existsSync(path.join(out,name)),name).toBe(true);
      for(const name of ['scripts/content-diff.mjs','scripts/content-diff/core.mjs','scripts/content-sync.mjs','scripts/content-sync/json.mjs','scripts/content-migrate-to-sanity.mjs']) expect(existsSync(path.join(out,name)),name).toBe(false);
      for(const name of ['src/.env.local','src/credentials.json','src/auth.key','src/token.json','src/secret.txt','src/node_modules','src/dist','src/.next','tests/.npmrc']) expect(existsSync(path.join(out,name)),name).toBe(false);
      expect(allowedSourcePath('studio/sanity.config.js')).toBe(true);
    } finally {rmSync(base,{recursive:true,force:true});}
  });
});
