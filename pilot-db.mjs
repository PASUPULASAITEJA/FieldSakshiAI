// In-memory PostgreSQL only. Never accepts a database URL.
import {readFile,readdir} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {createServer} from 'node:http'
import assert from 'node:assert/strict'
const {PGlite}=await import(process.env.PGLITE_MODULE||'@electric-sql/pglite')
const db=new PGlite()
const run=async file=>db.exec(await readFile('supabase/'+file,'utf8'))
try {
 await db.exec(`create role anon; create role authenticated; create schema auth;
 create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
 create function auth.uid() returns uuid language sql stable as $$
 select current_setting('request.jwt.claim.sub',true)::uuid $$;`)
 for(const file of (await readdir('supabase/migrations')).filter(f=>f.endsWith('.sql')).sort())await run('migrations/'+file)
 for(const file of ['test.sql','workspace.test.sql']){
  const rows=(await run(file)).flatMap(r=>r.rows)
  assert.equal(Object.values(rows[0])[0],'passed')
  console.log('PASS',file)
 }
} catch(e){console.error(e.message,e.where);process.exit(1)}

export async function fixture(){
 const tokens=new Map(),ids={}
 const org=randomUUID()
 await db.query("insert into fs.org values($1,'Test')",[org])
 for(const role of ['worker','supervisor','admin','operations','expert','other']){
  const id=ids[role]=randomUUID()
  tokens.set(role,randomUUID())
  await db.query('insert into auth.users values($1,$2,now())',[id,role+'@example.invalid'])
  await db.query('insert into fs.members values($1,$2,$3)',[id,org,role==='other'?'worker':role])
 }
 async function rpc(role,name,p){
  assert.ok(['field_command','field_workspace'].includes(name))
  return db.transaction(async tx=>{
   await tx.query("select set_config('request.jwt.claim.sub',$1,true)",[ids[role]])
   await tx.exec('set local role authenticated')
   return (await tx.query('select public.'+name+'($1::jsonb) as result',[JSON.stringify(p)])).rows[0].result
  })
 }
 const server=createServer(async(req,res)=>{
  const role=[...tokens].find(([_,t])=>req.headers.authorization==='Bearer '+t)?.[0]
  if(!role){res.writeHead(401).end('{}');return}
  try{
   let data=''
   for await(const part of req)data+=part
   const result=await rpc(role,req.url.split('/').pop(),JSON.parse(data).p)
   res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(result))
  }catch(e){
   res.writeHead(({42501:403,PT409:409,PT400:400})[e.code]||400).end('{}')
  }
 })
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 return {rpc,ids,tokens,url:'http://127.0.0.1:'+server.address().port,close:async()=>{server.close();await db.close()}}
}
if(process.argv.includes('--sql-only'))await db.close()
