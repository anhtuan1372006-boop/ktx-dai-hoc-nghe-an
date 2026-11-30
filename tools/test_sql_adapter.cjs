const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const source=fs.readFileSync(require('node:path').join(__dirname,'../ktx-website/js/sql-api.js'),'utf8');
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function fixture(offline=false){
  const elements=new Map(),notices=[],writes=[];
  const element=()=>({children:[],style:{},classList:{toggle(){}},setAttribute(){},append(...items){this.children.push(...items);},appendChild(item){this.children.push(item);if(item.id)elements.set(item.id,item);},addEventListener(){}});
  elements.set('app',element());
  const model={revision:1,state:{session:{role:'admin'},general:{name:'Original'},students:[],rooms:[],applications:[],repairs:[],feedback:[],transfers:[],absences:[],checkouts:[],visitors:[],lateReturns:[],vehicles:[],certs:[],drafts:{},chats:{}},fail:false};
  const context={console,crypto:crypto.webcrypto,AbortController,setTimeout,clearTimeout,setInterval,clearInterval,FormData,
    document:{hidden:false,addEventListener(){},getElementById:id=>elements.get(id),createElement:element,body:element()},
    addEventListener(){},sessionStorage:{getItem:()=>'',setItem(){},removeItem(){}},location:{reload(){}},
    notice:(...args)=>notices.push(args)};
  context.window=context;vm.createContext(context);
  const inner=value=>vm.runInContext('JSON.parse('+JSON.stringify(JSON.stringify(value))+')',context);
  context.fetch=async(url,options={})=>{
    let value,status=200;
    if(String(url).startsWith('api-endpoint.json'))value={apiUrl:offline?null:'https://api.example.test'};
    else if(url.endsWith('/api/state')&&options.method==='PATCH'){
      const body=JSON.parse(options.body);writes.push(body);await pause(10);
      if(model.fail){status=409;value={error:'Conflict'};}
      else{Object.assign(model.state,body.changes);value={revision:++model.revision};}
    }else if(url.endsWith('/api/state'))value={state:model.state,revision:model.revision};
    else throw Error('Unexpected API request: '+url);
    return {ok:status===200,status,headers:{get:()=> 'application/json'},json:async()=>inner(value)};
  };
  vm.runInContext("window.KTX_BACKEND_URL='discover';window.KTX={db:{}};window.App={pages:{},st:{},SV_NAV:[],QL_NAV:[],route:'ql-tong-quan',toast:(...args)=>notice(...args),boot:()=>window.booted=true,render:()=>{},refresh:()=>window.refreshed=true,go:route=>App.route=route};",context);
  vm.runInContext(source,context,{filename:'sql-api.js'});await context.App.boot();
  return {context,model,writes,notices,elements};
}
(async()=>{
  const f=await fixture();assert.equal(f.context.booted,true);
  vm.runInContext("KTX.db.general.name='First edit';KTX.save();App.toast('First edit saved');",f.context);
  await pause(1);
  vm.runInContext("KTX.db.general.name='Second edit';KTX.save();",f.context);
  await pause(70);
  assert.equal(f.model.state.general.name,'Second edit');assert.equal(f.writes.length,2);
  assert.equal(f.writes[0].expected.general.name,'Original');assert.equal(f.writes[1].expected.general.name,'First edit');
  vm.runInContext("KTX.db.applications.push({id:'HS2026-0001',student:'SV990000',status:'cho-duyet'});KTX.db.drafts.link='HS2026-0001';KTX.save();App.go('sv-giai-trinh-HS2026-0001');",f.context);
  const generated=f.context.KTX.db.applications[0].id;
  assert.notEqual(generated,'HS2026-0001');assert.equal(f.context.KTX.db.drafts.link,generated);assert(f.context.App.route.endsWith(generated));
  f.context.KTX.save();assert.equal(f.context.KTX.db.applications[0].id,generated);await pause(70);
  f.model.fail=true;
  vm.runInContext("KTX.db.general.name='Rejected edit';KTX.save();App.toast('Must not report success');",f.context);await pause(70);
  assert.equal(f.context.KTX.db.general.name,'Second edit');assert.equal(f.context.refreshed,true);
  assert(!f.notices.some(x=>x[0]==='Must not report success'));
  const offline=await fixture(true);assert.notEqual(offline.context.booted,true);
  assert(offline.elements.get('app').children.length>0);assert.equal(offline.writes.length,0);
  console.log('PASS SQL adapter: endpoint discovery, queued saves, expected values, unique IDs/routes, conflict rollback, no false success, offline failure display');
})().catch(error=>{console.error(error);process.exitCode=1;});
