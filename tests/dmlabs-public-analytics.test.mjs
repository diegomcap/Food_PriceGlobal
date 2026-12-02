import test from 'node:test';
import assert from 'node:assert/strict';
import {eligible,payload,createTracker,endpoint,website} from '../src/lib/dmlabs-public-analytics.ts';
const base={hostname:'www.foodpriceglobal.com',pathname:'/',search:'',hash:'',consent:true,dnt:null,gpc:false,language:'en',screen:'1920x1080'};
test('exact public domain and minimal constant payload',()=>{
 assert.equal(website,'f676990c-3eeb-4a71-8248-8faf0559337d');
 assert.deepEqual(payload(base),{type:'event',payload:{website,hostname:base.hostname,url:'/',title:'FoodPrice Global public entry',referrer:'',language:'en',screen:'1920x1080'}});
});
for(const [name,change] of Object.entries({'no opt-in':{consent:false},'apex':{hostname:'foodpriceglobal.com'},'preview':{hostname:'preview.vercel.app'},'spoof':{hostname:'www.foodpriceglobal.com.evil.test'},'query':{search:'?token=private'},'hash':{hash:'#private'},'DNT':{dnt:'1'},'legacy DNT':{dnt:'yes'},'GPC':{gpc:true}})) {
 test(`blocks ${name}`,()=>assert.equal(payload({...base,...change}),null));
}
for(const pathname of ['/login','/global','/global/login','/global/dashboard','/brasil','/brasil/dashboard','/latam','/latam/dashboard','/military','/military/dashboard','/api/private']) {
 test(`blocks route ${pathname}`,()=>assert.equal(eligible({...base,pathname}),false));
}
test('no network before consent and no duplicate after consent',async()=>{
 const calls=[],statuses=[]; const send=createTracker(async(...args)=>{calls.push(args);return {ok:true,status:200}});
 assert.equal(await send({...base,consent:false},s=>statuses.push(s)),false);
 assert.equal(calls.length,0); assert.equal(await send(base,s=>statuses.push(s)),true);
 assert.equal(await send(base,s=>statuses.push(s)),false); assert.equal(calls.length,1);
 assert.deepEqual(statuses,['sending','accepted']); assert.equal(calls[0][0],endpoint);
 assert.deepEqual(calls[0][1],{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},keepalive:true,body:JSON.stringify(payload(base))});
});
test('default fetch uses global receiver at call time',async()=>{
 const original=globalThis.fetch;const tracker=createTracker();
 try{globalThis.fetch=function(){assert.equal(this,globalThis);return Promise.resolve({ok:true,status:200})};assert.equal(await tracker(base),true)}finally{globalThis.fetch=original}
});
test('HTTP failure is observable without retry',async()=>{const statuses=[];let count=0;const send=createTracker(async()=>{count++;return {ok:false,status:403}});assert.equal(await send(base,s=>statuses.push(s)),false);assert.equal(await send(base),false);assert.equal(count,1);assert.deepEqual(statuses,['sending','http-403'])});
test('network error is observable without raw error disclosure',async()=>{const s=[];assert.equal(await createTracker(async()=>{throw new Error('private')})(base,x=>s.push(x)),false);assert.deepEqual(s,['sending','network-error'])});
test('illegal invocation distinguished',async()=>{const s=[];assert.equal(await createTracker(async()=>{throw new TypeError('Illegal invocation')})(base,x=>s.push(x)),false);assert.deepEqual(s,['sending','invocation-error'])});
