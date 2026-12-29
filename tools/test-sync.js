const fs=require('fs'),vm=require('vm'),A=require('assert'),fake=require('./fake-google.js'),web=__dirname+'/../web/';
vm.runInThisContext(['foods','core','sync'].map(f=>fs.readFileSync(web+f+'.js','utf8')).join('\n'));
let n=0;const test=(name,f)=>{f();n++;console.log('ok',name)};let z=5;const R=k=>Math.floor((z=z*16807%2147483647)/2147483647*k);
const blank=()=>({profile:null,foods:[],log:[],weights:{},days:{},plans:[],train:null,workouts:[],exs:{},notes:{},home:null,limits:{}});
const key='ab'.repeat(32),ALL=['food','body','train'];
const paired=()=>{const g=fake(),c=g.ctx.pairCode().split(' ')[2];A(g.post({action:'pair',key,code:c}).ok);return g};
const dev=(g,pc,what=ALL)=>({g,pc,S:blank(),M:freshSync(what),ask(now){stamp(this.S,this.M,now);const c=unsent(this.S,this.M);return{sent:c,req:{since:this.M.rev,epoch:this.M.epoch,changes:c}}},
 send(q){return pc?JSON.parse(g.ctx.syncPage(JSON.stringify(q))):g.post({...q,action:'sync',key})},take(q,r,now){A(r.ok,JSON.stringify(r));if(this.M.epoch&&this.M.epoch!==r.epoch){Object.values(this.M.b).forEach(b=>b[2]=0);this.M.rev=0;this.M.epoch=r.epoch;return this.sync(now)}this.M.epoch=r.epoch;q.sent.forEach(c=>{if(this.M.b[c.k][1]===c.t)this.M.b[c.k][2]=1});stamp(this.S,this.M,now);merge(this.S,this.M,r.changes);this.M.rev=r.rev},
 sync(now){const q=this.ask(now);this.take(q,this.send(q.req),now)}});
const view=d=>{const o={};for(const[k,v]of records(d.S,ALL))o[k]=v;return JSON.stringify(Object.entries(o).sort())};
const T0=Date.now()-1e9;

test('random use on both, offline spells, lost answers, late answers: nothing lost, nothing doubled',()=>{for(let round=0;round<40;round++){const g=paired(),D=[dev(g,false),dev(g,true)];let t=T0,id=0;const truth=new Map();
  for(let i=0;i<120;i++){t+=1000+R(5000);const d=D[R(2)],S=d.S,a=R(10);
    if(a<4){const x={id:'i'+id++,d:'2026-12-'+(10+R(9)),n:'=Food "'+id,g:R(300),k:R(500)};S.log.push(x);truth.set(x.id,1)}
    else if(a===4&&S.log.length){const x=S.log[R(S.log.length)];x.g=R(300)}
    else if(a===5&&S.log.length&&R(2)){const k=R(S.log.length);truth.set(S.log[k].id,0);S.log.splice(k,1)}
    else if(a===6)S.weights['2026-12-'+(10+R(9))]=80+R(50)/10; else if(a===7)S.train={days:R(5),custom:[{n:'A'}]};
    else{const q=d.ask(t),lost=R(4);if(lost===0)continue;const r=d.send(q.req);if(lost===1)continue; /* server got it, answer lost */ if(R(2))S.log.push((truth.set('m'+id,1),{id:'m'+id++,d:'2026-12-20',n:'while waiting',k:1}));d.take(q,r,t)}
    if(R(3)===0)stamp(S,d.M,t)}
  for(let i=0;i<3;i++)D.forEach(d=>d.sync(t+=1000));A.equal(view(D[0]),view(D[1]));
  const ids=D[0].S.log.map(x=>x.id);A.equal(new Set(ids).size,ids.length);for(const[k,alive]of truth)if(alive)A(ids.includes(k),k);
  const sh=g.sheets.find(s=>s.name==='Food log');A.equal(sh.getLastRow()-1,ids.length)}});
test('a deleted entry stays deleted, a later edit on the other side wins over an older one',()=>{const g=paired(),a=dev(g),b=dev(g,true);a.S.log.push({id:'1',d:'2026-12-01',g:1},{id:'2',d:'2026-12-01',g:1});a.sync(T0);b.sync(T0+1);
  a.S.log.splice(0,1);a.S.log[0].g=5;stamp(a.S,a.M,T0+100);b.S.log[1].g=9;b.sync(T0+200);a.sync(T0+300);b.sync(T0+400);A.deepEqual(b.S.log,[{id:'2',d:'2026-12-01',g:9}]);A.equal(view(a),view(b))});
test('lost phone file or an old copy loaded: comes back from the sheet, deletes nothing',()=>{const g=paired(),a=dev(g),b=dev(g,true);for(let i=0;i<80;i++)a.S.log.push({id:'x'+i,d:'2026-12-01',g:i});a.sync(T0);b.sync(T0+1);
  a.S=blank();a.sync(T0+5);A.equal(a.S.log.length,80);b.S.log[3].g=999;b.sync(T0+8);a.S.log=a.S.log.slice(0,10).map(x=>({...x}));a.M=freshSync(ALL);a.sync(T0+9);b.sync(T0+10);A.equal(a.S.log.length,80);A.equal(a.S.log[3].g,999);A.equal(view(a),view(b))});
test('food only: weight and training never leave, and can be added later',()=>{const g=paired(),a=dev(g,false,['food']),b=dev(g,true);a.S.profile={sex:'m'};a.S.weights={'2026-12-01':80};a.S.workouts=[{id:'w',d:'2026-12-01'}];a.S.log=[{id:'1',d:'2026-12-01',n:'Egg'}];a.sync(T0);
  A(!JSON.stringify(g.sheets.map(s=>s.d)).match(/weight|profile|workout/));b.sync(T0+1);A.equal(b.S.profile,null);b.S.weights['2026-12-02']=70;b.sync(T0+2);a.sync(T0+3);A.equal(a.S.weights['2026-12-02'],undefined);
  a.M.what.push('body');a.M.rev=0;a.sync(T0+4);b.sync(T0+5);A.equal(b.S.weights['2026-12-01'],80);A.equal(a.S.weights['2026-12-02'],70);A(b.S.profile)});
test('data tab deleted by hand: filled again',()=>{const g=paired(),a=dev(g),b=dev(g,true);a.S.log.push({id:'1',d:'2026-12-01'});a.sync(T0);b.sync(T0);g.drop('Data (app only)');a.sync(T0+1);b.sync(T0+2);a.sync(T0+3);A.equal(b.S.log.length,1);A.equal(view(a),view(b));A.equal(g.sheets[1].getLastRow(),2)});
test('sheet emptied, cut or scribbled in by hand: the phone loses nothing and fills it again',()=>{const kinds={emptied:d=>{d.length=0},'only header left':d=>{d.length=1},'rows cut':d=>{d.splice(5,20)},'header cut':d=>{d.splice(0,1)},'blank rows':d=>{for(let i=3;i<9;i++)d[i]=['','','','']},'content broken':d=>{d[4][3]='oops';d[5][3]='j{'},'sorted by hand':d=>{const h=d.shift();d.reverse();d.unshift(h)}};
  for(const[name,harm]of Object.entries(kinds))for(const first of['phone','pc','new page']){const g=paired(),a=dev(g),b=dev(g,true);for(let i=0;i<40;i++)a.S.log.push({id:'x'+i,d:'2026-12-01',n:'Egg',g:i});a.S.weights['2026-12-01']=80;a.S.profile={sex:'m'};a.sync(T0);b.sync(T0+1);a.S.log.splice(7,1);a.sync(T0+2);b.sync(T0+3);const before=view(a);
   harm(g.sheets.find(s=>s.name.startsWith('Data')).d);if(first==='pc')b.sync(T0+4);if(first==='new page'){const c=dev(g,true);c.sync(T0+4)}a.sync(T0+5);A.equal(view(a),before,name);b.sync(T0+6);a.sync(T0+7);const p=dev(g,true);p.sync(T0+8);A.equal(view(p),before,name+' '+first);A.equal(view(b),before);A.equal(view(a),before)}});
test('new phone gets everything back, even after filling in the first screen',()=>{const g=paired(),a=dev(g);a.S.profile={sex:'m',height:180};for(let i=0;i<30;i++)a.S.log.push({id:'x'+i,d:'2026-12-01',g:i});a.S.foods.push({id:'f1',n:'Yogurt',code:'123'});a.S.weights={'2026-12-01':80};a.S.workouts.push({id:'w',d:'2026-12-01',ex:[]});a.S.train={days:3};a.S.notes={Squat:'low'};a.sync(T0);
  for(const typed of[false,true]){const p=dev(g);if(typed){p.S.profile={sex:'z',height:199};p.S.weights['2026-12-01']=99}p.sync(T0+9);A.equal(view(p),view(a))}});
test('only the owner and the paired phone get anything',()=>{const g=fake();A.equal(g.post({action:'sync',key}).error,'key');A.equal(g.post({action:'pair',key,code:'cd'.repeat(32)}).error,'code');const c=g.ctx.pairCode().split(' ')[2];A.match(c,/^[0-9a-f]{64}$/);A.equal(g.post({action:'pair',key:'x',code:c}).error,'key');A(g.post({action:'pair',key,code:c}).ok);A.equal(g.post({action:'pair',key:'cd'.repeat(32),code:c}).error,'code');
  A(g.post({action:'sync',key,changes:[]}).ok);A.equal(g.post({action:'sync',key:'cd'.repeat(32)}).error,'key');A.equal(g.post('nonsense').error,'bad');A(!JSON.stringify(g.props).includes(key));A.match(g.ctx.doGet(),/PAGE/);
  for(const u of['','other@x']){g.as(u);A.doesNotMatch(g.ctx.doGet(),/PAGE/);for(const f of['syncPage','pairCode','phoneState','dropPhone'])A.throws(()=>g.ctx[f]('{}'),/owner/)}g.as('me@x');g.ctx.dropPhone();A.equal(g.post({action:'sync',key,changes:[]}).error,'key');
  const k2=g.ctx.pairCode().split(' ')[2];g.props.PAIR=JSON.stringify({...JSON.parse(g.props.PAIR),until:1});A.equal(g.post({action:'pair',key,code:k2}).error,'code')});
test('bad records and wrong clocks are refused',()=>{const g=paired(),s=c=>g.post({action:'sync',key,changes:[c]}).error;A.equal(s({k:'evil:1',t:1,v:'1'}),'bad');A.equal(s({k:'log:1',t:1,v:'{'}),'bad');A.equal(s({k:'log:1',t:'x',v:null}),'bad');A.equal(s({k:'log:1',t:Date.now()+9e6,v:'1'}),'clock');
  const S=blank();merge(S,freshSync(ALL),[{k:'weight:__proto__',t:5,v:'{"x":1}'},{k:'toString:1',t:5,v:'1'},{k:'log:1',t:5,v:'{"id":"2"}'}]);A.equal(S.log.length,0);A.equal({}.x,undefined)});
test('a year of food stays quick',()=>{const g=paired(),a=dev(g),b=dev(g,true);for(let i=0;i<7000;i++)a.S.log.push({id:'y'+i,d:'2026-'+String(1+i%12).padStart(2,'0')+'-01',meal:'Lunch',n:'Chicken breast, cooked',fid:'u05064',g:150,amt:'150 g',k:248,p:46.5,c:0,f:5.4,fib:0});a.sync(T0);b.sync(T0+1);const t=Date.now();stamp(b.S,b.M,T0+2);console.log('   on the phone:',Math.round(JSON.stringify(b.S).length/1024),'KB; looking for changes:',Date.now()-t,'ms, notes',Math.round(JSON.stringify(b.M).length/1024),'KB');A.equal(b.S.log.length,7000)});
console.log(n,'passed');
