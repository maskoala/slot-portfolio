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

// 悟空觸發影片：進到畫面才播，離開就停；減少動態偏好時改成自己按
const film=$('.film');
if(film){
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)film.controls=true;
  else{
    new IntersectionObserver(([e],o)=>{if(e.isIntersecting){film.preload='auto';o.disconnect()}},{rootMargin:'800px 0px'}).observe(film);
    new IntersectionObserver(([e])=>{if(e.isIntersecting)film.play().catch(()=>{film.controls=true});else film.pause()},{threshold:.3}).observe(film);
  }
}

// 放大看，同一組可以左右換；整頁長圖在框內往下捲
const lb=$('#lb'),view=$('.view',lb),li=$('img',lb);let set=[],at=0;
const show=i=>{at=(i+set.length)%set.length;const b=set[at];li.src=b.dataset.full;li.alt=$('img',b).alt;lb.classList.toggle('long','long'in b.dataset);view.scrollTop=0};
$$('[data-full]').forEach(b=>b.addEventListener('click',()=>{set=$$(`[data-set="${b.dataset.set}"]`);show(set.indexOf(b));lb.showModal();view.scrollTop=0}));
$('.pv',lb).onclick=()=>show(at-1);$('.nx',lb).onclick=()=>show(at+1);$('.x',lb).onclick=()=>lb.close();
lb.addEventListener('click',e=>{if(e.target===lb||e.target===view)lb.close()});
lb.addEventListener('keydown',e=>{if(e.key==='ArrowRight')show(at+1);if(e.key==='ArrowLeft')show(at-1)});
