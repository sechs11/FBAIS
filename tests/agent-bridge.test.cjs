const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const crypto=require('node:crypto').webcrypto;
const root=path.join(__dirname,'..');
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
async function setup({supported=true}={}) {
  const registered=new Map(),nodes=new Map(),events=new Map();
  const node=()=>({hidden:false,value:'',textContent:'',innerHTML:'',disabled:false,addEventListener(){},appendChild(){},focus(){},select(){}});
  const context={console,crypto,URL,Blob,TextEncoder,TextDecoder,DOMException,structuredClone,AbortController,setTimeout,clearTimeout,Event,atob,btoa,performance,
    location:{origin:'http://localhost',pathname:'/'},navigator:{clipboard:{writeText:async()=>{}}},
    sessionStorage:{getItem:()=>null,setItem(){},removeItem(){}},
    document:{head:node(),createElement:node,getElementById(id){if(!nodes.has(id))nodes.set(id,node());return nodes.get(id);}},
    FBUI:{notify(){},escape:s=>String(s)},FBAIS:{getSettings:()=>({provider:'codex'}),openSettings(){}},
    FBDocument:{addImages:(s)=>s,attachImages:(s)=>s},
    FBRawFiles:{validate:f=>atob(f.data.split(',')[1])},
    addEventListener(type,fn){if(!events.has(type))events.set(type,[]);events.get(type).push(fn);},
    dispatchEvent(event){for(const fn of events.get(event.type)||[])fn(event);}
  };
  if(supported)context.document.modelContext={registerTool:async tool=>registered.set(tool.name,tool)};
  context.window=context;vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(root,'agent-bridge.js'),'utf8'),context);
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const ai=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].find(m=>m[1].includes('const roles ='))[1];
  vm.runInContext(ai,context);await tick();
  const call=async(name,input={})=>{const result=await registered.get(name).execute(input);if(result.isError)throw new Error(result.content[0].text);return JSON.parse(result.content[0].text);};
  const pending=async()=> (await call('fbais_get_work')).requests.filter(r=>['pending','running'].includes(r.status));
  return {context,call,pending,nodes,registered};
}
test('all 7 page tools register; initial report is applied only once',async()=>{
  const {context,call,pending,registered}=await setup();assert.equal(registered.size,7);
  const result=context.FBAI.run('initial',{topic:'test',request:'Write a short report'});
  const [job]=await pending();assert.equal(job.role,'initial');
  const read=await call('fbais_read_request',{request_id:job.request_id});assert.equal(read.context.topic,'test');
  await call('fbais_claim_request',{request_id:job.request_id});
  await assert.rejects(call('fbais_complete_request',{request_id:job.request_id,content:''}),/content/);
  await call('fbais_complete_request',{request_id:job.request_id,content:'# Report\nTest'});
  assert.equal(await result,'# Report\nTest');
  assert.equal((await call('fbais_complete_request',{request_id:job.request_id,content:'duplicate'})).already_applied,true);
  assert.equal((await pending()).length,0);
});
test('search requires actual-search acknowledgement and matching safe sources; invalid result stays open',async()=>{
  const {context,call,pending}=await setup();const result=context.FBAI.search('test');const [job]=await pending();
  const payload={request_id:job.request_id,content:JSON.stringify({items:[{title:'Fixture',url:'https://example.org/report',summary:'Fixture summary',type:'보고서',date:'2026-01-01'}]}),sources:[{url:'https://example.org/report',title:'Fixture'}]};
  await assert.rejects(call('fbais_complete_request',payload),/웹 검색/);
  await assert.rejects(call('fbais_complete_request',{...payload,web_searched:true,sources:[]}),/원본 URL/);
  await assert.rejects(call('fbais_complete_request',{...payload,web_searched:true,sources:[{url:'javascript:alert(1)',title:'bad'}]}),/http/);
  assert.equal((await pending()).length,1);
  await call('fbais_complete_request',{...payload,web_searched:true});
  assert.equal((await result)[0].title,'Fixture');
});
test('selected attachment contents are chunked and unselected files are excluded',async()=>{
  const {context,call,pending}=await setup();
  const result=context.FBAI.run('plan',{topic:'test',files:[{name:'included.md',text:'abc def',size:7},{name:'private.md',text:'hidden',size:6,selected:false}]});
  const [job]=await pending(),input={request_id:job.request_id};const read=await call('fbais_read_request',input);
  assert.equal(read.attachments.length,1);assert.equal(read.context.files,undefined);
  assert.equal((await call('fbais_read_attachment',{...input,file_id:'0',offset:0,length:3})).data,'abc');
  assert.equal((await call('fbais_read_attachment',{...input,file_id:'0',offset:3})).data,' def');
  await assert.rejects(call('fbais_read_attachment',{...input,file_id:'1'}),/첨부파일/);
  await assert.rejects(call('fbais_read_attachment',{...input,file_id:'0',offset:-1}),/offset/);
  await call('fbais_complete_request',{...input,content:'Plan'});assert.equal(await result,'Plan');
});
test('verification, selected correction, and improvement preserve domain validation',async()=>{
  const {context,call,pending}=await setup();
  const verify=context.FBAI.run('verify',{report:'A sentence.'});let [job]=await pending();
  await call('fbais_complete_request',{request_id:job.request_id,content:JSON.stringify({items:[{category:'근거',passage:'A sentence.',finding:'Needs detail',action:'Clarify it',urls:['https://example.org/source']}]}),sources:[{url:'https://example.org/source',title:'Fixture'}],web_searched:true});
  assert.equal((await verify).length,1);
  const apply=context.FBAI.run('apply',{report:'A sentence.',selectedFindings:['Clarify it']});[job]=await pending();
  await assert.rejects(call('fbais_complete_request',{request_id:job.request_id,content:JSON.stringify({edits:[{before:'missing',after:'new',findings:[0]}]})}),/원문/);
  await call('fbais_complete_request',{request_id:job.request_id,content:JSON.stringify({edits:[{before:'A sentence.',after:'A clear sentence.',findings:[0]}]})});assert.equal(await apply,'A clear sentence.');
  const improve=context.FBAI.run('improve',{verifiedReport:'A clear sentence.'});[job]=await pending();
  await call('fbais_complete_request',{request_id:job.request_id,content:'{"items":[]}'});assert.equal((await improve).length,0);
});
test('cancel and failure release waiting operations and reject late results',async()=>{
  const {context,call,pending}=await setup();
  const a=context.FBAI.run('initial',{topic:'cancel'}),b=context.FBAI.run('draft',{topic:'cancel'});
  const outcome=Promise.allSettled([a,b]);const [job]=await pending();
  assert.equal((await call('fbais_cancel_work')).cancelled,2);assert.ok((await outcome).every(r=>r.status==='rejected'&&r.reason.name==='AbortError'));
  await assert.rejects(call('fbais_complete_request',{request_id:job.request_id,content:'late'}),/cancelled/);
  const fail=context.FBAI.run('import',{files:[]});const failure=assert.rejects(fail,/Cannot read/);const [next]=await pending();
  await call('fbais_fail_request',{request_id:next.request_id,error:'Cannot read'});await failure;
});
test('unsupported browsers retain manual request/result interface',async()=>{
  const {context,nodes}=await setup({supported:false});const result=context.FBAI.run('initial',{topic:'manual'});
  assert.match(nodes.get('agent-connection').textContent,/사용할 수 없습니다/);
  const id=nodes.get('agent-queue').innerHTML.match(/data-agent-copy="([^"]+)"/)[1];
  context.document.getElementById('agent-result').value=JSON.stringify({request_id:id,content:'Manual report'});
  await nodes.get('agent-apply').onclick();assert.equal(await result,'Manual report');
});
