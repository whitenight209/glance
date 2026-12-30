process.env.NAVER_CLIENT_ID='dev'; process.env.NAVER_CLIENT_SECRET='test'; process.env.PUBLIC_ORIGIN='https://localhost';
const {strict:assert}=require('node:assert');
let count=0;
global.fetch=async(url,opts)=>{
 if(url.startsWith('https://openapi.naver.com/')){
 count++;assert.equal(opts.headers['X-Naver-Client-Id'],'dev');
 assert.ok(url.includes('sort=date'));
 return Response.json({items:[{title:'<b>과학</b> &amp; IT',link:'https://news.naver.com/a'},{title:'게임',link:'https://news.naver.com/b'},{title:'bad',link:'javascript:alert(1)'}]});
 }
 return new Response('',{status:503});
};
(async()=>{
 await import('./server.mjs');
 const get=()=>new Promise(resolve=>require('http').get('http://127.0.0.1:8090/news?q='+encodeURIComponent('과학'),r=>{let raw='';r.on('data',x=>raw+=x);r.on('end',()=>resolve(JSON.parse(raw)))}));
 const data=await get();assert.equal(data.items.length,1);assert.equal(data.items[0].title,'과학 & IT');await get();assert.equal(count,1);console.log('news query, filtering, decoding and cache OK');process.exit(0)
})().catch(e=>{console.error(e.message);process.exit(1)});
