import http from 'node:http';
import {readFileSync} from 'node:fs';
const host=process.env.PUBLIC_ORIGIN,issuer=process.env.OIDC_ISSUER;
const targets=[
 ['Komga','/ebook/','/ebook/actuator/health','books'],
 ['Vaultwarden','/vault/','/vault/alive','lock'],
 ['AdGuard Home','/adguard/','/adguard/login.html','shield'],
 ['Rauthy','/rauthy/auth/v1/account','/rauthy/auth/v1/.well-known/openid-configuration','key'],
 ['Glance','/portal/','/portal/','grid'],
 ['RRR','/rrr/','/rrr/','clock']
];
let services=[],events=[],checked=0;
async function check(){
 const next=await Promise.all(targets.map(async ([name,url,path,icon])=>{
   const start=Date.now(); let ok=false;
   try {
     const r=await fetch(host+path,{redirect:'manual',signal:AbortSignal.timeout(5000)});
     ok=name==='Glance'?r.status===302&&new URL(r.headers.get('location'),host).pathname.startsWith('/rauthy/'):r.status===200;
     if(name==='Komga'&&ok)ok=(await r.json()).status==='UP';
     else if(name==='Rauthy'&&ok)ok=(await r.json()).issuer===issuer;
     else await r.body?.cancel();
   }catch{}
   return {name,url,icon,ok,ms:Date.now()-start};
 }));
 for(const item of next){
   const old=services.find(s=>s.name===item.name);
   if(old?old.ok!==item.ok:!item.ok)events.unshift({at:Date.now(),text:item.name+(item.ok?' 연결 복구':' 응답 이상')});
 }
 events=events.slice(0,24);services=next;checked=Date.now();
}
check();setInterval(check,60000);
const topics=['인공지능','정보보안','클라우드','경제','부동산','증시','IT','과학'];
const news=new Map();
async function articles(topic){
 if(!topics.includes(topic))return {topics};
 const now=Date.now(),cached=news.get(topic);
 if(cached?.until>now)return cached.value;
 const {NAVER_CLIENT_ID:id,NAVER_CLIENT_SECRET:secret}=process.env;
 if(!id||!secret)return {status:'키 설정 대기'};
 const value=(async()=>{
  try {
   const r=await fetch('https://openapi.naver.com/v1/search/news.json?display=30&sort=date&query='+encodeURIComponent(topic),{headers:{'X-Naver-Client-Id':id,'X-Naver-Client-Secret':secret},redirect:'error',signal:AbortSignal.timeout(6000)});
   if(!r.ok)return {status:'API 응답 '+r.status};
   const items=(await r.json()).items.flatMap(x=>{
    const title=x.title.replace(/<[^>]*>/g,'').replaceAll('&quot;','"').replaceAll('&amp;','&').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&#39;',"'");
    if(/게임|e스포츠|게임즈|gaming/i.test(title+x.description)||!/^https?:\/\//.test(x.link))return [];
    return [{title,url:x.link,at:Date.parse(x.pubDate)}];
   }).slice(0,9);
   return {items};
  }catch{return {status:'뉴스 연결 오류'}}
 })();
 news.set(topic,{until:now+600000,value});return value;
}
async function profile(req){
 const token=req.headers['x-forwarded-access-token'];
 if(!token)return {};
 const r=await fetch(issuer+'oidc/userinfo',{headers:{Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(5000)});
 if(!r.ok)return {};
 const u=await r.json();
 const pic=String(u.picture||'');
 return {name:u.name||u.given_name||u.preferred_username||'사용자',picture:pic.startsWith(issuer+'users/')||pic.startsWith('https://lh3.googleusercontent.com/')?pic:null};
}
http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Content-Type-Options','nosniff');
 const u=new URL(req.url,'http://localhost');
 const json=obj=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(obj))};
 try{
  if(u.pathname==='/portal.js'||u.pathname==='/portal.css'){
   res.setHeader('Content-Type',u.pathname.endsWith('js')?'text/javascript':'text/css');return res.end(readFileSync('.'+u.pathname));
  }
  if(u.pathname==='/profile')return json(await profile(req));
  if(u.pathname==='/news')return json(await articles(u.searchParams.get('q')));
  if(u.pathname==='/status'){
   let report={};
   try{report=JSON.parse(readFileSync('/report/events.json','utf8'))}catch{}
   const recent=[...events,...(report.events||[])].filter(e=>e.at>Date.now()-86400000).sort((a,b)=>b.at-a.at);
   return json({services,checked,events:recent.slice(0,30),security:Date.now()-report.at<180000});
  }
  res.writeHead(404);res.end();
 }catch{res.statusCode=502;json({status:'연결 오류'})}
}).listen(8090);
