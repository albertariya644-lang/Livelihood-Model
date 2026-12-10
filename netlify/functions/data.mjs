// Shared database + login for the tracker. Data lives in Netlify Blobs (built in, no external service).
import {getStore} from '@netlify/blobs';
import {createHash,createHmac} from 'node:crypto';
const sha=s=>createHash('sha256').update(s).digest('hex');
// Credentials are stored as hashes. Override in Netlify > Site configuration > Environment variables:
// LT_USER_HASH, LT_PASS_HASH (sha256 of lower-case user id / password) and TOKEN_SECRET (any long random text).
const UH=process.env.LT_USER_HASH||'c7749ef98e9d79375cb8588671f765b3d02d1875e6a117a0acd6d86890e7cc88',PH=process.env.LT_PASS_HASH||'8edda696c36d8a7ba9bfdfb81d4c17f37b1a5c59db415d35ce38d9786def004e';
const SECRET=process.env.TOKEN_SECRET||sha(PH+'lt-v1');
const sign=t=>createHmac('sha256',SECRET).update(String(t)).digest('hex');
const mk=()=>{const t=Date.now()+12*3600e3;return t+'.'+sign(t)};
const valid=tok=>{const [t,s]=String(tok||'').split('.');return +t>Date.now()&&s===sign(t)};
const J=(o,c=200)=>new Response(JSON.stringify(o),{status:c,headers:{'content-type':'application/json','cache-control':'no-store'}});
const sid=x=>/^[A-Za-z0-9]{1,24}$/.test(String(x));
export default async req=>{
  let body={};
  if(req.method==='POST'){try{body=JSON.parse(await req.text())}catch{return J({ok:false},400)}}
  if(body.action==='login'){
    const ok=sha(String(body.u||'').trim().toLowerCase())===UH&&sha(String(body.p||''))===PH;
    return ok?J({ok:true,token:mk()}):J({ok:false},401);
  }
  if(!valid(req.headers.get('x-token')))return J({ok:false,error:'auth'},401);
  const store=getStore({name:'tracker2',consistency:'strong'});
  const keys=async p=>(await store.list({prefix:p})).blobs.map(b=>b.key);
  const all=async p=>(await Promise.all((await keys(p)).map(k=>store.get(k,{type:'json'})))).filter(Boolean);
  if(req.method==='GET')return J({ok:true,projects:await all('p:'),records:await all('e:')});
  const a=body.action;
  if(body.project&&sid(body.project.id))await store.setJSON('p:'+body.project.id,body.project);
  const put=async(pid,rs)=>{if(!sid(pid))return;await Promise.all((rs||[]).filter(r=>sid(r.id)).map(r=>store.setJSON('e:'+pid+':'+r.id,{...r,projectId:pid})))};
  if(a==='saveEntry')await put(body.projectId,[body.row]);
  if(a==='saveEntries')await put(body.projectId,body.rows);
  if(a==='deleteEntry'&&sid(body.id))for(const k of await keys('e:'))if(k.endsWith(':'+body.id))await store.delete(k);
  if(a==='deleteProject'&&sid(body.id)){await store.delete('p:'+body.id);for(const k of await keys('e:'+body.id+':'))await store.delete(k)}
  return J({ok:true});
};
export const config={path:'/api/data'};
      
