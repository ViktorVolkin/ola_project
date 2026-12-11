import {cpSync, mkdirSync} from 'node:fs';
import path from 'node:path';

// Explicit handwritten test/build dependencies; avoid copying Studio outputs or credentials.
export const sourceInputs = [
  'src','public','tests','package.json','package-lock.json','next.config.ts','tsconfig.json','vitest.config.mts',
  'scripts/model-quality-summary.mjs','scripts/qa/source-export.mjs',
  // Shared parser/schema test fixture, retained after maintenance tool retirement.
  'scripts/content-diff/mapping.json',
  'studio/sanity.config.js','studio/schemaTypes/index.js',
  'studio/schemaTypes/pages/aboutPage.js','studio/schemaTypes/pages/balloonsPage.js','studio/schemaTypes/pages/bouquetsPage.js',
  'studio/schemaTypes/pages/contactPage.js','studio/schemaTypes/pages/homePage.js','studio/schemaTypes/pages/productItem.js',
  'studio/schemaTypes/pages/weddingsPage.js','studio/schemaTypes/shared/fields.js','studio/components/PriceInput.js',
  'studio/presentation/index.js','studio/structure/index.js',
  'studio/schemaTypes/shared/pilotArrays.js',
  'studio/schemaTypes/shared/s3-manifest.json',
  'studio/schemaTypes/shared/s3Fields.js',
  'studio/schemaTypes/shared/seoSettings.js',
  'studio/components/ProductSeoInput.js',
  'studio/lib/seo-copy.js',
  'studio/lib/image-quality.mjs',
];
const excluded = new Set(['node_modules','.next','test-results','.git','.local-tools','.npmrc','dist','coverage']);
export function allowedSourcePath(src) {
  const name=path.basename(src).toLowerCase();
  return !excluded.has(name) && !name.startsWith('.env') && !/(^|[._-])(credentials?|secrets?|tokens?|auth)([._-]|$)/i.test(name);
}
export function copySourceInputs(root, work) {
  for (const name of sourceInputs) {
    mkdirSync(path.dirname(path.join(work,name)),{recursive:true});
    cpSync(path.join(root,name),path.join(work,name),{recursive:true,filter:allowedSourcePath,errorOnExist:true,force:false});
  }
}
