/* Just enough pretend Firestore for the sync tests. With FIRESTORE_EMULATOR_HOST set, the same questions go to Google's own emulator, rules included. */
const PROJECT='demo-body',base=`projects/${PROJECT}/databases/(default)/documents`,host=process.env.FIRESTORE_EMULATOR_HOST;
const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url');
const token=(uid,o={})=>{const now=Math.floor(Date.now()/1000);return b64({alg:'none',typ:'JWT'})+'.'+b64({iss:`https://securetoken.google.com/${PROJECT}`,aud:PROJECT,iat:now,exp:now+3600,auth_time:now,sub:uid,user_id:uid,email:'owner@example.com',email_verified:true,firebase:{sign_in_provider:'google.com',identities:{}},...o})+'.'};
let users=0;
module.exports=()=>{const uid='u'+Date.now().toString(36)+users++,path=`${base}/users/${uid}`,docs=new Map(),tx=new Map();let n=0,reads=0;
 const local=(op,b)=>{const one=(name,d)=>({name,fields:{r:{stringValue:d.r},u:{timestampValue:new Date(d.u).toISOString()}}});
  if(op==='beginTransaction'){tx.set('t'+ ++n,new Map());return{transaction:'t'+n}}
  if(op==='batchGet')return b.documents.map(name=>{const d=docs.get(name);reads++;tx.get(b.transaction).set(name,d&&d.n);return d?{found:one(name,d)}:{missing:name}});
  if(op==='commit'){for(const[k,v]of tx.get(b.transaction))if((docs.get(k)||{}).n!==v)return 409;for(const w of b.writes)docs.set(w.update.name,{r:w.update.fields.r.stringValue,u:Date.now(),n:++n});return{writeResults:[]}}
  if(op==='rollback')return{};
  if(op==='runAggregationQuery'){reads++;return[{result:{aggregateFields:{n:{integerValue:String(docs.size)}}}}]}
  if(op==='runQuery'){const w=b.structuredQuery.where,from=w?Date.parse(w.fieldFilter.value.timestampValue):0,l=[...docs].filter(([,d])=>d.u>from);reads+=l.length||1;return l.length?l.map(([k,d])=>({document:one(k,d)})):[{readTime:'x'}]}};
 const http=async(op,b,as=token(uid))=>{if(!host){const r=local(op,JSON.parse(JSON.stringify(b)));return r===409?{status:409}:{status:200,body:r}}
  const r=await fetch(`http://${host}/v1/${op.startsWith('run')?path:base}:${op}`,{method:'POST',headers:{Authorization:'Bearer '+as,'Content-Type':'application/json'},body:JSON.stringify(b)}),t=await r.text();if(!r.ok&&r.status!==403&&r.status!==409)console.log(r.status,t.slice(0,300));return{status:r.status,body:r.ok?JSON.parse(t):null}};
 const wipe=async(some)=>{const names=host?(await http('runQuery',{structuredQuery:{from:[{collectionId:'body'}]}})).body.filter(x=>x.document).map(x=>x.document.name):[...docs.keys()];for(const k of some?names.slice(0,some):names)if(host)await fetch(`http://${host}/v1/${k}`,{method:'DELETE',headers:{Authorization:'Bearer owner'}});else docs.delete(k)};
 return{path,uid,http,wipe,token,host,reads:()=>reads}};
