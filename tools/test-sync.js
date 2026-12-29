const fs=require('fs'),vm=require('vm'),A=require('assert'),fake=require('./fake-firestore.js'),web=__dirname+'/../web/';
vm.runInThisContext(['foods','core','sync'].map(f=>fs.readFileSync(web+f+'.js','utf8')).join('\n'));
let n=0;const list=[],test=(name,f)=>list.push([name,f]);let z=5;const R=k=>Math.floor((z=z*16807%2147483647)/2147483647*k);
const blank=()=>({profile:null,foods:[],log:[],weights:{},days:{},plans:[],train:null,workouts:[],exs:{},notes:{},home:null,limits:{}});
// one device, doing what app.js does around a sync
const dev=g=>({S:blank(),M:freshSync(),checked:false,http:g.http,
 async ask(now){stamp(this.S,this.M,now);const sent=unsent(this.S,this.M);return{sent,r:await exchange(this.http,g.path,{at:this.M.at,changes:sent,known:this.checked?0:bucketCount(this.M)})}},
 async take({sent,r},now){this.checked=true;if(r.resend){Object.values(this.M.b).forEach(b=>b[2]=0);this.M.at=0;return this.sync(now)}sent.forEach(c=>{if(this.M.b[c.k][1]===c.t)this.M.b[c.k][2]=1});stamp(this.S,this.M,now);merge(this.S,this.M,r.changes);this.M.at=r.at},
 async sync(now){await this.take(await this.ask(now),now)}});
const view=d=>JSON.stringify([...records(d.S)].sort()),T0=Date.now()-1e9,uid=i=>(T0+i*7e6).toString(36)+'x'+i;

test('the coach plan reaches the other device, answers and phase included',async()=>{const g=fake(),a=dev(g),b=dev(g);a.S.profile={goal:'lose',pace:'normal',aim:{look:'greek',phase:'lean',up:['side','chest'],now:{Deadlift:{kg:140,r:1}},later:{sets:'2027-01-01'}}};await a.sync(T0);await b.sync(T0+9e3);A.deepEqual(b.S.profile,a.S.profile);b.S.profile.aim.phase='hold';b.S.profile.goal='keep';await b.sync(T0+2e4);await a.sync(T0+3e4);A.equal(a.S.profile.aim.phase,'hold')});
test('random use on both, offline spells, lost answers, both saving at once: nothing lost, nothing doubled',async()=>{for(let round=0;round<(fake().host?4:40);round++){const g=fake(),D=[dev(g),dev(g)];let t=T0,id=0;const truth=new Map();
  for(let i=0;i<120;i++){t+=1000+R(5000);const d=D[R(2)],S=d.S,a=R(10);
    if(a<4){const x={id:uid(id++),d:'2026-12-'+(10+R(9)),n:'Food "'+id,g:R(300),k:R(500)};S.log.push(x);truth.set(x.id,1)}
    else if(a===4&&S.log.length)S.log[R(S.log.length)].g=R(300);
    else if(a===5&&S.log.length&&R(2)){const k=R(S.log.length);truth.set(S.log[k].id,0);S.log.splice(k,1)}
    else if(a===6)S.weights['2026-12-'+(10+R(9))]=80+R(50)/10;else if(a===7)S.train={days:R(5),custom:[{n:'A'}]};
    else if(a===8){t+=9;const both=await Promise.all(D.map(d=>d.ask(t)));for(const i of[0,1])await D[i].take(both[i],t)}
    else{const lost=R(3);if(!lost)continue;const q=await d.ask(t);if(lost===1)continue;if(R(2)){const x={id:uid(id++),d:'2026-12-20',n:'while waiting',k:1};S.log.push(x);truth.set(x.id,1)}await d.take(q,t)}
    if(R(3)===0)stamp(S,d.M,t)}
  for(let i=0;i<3;i++)for(const d of D)await d.sync(t+=1000);A.equal(view(D[0]),view(D[1]));
  const ids=D[0].S.log.map(x=>x.id);A.equal(new Set(ids).size,ids.length);for(const[k,alive]of truth)if(alive)A(ids.includes(k),k)}});
test('a deleted entry stays deleted, a later edit on the other side wins over an older one',async()=>{const g=fake(),a=dev(g),b=dev(g);a.S.log.push({id:'1',d:'2026-12-01',g:1},{id:'2',d:'2026-12-01',g:1});await a.sync(T0);await b.sync(T0+1);
  a.S.log.splice(0,1);a.S.log[0].g=5;stamp(a.S,a.M,T0+100);b.S.log[1].g=9;await b.sync(T0+200);await a.sync(T0+300);await b.sync(T0+400);A.deepEqual(b.S.log,[{id:'2',d:'2026-12-01',g:9}]);A.equal(view(a),view(b))});
test('lost phone file or an old copy loaded: comes back from the cloud, deletes nothing',async()=>{const g=fake(),a=dev(g),b=dev(g);for(let i=0;i<80;i++)a.S.log.push({id:uid(i),d:'2026-12-01',g:i});await a.sync(T0);await b.sync(T0+1);
  a.S=blank();await a.sync(T0+5);A.equal(a.S.log.length,80);b.S.log[3].g=999;await b.sync(T0+8);a.S.log=a.S.log.slice(0,10).map(x=>({...x}));a.M=freshSync();await a.sync(T0+9);await b.sync(T0+10);A.equal(a.S.log.length,80);A.equal(a.S.log[3].g,999);A.equal(view(a),view(b))});
test('cloud emptied, wholly or partly: the phone loses nothing and fills it again',async()=>{for(const some of[0,3]){const g=fake(),a=dev(g),b=dev(g);for(let i=0;i<40;i++)a.S.log.push({id:uid(i*9),d:'2026-12-01',g:i});a.S.weights['2026-12-01']=80;a.S.profile={sex:'m'};await a.sync(T0);await b.sync(T0+1);a.S.log.splice(7,1);await a.sync(T0+2);await b.sync(T0+3);const before=view(a);
  await g.wipe(some);const c=dev(g);await c.sync(T0+4);a.checked=false;await a.sync(T0+5);A.equal(view(a),before);b.checked=false;await b.sync(T0+6);await c.sync(T0+7);A.equal(view(b),before);A.equal(view(c),before);const p=dev(g);await p.sync(T0+8);A.equal(view(p),before)}});
test('new phone gets everything back, even after filling in the first screen',async()=>{const g=fake(),a=dev(g);a.S.profile={sex:'m',height:180};for(let i=0;i<30;i++)a.S.log.push({id:uid(i),d:'2026-12-01',g:i});a.S.foods.push({id:'m'+uid(1),n:'Yogurt',code:'123'});a.S.weights={'2026-12-01':80};a.S.workouts.push({id:uid(2),d:'2026-12-01',ex:[]});a.S.train={days:3};a.S.notes={'Squat / "low" bar.':'low'};a.S.limits={chest:{lo:1}};await a.sync(T0);
  for(const typed of[false,true]){const p=dev(g);if(typed){p.S.profile={sex:'z',height:199};p.S.weights['2026-12-01']=99}await p.sync(T0+9);A.equal(view(p),view(a))}});
test('failures are named and lose nothing',async()=>{const g=fake(),a=dev(g);a.S.log.push({id:'1',d:'2026-12-01'});for(const[status,why]of[[0,'offline'],[401,'signin'],[403,'account'],[429,'limit'],[503,'busy'],[400,'cloud']]){a.http=async()=>({status});await A.rejects(a.sync(T0),e=>e.why===why)}
  let k=0;a.http=async(op,b)=>op==='commit'&&k++<2?{status:409}:g.http(op,b);await a.sync(T0+5);const b=dev(g);await b.sync(T0+6);A.equal(b.S.log.length,1)});
test('a cleared training plan stays cleared on the other device',async()=>{const g=fake(),a=dev(g),b=dev(g);a.S.train={days:3,custom:[{n:'A'}]};a.S.workouts.push({id:'w1',d:'2026-12-01'});await a.sync(T0+1000);await b.sync(T0+2000);A.equal(b.S.train.days,3);b.S.train=null;await b.sync(T0+3000);await a.sync(T0+4000);A.equal(a.S.train,null);A.equal(a.S.workouts.length,1);await b.sync(T0+5000);A.equal(b.S.train,null)});
test('strange records are ignored',()=>{const S=blank();merge(S,freshSync(),[{k:'weight:__proto__',t:5,v:'{"x":1}'},{k:'toString:1',t:5,v:'1'},{k:'evil',t:5,v:'1'},{k:'log:1',t:5,v:'{"id":"2"}'}]);A.deepEqual(S,blank());A.equal({}.x,undefined)});
test('a year of food stays quick and far inside the free plan',async()=>{const g=fake(),a=dev(g),b=dev(g);for(let i=0;i<7000;i++)a.S.log.push({id:(T0-i*4.5e6).toString(36),d:'2026-'+String(1+i%12).padStart(2,'0')+'-01',meal:'Lunch',n:'Chicken breast, cooked',fid:'u05064',g:150,amt:'150 g',k:248,p:46.5,c:0,f:5.4,fib:0});let t=Date.now();await a.sync(T0);console.log('   first upload',Date.now()-t,'ms,',bucketCount(a.M),'documents');t=Date.now();await b.sync(T0+1);console.log('   opening on a new device',Date.now()-t,'ms');A.equal(b.S.log.length,7000);A(bucketCount(a.M)<700);
  const r=g.reads();t=Date.now();stamp(b.S,b.M,T0+2);console.log('   on the phone:',Math.round(JSON.stringify(b.S).length/1024),'KB; looking for changes:',Date.now()-t,'ms')});
if(fake().host)test('rules: nobody but the owner, and only the right shape',async()=>{const g=fake(),q={structuredQuery:{from:[{collectionId:'body'}]}},put=(as,extra={},name='x')=>g.http('commit',{writes:[{update:{name:`${g.path}/body/${name}`,fields:{r:{stringValue:'{}'},...extra}},updateTransforms:[{fieldPath:'u',setToServerValue:'REQUEST_TIME'}]}]},as);
  A.equal((await put(g.token(g.uid))).status,200);A.equal((await g.http('runQuery',q)).status,200);
  for(const as of[g.token('someoneelse'),g.token(g.uid,{email:'other@example.com'}),g.token(g.uid,{email_verified:false}),g.token(g.uid,{firebase:{sign_in_provider:'password'}})]){A.equal((await put(as)).status,403);A.equal((await g.http('runQuery',q,as)).status,403)}
  const anon=await fetch(`http://${g.host}/v1/${g.path}/body/x`);A.equal(anon.status,403);A.equal((await put(g.token(g.uid),{more:{stringValue:'1'}})).status,403);A.equal((await put(g.token(g.uid),{r:{integerValue:'1'}})).status,403);
  A.equal((await g.http('commit',{writes:[{delete:`${g.path}/body/x`}]})).status,403);A.equal((await g.http('commit',{writes:[{update:{name:g.path.replace(/users.*/,'other/x'),fields:{r:{stringValue:'{}'}}}}]})).status,403)});
(async()=>{for(const[name,f]of list){await f();n++;console.log('ok',name)}console.log(n,'passed')})().catch(e=>{console.log(String(e.stack||e).slice(0,900));process.exit(1)});
