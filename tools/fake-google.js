/* Runs script/Code.gs outside Google, with just enough of a pretend sheet. */
const fs=require('fs'),vm=require('vm'),crypto=require('crypto');
module.exports=()=>{const props={},sheets=[];let user='me@x',max=()=>30;
const sheet=name=>{const d=[];let rows=30;const s={name,d,hidden:false,getMaxRows:()=>rows,insertRowsAfter:(a,n)=>{rows+=n},setFrozenRows(){},hideSheet(){s.hidden=true},clearContents(){d.length=0},getLastRow(){let n=d.length;while(n&&d[n-1].every(x=>x===''))n--;return n},
 getRange(r,c,h=1,w=1){if(typeof r==='string')return{setNumberFormat(){}};if(r<1||h<1||r+h-1>rows)throw new Error('outside the sheet '+r+' '+h+' '+rows);return{getValues:()=>Array.from({length:h},(_,i)=>Array.from({length:w},(_,j)=>(d[r-1+i]||[])[c-1+j]??'')),
  setValues(v){if(v.length!==h||v.some(x=>x.length!==w))throw new Error('size');v.forEach((x,i)=>{const row=d[r-1+i]=d[r-1+i]||[];x.forEach((y,j)=>{if(typeof y==='string'&&(/^=/.test(y)||y.length>50000))throw new Error('formula or too long: '+y.slice(0,40));row[c-1+j]=y})});for(let i=0;i<r;i++)d[i]=d[i]||[]}}}};return s};
const ss={getSheetByName:n=>sheets.find(s=>s.name===n)||null,insertSheet(n){const s=sheet(n);sheets.push(s);return s}};
const P={getProperty:k=>props[k]??null,setProperty(k,v){props[k]=String(v)},setProperties(o){Object.assign(props,o)},deleteProperty(k){delete props[k]}};
const ctx=vm.createContext({console,Map,Set,Session:{getEffectiveUser:()=>({getEmail:()=>'me@x'}),getActiveUser:()=>({getEmail:()=>user})},PropertiesService:{getScriptProperties:()=>P},LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},
 SpreadsheetApp:{getActiveSpreadsheet:()=>ss,flush(){}},Utilities:{DigestAlgorithm:{SHA_256:1},computeDigest:(_,s)=>crypto.createHash('sha256').update(s).digest(),base64Encode:b=>b.toString('base64'),getUuid:()=>crypto.randomUUID()},
 ScriptApp:{getService:()=>({getUrl:()=>'https://script.google.com/macros/s/AKfycbTEST_1234567890123456/exec'})},ContentService:{MimeType:{JSON:1},createTextOutput:t=>({setMimeType:()=>t})},HtmlService:{createHtmlOutput:t=>t,createHtmlOutputFromFile:f=>({setTitle:()=>({addMetaTag:()=>'PAGE '+f})})}});
vm.runInContext(fs.readFileSync(__dirname+'/../script/Code.gs','utf8'),ctx);
return{ctx,props,sheets,as:u=>{user=u},post:o=>JSON.parse(ctx.doPost({postData:{contents:typeof o==='string'?o:JSON.stringify(o)}})),drop:n=>{sheets.splice(sheets.findIndex(s=>s.name===n),1)}}};
