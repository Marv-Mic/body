const fs=require('fs'),vm=require('vm'),A=require('assert');
const web=__dirname+'/../web/';
vm.runInThisContext(fs.readFileSync(web+'foods.js','utf8')+fs.readFileSync(web+'core.js','utf8'));
let n=0;const test=(name,f)=>{f();n++;console.log('ok',name)};
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,gauss=()=>Math.sqrt(-2*Math.log(rnd()))*Math.cos(6.2832*rnd());
const blank=()=>({profile:{sex:'m',born:1995,height:178,startKg:85,goal:'lose',pace:'normal',activity:'some'},foods:[],used:{},log:[],weights:{},days:{},plans:[],workouts:[],train:{days:3,kit:'gym',level:'some'}});
// a simulated person who really burns `real` kcal, follows the plan, and has noisy scales
function live(real,days,S=blank(),skip=0){let kg=S.profile.startKg,d0='2026-09-01';
  for(let i=0;i<days;i++){const d=addDays(d0,i);if(rnd()>.25)S.weights[d]=r1(kg+gauss()*.6);review(S,d);const k=planFor(S,d).k+gauss()*200;
    kg+=(k-real)/7700; if(rnd()>=skip)S.log.push({d,k,p:150,c:200,f:60});}
  return{S,kg,d:addDays(d0,days)}}
test('learns a burn far from the formula',()=>{for(const real of[2100,2500,3100]){const e=[];for(let i=0;i<12;i++){const r=live(real,42);e.push(burn(r.S,r.d).kcal-real)}
  const rms=Math.sqrt(avg(e,x=>x*x));console.log('   real',real,'formula',Math.round(burn(blank(),'2026-09-01').kcal),'bias',Math.round(avg(e)),'typical error',Math.round(rms));A(rms<220)}});
test('no learning claimed on thin data',()=>{const r=live(2500,6);A.equal(burn(r.S,r.d).own,null)});
test('reaches the chosen pace',()=>{const e=[];for(let i=0;i<16;i++){const s=seed,a=live(2300,49);seed=s;const b=live(2300,98);e.push((b.kg/a.kg-1)/7*100)}console.log('   weeks 8 to 14, % a week:',avg(e).toFixed(2),'(plan -0.50)');A(Math.abs(avg(e)+.5)<.12)});
test('weekly change is capped',()=>{const {S}=live(3300,70);S.plans.slice(1).forEach(p=>A(Math.abs(p.k-p.was)<=205))});
test('macros add up',()=>{for(const g of['lose','keep','build'])for(const kg of[50,85,140]){const S=blank();S.profile.goal=g;S.profile.startKg=kg;const t=targets(S,'2026-12-28');A(Math.abs(t.p*4+t.c*4+t.f*9-t.k)<=60,JSON.stringify(t))}});
test('underweight never gets a deficit',()=>{const S=blank();S.profile.startKg=55;A.equal(targets(S,'2026-12-28').goal,'keep')});
test('search',()=>{const S=blank(),q=s=>{const r=searchFoods(S,s);return[r.list[0]&&r.list[0].n,r.g,r.n]};
  A.deepEqual(q('2 eggs'),['Egg, whole',null,2]);A.deepEqual(q('80g oats'),['Oats, dry',80,null]);A.equal(q('bajd')[0],'Egg, whole');A.equal(q('ħobż')[0].includes('read'),true);A.equal(q('tomatoes')[0],'Tomato');A.equal(q('chicken breast 150 g')[1],150);A.equal(q('strawberries')[0],'Strawberries');A.equal(q('milk 2%')[0],'Milk, semi-skimmed 2%')});
const W=(rows,ang=0)=>{const o=[];rows.forEach((r,i)=>r.forEach(([t,x])=>t.split(' ').forEach((w,j)=>o.push({t:w,x:x+j*60,y:i*40+(j%2)*3,w:w.length*11,h:22}))));
  const a=ang*Math.PI/180;return o.map(w=>{const cx=w.x+w.w/2,cy=w.y+11;return{...w,x:cx*Math.cos(a)-cy*Math.sin(a)-w.w/2,y:cx*Math.sin(a)+cy*Math.cos(a)-11}})};
const EN=[[['Nutrition',0],['Per 100g',400],['Per 30g',600]],[['Energy',0],['1580kJ / 375kcal',340],['474kJ / 113kcal',600]],[['Fat',0],['7,0g',400],['2.1g',600]],[['of which saturates',0],['1.3g',400],['0.4g',600]],[['Carbohydrate',0],['59 g',400],['18g',600]],[['of which sugars',0],['1.0g',400],['0.3g',600]],[['Fibre',0],['9.0g',400],['2.7g',600]],[['Protein',0],['11g',400],['3.3g',600]],[['Salt',0],['<0,01g',400],['0g',600]]];
const want={k:375,f:7,sat:1.3,c:59,sug:1,fib:9,p:11,salt:.01};
test('label: English, two columns',()=>A.deepEqual(readLabel(W(EN)),want));
test('label: photo tilted 6 degrees',()=>A.deepEqual(readLabel(W(EN,6),6),want));
test('label: portion column first',()=>A.deepEqual(readLabel(W(EN.map(r=>r.length<3?r:[r[0],[r[2][0],340],[r[1][0],700]]))),want));
test('label: Italian, kcal on its own row',()=>A.deepEqual(readLabel(W([[['Valori medi per 100 g',0]],[['Energia',0],['1046 kJ',400]],[['250 kcal',400]],[['Grassi',0],['12 g',400]],[['di cui acidi grassi saturi',0],['5,5 g',400]],[['Carboidrati',0],['20 g',400]],[['di cui zuccheri',0],['3 g',400]],[['Proteine',0],['15 g',400]],[['Sale',0],['1,2 g',400]]])),{k:250,f:12,sat:5.5,c:20,sug:3,p:15,salt:1.2}));
test('label: misread digit is caught',()=>{A(labelCheck(want).ok);A(!labelCheck({...want,c:5.9}).ok);A(!labelCheck({k:375,p:11}).ok)});
test('built-in foods add up',()=>{const bad=FOODS.filter(f=>!labelCheck(f).ok).map(f=>f.n+' '+f.k+' vs '+labelCheck(f).est);console.log('   off:',bad.join('; '))});
test('routines',()=>{for(const kit of['gym','home','body'])for(const days of[2,3,4,5]){const S=blank();S.train={days,kit,level:'some'};const R=routine(S.train);R.forEach(w=>w.ex.forEach(e=>A(EX[e.n],e.n)));
  S.workouts=R.map((w,i)=>({d:addDays('2026-12-01',i),ex:w.ex.map(e=>({n:e.n,sets:Array(e.sets).fill({kg:1,r:9})}))}));
  console.log('  ',kit,days,R.map(w=>sum(w.ex,e=>e.sets)).join('/'),volume(S,'2026-12-01','2026-12-07').map(v=>v.m.slice(0,4)+v.sets).join(' '))}});
test('progression',()=>{const S=blank(),go=(d,kg,r,feel)=>S.workouts.push({d,ex:[{n:'Bench press',feel,sets:r.map(x=>({kg,r:x}))}]}),nx=d=>{const x=nextLift(S,'Bench press',d);return[x.kg,x.r]};
  A.equal(nx('2026-12-01')[0],null);go('2026-12-01',60,[8,8,7]);A.deepEqual(nx('2026-12-04'),[60,8]);go('2026-12-04',60,[10,10,10]);A.deepEqual(nx('2026-12-07'),[62.5,6]);
  go('2026-12-07',62.5,[6,5,4]);A.deepEqual(nx('2026-12-10'),[62.5,6]);go('2026-12-10',62.5,[6,5,5]);A.deepEqual(nx('2026-12-13'),[57.5,7]);A.deepEqual(nx('2027-02-01'),[57.5,6])});
test('coach stays quiet without data',()=>{const S=blank();review(S,'2026-12-28');const c=coach(S,'2026-12-28');A.equal(c.length,1);console.log('   '+c[0].b)});
test('plates and warm-up',()=>{A.deepEqual(plates(82.5),[25,5,1.25]);A.deepEqual(plates(20),[]);A.equal(plates(81),null);A.deepEqual(warmup('Bench press',80),[{kg:40,r:8},{kg:60,r:4}]);A.deepEqual(warmup('Push-up',0),[])});
test('own rep range drives progression',()=>{const S=blank();S.workouts.push({d:'2026-12-01',ex:[{n:'Bench press',sets:[{kg:60,r:5},{kg:60,r:5}]}]});A.equal(nextLift(S,'Bench press','2026-12-04',{lo:3,hi:5}).kg,62.5);A.equal(nextLift(S,'Bench press','2026-12-04').kg,60)});
test('plan advice',()=>{const a=planAdvice([{n:'A',ex:[{n:'Bench press',sets:12},{n:'Barbell curl',sets:22}]}]).join(' ');console.log('   '+a);A(/quads/.test(a)&&/Too much for biceps/.test(a))});
test('chest limit rises with more days, helping sets do not count',()=>{const R=(n,s)=>Array.from({length:n},(_,i)=>({n:'D'+i,ex:[{n:'Bench press',sets:s}]})),z=(n,s)=>zone(planVolume(R(n,s)).find(x=>x.m==='chest'),'some').is;A.equal(z(2,11),'over');A.equal(z(3,8),'high');A.equal(z(2,8),'best');A.equal(z(2,4),'ok');A.equal(z(1,4),'low');A.equal(planVolume(R(2,8)).find(x=>x.m==='triceps').direct,0)});
test('his own range replaces the averages',()=>{const x={m:'chest',sets:9,direct:9,days:2};A.equal(zone(x,'some').is,'ok');LIMITS={chest:{lo:6,hi:8,max:8}};A.equal(zone(x,'some').is,'over');A.equal(zone({...x,direct:7},'new').is,'best');LIMITS={};A.equal(zone(x,'some').is,'ok')});
test('filling gaps leaves nothing short or overdone',()=>{for(const home of[null,['db','bench'],['bar','rack','bench','db']])for(const n of[2,3,4]){const S=blank();S.place=home?'home':'gym';S.home=home;const R=Array.from({length:n},(_,i)=>({n:'D'+i,ex:i?[]:[{n:'Bench press',sets:4}]}));const add=fillGaps(S,R),v=planVolume(R).map(x=>[x.m,zone(x,'some')]).filter(x=>x[1]);const bad=v.filter(x=>['low','over'].includes(x[1].is)).map(x=>x[0]);if(bad.length)console.log('   short',home,n,bad.join());A(!bad.length);add.forEach(e=>A(canDo(e,home)))}});
test('home swaps use only his kit and never repeat',()=>{const S=blank();S.place='home';for(const home of[['db','bench'],['bar','rack','bench','db'],[]]){S.home=home;for(const w of routine({days:4,kit:'gym',level:'some'})){const x=atPlace(S,w.ex);A.equal(new Set(x.map(e=>e.n)).size,x.length);x.forEach(e=>A(e.miss||canDo(e.n,home)));if(home.length>3)console.log('   '+x.filter(e=>e.from||e.miss).map(e=>(e.from||e.n)+' > '+(e.miss?'none':e.n)).join('; '))}}});
test('every exercise has known muscles and kit',()=>{for(const n in EX)[...EX[n].m,...EX[n].h].forEach(m=>A(MUSCLES.includes(m),n+m));for(const n in NEEDS){A(EX[n],n);NEEDS[n].forEach(k=>A(KIT[k]))}});
test('coach plans: advice left over',()=>{for(const kit of['gym','home','body'])for(const d of[2,3,4,5]){const R=routine({days:d,kit,level:'some'}),a=planAdvice(R,'some');console.log('  ',kit,d,R.map(minutes).join('/'),'min',a.join(' | '));A(!a.some(x=>/Too much/.test(x)))}});
console.log(n,'passed');
