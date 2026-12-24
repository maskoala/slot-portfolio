const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];

// 六條轉輪：滑鼠移到哪一條，那一條就展開
const reels=$$('.reel');
if(matchMedia('(hover:hover) and (min-width:761px)').matches)
  reels.forEach(r=>['pointerenter','focus'].forEach(e=>r.addEventListener(e,()=>reels.forEach(o=>o.classList.toggle('on',o===r)))));

// LOGO 的光：進到視窗才動
const glow=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle('live',e.isIntersecting)));$$('.game h2').forEach(h=>glow.observe(h));

// 跑馬燈：快捲到的時候先把封面全部載好，跑起來才不會有空格
const mq=$('.mq');
new IntersectionObserver(([e],o)=>{if(e.isIntersecting){$$('img',mq).forEach(i=>i.loading='eager');o.disconnect()}},{rootMargin:'1200px 0px'}).observe(mq);

// 影片：快捲到才載入，進到畫面才播，離開就停
// 第四行的觸發影片不能自動播時顯示控制列；第一行可以點開的動畫（.clip）停在封面圖，中間放播放記號
const lb=$('#lb'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
// 第一屏的圖先載完，影片才開始載，不搶頻寬
const loaded=new Promise(r=>document.readyState==='complete'?r():addEventListener('load',r,{once:true}));
const clips=$$('.film').map(film=>{
  const box=film.closest('.clip'),stuck=e=>{if(!box)film.controls=true;else if(e?.name!=='AbortError')box.classList.add('still')};
  let seen=false;
  const sync=()=>{if(seen&&!(box&&lb.open))film.play().then(()=>{if(box){box.classList.remove('still');box.classList.add('run')}},stuck);else film.pause()};
  if(calm){stuck();return}
  loaded.then(()=>new IntersectionObserver(([e],o)=>{if(e.isIntersecting){film.preload='auto';o.disconnect()}},{rootMargin:'800px 0px'}).observe(film));
  new IntersectionObserver(([e])=>{seen=e.isIntersecting;sync()},{threshold:.3}).observe(film);
  return box&&sync;
}).filter(Boolean);

// 放大看，同一組可以左右換，圖和影片都行；整頁長圖在框內往下捲
const view=$('.view',lb),li=$('img',view),lv=$('video',view);let set=[],at=0;
const stop=()=>{lv.pause();if(lv.hasAttribute('src')){lv.removeAttribute('src');lv.removeAttribute('poster');lv.load()}};
const show=i=>{
  at=(i+set.length)%set.length;const b=set[at],mov='poster'in b.dataset;
  stop();li.hidden=mov;lv.hidden=!mov;
  if(mov){lv.poster=b.dataset.poster;lv.src=b.dataset.full;lv.setAttribute('aria-label',$('img',b).alt);lv.muted=true;lv.play().catch(()=>{})}
  else{li.src=b.dataset.full;li.alt=$('img',b).alt}
  lb.classList.toggle('long','long'in b.dataset);view.scrollTop=0};
$$('[data-full]').forEach(b=>b.addEventListener('click',()=>{set=$$(`[data-set="${b.dataset.set}"]`);lb.showModal();show(set.indexOf(b));clips.forEach(f=>f())}));
$('.pv',lb).onclick=()=>show(at-1);$('.nx',lb).onclick=()=>show(at+1);$('.x',lb).onclick=()=>lb.close();
lb.addEventListener('close',()=>{stop();clips.forEach(f=>f())});
lb.addEventListener('click',e=>{if(e.target===lb||e.target===view)lb.close()});
// 聽整頁的按鍵：點過影片或圖之後焦點不一定還在框裡
document.addEventListener('keydown',e=>{if(!lb.open||e.altKey||e.ctrlKey||e.metaKey)return;const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d){e.preventDefault();show(at+d)}});
