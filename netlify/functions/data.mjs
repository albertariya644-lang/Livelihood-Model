import {getStore} from '@netlify/blobs';
import {createHash} from 'node:crypto';
const MASTER='4edf703ca39c05e0b9f6f2877d18ce91fef35ae73e9f44f29f98440507f88777';
const h=v=>createHash('sha256').update(v).digest('hex');
const same=(a,b)=>a.trim().toLowerCase()===b.trim().toLowerCase();
const ownIds=(p,fia)=>p.fias.filter(f=>same(f.name,fia)).map(f=>f.id);
const FIELDS=['id','fi','sg','m','tm','tw','te','tf','ta','ad','ae','af','aa','pt','pa','ft','fa','farmers','budget'];
const clean=r=>Object.fromEntries(FIELDS.filter(k=>k in r&&/^[\w.\-]{0,40}$/.test(String(r[k]))).map(k=>[k,r[k]]));
export default async req=>{
 const s=getStore({name:'tracker',consistency:'strong'});
 const users=await s.get('users',{type:'json'})||[];
 const k=h(req.headers.get('x-key')||''),master=k===MASTER,me=users.find(u=>u.hash===k);
 if(!master&&!me)return new Response('no',{status:401});
 const list=a=>a.map(({id,fia})=>({id,fia}));
 if(new URL(req.url).searchParams.has('users')){
  if(!master||req.method!=='POST')return new Response('no',{status:403});
  const {add,del}=await req.json();
  let next=users.filter(u=>u.id!==(add?add.id:del));
  if(add)next.push({id:add.id,fia:add.fia,hash:h(add.key)});
  await s.setJSON('users',next);
  return Response.json(list(next));
 }
 const cur=await s.get('state',{type:'json'})||{rev:0,state:null};
 if(req.method!=='POST'){
  if(master)return Response.json({...cur,role:'master',users:list(users)});
  const projects=(cur.state?.projects||[]).filter(p=>ownIds(p,me.fia).length).map(p=>{const ids=ownIds(p,me.fia),f=a=>(a||[]).filter(x=>ids.includes(x.fi||x.id));
   return {...p,fias:p.fias.filter(x=>ids.includes(x.id)),cells:f(p.cells),fin:f(p.fin),rec:f(p.rec),cov:f(p.cov)}});
  return Response.json({rev:cur.rev,role:'fia',fia:me.fia,state:{...cur.state,projects}});
 }
 const b=await req.json();
 if(b.rev!==cur.rev)return new Response('conflict',{status:409});
 let state=b.state;
 if(!master){
  state=cur.state;
  for(const p of state.projects){
   const n=b.state.projects.find(x=>x.id===p.id),ids=ownIds(p,me.fia);
   if(!n||!ids.length)continue;
   for(const key of ['cells','fin','rec','cov'])p[key]=[...(p[key]||[]).filter(x=>!ids.includes(x.fi)),...(n[key]||[]).filter(x=>ids.includes(x.fi)).map(clean)];
  }
 }
 await s.setJSON('state',{rev:cur.rev+1,state});
 return Response.json({rev:cur.rev+1});
};
