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

// 影片：快捲到（800px 內）才載入，進到畫面才播，離開就停；離開畫面兩個螢幕以上就放掉，手機同時載太多支會停擺
// 不能自動播的時候：格子裡的動畫（.clip）停在封面圖、中間放播放記號，點開還是能看；第四行的觸發影片顯示控制列
const lb=$('#lb'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,GAP=600,PATIENCE=2100;   // 看得到之後最久 2.5 秒要開始動：排 2.1 秒，留 0.4 秒給載入
// 第一屏的圖先載完，影片才開始載，不搶頻寬
const loaded=new Promise(r=>document.readyState==='complete'?r():addEventListener('load',r,{once:true}));
const films=$$('.film').map(el=>({el,box:el.closest('.clip,.vc'),dur:el.dataset.dur*1e3||0,peak:el.dataset.peak*1e3||0,from:+el.dataset.from||0,first:true,begun:false,seen:false,wait:0,at:-1e9,due:0}));
// data-from：第一輪從這一秒開始。LOGO 進場從結尾停住的地方播，捲到時先看到完整的 LOGO，溶回第一格再重新長出來；之後每一輪都從頭
// 從現在的位置算，還要多久才到最亮的瞬間
const toPeak=f=>{const p=f.begun&&!f.el.ended?f.el.currentTime:f.first?f.from:0;return(f.peak-p*1e3+f.dur)%f.dur};
const stuck=f=>{if(f.box)f.box.classList.add('still');else{f.el.src||=f.el.dataset.src;f.el.controls=true}};
// 起播的時間：最亮的瞬間不要和別支撞在一起。第一次播有期限（due），期限內挑起播和最亮都離別人最遠的時間；之後每一輪和上一支至少差 0.6 秒
const slotAt=f=>{
  const now=performance.now(),busy=[];
  films.forEach(o=>{if(o===f||!o.dur)return;
    if(o.wait)busy.push(o.at+toPeak(o));
    else if(!o.el.paused){const n=now+toPeak(o);busy.push(n,n+o.dur)}});
  const mine=toPeak(f),apart=t=>Math.min(GAP,...busy.map(b=>Math.abs(b-t-mine)));
  if(!f.begun){
    let best=now,far=-1;
    for(let t=now;t<=Math.max(now,f.due);t+=50){const d=Math.min(apart(t),...films.map(o=>o===f?GAP:Math.abs(t-o.at)));if(d>far){best=t;far=d}}
    return best}
  const first=Math.max(now,...films.map(o=>o.at+GAP));
  // 最多多等 2 秒；都沒有空檔就挑離別人最遠的那個時間
  let best=first,far=-1;
  for(let t=first;t<first+2000;t+=50){const d=apart(t);if(d>far){best=t;far=d}}
  return best};
const roll=f=>{
  f.wait=0;const{el,box}=f;if(!el.src)load(f);f.begun=true;
  // 要播的那一格真的畫出來才蓋掉封面，中間不會黑一下；還沒跳到 data-from 那一秒就先留著封面
  if(box&&!box.classList.contains('run')){const wait=()=>el.requestVideoFrameCallback?el.requestVideoFrameCallback(on):el.addEventListener('timeupdate',on,{once:true}),
    on=(_,m)=>{if(el.paused||!el.src)return;if(f.first&&f.from&&(m?.mediaTime??el.currentTime)<f.from-.05)return wait();box.classList.add('run')};wait()}
  el.play().then(()=>box?.classList.remove('still'),e=>{if(e.name!=='AbortError')stuck(f)})};
const load=f=>{if(!f.el.src){f.el.src=f.el.dataset.src;f.el.preload='auto';f.first=true;f.begun=false;
  if(f.from){const go=()=>{if(f.first&&f.el.currentTime<f.from-.05)f.el.currentTime=f.from};go();f.el.addEventListener('loadedmetadata',go,{once:true})}}};
const halt=f=>{if(f.wait){clearTimeout(f.wait);f.wait=0;f.at=-1e9}f.el.pause()};
const free=f=>{halt(f);if(f.el.src){f.el.removeAttribute('src');f.el.load()}f.box?.classList.remove('run','still')};
const sync=f=>{
  if(!f.seen||(f.box&&lb.open))return halt(f);
  if(f.wait||!f.el.paused)return;
  if(!f.dur||f.begun&&!f.el.ended)return roll(f);   // 停過再接著播的，不用重新排
  if(!f.begun)f.due=performance.now()+PATIENCE;
  plan(f)};
const plan=f=>{f.at=slotAt(f);f.wait=setTimeout(()=>roll(f),Math.max(0,f.at-performance.now()))};
// 真的開始播會比排定的晚一點（載入、跳秒），所以每一支開始播的時候，還在等的照實際位置重新排
films.forEach(f=>f.dur&&f.el.addEventListener('playing',()=>{
  f.at=performance.now();const q=films.filter(o=>o.wait).sort((a,b)=>a.at-b.at);
  q.forEach(o=>{clearTimeout(o.wait);o.wait=0;o.at=-1e9});q.forEach(plan)}));
// 每支長度不一樣，自己一直循環會越跑越靠近。最後一格就是第一格，所以播完停在那裡，每一輪都重新排起播時間
// data-cycle（Spine 錄影）例外：第一次照樣錯開起播，之後自己循環，不停頓
films.forEach(f=>{if(f.dur&&!('cycle'in f.el.dataset)){f.el.loop=false;f.el.addEventListener('ended',()=>{
  const intro=f.first&&f.from;f.first=false;if(!f.seen||f.wait||lb.open)return;
  if(intro){f.at=performance.now();roll(f)}else plan(f)})}});   // LOGO 第一輪播完馬上從頭接著長出來，不空等；別支排時間的時候已經避開它了
if(calm)films.forEach(stuck);
// 手機的第一屏下面就是影片，開始捲了才載，第一屏不多花流量
else loaded.then(()=>matchMedia('(max-width:699px)').matches&&scrollY<9?new Promise(r=>addEventListener('scroll',r,{once:true})):0).then(()=>{
  const watch=(fn,o)=>{const io=new IntersectionObserver(es=>es.forEach(e=>fn(films.find(f=>f.el===e.target),e.isIntersecting)),o);films.forEach(f=>io.observe(f.el))};
  watch((f,on)=>{if(on)load(f)},{rootMargin:'800px 0px'});
  watch((f,on)=>{if(!on)free(f)},{rootMargin:'200% 0px'});
  watch((f,on)=>{f.seen=on;sync(f)},{threshold:.3});
});

// 放大看，同一組可以左右換，圖和影片都行；整頁長圖在框內往下捲
const view=$('.view',lb),li=$('img',view),lv=$('video',view);let set=[],at=0;
const stop=()=>{lv.pause();if(lv.hasAttribute('src')){lv.removeAttribute('src');lv.removeAttribute('poster');lv.load()}};
const show=i=>{
  at=(i+set.length)%set.length;const b=set[at],mov='poster'in b.dataset,name=$('img',b)?.alt||b.textContent;
  stop();clearTimeout(idle);lv.controls=true;li.hidden=mov;lv.hidden=!mov;
  // 集錦（wide）播完停在最後的名片，其他循環
  if(mov){lv.poster=b.dataset.poster;lv.src=b.dataset.full;lv.setAttribute('aria-label',name);lv.muted=true;lv.loop=!('wide'in b.dataset);lv.play().catch(()=>{})}
  else{li.src=b.dataset.full;li.alt=name}
  lb.classList.toggle('long','long'in b.dataset);lb.classList.toggle('wide','wide'in b.dataset);lb.classList.toggle('cine','cine'in b.dataset);view.scrollTop=0};
// 集錦播完停在名片：控制列會蓋住名字，先收起來；點一下、滑鼠動或按鍵再出現，2.5 秒沒動又收
let idle=0;const bar=()=>{clearTimeout(idle);lv.controls=true;if(lv.ended&&lb.classList.contains('wide'))idle=setTimeout(()=>{if(lv.ended)lv.controls=false},2500)};
lv.addEventListener('ended',()=>{if(lb.classList.contains('wide')){clearTimeout(idle);lv.controls=false}});
lv.addEventListener('play',bar);['pointermove','pointerdown','keydown'].forEach(e=>lb.addEventListener(e,bar));
$$('[data-full]').forEach(b=>b.addEventListener('click',()=>{set=$$(`[data-set="${b.dataset.set}"]`);lb.showModal();show(set.indexOf(b));films.forEach(sync)}));
$('.pv',lb).onclick=()=>show(at-1);$('.nx',lb).onclick=()=>show(at+1);$('.x',lb).onclick=()=>lb.close();
lb.addEventListener('close',()=>{stop();films.forEach(sync)});
lb.addEventListener('click',e=>{if(e.target===lb||e.target===view)lb.close()});
// 聽整頁的按鍵：點過影片或圖之後焦點不一定還在框裡
document.addEventListener('keydown',e=>{if(!lb.open||e.altKey||e.ctrlKey||e.metaKey)return;const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(d&&set.length>1){e.preventDefault();show(at+d)}});
