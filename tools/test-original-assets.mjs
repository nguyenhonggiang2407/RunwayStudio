import {mkdtemp,mkdir,copyFile,writeFile,readFile,rm} from 'node:fs/promises';
import {resolve,join,dirname,relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const temporaryRoot=join(root,'.private-preview');await mkdir(temporaryRoot,{recursive:true});
const fixture=await mkdtemp(join(temporaryRoot,'guard-test-'));
assert(relative(temporaryRoot,fixture).startsWith('guard-test-'));
const manifest=JSON.parse(await readFile(join(root,'ORIGINAL_ASSETS_MANIFEST.json')));
const files=[...new Set(['tools/original-assets.mjs','ORIGINAL_ASSETS_MANIFEST.json','.gitignore','.dockerignore','docs/evidence/retired-original-photo-manifest.json','src/main/resources/catalog-seed.json','src/main/resources/original-photo-manifest.json',...manifest.immutable_migrations.map(f=>f.path),...manifest.public_design_files.map(f=>f.path),...manifest.files.map(f=>f.historical_git_path)])];
try{
  for(const file of files){await mkdir(dirname(join(fixture,file)),{recursive:true});await copyFile(join(root,file),join(fixture,file));}
  function git(...args){const r=spawnSync('git',args,{cwd:fixture,windowsHide:true,encoding:'utf8'});assert.equal(r.status,0,r.stderr);}
  git('init','-q');git('add','.');
  const check=()=>spawnSync(process.execPath,['tools/original-assets.mjs','check'],{cwd:fixture,windowsHide:true,encoding:'utf8'});
  assert.equal(check().status,0,'Positive control');
  const manifestPath=join(fixture,'ORIGINAL_ASSETS_MANIFEST.json');const original=await readFile(manifestPath,'utf8');
  let m=JSON.parse(original);m.files[0].sha256='0'.repeat(64);await writeFile(manifestPath,JSON.stringify(m));assert.notEqual(check().status,0,'Changed original checksum rejected');await writeFile(manifestPath,original);
  m=JSON.parse(original);m.files.pop();await writeFile(manifestPath,JSON.stringify(m));assert.notEqual(check().status,0,'Deleted original entry rejected');await writeFile(manifestPath,original);
  m=JSON.parse(original);m.files[0].license.publication_allowed=true;await writeFile(manifestPath,JSON.stringify(m));assert.notEqual(check().status,0,'Unreviewed publication rejected');await writeFile(manifestPath,original);
  const sql=join(fixture,'src/main/resources/db/migration/mysql/V4__retire_unlicensed_media.sql'),sqlBefore=await readFile(sql);await writeFile(sql,Buffer.concat([sqlBefore,Buffer.from('\n-- accidental edit\n')]));assert.notEqual(check().status,0,'Applied migration modification rejected');await writeFile(sql,sqlBefore);
  const photos=join(fixture,'src/main/resources/static/product-photos.json'),photosBefore=await readFile(photos,'utf8');const p=JSON.parse(photosBefore);Object.values(p)[0].image='/media/owned/daily-sweat.svg';await writeFile(photos,JSON.stringify(p));assert.notEqual(check().status,0,'Illustration substituted for original rejected');await writeFile(photos,photosBefore);
  m=JSON.parse(original);m.owner_publication_approval.approved=false;await writeFile(manifestPath,JSON.stringify(m));assert.notEqual(check().status,0,'Public photography without owner approval rejected');await writeFile(manifestPath,original);
  const image=join(fixture,manifest.files[0].historical_git_path),imageBefore=await readFile(image);await writeFile(image,Buffer.concat([imageBefore,Buffer.from('modified')]));assert.notEqual(check().status,0,'Altered original bytes rejected');await writeFile(image,imageBefore);
  const leak=join(fixture,'src/main/resources/static/media/original/leak.png');await mkdir(dirname(leak),{recursive:true});await writeFile(leak,'fixture, not an image');git('add','src/main/resources/static/media/original/leak.png');assert.notEqual(check().status,0,'Original image Git publication rejected');
  console.log('PASS 1 positive + 8 negative preservation controls.');
}finally{assert(resolve(fixture).startsWith(resolve(temporaryRoot)+'/')||resolve(fixture).startsWith(resolve(temporaryRoot)+'\\'));await rm(fixture,{recursive:true,force:true});}
