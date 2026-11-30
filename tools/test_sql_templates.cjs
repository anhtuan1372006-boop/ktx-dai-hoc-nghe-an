/* Render the real templates against server-shaped states, without browser storage or UI automation. */
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const snapshots=JSON.parse(fs.readFileSync(0,'utf8'));
const scripts=['data','ui','public','student','admin','extra','v4-core','v4-dien','v4-luutru','v5-khach','v14-dichvu','v15-xacminh-core','v15-xacminh','sql-api'];
let rendered=0;const errors=[];
for(const [label,state] of Object.entries(snapshots)){
  const c={localStorage:{getItem:()=>JSON.stringify(state),setItem(){},removeItem(){}},sessionStorage:{getItem(){},setItem(){},removeItem(){}},scrollY:0,
    document:{documentElement:{classList:{toggle(){}}},addEventListener(){},createElement:()=>{ const el={style:{},innerHTML:'',addEventListener(){},setAttribute(){}}; el.content={querySelectorAll:()=>[]}; Object.defineProperty(el.content,'textContent',{get:()=>el.innerHTML.replace(/<[^>]*>/g,'')});return el; },body:{appendChild(){}}},
    addEventListener(){},setTimeout(){},clearTimeout(){},crypto:require('node:crypto').webcrypto};
  c.window=c;vm.createContext(c);
  for(const script of scripts){
    // Install the actual SQL pages/overrides after loading the supplied scoped state.
    if(script.startsWith('v15')||script==='sql-api')c.KTX_BACKEND_URL='https://api.example.test';
    vm.runInContext(fs.readFileSync(path.join(__dirname,'../ktx-website/js',script+'.js'),'utf8'),c,{filename:script,timeout:10000});
  }
  c.KTX.connected=true;
  if(c.App.XM)throw Error('The local verification prototype must not run in SQL mode');
  for(const [key,page] of Object.entries(c.App.pages)){
    if(page.role&&page.role!==state.session?.role)continue;
    c.App.st={};c.App.route=key;c.App.key=key;
    const params={'phong-detail':'B204','sv-thanh-toan':state.invoices?.[0]?.id,'sv-yeu-cau':state.repairs?.[0]?.id,
      'ql-phan-giuong':'A302','sv-giai-trinh':state.violations?.[0]?.id,'ql-bien-ban':state.violations?.[0]?.id,'ql-ban-giao':state.transfers?.[0]?.id};
    c.App.params=params[key];
    try{const html=page.render(params[key]);if(typeof html!=='string'||!html.trim())throw Error('Empty HTML');rendered++;}
    catch(e){errors.push(label+'/'+key+': '+e.message);}
  }
}
console.log(JSON.stringify({rendered,errors}));if(errors.length)process.exitCode=1;
