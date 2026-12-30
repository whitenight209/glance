(()=>{
const base='/portal/dashboard/', $=s=>document.querySelector(s);
const icons={
 books:'M4 3h5v18H4z M9 3h5v18H9z M14 5l4-1 4 16-4 1z',
 lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3',
 shield:'M12 2l8 3v6q0 7-8 11Q4 18 4 11V5z M8 12l3 3 5-6',
 key:'M14 14a6 6 0 1 0-4-4L2 18v4h4v-3h3v-3h3z M16 7h.1',
 grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 clock:'M12 3a9 9 0 1 0 .01 0 M12 7v6l4 2'
};
function el(tag,text='',cls=''){const n=document.createElement(tag);n.className=cls;n.textContent=text;return n}
function link(name,url){const n=el('a',name);n.href=url;return n}
async function get(path){
 const r=await fetch(base+path,{redirect:'error',cache:'no-store'});
 if(!r.ok)throw Error();return r.json()
}
const time=t=>new Date(t).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'Asia/Seoul'});
async function profile(root){
 const mobile=matchMedia('(max-width:1190px)'),side=root.parentNode,main=$('.page-column-full');
 function place(){if(main&&root.isConnected)(mobile.matches?main:side).prepend(root)}
 place();mobile.addEventListener('change',place);
 const u=await get('profile').catch(()=>({})), name=u.name||'Rauthy 계정';
 const avatar=el('span',name[0],'avatar'),info=el('div');
 if(u.picture){
   const img=el('img');img.referrerPolicy='no-referrer';img.alt='';
   img.onload=()=>avatar.replaceChildren(img);img.src=u.picture;
 }
 info.append(link(name,'/rauthy/auth/v1/account'),el('small','Rauthy · SSO'));
 const out=link('로그아웃','/portal/oauth2/sign_out?rd=/rauthy/auth/v1/oidc/logout');
 out.className='signout';root.replaceChildren(avatar,info,out);
}
function services(root,s){
 const grid=el('div','','tiles');
 for(const item of s.services){
  const a=link('',item.url),text=el('div'),svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS(svg.namespaceURI,'path');
  svg.setAttribute('viewBox','0 0 24 24');path.setAttribute('d',icons[item.icon]);svg.append(path);
  text.append(el('b',item.name),el('small',(item.ok?'● 정상':'● 확인 필요')+(root.dataset.services?' · '+item.ms+' ms':''),item.ok?'good':'bad'));
  a.append(svg,text);grid.append(a)
 }
 root.replaceChildren(el('h3','내 서비스'),grid,el('small',s.checked?'최근 확인 '+time(s.checked)+' · 1분마다 갱신':'연결 확인 중'))
}
function alerts(root,s){
 const detail=root.dataset.alerts,rows=s.events.slice(0,detail?30:3);
 root.replaceChildren(el('h3','장애 · 보안 알림'));
 if(!s.security)root.append(el('p','보안 이벤트 수집 상태 확인 필요','bad'));
 for(const e of rows)root.append(el('p',time(e.at)+'　'+e.text,e.text.includes('복구')?'good':'bad'));
 if(!rows.length&&s.security)root.append(el('p','최근 24시간 동안 감지된 이벤트가 없습니다.'));
 if(!detail)root.append(link('인프라 보기 →','/portal/infra'));
 const last=rows[0];
 if(last&&last.at>Date.now()-120000&&!sessionStorage.getItem('alert'+last.at)){
   sessionStorage.setItem('alert'+last.at,'1');
   const toast=el('button',last.text+'　×','pn toast');toast.onclick=()=>toast.remove();document.body.append(toast);setTimeout(()=>toast.remove(),12000)
 }
}
async function status(){
 const a=$('[data-services]'),b=$('[data-alerts]');if(!a||!b)return;
 try{const s=await get('status');services(a,s);alerts(b,s)}
 catch{b.textContent='상태 정보를 불러오지 못했습니다. 페이지를 새로고침하세요.'}
}
async function news(root){
 const tabs=el('div','','topics'),list=el('div');
 root.replaceChildren(el('h3','네이버 뉴스'),tabs,list);
 const {topics}=await get('news');
 for(const topic of topics){
  const btn=el('button',topic);tabs.append(btn);
  btn.onclick=async()=>{
   for(const b of tabs.children)b.classList.toggle('on',b===btn);
   list.textContent='불러오는 중…';
   const q=encodeURIComponent(topic),r=await get('news?q='+q).catch(()=>({status:'연결 오류'}));
   if(!btn.classList.contains('on'))return;
   list.replaceChildren();
   for(const item of r.items||[]){
    const a=link(item.title,item.url);a.target='_blank';a.rel='noopener noreferrer';a.className='article';list.append(a)
   }
   if(!r.items?.length)list.append(el('p',r.status||'기사가 없습니다.'));
   list.append(link('네이버에서 더 보기 ↗','https://search.naver.com/search.naver?where=news&query='+q))
  };
  if(topic===(root.dataset.news||topics[0]))btn.click()
 }
}
function mount(){
 for(const [selector,run] of [['[data-profile]',profile],['[data-news]',news],['[data-alerts]',status]]){
  const root=$(selector);if(!root||root.dataset.ready)continue;
  root.dataset.ready='1';run(root).catch(()=>root.textContent='정보를 불러오지 못했습니다.')
 }
}
new MutationObserver(mount).observe(document.body,{subtree:true,childList:true});mount();
setInterval(status,60000);
})();
