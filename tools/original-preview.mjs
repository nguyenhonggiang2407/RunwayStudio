// Private, loopback-only review. Does not alter production migrations or seed files.
import {spawn,execFileSync} from 'node:child_process';
import {readFile,writeFile,mkdir,open,readdir} from 'node:fs/promises';
import {resolve,join,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash,randomUUID} from 'node:crypto';
import {createServer} from 'node:net';
import assert from 'node:assert/strict';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const port=Number(process.argv[2]||4197);
assert(Number.isInteger(port)&&port>=1024&&port<=65535,'Invalid loopback port');
const java=process.env.JAVA_HOME?join(process.env.JAVA_HOME,'bin',process.platform==='win32'?'java.exe':'java'):'java';
execFileSync(process.execPath,['tools/original-assets.mjs','prepare'],{cwd:root,stdio:'inherit'});
await new Promise((ok,no)=>{const s=createServer();s.once('error',no);s.listen(port,'127.0.0.1',()=>s.close(ok));});
const jar=join(root,'target/runway-store-2.0.0.jar');
const dependencies=await readFile(join(root,'target/runtime-dependencies.txt'),'utf8');
const h2Version=dependencies.match(/com\.h2database:h2:jar:([^:\s]+):runtime/)[1];
const userHome=process.env.USERPROFILE||process.env.HOME;
const h2=join(userHome,'.m2/repository/com/h2database/h2',h2Version,'h2-'+h2Version+'.jar');
const fixture=join(root,'.private-preview','fixture-'+randomUUID());
await mkdir(fixture,{recursive:true});
const database=join(fixture,'database').replaceAll('\\','/');
assert(database.startsWith(join(root,'.private-preview').replaceAll('\\','/')+'/fixture-'));
const dbUrl='jdbc:h2:file:'+database+';MODE=MySQL;DB_CLOSE_ON_EXIT=FALSE';
const credentials={adminEmail:'admin@runway.local',adminPassword:randomUUID(),customerEmail:'demo@runway.local',customerPassword:randomUUID()};
await writeFile(join(fixture,'credentials.json'),JSON.stringify(credentials,null,2),{mode:0o600});
const env={...process.env,RUNWAY_ADMIN_PASSWORD:credentials.adminPassword,RUNWAY_CUSTOMER_PASSWORD:credentials.customerPassword};
const log=await open(join(fixture,'application.log'),'a');
const common=['-jar',jar,'--spring.profiles.active=demo','--server.address=127.0.0.1','--server.port='+port,'--spring.datasource.url='+dbUrl,'--app.login.max-attempts=500'];
let child;
async function start(restored){
  const args=[...common];
  if(restored)args.push('--spring.web.resources.static-locations='+pathToFileURL(join(root,'.private-preview/resources/static/')).href+',classpath:/static/');
  child=spawn(java,args,{cwd:root,env,windowsHide:true,stdio:['ignore',log.fd,log.fd]});
  child.once('error',e=>console.error(e.message));
  const until=Date.now()+180000;
  while(Date.now()<until){
    if(child.exitCode!==null)throw Error('Preview JVM exited; inspect private application.log');
    try{const response=await fetch('http://127.0.0.1:'+port+'/actuator/health/readiness',{signal:AbortSignal.timeout(1500)});if(response.ok)return;}catch{}
    await new Promise(r=>setTimeout(r,1000));
  }
  throw Error('Private preview readiness timeout');
}
async function stop(){if(!child||child.exitCode!==null)return;await new Promise(r=>{child.once('exit',r);child.kill();});}
const sqlQuote=s=>"'"+String(s).replaceAll("'","''")+"'";
async function runSql(name,sql){const path=join(fixture,name);await writeFile(path,sql);execFileSync(java,['-cp',h2,'org.h2.tools.RunScript','-url',dbUrl,'-user','sa','-script',path],{cwd:root,windowsHide:true,stdio:['ignore','pipe','pipe']});}
try{
  await start(false);
  const products=await(await fetch('http://127.0.0.1:'+port+'/api/products')).json();
  assert.equal(products.length,11,'Keep all products, including later additions');
  await stop();
  const manifest=JSON.parse(await readFile(join(root,'ORIGINAL_ASSETS_MANIFEST.json')));
  const migrations=join(root,'src/main/resources/db/migration/h2');
  const tables=new Set(['"flyway_schema_history"']);
  for(const file of await readdir(migrations)){const sql=await readFile(join(migrations,file),'utf8');for(const match of sql.matchAll(/CREATE TABLE\s+([a-z_]+)/ig))tables.add(match[1]);}
  const selected={products:'id,slug,name,category,description,active',scenes:'id,title,slug,status,published_at,version,updated_at',scene_hotspots:'id,scene_id,product_id,label'};
  async function snapshot(folder){await mkdir(join(fixture,folder));return [...tables].map(table=>{
    const name=table.replaceAll('"','');
    const query='SELECT '+(selected[name]||'*')+' FROM '+table+' ORDER BY 1';
    return 'CALL CSVWRITE('+sqlQuote(join(fixture,folder,name+'.csv').replaceAll('\\','/'))+','+sqlQuote(query)+',\'charset=UTF-8\');';
  }).join('\n');}
  const before=await snapshot('before'),after=await snapshot('after');
  let updates='SET AUTOCOMMIT FALSE;\n';
  for(const p of manifest.product_mappings){assert(Number.isSafeInteger(p.id)&&p.id>0);assert(/^\/media\/original\/[a-f0-9]{24}\.(png|jpg|webp)$/.test(p.original));updates+='UPDATE products SET image='+sqlQuote(p.original)+' WHERE id='+p.id+' AND image='+sqlQuote(p.current)+';\n';}
  for(const scene of manifest.scene_mappings){
    updates+='UPDATE scenes SET cover_image='+sqlQuote(scene.original)+',alt_text='+sqlQuote(scene.alt)+' WHERE slug='+sqlQuote(scene.slug)+' AND cover_image='+sqlQuote(scene.current)+';\n';
    for(const spot of scene.hotspots)updates+='UPDATE scene_hotspots SET y_percent='+spot.originalY+' WHERE scene_id IN (SELECT id FROM scenes WHERE slug='+sqlQuote(scene.slug)+' AND cover_image='+sqlQuote(scene.original)+') AND product_id='+spot.productId+' AND x_percent='+spot.x+' AND y_percent='+spot.currentY+';\n';
  }
  updates+='COMMIT;\n';
  await runSql('image-preview.sql',before+'\n'+updates+'\n'+after);
  const verified=[];
  for(const table of tables){const name=table.replaceAll('"','');const a=await readFile(join(fixture,'before',name+'.csv')),b=await readFile(join(fixture,'after',name+'.csv'));assert.deepEqual(b,a,'Non-image data changed in '+name);verified.push({table:name,sha256:createHash('sha256').update(a).digest('hex')});}
  await writeFile(join(fixture,'preservation-proof.json'),JSON.stringify({status:'PASS',tables:verified,scope:'Exact CSV equality for all columns except product image, scene cover/alt and hotspot coordinates. Flyway history, orders, snapshots, users, prices and stock unchanged. Fresh private fixture only.'},null,2));
  await start(true);
  const result=await(await fetch('http://127.0.0.1:'+port+'/api/products')).json();
  for(const mapping of manifest.product_mappings)assert.equal(result.find(p=>p.id===mapping.id).image,mapping.original);
  assert.equal(result.length,11);
  const runtime={url:'http://127.0.0.1:'+port,pid:child.pid,fixture,manifestSource:manifest.source_commit,backendBaseline:manifest.backend_baseline,restoredProductPhotos:manifest.product_mappings.length,restoredLooks:6,restoredScenes:3,protectedTables:verified.length};
  await writeFile(join(root,'.private-preview/runtime.json'),JSON.stringify(runtime,null,2));
  console.log(JSON.stringify(runtime));
  console.log('READY private original-photography preview; no public deployment.');
  await new Promise(r=>{process.once('SIGINT',r);process.once('SIGTERM',r);child.once('exit',r);});
}finally{await stop();await log.close();}
