
(function(){
var svg=document.getElementById('tree');
var vb=svg.getAttribute('viewBox').split(/[ ,]+/).map(Number), home=vb.slice();
function setVB(){svg.setAttribute('viewBox',vb.join(' '));}
function q(sel){return Array.prototype.slice.call(svg.querySelectorAll(sel));}
function words(v){return (v||'').split(' ').filter(Boolean);}
var cur=null;
function clear(){cur=null;svg.classList.remove('dim');q('.hl,.sel').forEach(function(e){e.classList.remove('hl');e.classList.remove('sel');});}
function pick(id){
  if(id===null||id===cur){clear();return;}
  clear();cur=id;
  var S={};S[id]=1;
  var edges=q('.e'), ms=q('.m');
  edges.forEach(function(e){var c=e.getAttribute('data-c'),p=words(e.getAttribute('data-p'));
    if(c===id){p.forEach(function(x){S[x]=1;});e.classList.add('hl');}
    else if(p.indexOf(id)>=0){S[c]=1;e.classList.add('hl');}});
  ms.forEach(function(m){var a=m.getAttribute('data-a'),b=m.getAttribute('data-b');
    if(a===id){S[b]=1;m.classList.add('hl');}else if(b===id){S[a]=1;m.classList.add('hl');}});
  q('.p').forEach(function(e){var i=e.getAttribute('data-id');if(S[i]){e.classList.add('hl');}if(i===id){e.classList.add('sel');}});
  q('.pp').forEach(function(e){if(S[e.getAttribute('data-a')]||S[e.getAttribute('data-b')]){e.classList.add('hl');}});
  svg.classList.add('dim');
}
function toSvg(x,y){var pt=svg.createSVGPoint();pt.x=x;pt.y=y;return pt.matrixTransform(svg.getScreenCTM().inverse());}
function zoomAt(cx,cy,f){
  var nw=Math.min(Math.max(vb[2]*f,home[2]/12),home[2]*1.2);f=nw/vb[2];
  var p=toSvg(cx,cy);
  vb[0]=p.x-(p.x-vb[0])*f;vb[1]=p.y-(p.y-vb[1])*f;vb[2]*=f;vb[3]*=f;setVB();
}
var r0=null,ptrs={},moved=0,down=null,pinch=0,anim=0,goal=null,vel={x:0,y:0,t:0};
function calm(){return !window.requestAnimationFrame||(document.body&&document.body.classList.contains('still'));}
function halt(){if(anim){cancelAnimationFrame(anim);anim=0;}goal=null;window.treeFlying=false;}
function fly(to,arc){
  halt();if(calm()){vb=to.slice();setVB();return;}
  var from=vb.slice(),t0=null,T=arc?900:520;goal=to;window.treeFlying=true;
  function step(now){if(t0===null)t0=now;var k=Math.min(1,(now-t0)/T),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
    var w=from[2]+(to[2]-from[2])*e,h=from[3]+(to[3]-from[3])*e,bulge=1+(arc||0)*Math.sin(Math.PI*e);
    var cx=from[0]+from[2]/2+((to[0]+to[2]/2)-(from[0]+from[2]/2))*e,cy=from[1]+from[3]/2+((to[1]+to[3]/2)-(from[1]+from[3]/2))*e;
    vb=[cx-w*bulge/2,cy-h*bulge/2,w*bulge,h*bulge];
    if(k>=1){vb=to.slice();anim=0;goal=null;window.treeFlying=false;setVB();return;}
    setVB();anim=requestAnimationFrame(step);}
  anim=requestAnimationFrame(step);}
function coast(){
  var r=svg.getBoundingClientRect(),k=Math.max(vb[2]/r.width,vb[3]/r.height),vx=vel.x,vy=vel.y,last=null;
  if(calm()||Math.hypot(vx,vy)<.15)return;window.treeFlying=true;
  function step(now){var dt=last===null?16:Math.min(40,now-last);last=now;vb[0]-=vx*dt*k;vb[1]-=vy*dt*k;
    var f=Math.pow(.993,dt);vx*=f;vy*=f;
    if(Math.hypot(vx,vy)<.03){anim=0;window.treeFlying=false;setVB();return;}setVB();anim=requestAnimationFrame(step);}
  anim=requestAnimationFrame(step);}
svg.addEventListener('wheel',function(e){e.preventDefault();halt();zoomAt(e.clientX,e.clientY,e.deltaY>0?1.15:1/1.15);},{passive:false});
svg.addEventListener('pointerdown',function(e){
  halt();vel={x:0,y:0,t:e.timeStamp};r0=svg.getBoundingClientRect();
  ptrs[e.pointerId]={x:e.clientX,y:e.clientY};
  if(Object.keys(ptrs).length===1){moved=0;down=e.target;}else{moved=99;}
  pinch=0;
});
svg.addEventListener('pointermove',function(e){
  var o=ptrs[e.pointerId];if(!o)return;
  var ids=Object.keys(ptrs);
  if(ids.length===1){
    var dx=e.clientX-o.x,dy=e.clientY-o.y;moved+=Math.abs(dx)+Math.abs(dy);
    if(moved>6){var r=r0||(r0=svg.getBoundingClientRect());var k=Math.max(vb[2]/r.width,vb[3]/r.height);
      vb[0]-=dx*k;vb[1]-=dy*k;setVB();
      var dt=Math.max(8,e.timeStamp-vel.t);vel={x:dx/dt,y:dy/dt,t:e.timeStamp};}
    o.x=e.clientX;o.y=e.clientY;
  }else if(ids.length===2){
    o.x=e.clientX;o.y=e.clientY;
    var a=ptrs[ids[0]],b=ptrs[ids[1]];
    var d=Math.hypot(a.x-b.x,a.y-b.y);
    if(pinch){zoomAt((a.x+b.x)/2,(a.y+b.y)/2,pinch/d);}
    pinch=d;vel={x:0,y:0,t:e.timeStamp};
  }
});
function up(e){
  var was=ptrs[e.pointerId];delete ptrs[e.pointerId];pinch=0;
  if(!was||Object.keys(ptrs).length)return;
  if(moved<=6){
    var n=down;while(n&&n!==svg&&!(n.classList&&n.classList.contains('p'))){n=n.parentNode;}
    pick(n&&n!==svg?n.getAttribute('data-id'):null);
  }else if(moved!==99&&e.timeStamp-vel.t<80){coast();}
}
svg.addEventListener('pointerup',up);
svg.addEventListener('pointercancel',function(e){delete ptrs[e.pointerId];pinch=0;});
function reset(){clear();fly(home.slice());}
svg.addEventListener('dblclick',reset);
function view(cx,cy,w){var h=w*home[3]/home[2];return[cx-w/2,cy-h/2,w,h];}
function focusOn(id,w){var r=svg.querySelector('.p[data-id="'+id+'"] .card')||svg.querySelector('.p[data-id="'+id+'"] rect');if(!r)return;
  var to=view(+r.getAttribute('x')+r.getAttribute('width')/2,+r.getAttribute('y')+r.getAttribute('height')/2,typeof w==='number'?w:home[2]/3);
  var far=Math.hypot(to[0]+to[2]/2-vb[0]-vb[2]/2,to[1]+to[3]/2-vb[1]-vb[3]/2)/to[2];
  fly(to,far>1.2&&vb[2]<home[2]*.7?Math.min(.8,far*.25):0);}
function zoom(f){var base=goal||vb,w=Math.min(Math.max(base[2]*f,home[2]/12),home[2]*1.2),k=w/base[2];
  fly([base[0]+base[2]*(1-k)/2,base[1]+base[3]*(1-k)/2,w,base[3]*k]);}
window.treeApi={pick:function(i){if(cur!==i)pick(i);},cur:function(){return cur;},focus:function(i){focusOn(i);},max:function(i){focusOn(i,home[2]/12);},zoom:zoom,reset:reset,
  box:function(){return vb.slice();},set:function(v){halt();vb=v.slice();setVB();},go:function(cx,cy){fly(view(cx,cy,Math.min(vb[2],home[2]/2)));}};
document.addEventListener('keydown',function(e){if(e.key==='Escape'){clear();}});
})();

(function(){
var svg=document.getElementById('tree'),api=window.treeApi,NS='http://www.w3.org/2000/svg',HV=svg.getAttribute('viewBox');
var FT=window.__FT||{},META=FT.meta||{};
var P={},NM={},RL={},GI={},INI={},PH={},VIC={},ADO={},par={},kid={},step={},sp={},ex={},inc={},KIN={},E=[],M=[],hasFocus=false,FOC='',GO={},DBG={};
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){}return null;}
try{localStorage.removeItem('ftg');}catch(e){}
function W(v){return(v||'').split(' ').filter(Boolean);}
function $(i){return document.getElementById(i);}
function el(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;}
function add(o,k,v){(o[k]=o[k]||{})[v]=1;}
function K(o,x){return Object.keys(o[x]||{});}
function G(g,m,f,n){return g==='m'?m:g==='f'?f:n;}
var IGN=false;
/* пол нигде не определяется сам: только то, что выбрали вручную в досье (по человеку) */
function gen(id){return(IGN?'':GO[id])||'';}
function isStep(c,p){return !!(step[c]&&step[c][p]);}
svg.querySelectorAll('.p').forEach(function(g){
  var id=g.getAttribute('data-id'),av=g.querySelector('.avt');
  var dg=g.getAttribute('data-g');DBG[id]=dg==='m'||dg==='f'?dg:'';if(DBG[id])GO[id]=DBG[id];P[id]=DBG[id];NM[id]=g.getAttribute('data-n')||'';RL[id]=g.getAttribute('data-r')||'';
  GI[id]=g.getAttribute('data-gi')||'';INI[id]=av?av.textContent:'?';var im=g.querySelector('.avi');PH[id]=im?(im.getAttribute('href')||''):'';VIC[id]=g.getAttribute('data-v')==='1';ADO[id]=g.getAttribute('data-a')==='1';
  if(g.getAttribute('data-f')==='1'){hasFocus=true;FOC=id;}});
svg.querySelectorAll('.e').forEach(function(e){var c=e.getAttribute('data-c');E.push({el:e,c:c,ps:W(e.getAttribute('data-p'))});
  W(e.getAttribute('data-p')).forEach(function(p){if(c in P&&p in P){add(par,c,p);add(kid,p,c);}});
  W(e.getAttribute('data-s')).forEach(function(p){add(step,c,p);});});
svg.querySelectorAll('.m').forEach(function(m){var a=m.getAttribute('data-a'),b=m.getAttribute('data-b');
  if(!(a in P&&b in P))return;var x=m.getAttribute('data-k')==='x';M.push({el:m,a:a,b:b});
  if(m.getAttribute('data-i')==='1'){add(inc,a,b);add(inc,b,a);
    if(m.getAttribute('data-ra')){KIN[a+'|'+b]=m.getAttribute('data-ra');KIN[b+'|'+a]=m.getAttribute('data-rb');}}
  if(x){add(ex,a,b);add(ex,b,a);}else{add(sp,a,b);add(sp,b,a);}});
svg.querySelectorAll('.pp').forEach(function(m){var a=m.getAttribute('data-a'),b=m.getAttribute('data-b');if(a in P&&b in P)M.push({el:m,a:a,b:b});});
function walk(F,rel){var out={},seen={},fr=[F],d=0;seen[F]=1;
  while(fr.length){d++;var nx=[];fr.forEach(function(u){K(rel,u).forEach(function(v){if(!seen[v]){seen[v]=1;out[v]=d;nx.push(v);}});});fr=nx;}
  return out;}
var GEN={};
function roles(F){
  var L={},C={};
  function put(id,t,c){if(id!==F&&id in P&&!(id in L)){L[id]=t;C[id]=c||'b';}}
  function pw(x){return G(gen(x),'муж','жена','супруг(а)');}
  var ss=K(sp,F),fg=gen(F);
  ss.forEach(function(s){put(s,G(gen(s),'муж','жена','супруг(а)'),'m');});
  K(ex,F).forEach(function(x){put(x,G(gen(x),'бывший муж','бывшая жена','бывший(ая) супруг(а)'),'m');});
  var anc=walk(F,par),desc=walk(F,kid);
  Object.keys(anc).sort(function(a,b){return anc[a]-anc[b];}).forEach(function(a){
    var d=anc[a],g=gen(a),t;
    if(d===1)t=isStep(F,a)?G(g,'отчим','мачеха','приёмный родитель'):G(g,'отец','мать','родитель');
    else if(d===2)t=G(g,'дедушка','бабушка','дедушка/бабушка');
    else if(d===3)t=G(g,'прадедушка','прабабушка','прадед/прабабушка');
    else t='предок ('+d+'-е колено)';
    put(a,t);});
  Object.keys(desc).sort(function(a,b){return desc[a]-desc[b];}).forEach(function(k){
    var d=desc[k],g=gen(k),t;
    if(d===1)t=isStep(k,F)?G(g,'пасынок','падчерица','приёмный ребёнок'):G(g,'сын','дочь','ребёнок');
    else if(d===2)t=G(g,'внук','внучка','внук/внучка');
    else if(d===3)t=G(g,'правнук','правнучка','правнук/правнучка');
    else t='потомок ('+d+'-е колено)';
    put(k,t);});
  var mine=K(par,F),mm=mine.filter(function(x){return !isStep(F,x);}),sibs=[];
  Object.keys(P).forEach(function(o){
    if(o===F)return;var th=K(par,o);
    if(!th.some(function(x){return mine.indexOf(x)>=0;}))return;
    sibs.push(o);
    var mt=th.filter(function(x){return !isStep(o,x);});
    var full=mm.length>0&&mt.length===mm.length&&mm.every(function(x){return mt.indexOf(x)>=0;});
    put(o,full?G(gen(o),'брат','сестра','брат/сестра'):G(gen(o),'сводный брат','сводная сестра','сводный брат/сестра'));});
  K(kid,F).forEach(function(k){K(par,k).forEach(function(co){if(co!==F)put(co,G(gen(co),'отец ребёнка','мать ребёнка','второй родитель'),'m');});});
  Object.keys(desc).forEach(function(k){var p=K(sp,k)[0];if(p&&desc[k]===1)put(p,G(gen(p),'муж ребёнка','жена ребёнка','супруг(а) ребёнка'),'m');});
  ss.forEach(function(s){
    var spp=K(par,s);
    spp.forEach(function(p){put(p,fg==='m'?G(gen(p),'отец жены','мать жены','родитель жены'):fg==='f'?G(gen(p),'отец мужа','мать мужа','родитель мужа'):G(gen(p),'родитель супруга','родитель супруги','родитель супруга(и)'),'m');});
    Object.keys(P).forEach(function(o){
      if(o===F||ss.indexOf(o)>=0)return;
      if(!K(par,o).some(function(x){return spp.indexOf(x)>=0;}))return;
      var t=fg==='m'?G(gen(o),'брат жены','сестра жены','брат/сестра жены'):fg==='f'?G(gen(o),'брат мужа','сестра мужа','брат/сестра мужа'):G(gen(o),'брат супруга(и)','сестра супруга(и)','брат/сестра супруга(и)');
      put(o,t,'m');
      K(kid,o).forEach(function(n){put(n,G(gen(n),'племянник','племянница','племянник/племянница')+' '+(fg==='m'?'жены':fg==='f'?'мужа':'супруга(и)'),'m');});
      var q=K(sp,o)[0];
      if(q)put(q,(fg==='m'&&gen(o)==='f'&&gen(q)==='m')?'муж сестры жены':pw(q)+' '+(GEN[t]||t),'m');});});
  sibs.forEach(function(s){var p=K(sp,s)[0];
    if(p)put(p,G(gen(p),'муж брата/сестры','жена брата/сестры','супруг(а) брата/сестры'),'m');
    K(kid,s).forEach(function(n){put(n,G(gen(n),'племянник','племянница','племянник/племянница'));
      K(kid,n).forEach(function(gn){put(gn,G(gen(gn),'внучатый племянник','внучатая племянница','внучатый племянник/племянница'));});});});
  mm.forEach(function(pr){K(par,pr).forEach(function(gp){
    K(par,gp).forEach(function(gg){K(kid,gg).forEach(function(u){
      if(u!==gp)put(u,G(gen(u),'двоюродный дедушка','двоюродная бабушка','двоюродный дедушка/бабушка'));});});
    K(kid,gp).forEach(function(u){
      if(u===pr||u===F||mine.indexOf(u)>=0)return;
      put(u,G(gen(u),'дядя','тётя','дядя/тётя'));
      var p=K(sp,u)[0];if(p&&mine.indexOf(p)<0)put(p,G(gen(p),'дядя','тётя','дядя/тётя'),'m');
      K(kid,u).forEach(function(c){put(c,G(gen(c),'двоюродный брат','двоюродная сестра','двоюродный брат/сестра'));
        K(kid,c).forEach(function(cc){put(cc,G(gen(cc),'двоюродный племянник','двоюродная племянница','двоюродный племянник/племянница'));});});});});});
  Object.keys(desc).forEach(function(k){var p=K(sp,k)[0];if(!p)return;
    if(desc[k]===1){K(par,p).forEach(function(x){if(x!==F&&ss.indexOf(x)<0)put(x,G(gen(x),'отец супруга ребёнка','мать супруга ребёнка','родитель супруга ребёнка'),'m');});}
    else if(desc[k]===2){var kg=gen(k);put(p,pw(p)+' '+(kg==='m'?'внука':kg==='f'?'внучки':'внука/внучки'),'m');}});
  return {L:L,C:C};
}
/* ── родня: кто остаётся на схеме, подписи внутри карточек ── */
var tagFor=null,FLT='all',famMode=false,pathMode=false,CARD={};
svg.querySelectorAll('.p').forEach(function(g){CARD[g.getAttribute('data-id')]=g;});
/* {id:'b' кровный | 'n' не кровный}: кровные без ограничения по коленам и только их браки
   (супруг(а) без своей родни). Бывшие супруги берутся только свои. */
function family(F){
  var up={},bl={},out={};
  function spread(start,rel,into){var st=[start];into[start]=1;
    while(st.length){var u=st.pop();K(rel,u).forEach(function(v){
      var c=rel===par?u:v,p=rel===par?v:u;
      if(!into[v]&&!isStep(c,p)){into[v]=1;st.push(v);}});}}
  spread(F,par,up);
  Object.keys(up).forEach(function(a){spread(a,kid,bl);});
  Object.keys(bl).forEach(function(v){
    if(v!==F&&v in P)out[v]='b';
    K(sp,v).forEach(function(s){if(s!==F&&s in P&&!bl[s])out[s]='n';});});
  K(ex,F).forEach(function(v){if(v in P&&!bl[v])out[v]='n';});
  return out;}
function clearTags(){
  svg.querySelectorAll('.gone').forEach(function(e){e.classList.remove('gone');});
  svg.querySelectorAll('.rb,.rm').forEach(function(e){e.classList.remove('rb');e.classList.remove('rm');});
  svg.querySelectorAll('.rs.on').forEach(function(t){t.setAttribute('class','rs');var id=t.parentNode.getAttribute('data-id'),m=t.parentNode.querySelector('.mta');
    if(m&&hasFocus)fitMeta(m,metaFor(id,RL[id],gen(id)),ROOM[id]);});}
function fitText(t,s,room){t.textContent=s;t.style.fontSize='';
  if(!t.getComputedTextLength)return;
  var fs=11;while(fs>8.5&&t.getComputedTextLength()>room){fs-=0.5;t.style.fontSize=fs+'px';}
  var n=s.length;while(n>1&&t.getComputedTextLength()>room){n--;t.textContent=s.slice(0,n)+'…';}}
function badge(id,text,cat){var g=CARD[id],b=g&&g.querySelector('.rs');if(!b)return;
  b.setAttribute('class','rs on '+cat);
  fitText(b.querySelector('text'),text,+b.querySelector('rect').getAttribute('width')-8);
  var m=g.querySelector('.mta');if(m&&hasFocus)fitMeta(m,metaFor(id,'',gen(id)),ROOM[id]);}
function nameRole(L,id,cat){return L[id]||(cat==='b'?'кровный родственник':'родня по браку');}
function posFlt(){var f=$('flt');if(!f.classList.contains('on'))return;var t=$('top').getBoundingClientRect();f.style.top=(t.bottom+6)+'px';}
function filterBar(on){var f=$('flt');f.classList.toggle('on',on);document.body.classList.toggle('flton',on);if(on)posFlt();}
if(window.ResizeObserver)try{new ResizeObserver(posFlt).observe($('top'));}catch(e){}
/* F — выбранный человек (null: вернуть всех); keep — кого не скрывать (цепочка связи) */
function draw(F,keep){
  clearTags();tagFor=F;filterBar(!!F&&!keep);
  var c=F||(hasFocus?FOC:null);if(!c)return;
  var fam=family(c),L=roles(c).L,vis={};vis[c]=1;
  Object.keys(fam).forEach(function(id){
    var cat=fam[id];if(F&&!keep&&FLT!=='all'&&FLT!==cat)return;
    vis[id]=1;badge(id,nameRole(L,id,cat),cat);
    if(F)CARD[id].classList.add(cat==='b'?'rb':'rm');});
  if(!F)return;
  if(keep)keep.forEach(function(id){vis[id]=1;});
  Object.keys(CARD).forEach(function(id){CARD[id].classList.toggle('gone',!vis[id]);});
  E.forEach(function(e){e.el.classList.toggle('gone',!(vis[e.c]&&e.ps.some(function(p){return vis[p];})));});
  M.forEach(function(m){m.el.classList.toggle('gone',!(vis[m.a]&&vis[m.b]));});
  mmSoon();}
document.querySelectorAll('#flt button').forEach(function(btn){btn.onclick=function(){
  FLT=btn.getAttribute('data-f');
  document.querySelectorAll('#flt button').forEach(function(x){x.classList.toggle('active',x===btn);});
  if(tagFor){draw(tagFor);if(famMode){var mn=pan.classList.contains('mini'),st=pan.scrollTop;
    showFamily();pan.classList.toggle('mini',mn);syncFold();pan.scrollTop=st;dock();fitView();}}};});
/* ── досье человека ── */
var pan=$('info'),bn=$('bn'),linkFrom=null,lastId=null,narrow=window.matchMedia?window.matchMedia('(max-width:700px)'):{matches:false};
function dock(){document.documentElement.style.setProperty('--ph',(pan.classList.contains('open')&&narrow.matches?pan.offsetHeight+16:0)+'px');}
/* полностью развёрнутое досье закрывает правую панель и миникарту: на это время они плавно гаснут (стили в body.dos) */
function dosSync(){document.body.classList.toggle('dos',pan.classList.contains('open')&&!pan.classList.contains('mini'));}
if(window.MutationObserver)new MutationObserver(dosSync).observe(pan,{attributes:true,attributeFilter:['class']});
function setOpen(on){pan.classList.toggle('open',on);document.body.classList.toggle('sel',on);dock();}
function applyGender(){svg.querySelectorAll('.p').forEach(function(g){g.setAttribute('data-g',gen(g.getAttribute('data-id')));});}
var META0={},RL0={},ROOM={};
svg.querySelectorAll('.p').forEach(function(g){var id=g.getAttribute('data-id'),t=g.querySelector('.mta'),c=g.querySelector('.card');
  META0[id]=t?t.textContent:'';RL0[id]=RL[id]||'';ROOM[id]=c?(+c.getAttribute('width'))-82:0;});
function cap(s){return s?s.charAt(0).toUpperCase()+s.slice(1):s;}
function metaFor(id,lab,g){var a=[];
  if(id===FOC)a.push('Центр древа');else if(lab)a.push(cap(lab));
  a.push(GI[id]+' поколение');
  if(ADO[id])a.push(g==='m'?'усыновлён':g==='f'?'усыновлена':'приёмный');
  return a.join(' · ');}
function fitMeta(t,s,room){t.textContent=s;t.style.fontSize='';
  if(!room||!t.getComputedTextLength)return;
  var fs=11;while(fs>9&&t.getComputedTextLength()>room){fs-=0.5;t.style.fontSize=fs+'px';}
  var n=s.length;while(n>1&&t.getComputedTextLength()>room){n--;t.textContent=s.slice(0,n).replace(/\s+$/,'')+'…';}}
function refresh(){
  applyGender();
  var R=null,B=null;
  if(hasFocus&&Object.keys(GO).length){R=roles(FOC).L;IGN=true;try{B=roles(FOC).L;}finally{IGN=false;}}
  svg.querySelectorAll('.p').forEach(function(g){var id=g.getAttribute('data-id'),t=g.querySelector('.mta');
    var lab=RL0[id];if(R&&id!==FOC&&(R[id]||'')!==(B[id]||''))lab=R[id]||'';
    if(id!==FOC)RL[id]=lab;
    if(!t)return;
    if(lab===RL0[id]&&gen(id)===P[id]){t.textContent=META0[id];t.style.fontSize='';}else fitMeta(t,metaFor(id,lab,gen(id)),ROOM[id]);});}
function setGender(id,v){
  if(v&&v!=='n')GO[id]=v;else delete GO[id];
  clearTags();refresh();
  var st=pan.scrollTop;show(id);pan.scrollTop=st;
  draw(id);}
function resetGenders(id){GO={};clearTags();refresh();var st=pan.scrollTop;show(id);pan.scrollTop=st;draw(id);}
function chips(box,ids){ids.forEach(function(i){var c=el('span','chip'+(VIC[i]?' bad':''),NM[i]);c.onclick=function(){go(i);};box.appendChild(c);});}
function row(t,ids){if(!ids.length)return;var r=el('div','row');r.appendChild(el('b',null,t));chips(r,ids);pan.appendChild(r);}
function go(id){api.pick(id);api.focus(id);}
function sibsOf(id){var r=[];K(par,id).forEach(function(p){r=r.concat(K(kid,p));});return r.filter(function(v,i,a){return a.indexOf(v)===i&&v!==id;});}
function cancelLink(){var was=linkFrom;linkFrom=null;bn.style.display='none';if(was&&lastId===was){show(was);draw(was);}}
function syncFold(){var b=pan.querySelector('.fold');if(!b)return;var m=pan.classList.contains('mini'),t=m?'Развернуть профиль':'Свернуть профиль';
  b.textContent=m?'▴':'▾';b.title=t;b.setAttribute('aria-label',t);}
function head(title,sub,vic,av,ph){pan.innerHTML='';pan.classList.remove('mini');setOpen(true);
  var x=el('button','close','×');x.title='Закрыть';x.setAttribute('aria-label','Закрыть');x.onclick=function(){cancelLink();api.pick(null);};pan.appendChild(x);
  var fb=el('button','fold','▾');fb.onclick=function(e){e.stopPropagation();pan.classList.toggle('mini');syncFold();dock();};pan.appendChild(fb);syncFold();
  var h=el('div','infoHead');h.title='Нажмите, чтобы свернуть или развернуть';h.onclick=function(){pan.classList.toggle('mini');syncFold();dock();};
  var ba=el('div','bigAvatar'+(vic?' bad':'')+(ph?' photo':''),ph?'':(av||'?'));if(ph)ba.style.backgroundImage='url("'+ph+'")';h.appendChild(ba);
  var t=el('div');t.appendChild(el('h2',vic?'bad':null,title));if(sub)t.appendChild(el('div','sub',sub));h.appendChild(t);pan.appendChild(h);}
function show(id){
  if(!id){setOpen(false);return;}
  var lead=id===FOC?'Центр древа':RL[id];
  head(NM[id],(lead?lead+' · ':'')+GI[id]+' поколение',VIC[id],INI[id],PH[id]);
  var bd=el('div','badges');
  if(VIC[id])bd.appendChild(el('span','badge bad','ЖЕРТВА ИНЦЕСТА'));
  bd.appendChild(el('span','badge',(lead||'участник древа').toUpperCase()));
  if(ADO[id])bd.appendChild(el('span','badge blue',G(gen(id),'УСЫНОВЛЁН','УСЫНОВЛЕНА','ПРИЁМНЫЙ')));
  pan.appendChild(bd);meBlock(id);
  var rel={};[K(par,id),K(kid,id),K(sp,id),K(ex,id),sibsOf(id)].forEach(function(a){a.forEach(function(x){rel[x]=1;});});
  var st=el('div','stats');
  [[Object.keys(rel).length,'семейные связи'],[GI[id],'поколение'],[Object.keys(walk(id,par)).length,'предков'],[Object.keys(walk(id,kid)).length,'потомков']].forEach(function(s){
    var d=el('div','stat');d.appendChild(el('b',null,String(s[0])));d.appendChild(el('small',null,s[1]));st.appendChild(d);});
  pan.appendChild(st);
  row('Родители',K(par,id));row('Супруг(а)',K(sp,id));row('Бывшие супруги',K(ex,id));row('Дети',K(kid,id));row('Братья и сёстры',sibsOf(id));
  row('Кровосмесительный брак с',K(inc,id));
  K(inc,id).forEach(function(o){if(!KIN[id+'|'+o])return;var bx=el('div','kin');
    bx.appendChild(el('b',null,'Кем супруги приходятся друг другу'));
    bx.appendChild(el('div',null,NM[id]+' — '+KIN[id+'|'+o]+' участника «'+NM[o]+'»'));
    bx.appendChild(el('div',null,NM[o]+' — '+KIN[o+'|'+id]+' участника «'+NM[id]+'»'));pan.appendChild(bx);});
  var gr=el('div','row');gr.appendChild(el('b',null,'Пол для подписей'));
  [['m','мужской'],['f','женский'],['n','нейтральный']].forEach(function(o){
    var c=el('span','chip'+((gen(id)||'n')===o[0]?' on':''),o[1]);
    c.onclick=function(){setGender(id,o[0]);};gr.appendChild(c);});
  if(Object.keys(GO).length){var rs=el('span','chip','сбросить всё');rs.title='Вернуть всем нейтральные подписи';rs.onclick=function(){resetGenders(id);};gr.appendChild(rs);}
  pan.appendChild(gr);
  var lg=el('div','row');lg.appendChild(el('b',null,'Рамки на схеме'));lg.appendChild(el('span','k1','кровные'));lg.appendChild(el('span','k2','не кровные'));pan.appendChild(lg);
  var b=el('button','go','Показать связь с другим человеком');
  b.onclick=function(){linkFrom=id;famMode=false;setOpen(false);draw(null);bn.textContent='Нажмите на второго человека на схеме · отмена: нажать сюда';bn.style.display='block';};
  pan.appendChild(b);
  var fb2=el('button','go',id===ME?'Моя семья':'Показать семью этого человека');fb2.onclick=function(){openOther(id);};pan.appendChild(fb2);dock();
}
function path(a,b,useEx){
  var prev={};prev[a]=null;var q=[a];
  function nbr(u){var r=[];K(par,u).forEach(function(v){r.push([v,'p']);});K(kid,u).forEach(function(v){r.push([v,'c']);});K(sp,u).forEach(function(v){r.push([v,'s']);});
    if(useEx)K(ex,u).forEach(function(v){r.push([v,'x']);});return r;}
  while(q.length){var u=q.shift();if(u===b)break;nbr(u).forEach(function(x){if(!(x[0] in prev)){prev[x[0]]=[u,x[1]];q.push(x[0]);}});}
  if(!(b in prev))return null;var s=[],v=b;while(prev[v]){s.unshift([prev[v][0],v,prev[v][1]]);v=prev[v][0];}return s;
}
/* кем v приходится u на переходе типа t */
function stepRole(u,v,t){var g=gen(v);
  if(t==='p')return isStep(u,v)?G(g,'отчим','мачеха','приёмный родитель'):G(g,'отец','мать','родитель');
  if(t==='c')return isStep(v,u)?G(g,'пасынок','падчерица','приёмный ребёнок'):G(g,'сын','дочь','ребёнок');
  if(t==='s')return G(g,'муж','жена','супруг(а)');
  return G(g,'бывший муж','бывшая жена','бывший(ая) супруг(а)');}
var WAY={p:'▲ на поколение вверх: к родителю',c:'▼ на поколение вниз: к ребёнку',s:'♥ в сторону: через брак',x:'⊘ в сторону: через бывший брак'};
function upDepth(F){var d={},fr=[F],n=0;d[F]=0;
  while(fr.length){n++;var nx=[];fr.forEach(function(u){K(par,u).forEach(function(p){if(!(p in d)&&!isStep(u,p)){d[p]=n;nx.push(p);}});});fr=nx;}
  return d;}
function kinCompare(a,b){
  var da=upDepth(a),db=upDepth(b),best=1e9,L=[];
  Object.keys(da).forEach(function(x){if(x in db){var t=da[x]+db[x];if(t<best){best=t;L=[x];}else if(t===best)L.push(x);}});
  if(!L.length)return 'Общих предков нет: родство только через браки.';
  var x=L[0],d1=da[x],d2=db[x],m=Math.min(d1,d2),df=Math.abs(d1-d2),gb=gen(b);
  var up=function(n){return pl(n,['поколение','поколения','поколений']);};
  if(d1===0)return '«'+NM[b]+'» — потомок «'+NM[a]+'», '+up(d2)+' вниз.';
  if(d2===0)return '«'+NM[b]+'» — предок «'+NM[a]+'», '+up(d1)+' вверх.';
  var base=['','','двоюродн','троюродн','четвероюродн','пятиюродн','шестиюродн'][m+0]||(m-1)+'-юродн',rel;
  if(df===0)rel=m===1?(L.length<2?G(gb,'брат','сестра','брат/сестра')+' по одному родителю':G(gb,'брат','сестра','брат/сестра')):base+G(gb,'ый брат','ая сестра','ые родственники');
  else if(m===1&&df===1)rel=d1<d2?G(gb,'племянник','племянница','племянник/племянница'):G(gb,'дядя','тётя','дядя/тётя');
  else if(m===1&&df===2)rel=d1<d2?G(gb,'внучатый племянник','внучатая племянница','внучатый племянник/внучатая племянница'):G(gb,'двоюродный дед','двоюродная бабушка','двоюродный дед/бабушка');
  else rel=(m>1?base+G(gb,'ый','ая','ое')+' родство':'дальнее родство')+', разница '+up(df);
  var names=L.slice(0,3).map(function(i){return '«'+NM[i]+'»';}).join(', ')+(L.length>3?' и ещё '+(L.length-3):'');
  var out='По предкам: «'+NM[b]+'» — '+rel+' участника «'+NM[a]+'». Общий предок: '+names+' ('+up(d1)+' вверх от «'+NM[a]+'», '+up(d2)+' от «'+NM[b]+'»).';
  if(df)out+=' «'+NM[a]+'» на '+up(df)+(d1<d2?' выше':' ниже')+'.';
  return out;}
function showPath(a,b){
  var s=path(a,b,false),viaEx=false;if(!s){s=path(a,b,true);viaEx=!!s;}
  head(NM[a]+' → '+NM[b],'Связь между людьми',false,'→');
  if(!s){draw(null);pan.appendChild(el('div','row','Связи в этом древе нет'));dock();return;}
  var who=KIN[b+'|'+a]?G(gen(b),'муж','жена','супруг(а)')+' и одновременно '+KIN[b+'|'+a]:roles(a).L[b];
  if(who)pan.appendChild(el('div','sum','Итог: '+NM[b]+' — '+who+' участника «'+NM[a]+'»'));
  pan.appendChild(el('div','sum',kinCompare(a,b)));
  pan.appendChild(el('div','pr','Всего шагов: '+s.length+(viaEx?' (через бывший брак)':'')+'. Начинаем с «'+NM[a]+'»:'));
  pan.appendChild(el('div','chain',s.map(function(st){return stepRole(st[0],st[1],st[2]);}).join(' → ')));
  svg.querySelectorAll('.hl').forEach(function(e){e.classList.remove('hl');});
  s.forEach(function(st,i){
    var u=st[0],v=st[1],t=st[2];
    svg.querySelector('.p[data-id="'+u+'"]').classList.add('hl');svg.querySelector('.p[data-id="'+v+'"]').classList.add('hl');
    if(t==='s'||t==='x')M.forEach(function(m){if((m.a===u&&m.b===v)||(m.a===v&&m.b===u))m.el.classList.add('hl');});
    else E.forEach(function(e){if((e.c===v&&e.ps.indexOf(u)>=0)||(e.c===u&&e.ps.indexOf(v)>=0))e.el.classList.add('hl');});
    var r=el('div','row step');r.appendChild(el('div','mu','Шаг '+(i+1)+' из '+s.length+' · '+WAY[t]));
    var line=el('div');var c=el('span','chip'+(VIC[v]?' bad':''),NM[v]);c.onclick=function(){api.focus(v);};line.appendChild(c);
    line.appendChild(document.createTextNode(' — '+stepRole(u,v,t)+' участника «'+NM[u]+'»'));r.appendChild(line);
    if(KIN[v+'|'+u])r.appendChild(el('div','bad','Кровосмесительный брак: '+NM[v]+' ещё и '+KIN[v+'|'+u]+' участника «'+NM[u]+'»'));
    pan.appendChild(r);});
  var keep=[a,b];s.forEach(function(st){keep.push(st[1]);});
  pathMode=true;draw(a,keep);dock();
}
function onSel(){
  var s=svg.querySelector('.p.sel'),id=s?s.getAttribute('data-id'):null;
  if(id===lastId)return;lastId=id;
  if(linkFrom&&id&&id!==linkFrom){var a=linkFrom;cancelLink();showPath(a,id);return;}
  if(id!==(FAMID||ME))famMode=false;pathMode=false;
  click();cancelLink();show(id);draw(id);
}
new MutationObserver(onSel).observe(svg,{attributes:true,attributeFilter:['class'],subtree:true});
bn.onclick=cancelLink;
document.addEventListener('keydown',function(e){if(e.key==='Escape'){cancelLink();}});
if(window.addEventListener)window.addEventListener('resize',function(){dock();measure();filterBar($('flt').classList.contains('on'));});
/* ── поиск ── */
var qi=$('q'),res=$('res');
function runSearch(pick){res.innerHTML='';var v=qi.value.trim().toLowerCase();if(!v)return;
  var f=Object.keys(P).filter(function(i){return NM[i].toLowerCase().indexOf(v)>=0;}).slice(0,6);
  if(!f.length){res.appendChild(el('div','it mu','Никого не нашли'));return;}
  if(pick){res.innerHTML='';qi.value='';qi.blur();go(f[0]);return;}
  var MY=meRoles();
  f.forEach(function(i){var d=el('div','it'+(VIC[i]?' bad':''),NM[i]);var lb=MY[i]||RL[i];if(lb){d.appendChild(el('small',null,(MY[i]?'вам: ':'')+lb));}
    d.onclick=function(){res.innerHTML='';qi.value='';go(i);};res.appendChild(d);});}
qi.oninput=function(){runSearch(false);};
qi.onkeydown=function(e){if(e.key==='Enter')runSearch(true);};
document.addEventListener('click',function(e){if(!e.target.closest('#sb'))res.innerHTML='';});
if(window.MutationObserver)new MutationObserver(function(){document.body.classList.toggle('srch',!!res.firstChild);}).observe(res,{childList:true});
/* ── шапка, подвал, легенда ── */
function pl(n,f){var a=n%100,b=n%10;return n+' '+(a>10&&a<20?f[2]:b===1?f[0]:b>1&&b<5?f[1]:f[2]);}
$('brandSub').textContent=META.title||'Семейное древо';
$('foot').textContent='родословная · '+pl(META.gens,['поколение','поколения','поколений'])+' · '+pl(META.people,['человек','человека','человек'])+(META.hidden?' · не показано: '+META.hidden:'');
(function(){var lg=$('legend'),L=META.legend||[];
  [['solid','','Родство'],['heart','pink','Брак'],['dashed','dashed','Усыновление'],['broken','dot','Прежняя связь'],['warn','red','Кровосмесительный брак']].forEach(function(o){
    if(L.indexOf(o[0])<0)return;var k=el('span','key');k.appendChild(el('i','sample '+o[1]));k.appendChild(document.createTextNode(o[2]));lg.appendChild(k);});})();
function measure(){var r=document.documentElement.style;r.setProperty('--lgh',$('legend').offsetHeight+'px');r.setProperty('--tlh',($('tlBar').offsetHeight||60)+'px');}
if(window.ResizeObserver)try{var mro=new ResizeObserver(measure);mro.observe($('legend'));mro.observe($('tlBar'));}catch(e){}
measure();
/* ── режимы, масштаб, поколения ── */
var hlp=$('help');
function sheet(s,on){s.classList.toggle('open',on);}
$('zin').onclick=function(){api.zoom(1/1.4);};$('zout').onclick=function(){api.zoom(1.4);};$('home').onclick=function(){cancelLink();api.reset();};
var home=HV.split(' ').map(Number);
function generation(dir){var rows={};svg.querySelectorAll('.p:not(.gone)>.card').forEach(function(c){var y=Math.round(+c.getAttribute('y'));(rows[y]=rows[y]||[]).push(+c.getAttribute('x')+c.getAttribute('width')/2);});
  var v=api.box(),mid=v[1]+v[3]/2,mx=v[0]+v[2]/2,ys=Object.keys(rows).map(Number).sort(function(a,b){return a-b;});
  if(v[2]>home[2]*.55){mid=dir>0?-1e9:1e9;}
  var next=(dir>0?ys.filter(function(y){return y+40>mid+25;}):ys.filter(function(y){return y+40<mid-25;}).reverse())[0];
  if(next===undefined)return;
  api.go(rows[next].sort(function(a,b){return Math.abs(a-mx)-Math.abs(b-mx);})[0],next+40);}
$('gUp').onclick=function(){generation(-1);};$('gDown').onclick=function(){generation(1);};
$('bHelp').onclick=function(){sheet(hlp,true);};
document.querySelectorAll('.sheet').forEach(function(s){s.onclick=function(e){if(s.id==='gate')return;if(e.target===s||e.target.classList.contains('cl')){sheet(s,false);if(s.id==='help'){gateCheck();if(window.__ftTour)window.__ftTour.offer();}}};});
/* ── PNG: картинка поверх страницы, её можно сохранить долгим нажатием ── */
$('png').onclick=function(){
  var c=svg.cloneNode(true);c.setAttribute('viewBox',HV);
  c.classList.remove('dim');c.classList.remove('live');c.classList.remove('busy');
  var v=HV.split(' '),bgr=c.querySelector('.bgr');
  [bgr].forEach(function(e){e.setAttribute('x',v[0]);e.setAttribute('y',v[1]);e.setAttribute('width',v[2]);e.setAttribute('height',v[3]);});
  c.querySelectorAll('.rs,.gone,.fl,.shn').forEach(function(t){t.parentNode.removeChild(t);});
  c.querySelectorAll('.tlh').forEach(function(t){t.parentNode.removeChild(t);});
  c.querySelectorAll('.gr,.live').forEach(function(e){e.classList.remove('gr');e.classList.remove('live');e.style.strokeDasharray='';e.style.strokeDashoffset='';e.style.animation='none';});
  c.querySelectorAll('.hl,.sel,.rx,.rb,.rm').forEach(function(e){['hl','sel','rx','rb','rm'].forEach(function(n){e.classList.remove(n);});});
  var sc=Math.min(2,8000/Math.max(+v[2],+v[3])),w=Math.round(v[2]*sc),h=Math.round(v[3]*sc);
  c.setAttribute('width',w);c.setAttribute('height',h);
  var img=new Image();
  img.onload=function(){var cv=document.createElement('canvas');cv.width=w;cv.height=h;cv.getContext('2d').drawImage(img,0,0);
    var url;try{url=cv.toDataURL('image/png');}catch(e){alert('Не удалось сохранить картинку');return;}
    var ov=el('div','ov'),im=el('img');im.src=url;
    var bar=el('div','ovb'),a=el('a',null,'Скачать');a.href=url;a.download='family_tree.png';
    var cl=el('span',null,'Закрыть ✕');cl.onclick=function(){document.body.removeChild(ov);};
    bar.appendChild(el('span',null,'Зажмите картинку, чтобы сохранить'));bar.appendChild(a);bar.appendChild(cl);
    ov.appendChild(bar);ov.appendChild(im);document.body.appendChild(ov);};
  img.onerror=function(){alert('Не удалось собрать картинку');};
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(c));
};
/* ── живые эффекты: рост ветвей, «сок», пауза при жестах, кнопка ✦ ── */
var fxOn=ls('ftfx')!=='off',fxBuilt=false;
function lines(){return Array.prototype.slice.call(svg.querySelectorAll('.e polyline,.m polyline'));}
function plen(p){try{return p.getTotalLength();}catch(e){return 0;}}
function buildFx(){
  if(fxBuilt)return;fxBuilt=true;
  var vb=HV.split(' ').map(Number),H=vb[3]||1,n=0,
    io=window.IntersectionObserver&&new IntersectionObserver(function(l){l.forEach(function(e){e.target.classList.toggle('xoff',!e.isIntersecting);});},{rootMargin:'60px'});
  lines().forEach(function(pl){
    var L=plen(pl);if(!(L>12))return;n++;
    var g=pl.parentNode,dashed=pl.getAttribute('stroke-dasharray')&&g.classList.contains('far')||g.classList.contains('ad')||g.getAttribute('data-k')==='x';
    var yy=pl.points&&pl.points.numberOfItems?pl.points.getItem(0).y:0,delay=Math.max(0,Math.min(1,(yy-vb[1])/H))*0.9;
    if(g.getAttribute('data-k')==='x')return;
    if(!dashed){
      pl.style.strokeDasharray=L+' '+L;pl.style.strokeDashoffset=L;pl.style.animationDelay=delay+'s';pl.classList.add('gr');
      pl.addEventListener('animationend',function(){pl.classList.remove('gr');pl.style.strokeDasharray='';pl.style.strokeDashoffset='';pl.style.animationDelay='';},{once:true});
    }
    var f=document.createElementNS(NS,'path'),pulse=Math.max(14,Math.min(34,L*0.12));
    f.setAttribute('d','M'+(pl.getAttribute('points')||'').trim().replace(/\s+/g,'L'));
    f.setAttribute('class','fl');
    f.style.setProperty('--a',pulse+'px');f.style.setProperty('--b',(-L)+'px');
    f.style.strokeDasharray=pulse+' '+(L+pulse);
    f.style.animationDuration=Math.max(3.6,Math.min(12,L/70/0.6))+'s';
    f.style.animationDelay=(1.6+delay+(n*0.53)%4)+'s';
    g.appendChild(f);if(io)io.observe(f);
  });
  svg.querySelectorAll('.p').forEach(function(g,i){
    var c=g.querySelector('.card'),y=c?+c.getAttribute('y'):0;
    g.style.animationDelay=(Math.max(0,Math.min(1,(y-vb[1])/H))*0.7+(i%4)*0.05)+'s';
    /* появление карточки играет один раз: иначе при каждом показе из .gone (фильтр, время) оно запускалось бы заново */
    g.addEventListener('animationend',function(e){if(e.target===g){g.style.animation='none';g.style.animationDelay='';}});});
}
function fxApply(){
  document.body.classList.toggle('still',!fxOn||!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches));
  var b=$('fx');b.classList.toggle('off',!fxOn);b.title=fxOn?'Эффекты: выключить':'Эффекты: включить';
  try{if(fxOn)svg.unpauseAnimations();else svg.pauseAnimations();}catch(e){}}
function fxStart(){if(fxOn){buildFx();svg.classList.add('live');}fxApply();}
$('fx').onclick=function(){fxOn=!fxOn;ls('ftfx',fxOn?'on':'off');if(fxOn&&!fxBuilt)buildFx();fxApply();};
/* ── TREE_SITE_V1: «Это я», миникарта, лента событий, ползунок времени ── */
var MEKEY='ftme:'+(location.pathname||'').replace(/[^\/]*$/,''),ME=ls(MEKEY)||'',nt=0,FAMID='',afterPick=null;
function notice(t){bn.textContent=t;bn.style.display='block';clearTimeout(nt);nt=setTimeout(function(){if(!linkFrom)bn.style.display='none';},3500);}
function paintMe(){svg.querySelectorAll('.p').forEach(function(g){g.classList.toggle('me',!!ME&&g.getAttribute('data-id')===ME);});}
function setMe(id){ME=id||'';try{if(ME)localStorage.setItem(MEKEY,ME);else localStorage.removeItem(MEKEY);}catch(e){}paintMe();syncMeBtn();}
function meRoles(){return ME&&ME in P?roles(ME).L:{};}
function meBlock(id){
  var r=el('div','row');
  if(ME===id){r.appendChild(el('span','badge green','ЭТО ВЫ'));
    var u=el('span','chip','это не я');u.onclick=function(){setMe('');var st=pan.scrollTop;show(id);pan.scrollTop=st;};r.appendChild(u);}
  else{
    var L=meRoles()[id];
    if(L){r.appendChild(el('b',null,'Кем приходится вам'));r.appendChild(el('span','chip on',L));}
    var c=el('span','chip',ME&&ME in P?'это я (сменить)':'это я');
    c.onclick=function(){setMe(id);var st=pan.scrollTop;show(id);pan.scrollTop=st;if(ME in P&&!DBG[ME]&&ls(gk())!=='m'&&ls(gk())!=='f'&&ls(gk()+'q')!=='1')gateGender();};r.appendChild(c);}
  pan.appendChild(r);
  if(ME===id&&id in P)ownGenderRow(id);
}
function ownGenderRow(id){   /* свой пол: спрашивается один раз при входе, дальше только здесь */
  var r=el('div','row');r.appendChild(el('b',null,'Мой пол'));
  if(DBG[id]){r.appendChild(el('span','chip on',gen(id)==='m'?'мужской':gen(id)==='f'?'женский':'нейтральный'));r.appendChild(el('span','sub','записан в общей базе'));}
  else{var cur=ls(gk());[['m','мужской'],['f','женский']].forEach(function(o){var c=el('span','chip'+(cur===o[0]?' on':''),o[1]);
    c.onclick=function(){ownGender(o[0]);var st=pan.scrollTop;show(id);pan.scrollTop=st;};r.appendChild(c);});}
  pan.appendChild(r);}
/* ── «Моя семья»: только моя родня (в любом колене) и профиль семьи ── */
function fitView(){
  var b=null;svg.querySelectorAll('.p:not(.gone):not(.tlh)>.card').forEach(function(c){
    var x=+c.getAttribute('x'),y=+c.getAttribute('y'),X=x+(+c.getAttribute('width')),Y=y+(+c.getAttribute('height'));
    b=b?[Math.min(b[0],x),Math.min(b[1],y),Math.max(b[2],X),Math.max(b[3],Y)]:[x,y,X,Y];});
  if(!b)return;
  var r=svg.getBoundingClientRect(),top=$('flt').getBoundingClientRect().bottom+8,right=r.width-8,bottom=r.height-8;
  if(pan.classList.contains('open')){if(narrow.matches)bottom=r.height-pan.offsetHeight-16;else right=r.width-pan.offsetWidth-32;}
  var aw=Math.max(80,right-8),ah=Math.max(80,bottom-top),k=Math.max((b[2]-b[0])/aw,(b[3]-b[1])/ah,0.8);
  api.set([(b[0]+b[2])/2-(8+aw/2)*k,(b[1]+b[3])/2-(top+ah/2)*k,r.width*k,r.height*k]);}
function showFamily(){
  var F=FAMID||ME,mine=F===ME,fam=family(F),L=roles(F).L,ids=Object.keys(fam);
  head(mine?'Моя семья':'Семья: '+NM[F],mine?NM[F]:'Кто кем приходится: '+NM[F],VIC[F],INI[F],PH[F]);
  var n={b:0,n:0};ids.forEach(function(i){n[fam[i]]++;});
  var st=el('div','stats fam');
  [[ids.length,'родственников'],[Object.keys(walk(F,kid)).length,'потомков'],[n.b,'кровных'],[n.n,'не кровных']].forEach(function(s){
    var d=el('div','stat');d.appendChild(el('b',null,String(s[0])));d.appendChild(el('small',null,s[1]));st.appendChild(d);});
  pan.appendChild(st);
  [['b','Кровные'],['n','Не кровные']].forEach(function(o){
    if(FLT!=='all'&&FLT!==o[0])return;
    var list=ids.filter(function(i){return fam[i]===o[0];});if(!list.length)return;
    var r=el('div','row fam');r.appendChild(el('b',null,o[1]));
    list.forEach(function(i){var c=el('span','chip k'+o[0],NM[i]+' · '+nameRole(L,i,o[0]));c.onclick=function(){go(i);};r.appendChild(c);});
    pan.appendChild(r);});
  if(!ids.length)pan.appendChild(el('div','row fam','Родственников пока нет'));
  var b=el('button','go',mine?'Это не я — выбрать другого':(ME&&ME in P?'Вернуться к моей семье':'Закрыть'));
  b.onclick=mine?openPick:(ME&&ME in P?function(){openFamily(ME);}:function(){api.pick(null);});pan.appendChild(b);dock();}
function openFamily(id){   /* без аргумента — моя семья; с id — семья выбранного человека */
  var F=typeof id==='string'?id:ME;if(!F||!(F in P))return;FAMID=F;
  if(tlOn)tlToggle(false);cancelLink();famMode=true;pathMode=false;
  FLT='all';document.querySelectorAll('#flt button').forEach(function(x){x.classList.toggle('active',x.getAttribute('data-f')==='all');});
  lastId=F;
  api.pick(F);
  draw(F);showFamily();fitView();}
/* «Найти себя»: убрать фильтры и приблизить схему до предела на своей карточке */
function findMe(){
  if(!ME){openPick();afterPick=findMe;return;}
  if(!(ME in P)){if(!goDyn(ME))notice('Вас нет на этой схеме');return;}
  if(tlOn)tlToggle(false);cancelLink();famMode=false;pathMode=false;FAMID='';
  FLT='all';document.querySelectorAll('#flt button').forEach(function(x){x.classList.toggle('active',x.getAttribute('data-f')==='all');});
  api.pick(null);api.max(ME);}
$('findBtn').onclick=findMe;
function fillPick(){var box=$('pickList'),v=$('pickQ').value.trim().toLowerCase();box.innerHTML='';
  Object.keys(P).filter(function(i){return NM[i].toLowerCase().indexOf(v)>=0;}).sort(function(a,b){return NM[a].localeCompare(NM[b]);}).slice(0,50).forEach(function(i){
    var d=el('div','ev',NM[i]);d.onclick=function(){setMe(i);sheet($('pick'),false);
      if(afterPick){var f=afterPick;afterPick=null;f();gateCheck();return;}
      if(!goDyn(i)){openFamily();gateCheck();}};box.appendChild(d);});}
function openPick(){afterPick=null;$('pickQ').value='';fillPick();sheet($('pick'),true);}
$('pickQ').oninput=fillPick;

/* ── вход: обязательно выбрать себя (хранится только в этом браузере) и свой пол (уходит в общую базу командой /пол) ── */
function gk(){return 'ftmeg:'+(location.pathname||'').replace(/[^\/]*$/,'')+ME;}
(function(){var g=ME&&ls(gk());if(ME&&ME in P&&!DBG[ME]&&(g==='m'||g==='f')){GO[ME]=g;refresh();}})();
function gateBox(title,build){var b=$('gate').querySelector('.box');b.innerHTML='';b.appendChild(el('h2',null,title));build(b);sheet($('gate'),true);}
function gateCheck(){
  try{if(sessionStorage.getItem('ftskip')==='1')return;}catch(e){}
  if(!ME){gatePick();return;}
  if(!(ME in P))return;
  var g=ls(gk());
  if(!DBG[ME]&&g!=='m'&&g!=='f'&&ls(gk()+'q')!=='1')gateGender();}   /* спрашиваем один раз; дальше — в своём профиле */
function gatePick(){
  gateBox('Кто вы на схеме?',function(b){
    b.appendChild(el('p',null,'Выберите себя: от вас будет считаться родство. Выбор запоминается только в этом браузере.'));
    var q=el('input');q.id='gateQ';q.placeholder='Введите своё имя…';q.setAttribute('autocomplete','off');b.appendChild(q);
    var box=el('div');b.appendChild(box);
    function fill(){var v=q.value.trim().toLowerCase();box.innerHTML='';
      Object.keys(P).filter(function(i){return NM[i].toLowerCase().indexOf(v)>=0;}).sort(function(a,c){return NM[a].localeCompare(NM[c]);}).slice(0,50).forEach(function(i){
        var d=el('div','ev',NM[i]);d.onclick=function(){setMe(i);sheet($('gate'),false);gateCheck();};box.appendChild(d);});}
    q.oninput=fill;fill();
    var sk=el('button','cl','Меня нет в списке, просто смотрю');
    sk.onclick=function(){try{sessionStorage.setItem('ftskip','1');}catch(e){}sheet($('gate'),false);};b.appendChild(sk);});}
function gateGender(){ls(gk()+'q','1');
  gateBox('Ваш пол',function(b){
    b.appendChild(el('p',null,'Нужно, чтобы подписи родства (муж или жена, брат или сестра и так далее) были правильными. Спрашиваю один раз. Не хотите сейчас — нажмите «Позже»: пол можно указать в своём профиле (нажмите на свою карточку).'));
    [['m','Мужской'],['f','Женский']].forEach(function(o){var x=el('button','cl',o[1]);x.onclick=function(){ownGender(o[0]);};b.appendChild(x);});
    var lt=el('button','cl','Позже');lt.onclick=function(){sheet($('gate'),false);};b.appendChild(lt);});}
function copyText(t,done){var ok=false;
  try{if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t);ok=true;}}catch(e){}
  if(!ok){try{var ta=el('textarea');ta.value=t;ta.style.cssText='position:fixed;opacity:0';document.body.appendChild(ta);ta.select();ok=document.execCommand('copy');document.body.removeChild(ta);}catch(e){}}
  done(ok);}
function ownGender(v){
  ls(gk(),v);GO[ME]=v;clearTags();refresh();
  var cmd='/пол '+(v==='m'?'м':'ж');
  gateBox('Запишите пол в общую базу',function(b){
    b.appendChild(el('p',null,'Пол уже учтён на вашей странице. Чтобы он запомнился для всех участников, отправьте в чат с ботом команду:'));
    var c=el('p');c.appendChild(el('b',null,cmd));b.appendChild(c);
    var a=el('a','cl','Открыть Telegram и отправить');a.href='tg://msg?text='+encodeURIComponent(cmd);a.target='_self';a.rel='noopener';a.style.cssText='text-decoration:none;text-align:center';b.appendChild(a);
    var cp=el('button','cl','Скопировать команду');cp.onclick=function(){copyText(cmd,function(ok){cp.textContent=ok?'Скопировано ✓':'Не вышло скопировать, введите вручную';});};b.appendChild(cp);
    var dn=el('button','cl','Готово');dn.onclick=function(){sheet($('gate'),false);};b.appendChild(dn);});}
/* ── DYNASTY_V1: «Моя семья» открывает готовую лёгкую страницу вашей династии (кровные и супруги).
   Раскладку считает бот заранее, телефон ничего не пересчитывает: только грузит маленькую страницу. ── */
var DYN=META.dyn||{},DYNPAGE=META.dynpage||'';
var SVER=(function(){try{var q=document.querySelectorAll('script[src]'),i,m;for(i=0;i<q.length;i++){m=/tree-([0-9a-f]{8})\.js/.exec(q[i].getAttribute('src')||'');if(m)return m[1];}}catch(e){}return '';})();
function pgUrl(n,h){return n+'.html'+(SVER?'?v='+SVER:'')+'#'+h;}   /* адрес другой страницы сайта: новая версия сайта = новый адрес, кэш не мешает */
function goDyn(id,h){var f=DYN[id];if(!f||f===DYNPAGE)return false;
  if(!/^https?:/.test(location.protocol))return false;   /* файл из Telegram (content://, file://): страниц рядом нет, переход плодит пустые вкладки */
  try{sessionStorage.setItem('ftin','1');}catch(e){}
  location.replace(pgUrl(f,h||'me'));return true;}
function openMine(){if(goDyn(ME))return;if(ME&&ME in P)openFamily();else openPick();}
/* «Показать семью этого человека»: тот же путь, что у «Моя семья» — готовая страница династии этого человека, а если она та же или её нет, семья открывается здесь */
function openOther(id){
  if(id===ME){openMine();return;}
  if(DYN[id]&&DYN[id]!==DYNPAGE&&/^https?:/.test(location.protocol)){try{sessionStorage.setItem('ftfam',id);}catch(e){}if(goDyn(id,'fam'))return;}
  if(id in P)openFamily(id);}
$('meBtn').onclick=function(){
  if(ME&&(DYN[ME]||ME in P)){openMine();return;}
  var onIndex=/(^|\/)(index\.html)?$/.test(location.pathname);
  if(ME&&/^https?:/.test(location.protocol)&&!onIndex){location.replace(pgUrl('index','me'));return;}
  openPick();
};
/* на странице собственной династии «Моя семья» не нужна: остаются «Найти себя» и «Всё древо»; на чужой династии кнопка остаётся */
function syncMeBtn(){$('meBtn').style.display=(DYNPAGE&&ME&&DYN[ME]===DYNPAGE)?'none':'';}
syncMeBtn();
if(DYNPAGE&&/^https?:/.test(location.protocol)){var ab=$('allBtn');ab.style.display='';ab.onclick=function(){try{sessionStorage.setItem('ftin','1');}catch(e){}location.replace(pgUrl('index','all'));};}
if(location.hash==='#me'&&ME&&ME in P)setTimeout(openFamily,900);
if(location.hash==='#fam'){var ftf='';try{ftf=sessionStorage.getItem('ftfam')||'';sessionStorage.removeItem('ftfam');}catch(e){}
  if(ftf&&ftf in P)setTimeout(function(){openFamily(ftf);},900);}
/* ── события: лента и ползунок времени ── */
var ORD={m:0,a:1,x:2},EV=[];
(META.events||[]).forEach(function(e){
  if(!e||e.length<3)return;var ids=e[2].map(String),k=e[1];
  if(k==='a'){if(!(ids[0] in P))return;var ps=ids.slice(1).filter(function(i){return i in P;});if(!ps.length)return;ids=[ids[0]].concat(ps);}
  else if(!(ids[0] in P&&ids[1] in P))return;
  EV.push([+e[0],k,ids]);});
EV.sort(function(a,b){return a[0]-b[0]||(ORD[a[1]]||0)-(ORD[b[1]]||0);});
function pk(a,b){return +a<+b?a+'|'+b:b+'|'+a;}
var FIRST={},PAIR={},ADOP={},PG=[];
EV.forEach(function(e,i){
  e[2].forEach(function(id){if(!(id in FIRST))FIRST[id]=i;});
  if(e[1]==='m'){var k=pk(e[2][0],e[2][1]);if(!(k in PAIR))PAIR[k]=i;}
  if(e[1]==='a'){e[2].slice(1).forEach(function(p){var k=e[2][0]+'>'+p;if(!(k in ADOP))ADOP[k]=i;});}});
svg.querySelectorAll('.p').forEach(function(g){PG.push([g,g.getAttribute('data-id')]);});
function f2(n){return n<10?'0'+n:''+n;}
function dateStr(t){var d=new Date(t*1000);return f2(d.getDate())+'.'+f2(d.getMonth()+1)+'.'+d.getFullYear();}
function evText(e){var ids=e[2],n=function(i){return NM[i]||'?';};
  if(e[1]==='m')return '💍 '+n(ids[0])+' и '+n(ids[1])+' заключили брак';
  if(e[1]==='x')return '💔 '+n(ids[0])+' и '+n(ids[1])+' расторгли брак';
  return '👶 '+n(ids[0])+' '+G(gen(ids[0]),'усыновлён','усыновлена','усыновлён(а)')+': '+ids.slice(1).map(n).join(' и ');}
var tlOn=false,tlT=0,rng=$('tlRange');
function tlStop(){if(tlT){clearInterval(tlT);tlT=0;}$('tlPlay').textContent='▶';}
function tlApply(k){
  var all=k>=EV.length,sh={};
  function ok(id){return sh[id]!==false;}
  PG.forEach(function(p){var f=FIRST[p[1]],v=all||f===undefined||f<k;sh[p[1]]=v;p[0].classList.toggle('tlh',!v);});
  E.forEach(function(e){var v=all||(ok(e.c)&&e.ps.every(function(x){var i=ADOP[e.c+'>'+x];return ok(x)&&(i===undefined||i<k);}));e.el.classList.toggle('tlh',!v);});
  M.forEach(function(m){var i=PAIR[pk(m.a,m.b)],v=all||(ok(m.a)&&ok(m.b)&&(i===undefined||i<k));m.el.classList.toggle('tlh',!v);});
}
function tlCap(k){if(k>=EV.length)return 'Сейчас · '+pl(EV.length,['событие','события','событий']);
  if(k<1)return 'До первых событий';var e=EV[k-1];return dateStr(e[0])+' · '+evText(e);}
function tlSet(k){rng.value=k;tlApply(k);$('tlCap').textContent=tlCap(k);
  if(tagFor&&!pathMode)draw(tagFor);mmSoon();}
function tlToggle(on){tlOn=on===undefined?!tlOn:on;document.body.classList.toggle('tlon',tlOn);$('tlBtn').classList.toggle('active',tlOn);
  tlStop();rng.max=EV.length;tlSet(EV.length);}
$('tlBtn').onclick=function(){tlToggle();};
$('tlClose').onclick=function(){tlToggle(false);};
rng.oninput=function(){tlStop();tlSet(+rng.value);};
$('tlPlay').onclick=function(){
  if(tlT){tlStop();return;}
  var k=+rng.value;if(k>=EV.length)k=0;tlSet(k);
  var dt=Math.max(150,Math.min(900,20000/Math.max(1,EV.length)));
  $('tlPlay').textContent='❚❚';
  tlT=setInterval(function(){k++;tlSet(k);if(k>=EV.length)tlStop();},dt);};
var FD=0,FEED_N=40;
function feedOpen(more){var box=$('feedList');if(!more)FD=FEED_N;box.innerHTML='';
  EV.slice().reverse().slice(0,FD).forEach(function(e){
    var r=el('div','ev');r.appendChild(el('small',null,dateStr(e[0])));r.appendChild(el('div',null,evText(e)));
    r.onclick=function(){sheet($('feed'),false);if(tlOn)tlToggle(false);go(e[2][0]);};box.appendChild(r);});
  if(EV.length>FD){var mo=el('span','chip','показать ещё');mo.onclick=function(){FD+=FEED_N;feedOpen(true);};box.appendChild(mo);}
  sheet($('feed'),true);}
$('feedBtn').onclick=function(){feedOpen(false);};
/* ── миникарта: видна, когда схема приближена; нажатие и перетаскивание двигают вид ── */
var mm=$('mm'),mmS=$('mmSvg'),mmR=null,mmDots={},mmRaf=0,mmDrag=false;
function mmBuild(){
  var h=HV.split(/[ ,]+/).map(Number);if(!(h[2]>0&&h[3]>0))return;
  var ht=Math.max(54,Math.min(130,150*h[3]/h[2]));mm.style.width='150px';mm.style.height=ht+'px';
  mmS.setAttribute('viewBox',HV);mmS.setAttribute('preserveAspectRatio','xMidYMid meet');
  svg.querySelectorAll('.p').forEach(function(g){var c=g.querySelector('.card');if(!c)return;
    var r=document.createElementNS(NS,'rect');
    ['x','y','width','height'].forEach(function(a){r.setAttribute(a,c.getAttribute(a));});
    r.setAttribute('class','mmc');mmS.appendChild(r);mmDots[g.getAttribute('data-id')]=r;});
  mmR=document.createElementNS(NS,'rect');mmR.setAttribute('class','mmv');mmS.appendChild(mmR);}
function mmUpdate(){
  if(!mmR)return;var b=api.box(),on=b[2]<home[2]*0.9||b[3]<home[3]*0.9;
  mm.classList.toggle('on',on);if(!on)return;
  mmR.setAttribute('x',b[0]);mmR.setAttribute('y',b[1]);mmR.setAttribute('width',b[2]);mmR.setAttribute('height',b[3]);
}
function mmMarks(){PG.forEach(function(p){var d=mmDots[p[1]],g=p[0];if(!d)return;
  var c='mmc'+(g.classList.contains('sel')?' s':g.classList.contains('me')?' me':g.classList.contains('hl')?' h':'')+(g.classList.contains('tlh')||g.classList.contains('gone')?' x':'');
  if(d.getAttribute('class')!==c)d.setAttribute('class',c);});}
function mmSoon(){if(mmRaf)return;
  var run=function(){mmRaf=0;mmUpdate();mmMarks();};
  mmRaf=window.requestAnimationFrame?requestAnimationFrame(run):setTimeout(run,30);}
function mmPoint(e){var r=mmS.getBoundingClientRect(),s=Math.min(r.width/home[2],r.height/home[3]),
  ox=(r.width-home[2]*s)/2,oy=(r.height-home[3]*s)/2;
  return [home[0]+(e.clientX-r.left-ox)/s,home[1]+(e.clientY-r.top-oy)/s];}
function mmGo(e){var p=mmPoint(e),b=api.box();if(api.set)api.set([p[0]-b[2]/2,p[1]-b[3]/2,b[2],b[3]]);else api.go(p[0],p[1]);}
mm.addEventListener('pointerdown',function(e){e.preventDefault();mmDrag=true;try{mm.setPointerCapture(e.pointerId);}catch(x){}mmGo(e);});
mm.addEventListener('pointermove',function(e){if(mmDrag)mmGo(e);});
function mmEnd(){mmDrag=false;}
mm.addEventListener('pointerup',mmEnd);mm.addEventListener('pointercancel',mmEnd);
new MutationObserver(mmSoon).observe(svg,{attributes:true,attributeFilter:['viewBox','class'],subtree:true});
paintMe();mmBuild();mmSoon();
if(!EV.length){$('feedBtn').style.display='none';$('tlBtn').style.display='none';$('zev').style.display='none';}
/* ── запуск ── */
if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)document.body.classList.add('still');
draw(null);
/* ── звук: фоновая музыка и щелчок; включаются кнопкой «Войти» ── */
var SND=FT.snd||{},entered=false,sndOn=ls('ftsnd')!=='off',lastClk=0;
function mkAudio(src,vol,loop){if(!src)return null;try{var a=new Audio(src);a.preload='auto';a.volume=vol;a.loop=!!loop;return a;}catch(e){return null;}}
var bgm=null,clk=null;
function initAudio(){if(bgm||clk)return;bgm=mkAudio(SND.bg,0.35,true);clk=mkAudio(SND.click,0.8,false);}
function playBg(){if(!bgm||!sndOn||!entered||document.hidden)return;try{var p=bgm.play();if(p&&p.catch)p.catch(function(){});}catch(e){}}
function click(){if(!clk||!sndOn)return;var n=Date.now();if(n-lastClk<120)return;lastClk=n;
  try{clk.currentTime=0;var p=clk.play();if(p&&p.catch)p.catch(function(){});}catch(e){}}
function sndUi(){var b=$('snd');b.classList.toggle('off',!sndOn);b.title=sndOn?'Звук: выключить':'Звук: включить';}
$('snd').onclick=function(){sndOn=!sndOn;ls('ftsnd',sndOn?'on':'off');sndUi();if(sndOn){playBg();}else if(bgm){bgm.pause();}};
if(!SND.bg&&!SND.click)$('snd').style.display='none';
sndUi();
document.addEventListener('click',function(e){var t=e.target;if(t&&t.closest&&t.closest('button,.chip,.it,a,#bn'))click();},true);
document.addEventListener('visibilitychange',function(){if(document.hidden){if(bgm)bgm.pause();}else playBg();});
$('introSub').textContent=META.title||'Семейное древо';
function enter(){if(entered)return;entered=true;try{sessionStorage.setItem('ftin','1');}catch(e){}$('intro').classList.add('gone');initAudio();playBg();fxStart();
  ls('ftseen','1');gateCheck();if(window.__ftTour)window.__ftTour.offer();
  setTimeout(function(){var i=$('intro');if(i&&i.parentNode)i.parentNode.removeChild(i);},600);}
$('enter').onclick=enter;
try{$('enter').focus();}catch(e){}
var autoIn=false;try{autoIn=(location.hash==='#me'||location.hash==='#all'||location.hash==='#fam')&&sessionStorage.getItem('ftin')==='1';}catch(e){}
if(autoIn){enter();var again=function(){playBg();document.removeEventListener('pointerdown',again,true);};
  document.addEventListener('pointerdown',again,true);}   /* музыку браузер даёт включить только по касанию */
fxApply();

/* ── обучение: смайлик-проводник и рука (создаётся только при запуске) ── */
(function(){
var IMG_E='data:image/png;base64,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',IMG_H='data:image/png;base64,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',SAYS=["data:audio/mpeg;base64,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FRyNWBggwdH8qpt2GBAP//////////6zpFVMQU1FNC4xVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+1LE5wAL4GtDx7BnQSuXJnQzDVhVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUU0LjFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7UsTeA411ksgEiHbIMoBaDACIBFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//tSxKGDwAABpAAAACAAADSAAAAEVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=", "data:audio/mpeg;base64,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VVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7UsTngApgbUunsGdBIxDmtDMNIFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQxVTEFNRTQuMVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//tSxLuDRawA4aCEZwAZAFVIAQwGVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FNC4xVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+1LEooPAKAIABYAAIAAANIAAAARVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUU0LjFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7UsShg8AAAaQAAAAgAAA0gAAABFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTQuMVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//tSxKGDwAABpAAAACAAADSAAAAEVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FNC4xVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+1LEoYPAAAGkAAAAIAAANIAAAARVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUU0LjFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7UsShg8AAAaQAAAAgAAA0gAAABFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTQuMVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//tSxKGDwAABpAAAACAAADSAAAAEVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FNC4xVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+1LEoYPAAAGkAAAAIAAANIAAAARVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUU0LjFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7UsShg8AAAaQAAAAgAAA0gAAABFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTQuMVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//tSxKGDwAABpAAAACAAADSAAAAEVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FNC4xVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+1LEoYPAAAGkAAAAIAAANIAAAARVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUU0LjFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7UsShg8AAAaQAAAAgAAA0gAAABFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTQuMVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//tSxKGDwAABpAAAACAAADSAAAAEVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FNC4xVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+1LEoYPAAAGkAAAAIAAANIAAAARVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUU0LjFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7UsShg8AAAaQAAAAgAAA0gAAABFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTQuMVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//tSxKGDwAABpAAAACAAADSAAAAEVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FNC4xVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+1LEoYPAAAGkAAAAIAAANIAAAARVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUU0LjFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7UsShg8AAAaQAAAAgAAA0gAAABFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTQuMVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//tSxKGDwAABpAAAACAAADSAAAAEVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVMQU1FNC4xVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+1LEoYPAAAGkAAAAIAAANIAAAARVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUU0LjFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7UsShg8AAAaQAAAAgAAA0gAAABFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTQuMVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//tSxKGDwAABpAAAACAAADSAAAAEVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/+1LEoYPAAAGkAAAAIAAANIAAAARVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVQ==", "data:audio/mpeg;base64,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qqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//tSxO4AC+hrW6ewyKE9h6b0Fhgwqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+1LEoYPAAAGkAAAAIAAANIAAAASqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqg==", "data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYzLjE2LjEwMAAAAAAAAAAAAAAA//tQxAAAAAAAAAAAAAAAAAAAAAAASW5mbwAAAA8AAABPAABBTQAGCQwPDxMWGRwcHyMmKSksLzM2Njk8Pz9DRklMTE9TVllZXF9jZmZpbG9vc3Z5fHx/g4aJiYyPk5aWmZyfn6Omqaysr7O2ubm8v8PGxsnMz8/T1tnc3N/j5unp7O/z9vb5/P8AAAAATGF2YzYzLjI0AAAAAAAAAAAAAAAAJAYAAAAAAAAAQU2EDwlfAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/7UMQAAAjFZQgUEQAJgbAoAx5wAATGOQMAAAAAADnf1OACCdG/6HPkIRqchCEILOc75PkIQlG/nOc5zv//+hDnOc5zv/PnOc5z/nOc5zt//1OIJOHAxYeAAABt4U62hD6I8UOnC+u6idfwyXRZ6DgCHGo2Gzctc8yjd7D0ellQ4z9LzJo65hpn8nG5h7Oibq//zHZFJpQUE2c1jv/vMO7VKIZNZ7op/n/+w+NziT/3oFzAQkaw9//s//kVMScibPfSkykKElJaS2OuFawoyKf/+1LECgAMNO1FnPKAAYqoqHDzCiiZvIlc4fNgaEhwxBpxuHxzCQjU7TiKXMPLZEQxVormfOa6ndNLZ7o66VdyvciI/7KORNJ6CKjYBMGnhfazEA1mcDQUNUUCn1a3qcudqNKpROtD/xVJcoTJQ4SVTrzEXZCdMyJlbUMT6tdQ2hyUyR2Tr4PArl5+7WnPfs75iWvH135WRe3dHIjA6X2oTau012V96AgYEJLS3ZZPbb/yd+yOT7HJYHj4ja/rLPja3c4hWhVZiiBpFEvCFHiLaP/7UsQFgEu0U0EnpGOJdYxoMPMN2FioJUNoC7IkJl5ipzUUO2bpuM0rPnI4XfA95eaul77+ycWGjPf77/nE3TnCJpTyp3QF2IIkN3x514wJ/4xP//bb478jQ3wVDb+WiKY295n4SkyaRckiJilLFKYCsVK2zG+nGY52V1In7olKLJD+Sy5m2JFqqeZEZREFnFpigfeAWAsIkBgUe1QwwmIFAqaEkMFml2QaxRlyv3zKkvF58rWdHTkSig4DLfsRtqdIPJvpRTtyTSrMCaA4sK9K//tSxAYAC7lhQYeMU8GBjWeU8ZjROLUhxvHqnS4LsyVLezUx6kjRoEtLqsiTNswTrMaHfj8zSnplknIynw8zOcP/n8Ii+H26kOtacOuch2/tf3ZqHurpdfe/1s6SrufFEu5ztrPZr3/MBMyYrTSpU6fK0HTbFVZ4AUUmJBCaIri9UY9sWgCrixiem4z41GqsPtlnpTzZO9XmpdWlV/G8v5covaWflKJCFnlKT+e6upfffn5tlfjM36M4FW//1L//+vRfv8eCoCqdr5cFAEcyydj/+1LEBIALoFk9J6RlQVUIZ6z0mGA9LCfAWeJVWxEKSc4iDQHy5nJDhEJhjA4YP7GoODCSEPDTQTKAcEyrzx0H4MBeEWtzxdIbkCVeEmyjUoTcTPy09GvIXxdfUA5dIgbj5Q6UJPOMgakwxzRU5gTVbL6KWGkZ0JsiobCqYUAYigPlEjNApq5abLdbRUgcSJD4cAqVnbB9jXjD4HeBiJB7jgjcKKS2Pxm54uxJxtBvFOK63UpXnnpmQ/0GLHU7ai25JJCpIUSCbBeAcLwJHDp2l//7UsQJAArAe0OmGGrBbhFnlMMMmapZqBSRIobPLNQmChnD16TGipERTVVY6vEaBCBELEsg4YWWoWpbIMJKrOiW6o4ZOFHD2YCut/f3Yqp16FovJNIMPTUWX/cAHAcBqvViWMKEbKA6ztcIzDkdxNc3bjmrpxeDzQjWo5v2ZH7VAZdVybMlIPHYUsWB/yF5QO9di+x/BXkcaWs2vwW3TGxw2/+Yd/qL8Qeu43Vt6bnXTNLHcZosYkKZQscc79U73mFBy8eYzm9KW8kEywgwM5Ei//tSxA4ASlU9OAeEU4FKi2eWnpAAOiolSbnRHmZlCHYwlnkzuM3tE39ODre5OnL7s7v6omuf777Dzi4XOqONiIiS6T5JAbDuJ5CUQdrWxOifgpjwGdKilb3iw+hmW5tEOKQUwsISddJpvah32o3v970nGASmq31Us0PAesOOniBFTJwmUalogU1iCKCRA5YmN6dJ6zVMyTfUF6nVO8VqgNGE0ZMNEHDqQ4f9J6kUzpDLBIwoIibB4m4raRstCb4Q48RX1o01e/qjy/iHCwbjPLz/+1LEGQAQlTlEGbeAAWqOakM3gAA4E20PMsaAdDJm992tibUkPct6Ymhy3xu2/77xTWf4E29R//7eFn7zmttQ9/zW1fVYP3vwn319fcOPV5W+p96/vqjZAretPnFYlq1tvcyjXqr/aZIpnDj5iYaYSjGWApmiKYIEtzZHTjwkl85Pc6N9WYMBcSnpEZB0qz0bhGe3bZ6oMECQdLuJYpRNZXJSQ1iBnhU7LopT3u5b/L/+xPuCCQCz4uK9n8Wa31sSiqoylCOBOhJNNRBTFSEw5v/7UsQHAAu4cVAZvIABf5ztd56QAKZ5H1Iq7Lpz87Gn7d+YfVuygysD5SkzCV92Y+28srkIBd15CqitV2nkUxkyg9Ov05EUBDZ8u/z5fa53ksFG8EMKu2Jh8BpFbUVtyxQMYic1AJ3UBAf//gJMlBhmQWwfZjJpnZVpTMLtWKtWSwnIgiJ0sFZ0+QHdgnp4YEDJtAyjSgaDIbUiTwhPJK+thk2ZqMyXUv//1c4e1tvpL0pVTSjuU9/YnqQsT1sN6i+hLlzdwb9AAppzg9UQa5wF//tSxAYACx0paUeFOVlzpSz09Ik45DeTSAZy5nMwqJNIe2K1LRoC+hzBWO8hxGOBrcSsJSLhgnpNHtE5iAZf9eYGESMExjCAiTMZ2opQlzMoTC2vEJL8yNMBv8Ay/0wTNgEADrQAADj34V52k+OMsZ+jtURfUNAYZNMj7Joyw2oNjEROKBWXWQkSF5IfBQHBSfJDZQ61AQdNvqX3VGMMdqMtjkW6lOZR/Vio3+7Pz//qQOHDCRZDkK45fqVBYh2ouNxEAJyW0EcKRiZHoqEAZAT/+1LECQAKNQN5pgxSmUSmLTT0iXFLKJ89OktEE1dtCklhesM1l3QyEilZZZSvZ+1Pql0dRRZQZDsKL7uKm/oqdymKm8rG//RShgZGDbzJ5M4ozr4CAM1gAAM20wqkHo6WkR0/nI5Wk5WABtBFUNE7U3CKJlEmYVUWKxNTYOKCYhWPmTi/CuZWf2fpZTOcIhaXX+sEpf9Ky3tB////R2/KVHZKeMkZYCsrAADlsdFE0KUBLkQQQ7m12aQ+uRikhXmRXjb0xYAgFGRUashZRIjZKv/7UsQVgAn4n2OnpEnBS5/u9PMJ4sThFINNB+DQCKAjLKmDGfaW1Et/UZCv2uawAqvW7ymp/QkWyy2VZbWkFLbLhAIGj0Esn+UW1t6lm5SpvL5TKASTQZIdSRr1S314croYyBDGAhiE6bkZEadmOR8whvtRWVnOc7zWRiH9/e2hOyNpdhUQK992aSLveod9/oAFf/vxTJbvIp5dBAZrjKKOb1M3qGdqTEjzlg7+VKrszY1nMhUpOzsO2qp/+0mZpWPvPyw8J/6D2qd/g0hNXsyX//tSxCIACm0dcawYT4FLl+30l5gQXdP22f17W/gz90JH7A25LDctsCArlkoLgkMxEljPc3oh6WmECMVQWFdAvaZAbUvfqtdB6tqluWa9IYz7+ys//QMzAdNozPe/Ntt9MaxVTn/ILNkbAO1b/FY1xdTKQXh60YfqABTkgACKKcDeOw0w9F8C8GKq7NKmVADHCpImEjgU+RkJk5zYy4g0yEj8MSX18C25Vm/1PfMvblFRwNr/+l/aWEgqKHQs9pKNkmP/VbvOypKIWfYwBW2AAAX/+1LELIAKZKNpp7zBATeV7TT2DTi7aIZkDqnfBzgWEMOM0yQem5gdrlJ3Dai+BbGPDihvHH8ibTHwoVr4HY6+ulMj/u33WXMnEP83Jz5qkMSGgwdhXekb/7Uo/xTEiSwgABS7gMRB00eLscpKhiDjHGsIIUCcKD46TrwbQKljoiGBYXdvXEEyBYSH8uCOrsL6h/upkZkbE7JCrsyHW+0UDGcGIdygXFQQBJoQcf+jphICSAABKbkDBlAai/6JrzxlgSc78vwy6TRKI00vbxEkaP/7UsQ6AApYs2mnpGuBSxFtNYMJ6qNKPIB+yWVIpyBAmdaDTRYmE43Uvvk/kMcolkqWw0DAFaOkLBIVEh48LD2ZUZ7PU1y6hKBSIABLblBGwkRkmAryGj8EmHALQIxyguDibgkepVJaOUJe6hVUrWtSLCOiylkcwooxGSzhZ+fS8GEFfwtw8VebKHIQFmGosUQWaQ5dpo/098N7IgpqOQEMODNEFhgcgVCZ8pulqSnc2O0cJgmGQmEh6ykfYGcS0Id97DDiDQ8ExCWxztRm9pvS//tSxEUBCmydZ6ewaVE3ly3owYoiOwRkEGECLj+pBOfRz4IhaHxp+hWRaySq7YEjIAKct3EMhIdQ/nIwUicpMgNBDKotxZVFAzwFEpIoggwuiPt4hh+02e3ennZh9raccA48WpEQpeJz76mChJolBXvkhDT4PicGQAwVLjT5HGHK6zY0iE24kw3IalWVlQ6GrKnyDPPNCeEqqaFZt8qSSadEjmZyMYYhYb8kgWnf8k4fCIt1M+GOxF+iB4prh6ihv7+WrEPLtf7fOGoB2Bz7f7v/+1LEUgAKcGtrp5ksgUmVcDT0jV82+9gKABr8G5HoWaTgcbAWEM8Mwg5cxwM5jMBzvltiWTno4w1EShOmLGNZulRfVhmKnAQXvoigmcOi5pHR6MRzHJ8WSv2YgRyUAS6ALNLSW8mWXpTEyE2iAk5JMIQLB42vI46Y4ZCQfMhZMoNkkMRHZQ4W4iyym+SAYQVLNwjt/PrnF+VsFRsMkjMSEmTS1HG21djMyElCCJFmmEipQPqECgASyyrJHkAU224BHC6xEGBKCc1AGNB0IgiHAv/7UsRdAApEr2MnmFYBQBFu9MSNGnoJmgubCdtvswpU75ThXuM0A57eMbmYQBYi/ThHbhHU0dT8ztv9zl65fhxbEPRDz9HHJy7wwHHNfRsEtc0VGtkDgYh8Xi4JRNbEQ+BsIQXY2lgRA/UCJdVVnI2WgUu1Fo/WIkTdiNbfdzdCO5AsWMYqe0uvpKbYVKpdmmdf9vxrJp4iKtBciS/jb+3QJAACrduGYLwT40BMTVAmgB0Yw5kEehsp3EdmRx8GUiSCn3IYyjUp1lteHUCYm465//tSxGmBCgy/cUYYdFFFIa5kwxW3RjqwKMGaqrSbGvnlPCgDDsHQCCW6WvzarVtRr2LF/viKxIAnAAqb78THknCctRJB+IalUNqeZAJxITjQw8XIkhYkXhhAwXLIIKKzQqXCRZG+L+JyMjyHiOEDhUDnmygdhg4gkxT0hMat0UxC1LwMKJM0r9IEakBqmyUHqkiTlypcmJxqh4l1chSoXBzNYSDGgyAlrNO5eue2cp1fq9vOQOqrYlzIjyWyMQoeMa8mkgRdJNChh7MnTspKixP/+1LEdoAKZJFfR5x0AUcRrCj0jWAMGDqVDwGGMWQLgLWqN/UeCAbolxaLwApmNZigH3GRZQi8i1B71kRMzFImXUOk79hiIkpjZXWMdNWHEoILTCjXPgIomdERXbSoG8BFGUEP5r+a7//r/9v////9VQ3FLGm27JJBhIG8kmRMj+P187c1hwuiD1hZLOKvzpuaYmlM5VJGEMP7IBmV6+MFkMwMBE1hM2IFzj6T9wgMnwTATqgIMZwwI2yDSGsW7NTvFAAaAQu/I4YtAdwBg1Itaf/7UsSCAApEjWcnmG9xRA3tpMMN1ytQYBMLiYtUB0lLRzEPqoqmA+rBV1VypY2NWok8BYMdEwnZCcj9m2Q8OYPFo7lmouCQiI+Tuauyl6BHxyZlIWDJV7y5lGg1fPuvu2ehACkAAAAqh/QL8f6Wrb10ZKpSl7XEBEZjyQNhNqnwlnwH0Sd87y/1mKZ++VmzKT2QYkcGiJ71qlPpkZOb/ZmUe+ZuSnNCwiP87KTuX+ZJUs/Q9P+KciWfmSYIWHGPVDHfPSOtASciCZN6VSCiSqKp//tSxI4ACiB9faeYTXFvF+sllgzwVe2sI02IQw7BojFsBYfK0CIs1lYvMqvuksOY5Of0M3bbtuZRu4ZKZnd6Lh3/2Y2djG776b5WPuWPV02vXvhCG2/q3f4h/rLe7Ece7hr5kSztgmJFKICPdHTDlQDpAAAHKECeiX4yxGRUVqbDXggd541D12Yilm9WhyPyaAduxKp6d7rKPz9HjlWJmcpEgrOCKRcmzvs/q6BZRC9y7t7qYtr+y1iDwU17e9yDxrSLk4zZeXtL/6ff0pTLqt3/+1LElYAMvUlZTDBpwY2bLPWGGL1CTHJEIztNUfkMHX5AACVEAgKDSSpPt4nVc1v2xV3hYFKsqqZ/hKvF2yIFPkPUiUN9DVw8g0Qxh3WMMJgZEtNBM9KySaV7mIM2XdXSDBBnh29OcWStPtlZpNO6ZFkSElAue5M//+s/ywYAEWjgD6beTalC48uQVlo2VYCo+iAASQnfkmSPbiNhbDfv6E45H5TIQSjosqbXgbM9QMNywuT3JZIYanGKxAsHWEKLWCGkyhue7mTMFVULyJqdPf/7UsSOgI25RVcsmHcBsxgrtYeZMZ8wxgh171SK+UpPCrf41/fklC8hpUAXFEZHe6EZZYROJeGabf606nsExVAAJpJP9RFwDfcjyL0POp6n6W+K4IMyItgRUXnEKMYDAjKnxELD6xy9bWaIZZGblVItO+xzTKkQNOiHiCwStExFEGuyOyihEJbJlwjiRy+Qv/L9O8jee387CKZoqseyMQhlkhV0RsUQRYh9zuiMgPsAAokv+EcxLySxgV9ysRJ0pjg7uUKDwfuPcVY0zo9gWPzr//tSxH8ADTUxY6wwZ8HBpu009I2wZsfvRVuSemaKJhEpFb8PnCcxjh/GBUOTiLOpQxFUkplCFu7+ecRutyKQmNBAFgqCRYOQ+I5M/lLg+TGPk1qBVcnApLugQnUQZskj4wT9PJQikotL3QLICc4JQTemZJkUV2RpBB8VDNQrg1xxuCbjFnsfYSIi5OayTyahwGqX5RyxkuCxQEDapLr1rHgdQILF3Bx0SmIwoG8T3ET5NmVS+rrXB8TqMSNWaDEQ7XG77BKYDAaxIDlcSVJ+oOz/+1LEcAAMpK9nR7BpgY0WbbT0jWThWPSU4eiVuBQ24BFxJk8VQ4QHiXShcrL5mVrRDkfW2ZjwFu7UmGbYfAjDL6XcI7TAeF0AY8avTNODofO2NL8q+mnrqR1oAakAFBYyWQbiDQHzJmruabF6d34cEYgRvTFA4XAQPioKyIQUHBs4pNhFo9kW1E1rhrf1i5WQQJBvJ9qnK+telL5lTLaHabEl0JiR5on/3/8vf6W+jCz6RoPmFx7jLVn0P10B7QAkFziyFxASlgpC5ngxKA/qjP/7UsRpgAugr3XmDFFhhqHrpYSNcBoAtIi8cE4yPEbBMOkKI2y0uoiivBqcJxlGBHQjku1HaqAYE5l9SxSKWGqV+cMoMKOrMmBnuiiyBw8Gtb0TY55dIdYtVqDU0sinpQ/+ERRPoQYARF9L2c5Wn4vMyNOZTMmqjNJMuY0PIJIT0AlggmQ6XIQ6GFoeU8zUnMv1j60okrIhXHkCnM4XM+snA44NhfwzF2OjSaGVUXq+pH/qQaoAgAEalaSIawSxUBSgpQMKVvqX+O7QJErblmim//tSxGgAC9jPYyeka8FNGeyk9I0ocFrjSoqkgAvSCJMwy2H2Ilb20bbbvu82O0UzxpgJCEY1vejhExcX3wuBjyoELQn/P53iu0YXSEQyK7ZFxfZoAy3wACC/oP8OEOQhC4JQIiTksB+k7bBNCoh3OhKn5PRYWtCyMfNBbwsiPhimNzLgtti1yL/OEoVy2u4NwuIHjO5Qj05zao2US9QqS3H7xl3+p/+tSAAUJBaQCVGAZCY+QRmBY2RhJDceLEr+dSvbw2NM4QGSlDa9tku55Jz/+1LEbQALtMNlJ7DFiUyVrWT0jWCKKDp1HB8B/OOwF+Z+wE+BzwrGItr1eo3xpP+h1v+Bb31vptz7l+/dj+chGc0pc6x5HNVWwhytsSPHvRmu+tRpbX0BhdpRllfLq9YUM4YIDknecIQnMtethMt8jOZVUUienzy2ITlZFVdEo51s1FppnwzFPIdHemn+qMf4ZAfp93J1P6pmhkAgFi40DgSVo3HwdR5LAlm6gkbOoEJLSq1oJommDDJd8pxJEJAJNbf7myYbDz9/7md7fxiuVf/7UsRygApoWW2mPMcJZKEsgPMK4VyyyoBkjyyu7PBMULJJYyTpGpSUi7izBIgHIVxDz0pCgaEDBqjrnPcqupRpNghNEu0ZHsuFerU0fz9Iv1CnF9t0xQm/at+tzUkwty2sf0EoZ1e9KgP0SKFTwd/Ph3RFWGbOFI5w1fFFD+wzMpoKn9O//xKqmOJHtMRILGFUopMAJmGqBkVQFGR+cSeYlAl1XGjR47ffvnUujHVjyLAYdlQYsoIFQvf5581m33zC8R39GaJ6jrMo+R+rdTBq//tSxHoADDDZayYky4FRIi608YqoGMppr1ktrYGh+JNKHoYTz+UAUOAfPE90TAYlZwUGgkmA/DrjYlJQKFhePhRcX88ks3kJPNUFwd3Wc1BzJNmMyP84xTsPwqvGbj5iWVdSnOsrUQ7Mn6/dtCL5EHKAHyLfktXDAwAELyVQnMGqBmoJFqdYCzTpksCENKeeqE8BO42ApIwajMD0Z5SDnbBaHaCPkHUZUzq0qsCNuHPKVBu9IIdiyr/q4yOqByi/xj7Xl1e8yeSp7VeTWyUkUnD/+1LEfQCJ6NNop5hVAUKhraTBiqhKf6nHrKdjNyShF4iNi9yN80J6uGB4ur4fDw9ATeEYyNGTPTPCtUy2gc/KFZ85NX92govxvPe7CZ9rE/f/mw5u4RSXEILv/vh/58/78cNiABALK7gvSpSOzQuLuTk42ZDS8ExmZVGyvQWUSI9CCB5vxI/zXLL25tHGJA8QLomypY+rTaqdsubQDyPYdgerX/rOH/Fe97/n6//DxgO2Dwe3b9wEg7zibwABG/30gJMcgix123qi8Sljjh1Eov/7UsSLAAp012MnmE8BTI0t6PYMs26RRWKtZTZRKddLRRWwaS8prs+Sz7Ob5Ezs4xvDgXOm5lkmPE4DNDgMVBRYiWOMu7mJB0gDHLOnUoFf/QrUVyQglJAguYU0bizXRLDnqPRyxGopEK9xIDx4oRm9Saq86/azFJd6LSjzF98R2j72SZClusu9PVJwT6sDolWYz0KqdvRa8l5/cQ8XLHNSWJ6lejNAmUz0vA+4wQABGRPKsR/yWJQMYuTKvTVB4Iol0ShI3BpAVaegKHQ0ECYW//tSxJWACwCNYSw8xQlNkixlhI1gI0mZCpU3BRwQVHGvXXI4X+TmOEUhlJxsPlxgNMh9iRAd6hOy4YXblvC/oA78MIhUlzLchZyxQWQgBJ2ba2ocvlqLmRTGzhAkRKMW8e6VqWNoJb5V3TTr8mKB8qG8FkyiKFl9DQR9dmVhqcKARb+e5D+a7X/8AB8/rTkWpFflQ5KgApJrxAVx9M+D4jqkIskJwT0ccn9BpNll23pZbW2/hBvkQS0YIrQ2W1iNqwcgbuupuV3bZ5SJ7g1JzPL/+1LEnYAKaQlrrBhNoU8T7BWEjTiuUAx5wQt/IrsKLa/vzYL/0ja+GH3+X/1VkjAKAAAKCcEoZ72YloRow0+plSqEQX5x3SE0VBaR6MIphBgGTYdTGGtqN5UOfhZZuPkwwzPbI5iimeRH1dtKocdKdCOns9bK/v1sO4/+dEZvzcMr/+syOJBoAEFqXa4Ii46ASSyaHyssiEWzVTZ4dAnPomxJXwHTul9S0oTZmHJoJwnG7RlVMbzkNiRfTeRSa/pUn/SUMf5TnSY1I4b6Gzn/7f/7UsSoAAqYsW0nmHFJXZWu9MGKmQ1KBy4LQtrbVHH52n/8ylVIAyQCS3ZtI0DwHRQIoCR+LYkE8RwO5dWiQfMioI+CaWFl66tPsS6IhtWRTzO0jEb7IQT7ZXtq6kcZ/7KxYwjDR56nv7HKEJsHVn1jjBcsZOk19umZ641EEiAC07Ztg30MgFwU4sg9bY/GY8ipc0noTIG0xJeMKni9PZ3iVAZGAyqWS3/at2zn/N49Y58LL9VDUIDyqBMSHmyoInzihMp+0+8sZJKfPw24k+ms//tSxK+ACszza6eYT0ltIC30ww6IA3rroUAAAlxujK6PZCxaXyfoaQjQ/Kk4aoDil0ybyjYFtscZFMzLimIo8VuR4RO2LmiMxvMUO2lVO8YdHGapWIZ+qNHX/XqjLRfqvfL6XoAmARQ17DiTxs9BRDGcZjSqAJSiUEICxLAFHAnCgjPGBIUENAWkw+MgEmFy1F4niFEJIIPMdcWxKSHIawisyyP3j8g8vnPNyiigs8q4NSTRII6LmvVrCRADA0g53H1+RPddgNKLZBJjkmDWLir/+1LEtIAK4MtvphhOwWQVrfT2DPCgV4dBCIRhI1KhzCdOwSHyQD4NxVrYw5xlF4fi6bG3zJvx1HEVNsh7rsZ2qI4kcweEigouOEY/vSaAAhYGGlY0JETEkcHHhLEsW9VhBUJRIFmWIIj5bwvjONM/jNyKI10glFuEFAgWBISDTtKu8lr18JlqWY5V/QrOlWlJq8Ql7zODFpJgKIGTfRWV1uoEa6au2rn1EimVLJoZ8j3dPEzNdG1K+WN6lQEGAAKjc4slXppqdEssWeI6gsDSPv/7UsS6gAtVDWVHmFRBTBUtKMMN3ALCFpVUXKS6tia0iTx35Y88EBmKelXdWaGRv+RkITOLm1VhcNVMlpUiOeltfTocO5/Xd3z////3d+cf+IgQyQBBGEABKBG4gxQApAAAImSX06SMwzVy0tncft4IAtQw6G5XyJUFjliR1LVBKZ/WdeaEOECiR6ocDMQsqkSENZapFCzsqxBNORAlPgh3ZzdzXfdaqqf2rVL+fC/uUQdIgxwAPPQIBIOoMSDUin1sTKyqKINFE7rScNhh2tkn//tSxMGACtSPaaexA2FqoK0w8wm+gmXwfOMwOBycygU/oBSJAUhAdAyk6rzKV54PUoXk4z3VasBALkICipslOQekktTEkaNRAwogGSM/3Oag9MiZjffaTMhWMljPbSwihjmeJmU6kId3I6uopkymm6br0fzM/RJSvlZkMJjxAXIYXMKmKVDEQJD5v//N/KKIK4/sI53BegW2nLcFEd4/W4sIahkO18hiebicopbRaDYIirIvPEHnPT4eD1FHVwfgkgALWyLM26FZaaqXvezmtpb/+1LExoALvQ1dTDBlwfMo62mBmrDopZ19H6sRFfwnYN6lambplY7GcxnoQgcBOc///7fwoYUvFSAqigAApJNtFIcLxQJYhh5ksYSdhQ4Hh8iGVQPRkSZrk7IjMCC5DKNec4BeYfmr41AxZB0s/eCzU+urnwmb5Ihwois7PyNuFcOoRPCxM/njtboODWEy4NOEDgwWbpsOp//09IAUaZYATZlwyLKFIH4QpBsJyhEMJjYDkpENoh4veRPESE6sHyq6R1AInpJlBRRgz4Z0BAZ5oP/7UsS3AQ7RfWdHpK2pejAuKPSJ0khwgEpVIjSwJA6FAmdEpFTlhtmiWCbfwFcVFQm66qtm+moC79Qm45KJFQOWgGRmDQnh2pJI5kQvFE6KQKCGhX+oSQ2SnfUWcpI1Fy8WZii7821Lofna0NYqitWFeRYKmolGFdxY0eQ70P+1rnwkaJ2nfXSAEpACScuESAFTVZQpjLjsthFgPiEmNhCksIyebMvmClCsfVEu7Kormac/q3iKhDNm7Wt/ytZLfJHvbErb3178nzdPsf+/GWPP//tSxKqADGTFZaekacFcjKy09Ij4pvJ/Pz93uyCNxn8d3dUB6kAkmnMHjA7izQRZy1muW+EHwTHIMeqmhqEyq+JHMiciIUpyRRic0woGnYRStplGmQuoaGkyt5Xe6C7wH/A44Zn4vz3sAKWT+f/+KU/U6MItAEcwiO+fxAM9AAuNyfxEHdTIQ2f1tA5FJRUTCMaFJIukGj5O0aQ1nSHrXuCkru24VK1fNb2kNlzUGO45FjW19FBI9lSEVPBJnnCSEECMvqMVjDpzPCtsvr1eK4b/+1LEqwAKJK1tRhhvEVgOKymGGPmdLTZtHNh0oOzd86yqpGxjCmdKaBBhPUEl3qU6axYhD4rkYNTUIdvwUiQRSGLH8MH/+Hx/ED/8AdAVDecFkEBhDWYCxbN9HREVHUj9XwGJ6f9ojW5OLW714EZrjtqqKx4hsnzis8ZV3tGsjgQl/3yk2/83Jn6ZkSzI85/to6u+jI9ARMhxosQ+SRlVBGs2UH6zz+lkhMEM2M6dRlCdtO2WXPyujTtCPeJYeTA5Ytr1+r6PbqO7AIYKYgAMJf/7UsS1AAskk1lMGE9KOKkrqYYkgRfi8Irv4QAEZ/7IXz4iZ0DcHwfidTdbMTkRQKTAAk0KCWH46kyBBquPTk8ZPrslJax5mCLSRySbYnEW6SqMLSUnttbQlOZ4uraNzD6UZv2dqaYoR/5bWeyO7r/+n6tGPOU1UUxaMIB4XIMAcODwiwfFhAPs8aKKDaCxla/to/MeU5BqlLUWUZHzCZv/QARR6B8MgmgPER1R0icpZZANMJCUExgo0mGJdGJs4o1TRrq8NpO/ZzJqqKnP57tm//tSxJ8AExWDYyewdeHNsm20wxYpIKHmJR0qyuVqO6oUQdbSU//+umr531M0KCZZZ5i//0+y9dritiAATCYd0OhyIKRAmN7ogPGkKOMjeEpxyFLL1S3JrqW2Z5lYEIDQHhz+V6RmXHL/LmkTyMgjAhLbloUIih8NFQdGgJ/9YEROFUhMYSBAGzIlIFv+RZXa7WQA2ik7YRBGAqRzMVwnYkqGjUUqCiU6TJJuiqUr+61eaM/2MFsWUrIaUivTMrW+pnRKyy3t5vXmMZ97On/++sz/+1LEdwAKhS9tJJhJwVqV7nTEjLipfvnEiQBAQDg05X///Xo3wgysRE0DiJK+XHfN/ohADlgQAtLjfEBL0ycVEk56QLIIaq0VWn3YoGJzerRNSP0u6q0IjWcM6e0hHNNRajRZYlDoutYgOPNWK/37CJ9R5CxqlVEJAGmqLFxC7QtCiTHkYgwFeZS07QlWKZyUqjUsQ3mU6WA7lOaTSqYTlHbrEl/IBZ9rf+n/3uuO7RwopZ7a/hMqhUUCDQVOLYGAzcgkJjHYu/9g44ATIUpRYv/7UsR/gAotJXOmGEmBS5Ys5YSNMOQvE+earVxYxxGshl2JLrhywm0yuI4nyFO5Ws+o0tdkjRoYZtyUZrg/Vu8P4fSVfzn38pZEZISZv/U3syG37be+UcpVmOWFG/PLhFQBJ0oJjQzRST9TJYy2nMiDPNFn67RjMrWBWrWXjTh/rU+M7e5+8+tviT6xQNCG4tNOFS6RozRrbU4RTOYVeLf56w10ddLqFc7xK4coei/VAAAALTRdC2iAoyoADQ5xlZEPsPqwhoIoIYoOx9D0UICg//tSxIsACkydZyeYVElGoaxo8YqoSB2HeSwdHLzfZSAwgAwaHBZQLJMrqUeWg8DAeLFTQ5q5IZJbLznzASAAWgdq3WdEZ71lt2JJOWOJweEYhlwRxEI56pPWSK4ciXGtRt15YMROA7lg8vhJLAQ8dC1hAGwbelE2JRcskqJA6ZDYKMWBHAYzZCjesWho2nTuuW8Uee6wzgGQCcjaYDGVhwAZPqHmmvo1unZSsE3Q5GaEwchU22khP3XXato76AMu6vHNIy3KQOBMS19o8K5Z4zH/+1DElwAKHQllR4RZIUuJKymGDWBrgK7m+9dhf/8mK+3UfXfiFxt3lU3jJvlwGmoFgQNA4HDcm8i+ULQ4xYNRQ6ypXKiyAe8xRdDWmdzUGMSh9vmHUsSfuljRaHD1VRFUCtcZI4fBOMpxLtUHPyvmd8jPKi1aFvnYEHv9uJE9Qf7RTMFBziADjW28gR/C2ag8KOR9DgbvE8qGB2tIqwSCI4X2UI/fp2sPvmwyFBdraCOdNPRLDY0NmVHQmIz2WxnZiEGJDhBKHV7cQPX/1/pd//tSxKKACfRpeaYMsPFNk2uphg1lcOayIQREBmHAyD50TwfR0a3MLRM7pFIGgTGtITgTXDUOSGHhyXXTyNovCSJJiVAatUfau6ytEzLoXkyFGwakeNc8Ca4U4xWazqVhIWNROX8hJ91RUJrk7K7Zzoz2/+mRUItnaMDccEEZVIRkEnzO5KyFAB//nMwnq9CUhPm0NgEAJnMIUmAlOkJ1paQEZZXF0Jj5906C1BYK3vdP25ZCgkaCrH6iLWgVgVc4ARY0sVApEY10CMd9CXJTtoT/+1LErwMKLKlOTBh0QYWiK8mGDWyJFEhQupWrQJMgBXWa4XEsFhaXE5STN0dJn4nBD2eghlg2UCCAwHDJLjruEM0oPk3AM2su+hqkhFiMEDF80pT0Y0MHjhCruL32zoYfGMsEJYLon/tClAAFvv9wdCAoEUsCeenJ6JQ7ehAWaJRi64ZBhwZSS2JVIndVwqlrfVIzqTHtRiPWkJIUJouBBLZESzo73EW/lEkkCIaje9CMDD0KsbgBAALcllCSITgeMjQnDwLTQrma4JwYIRCPiv/7UsSzgAvlE21GPFRhRIvspPYZYCI5TBAEniaJLSEZXJqHBYlFGMfG2zGVjBc1myQuXEp4mDpZFIXExEydYAGPX/6+m02LsaSV2qpZRAAADkttH0ESw62LY8DQnLijUCNAepdPxfF8DrCbGuc0fKoDpL0Ziw2gL4xBpCQH0jFGhKtsW1VJIqkjHu1Vo7N/zFMwoEcQIcDv7//TV/bqpu9AABTbjginUT5WRyaj7LxwhiATSU2ESETw9IQZFQmkeHfViTC57GWRVKG8tyVCP5vm//tSxLkACaBNb6Y8wwExkK40ww3Q62m65q1KYtVlP+RlLUIMKWHHWz3/yJdCUJB+YTWvT634gAQApNKJBgtpjElRpcE4fzxBnxDBUZk+vEsmSHcvWbu9Bn8y1btpaFyYW+oIE1sz8jOr7H0K5O5QaN2iLdKX/////8vQlTKDcIDOdxDrsTdTngAlbaIyPUnTDJwUhzvWpRuj/VGWSaVDnOAopXQUCyLK1iVN3q27W8bsXxNZWfX/uMhrZFBS6vs5OKEjGqhs6G7//7t//9d+VC//+1LEygAKUGNppLDFwU0XrHTHjShgUBPQDM8QVrgAASm7Q8LSDacgAsMv5RVN1xG3WSiMl8spRgOC+qVqO0qV6lwBgSCYoEUwsYlgk1ajc6tYMhgFlYt9L/3u5WPKWRyPdDZWQ3+rf+/KyXuT9iHqUwkjwVEQnYb/ERiblRSigSnckZFkN0/yTkmOkuWnhiExMs/2NbZ37MqmckOQddQ2nH72y6wy0OeURJm96LPNimSABQv/dzf67n8RH4iInURCd3dydzLLbTPw503H9EVBY//7UsTVAAo4uWlHsGeRSKUtdPYJPPyCRK47/moA1wAAAAACtxQoqASNKFk8BQmFOM8aP+BCSsxuLHm5oLroZy/CpGYQ5GMtLLB+Ww7O32jA/O+MFh45zBNYICRie/plECCs/z5yCHTsyDIYrLcxCXxSE3GFk07TayBBC18ogQT/////4IEHrXGlldaPNcDCwRRJAn2TYADGM+GAMLH9yHECABAKoayDgHQpIm7eO0vkQsC0wC2E2osJ+YMVYNVzPtjYpUB0oTlCx1lHHEoKmo63//tSxOEAClEpbSeYUXF2IiqdhgoQQ8Vpma0yPJbcKN7BXMcqWRUWcOO4RHMjgwGYzNZxm1//RzoQWgAUO5J2dku+DxoqCe/L/FbM0hxwkKQvtnPui/L5NaLNJ8OA+sDsExBLIpDcdmoEJQcmOCSvcjXwQ9AucZZllEkyM9Uik6xtRmZcY7Im0ZFFBaIqMDC7Pmcv/9qCEAhYoUHKIHEiY70Ppl3tM03BEKQXF4mSyDrJacDSu0+dCQbCQm6tgwSmFzBR4gei6sinfYgTgLmIS9j/+1LE5wAL3PtpR5hw8gsn6umWGlAgZAO9OImmliwjy/PK/TedmnoRonlSiFCdzf9E/7+ZRCTPqJSQjmnvCJXcWY+tbAfQjxIAKLhRLEIuxelyOdxLiHQDhT6ZZ064IXuCr3OmFbL0YuMpknXYgqoYJPs33WkQoemgdKWCYUSIiRU0uK0ImyD/6nSBAwt8qOuYa1ojr/qsJGHyOdkCWt05+es6Ycn1I6EfFijMGKGKFBOTj0GmcTkFrB+1QRMiJCz0WoOUxHawpx8Ayx9vD8R5Yf/7UsTUAwyVT1xnoFLBcSFrAYYJqIqgVqkUBoHG5MHujm5uVkI3lfPPKppZLXZz4YU5Wr8hWMGFTGlZpT1berGe9isZHm5tfa0vYvvQydS6esG6dJSPlxIpBDjTst5OXw4D+HsdpLQNh/AI6RfJNTHGBIdiGMhzAFpChrTxhpfff/eMZx+DHm8AUAUJlXKKO+V0LzNfJS4Z1u8V2NB4ORP/7v8li74YBe3//Le/LbhvH9rBZf/Jio4AGSNKDYjY50acBB1EYxiHIOxuXxxPVIil//tSxNGAC2kzYyekbIHJKez09Io4Ti0VgmP1LqVbZc1IqcCsBNsbGal2FJ/f7xa5A/b8UWfYocmHLt2P1PpUIMqj5cNA8ciIkLknxjhKKH4wbjjdEhCJJYNBeKQRDo5HQIVQgD6ISEhgiGZnWLpOa+rCTxaZ8014NKXI903UUNNsHFR4cFyVD2Cq7sYkPP/QqVFKlv4lOipdR0SlCgdNEjpVMwG2kVBgk6eEAUpeyUlwG/CAgoBoVk7aEleGAlQ1NzVDDFBzBnEHSBjmW4C7zor/+1LEyIALYTVxp5hPYXsLrKj0sYGgwpACItEIqwLlR6IUCZszj3UvVqr506RqZ5U2AgRP2HyRRpWuAqAGJ8Sg2ZCCMJwMNXMSkBKvET0fECbqejSx1a6A0WAhIhqD24juDWiZ4FSSvQ3HSWbdHzyulvSvkfZPS9uaMcBD6Ejcs++SQ3+R5FxVHAYACOSQDBpbUYGZ3IHGBRmNqQJ0QcyZ2B2wxkU0qKCONGP3xpqdUK12MxTef2p1Sz6lmvLZpyJW0Lps58QEaSZTeTzwnVO7fP/7UsTJgAp8l2VHsGlhT49saMSNnGyKo7OX3G/r0CT/+UElJ0DwqYVkgxdUxKgXhKtGTqRhhTJ7letpJKVzGxxBIZzm8hETtDyWEctkoOIAnVjkatsVRjOoQa0UuvXwDLdcJ52lzvqT1hJhG4FZxff//b+N0mgmgaYsAqqpYs0mEQInnObIgdjdRDTYf1sbXH8ZGEIEopmCm4SlC+FyKuAzh/WgBUsKqxdGtgutY91wXAk0Oj0IIKGTkT+lNHaxRUdGOvC+BVmTjeIJUe8vhp07//tSxNOACmBvXOekaSE7FCkBhg5Ib+v3/9P785CNTDCgYKY6sFDhiVZkGiL0BEEJLXyqMJBRhaC6m7w66buvySgMEh+nHw/Am4KiiepHFW/kdg9MkZ3emlCJSk1NHMzFVTMrOinrrequZqWt17o6tn6Jd9Hp+xWdoiLVCVYIcQgS0VgdBOxZ5hIDJL4PJFlkbA+RyRuD1Rj9Up/kCH6rVwIoGOLFioJZmbiS0EqGjhTxMp5He5Q7uZsfmh5cSXtnenxo2mmf8KdP/3imLH+jlvD/+1LE4IAKqH9RTDzJCU2QKQ2Ejkl9BM4AICsQ2axjNkg34TrZ2oSW+JnLrdUtohm/jGIbf2Sq4bZ9SULVm8a2LFwoiIltxqiwUWygJpE4cNm8Fw9C8o450tJPz+EWaFWeu/vIFdVo9KP3bqFC9ox/d6WpdVQeCvTFFUYSVCGbY2kxyCJlSsIt704y+oJVOTmb1WKEp3+1l234/DsauTKUIBA0JVIQpmF6kLeHrN4ejEdeEuSNyInM1LiORdpXHTUmbrfXfNP4dyUX6FL/yPoI6f/7UsTqAwxktzoMsHRJeCLnhZSKWXf3frKraNJcjbRJGheQyKQQRFYGRpMjc2JKlSZLRxcnIRqSUhdHzJ5eIthkCqMiS6MfRRXY8GMLhuGSang4TINkCbG0OPei8UHndm7W/z3yrv/6VdwKk6qrEPCBEEQyU1C/qNdw1GztSiZFQhi5PxgVjWu3d77u/3IrGCJezwIm51yM3sEJxELDgd/9kLhpOHXft9E7SROg3wR3P+v8ZrHFzWL//w7zP/wB//qTJETKdcklrKnYMUUHEm5N//tSxOcDCz0XPkw8asmBo2dJhI5IxcVskPRlcqNzbRiNPtLy7JaqpJJg9G8fLYg6F3HI8xLYNW12WrXh2sD09WuR3Wnqyz1OiqfDqVVQ0KzZikMZ5WVHba7IzvtFLQna/HJ1OU5R389/Of6VkcarZFdyyYI4RIBUGRAPgNkgql4SBxQVR4ZHI/AsmKLb42H2YgUVEBETHzwENhQRPTMAQ0oVGElngE4XfHIRoaC5oq82cLNIQ9uW4++INTv89/tZ96BbcKKv6UBwGoCAlGwuNQX/+1LE54ALUTlPp4xT4T8PqbTDDdyFQgk0rA0E4oPkEmLoSysWuV+rdIIWUWERNyZXOsqqdL8KIji0LYF4OoUB9FZIZrR16yigC/W6LV/vVmdn/MRf1FH6eglv1H/8cS//+QWXS6psK2tolK8d5BiWFiP5Vl/ONdl+OsuLCyVXbiDx74mLsb61DWs+Ihzukm1Jo1Y5ZVdmnFuzrdpdKle+rfvIzfqhnN+DwYYwN+Z7majdSIf6O9G6LznQjkVXoV15DHb5H///0fgi0qJtAmupVP/7UsTwAAsJMU0njFdhmR6p9YYJ8EWJC4mW6LahKYiKdhIWZB1M8OKhjlNSOM41AoJAohKkEJuTKKRSAzTvaRRFI7FZyP82zlsSufpvFziIin9T2Pp3zXX/L9ZNuln3dXMIw4NA5I8QFDIDecsyfIHKCEgqSkSYALUaKSVS6mGLcwk+DMF3YEKipFD2SbWVITRAfP94ke5uoYQuAjAiDOTZdkCwIW3+cjH2Yt1FL71VQ4d1axCIxkarn3EZZmdxstbU1JRyKQotH07//gkFPcKI//tSxO6ACqRFT4ewwaF1qmkwwYqkgUNGwaAi2l3/setTmMqPkInCAvBkVi4DoFSRjwowJIzgMVX1mApwzMlVKVv5nF//1X+1buvq3b9LKfv/f6L7sn///T9v6QTV1YY2USQtQghyksT5VGwnBZjpfNLczLLQwyK9XHK5OXA91YWBi1FBwZBpsnAnkbBlCHwz10QiI+XKWIxCMTFT6a5bnQIYKcc6GPO/9tnX2706nesj6q/9f7VLVX/X+lKfxyBB3M1PZ2BH/+bJ2bJPRfF9Qkz/+1LE8wAM5ZlPp6BP4ZQpaLDxljikWTpebEcq2ZiexVgMVqOyaexgjh4cdVuLpo6tDp672ui0+3VzXTPHERtT3PLL1r1G0pFLX+83D9f3/HxzPrXxP9+//af1/9dXX//20R1f/KV/wqyqrdefKawaBr///////MONGEwxAqJCsAQtKR8JQBVBMPWUiCkZmx/QwHPMOJEVUBhRUkbO91nXDyCX5pL7b2xRcMlFYyJ5Eqk3s4+c0gdQKCIWw6IL5tZWJE2pqlafmQuUe1lvVadP8P/7UsTqgA1pO0mnmE9A56oowMMI8BxHcUI6BDtPXla5pjjjR8AcbnEZ3O9SiVb5TK/LU51peHi2v8XY2faFtiohGgsKCJZTJtDi3GGaT80XsH/GL/Ov/rO/pwxvH////6hq5Z5u5dYwCWGxrSlVMRh6iJ0V4isjbiXLQtXUcOVYdEh4kUrFOKjho5saz6O+IWdbszO4sT6+V2RnRXU7JZklUxSEM97sRaqv/9X0axkMVzNKwhiMloapjr/caW6gQIQFh8DZUJB6WABjkPWTlMoW//tSxPWADHWTRYeMUYGtMulynoABrhWMgQChmd+DHKrUZd9fv/LzdrhpLojv3/tubda25mV4i7jW/3NONd/LNObneu2U/qnb5nn+u7O///fd8/9v9lkizXJ6tNTS2mNa7bbbbbbbbaSwLHbRbMwEwCv2SZ0yDwNFBvF+O4q6Jm7XRcdtdi49H0TBdrYYtK6MIxaFWgquNqBScUPJ3FjvJ7zAhEmlSofhHdP1bSwPdD+SDQ6GJADrNi8t7uX7R0Km7Fc3uBFH0gFiw8w8VqHztPn/+1LE7AAVnX9POMeAAVykqreYUAHpsIMOTMJQ1pENzI1LCCOqJqX6VzN60//////T75///hVFRiryS/x6ttANShZk8HQ0sHiUjVMBcjfKSaEGFVEhEXZjoLAMGPe7qdBofOZWsQjMnbRaI5jVO6vOtkNZDish/ZGo7uKHYTEIKtWdcbazzD88iNQLB0XjDFCAoeQfSHQ6i6pVtuiX73/Sp1BN21UI5RIGI3lWX9Swm/D1MKNfkY2UzFwlBGhmguv53KckBfHxaZe0SicGWkM2/f/7UsTIAAxFPUuUwwACVLAr9x6wAZ7MeRjXM+e3KUMmywalFMvNC6xQ09qWuTGXV+cM//P/6eXHKwqGrLWOVHHWe7fGt9t3vq7cTVv/aok5JEjrBflEE+L4saWB0nOFpiqL6uVp0c2ZuvYgjJIkDuGkhRiHY3mGqyk2X+xlazL7yvTeVaKpda+oYG7ighFWuh1guPCckHUxKwqi1FVS3FGr6mUxWa2aMWtdUE00E44EQm+I46uA3MzReB8PQqPxClONLltDDKM5AU/UkDFQxJVb//tSxKoADGDRV7ySgAG1Jir09I3pXrAVgOAqDKnpat41CizxpeBRKKEw2p9NT1zqGK0u91VHYjIv1K6qf+t/K6rtNWBdqLq9ESoBQPBCCnXPjy5QRBV58UEySS1IchZ2w4DwkMWzqmwVFBvfBl4iCqwHLoQByr3hMKlXINkXOqehuxQoAz0upRXFw+tTcr6wD93ZW/iEoi5I4ZBZXEgKScvgtiEtsuR3COE9rmgezG2MjIFUpqQxZnyfQ5DWPVY5/X+/u83bp//22/0q76cAKnj/+1LEn4ALKMlPhgxTAVKKajS2JDCLA8kgBxTKQlA2VpT0ejZhOWEODoEpgOjSJEGXqNYlG7nrDQzRdVh5lRjjrb/3XtGeZCYlOpER4tiKs7LU+p8SgpOz3/9ee+EnyXldesKzbWtNNtaseOdChxYEkKFUAIoEygJHW0pjRNdSb4BGoCS2N7HrYal//SZuNsf1fZmq6w/zGN/zGVkerK1KGBgLl96aGAhXqV/89/7P+SpMQU1FNC4xqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqv/7UsSmgAq4Y1WHpGcg1owogJYMsKqqqqqqqqqqqqqqqqqqqh74FRQjdpIWULCRNShdlYr4p1Cv//irf//ipH/1ini36m///FRaTEFNRTQuMaqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq//tSxL6ACkiXRSYYcIE5ISb0kYpoqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/+1LEtIPEuALlQIRgAAAANIAAAASqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqg==", "data:audio/mpeg;base64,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MyFrFpocv2iVciNqQZQoljgYUZrGaqvY1UgzrV9rs2zN9DfahnQzoYxWR/N+pf3wzajzAVJTvDuz1uo1hJ5I8WAoanYKho9UeEo3kUxBTUU0LjFVVVVVAISalRqgBUBzLWAS0XIwSpgYJglYBlGcNmuvV2cSGbY9UpGs1jkzXC7NdVVViyqUPhrD2//9j40NqJjhKVAQuZlUg0kslusSpdb/+1LE8wAMhKlxh6RngWmVrnD0jSDQeVJNPdvkfEpEjKybZZBKysJLjIxFSCTHMaK01Zb0+gU9lT1aF88r8e7r//lVI//p/8qzjExBTUU0LjFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/7UsTxgA9Zn1qHpGvBXR2qpJGKKFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//tSxOEACwjZK4EYY8CbAGKwAIwAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU="],TX=89.5,TY=12.5,HW=90,HH=87,ROT=22;
var lastSay=-1,sayA=null,shownN=0,offering=false,resuming=false,wt=false,mo=null,acted=false,pTo=0,kt=0,rid='';
var ALLOW_SKIP=true;   /* false: убрать «Пропустить», тогда обучение пройти можно только до конца */
var LOCK=['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend','click','dblclick','contextmenu','keydown','keyup','keypress','wheel'];
var rip=null,scrolling=false,scT=0,dT=[],homed=false;
var box=null,hand=null,bub=null,idx=-1,arm=null,tmr=0,tmr2=0,fin=false,tlOpened=false,wasQ='';
function lsg(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function lss(k,v){try{localStorage.setItem(k,v);}catch(e){}}
function Q(s){return document.querySelector(s);}
function shown(n){if(!n)return false;var r=n.getBoundingClientRect(),v='';try{v=getComputedStyle(n).visibility;}catch(e){}return r.width>0&&r.height>0&&v!=='hidden';}
function still(){return document.body.classList.contains('still')||!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);}
function hh(on){if(hand)hand.classList.toggle('hid',on);if(rip)rip.classList.toggle('hid',on);}   /* рука и кружок под пальцем прячутся вместе */
function pop(n){if(!n||still())return;n.classList.remove('tuPop');void n.offsetWidth;n.classList.add('tuPop');}
/* плавная прокрутка досье к элементу (или к числу): сам человек листать не может, листает обучение.
   Движение делает браузер (scrollTo smooth), скрипт только задаёт цель; возвращает оценку времени в мс (0 — ехать некуда).
   Глобального scroll-behavior нет: обычные pan.scrollTop=… страницы (после выбора пола, «это я» и т.п.) остаются мгновенными */
function pscroll(t){
  var to=t,pr,r,d;
  if(typeof t!=='number'){if(!t)return 0;pr=pan.getBoundingClientRect();r=t.getBoundingClientRect();to=pan.scrollTop+(r.top-pr.top)-Math.max(8,(pan.clientHeight-r.height)/2);}
  to=Math.max(0,Math.min(to,pan.scrollHeight-pan.clientHeight));d=Math.abs(to-pan.scrollTop);pTo=to;
  if(d<3)return 0;
  if(still()){pan.scrollTop=to;return 0;}
  try{pan.scrollTo({top:to,behavior:'smooth'});}catch(e){pan.scrollTop=to;return 0;}
  return Math.min(900,320+d*1.1);}
/* ждём, пока досье доедет до to и остановится (проверка раз в 90 мс, без кадров); на медленном телефоне рука не обгоняет прокрутку */
function settle(to,cb){
  var last=-1,same=0,n=0;
  (function w(){
    var v=Math.round(pan.scrollTop);
    if(v===last)same++;else{same=0;last=v;}
    if(Math.abs(v-to)<2||(n>2&&same>=3)||++n>22){dT.push(setTimeout(cb,40));return;}
    dT.push(setTimeout(w,90));})();}
function clr(){clearTimeout(scT);dT.forEach(clearTimeout);dT=[];
  if(scrolling){try{pan.scrollTo({top:pan.scrollTop,behavior:'instant'});}catch(e){try{pan.scrollTop=pan.scrollTop;}catch(e2){}}}   /* начатая прокрутка не доезжает уже на следующем шаге */
  scrolling=false;if(hand)hand.style.transition='';}
function scrollTo2(t){   /* прокрутить досье к элементу, пока идёт движение, рука спрятана */
  var ms=pscroll(t);if(!ms)return;
  scrolling=true;hh(true);
  settle(pTo,function(){scrolling=false;place();});}
function tuList(name,def,sep){   /* список из CSS-переменной темы (через запятую или пробел); нет переменной — список по умолчанию */
  var v='';try{v=getComputedStyle(document.documentElement).getPropertyValue(name)||'';}catch(e){}
  v=v.replace(/["']/g,'').split(sep).map(function(x){return x.replace(/^\s+|\s+$/g,'');}).filter(Boolean);
  return v.length?v:def;}
function burst(){   /* конфетти в конце: две «хлопушки» с краёв экрана, 36 деталей, только transform и opacity, через 2,7 с убираются */
  if(still()||!box)return;
  var W=window.innerWidth,H=window.innerHeight,r=box.getBoundingClientRect(),sy=Math.round(Math.max(150,Math.min(r.top-10,H*0.62))),
      cols=tuList('--tu-conf',['#d9b36c','#f0d49a','#e0505f','#79b9d7','#7fd49a','#ffffff'],','),em=tuList('--tu-emo',['🎉','✨','🎄','❄️','🎁'],' '),i,p,L,sx,dir,x,pk,fl,rr;
  for(i=0;i<36;i++){
    L=i%2===0;sx=L?8:W-8;dir=L?1:-1;
    p=el('span',i%6===5?'tuCf em':'tuCf',i%6===5?em[Math.floor(i/6)%em.length]:'');
    if(i%6!==5)p.style.background=cols[i%cols.length];
    x=sx+dir*(50+Math.random()*W*0.62);pk=-Math.min(sy-70,130+Math.random()*230);fl=Math.min(H-40,sy+pk+190+Math.random()*230);rr=Math.round(Math.random()*540-270);
    p.style.setProperty('--sx',sx+'px');p.style.setProperty('--sy',sy+'px');
    p.style.setProperty('--x',Math.round(x)+'px');p.style.setProperty('--p',Math.round(sy+pk)+'px');
    p.style.setProperty('--x2',Math.round(x+dir*(20+Math.random()*30))+'px');p.style.setProperty('--y',Math.round(fl)+'px');
    p.style.setProperty('--r',rr+'deg');p.style.setProperty('--r2',(rr*2)+'deg');
    p.style.animationDelay=Math.round(Math.random()*160)+'ms';
    document.body.appendChild(p);}
  setTimeout(function(){var o=document.querySelectorAll('.tuCf'),j;for(j=0;j<o.length;j++)if(o[j].parentNode)o[j].parentNode.removeChild(o[j]);},2700);}
function kbOn(){var q=$('q');return !!q&&(document.activeElement===q||q.value.length>0);}   /* идёт набор в поиске: клавиатура закрывает низ экрана */
function kbPlace(s){   /* подсказка сжимается в строку и встаёт под список результатов, наверх: клавиатура её не закроет, а набираемый текст не пропадает */
  var sb=$('sb'),rs=$('res'),b=(rs&&rs.firstChild?rs:sb).getBoundingClientRect().bottom,lo=sb.getBoundingClientRect().bottom+8,
      vv=window.visualViewport,vh=vv?vv.height:window.innerHeight,h;
  box.className='tuB tu-t';box.style.left=box.style.width=box.style.transform='';
  box.setAttribute('data-kb','1');box.removeAttribute('data-cp');
  bub.x.textContent=(acted&&s.dx)?s.dx:s.kx;
  h=box.getBoundingClientRect().height||64;
  box.style.top=Math.round(Math.max(lo,Math.min(b+8,vh-h-8)))+'px';
  mark(true,sb);hh(true);}
function sheetOpen(){return !!document.querySelector('.sheet.open,.ov');}
function isOpen(){return pan.classList.contains('open');}
function isDossier(){return isOpen()&&!pan.querySelector('.stats.fam');}   /* досье человека, а не окно «Моя семья» */
function goBtn(re){var b=pan.querySelectorAll('.go'),i;for(i=0;i<b.length;i++)if(re.test(b[i].textContent))return b[i];return null;}
function genRow(){var rs=pan.querySelectorAll('.row'),i,b;for(i=0;i<rs.length;i++){b=rs[i].firstChild;if(b&&b.textContent==='Пол для подписей')return rs[i];}return null;}
function randIds(){   /* кого можно показать: не вы, карточка на странице есть и не скрыта (например, лентой времени) */
  var cs=svg.querySelectorAll('.p:not(.gone):not(.tlh)'),out=[],i,id;
  for(i=0;i<cs.length;i++){id=cs[i].getAttribute('data-id');if(id&&id!==ME&&id in P&&cs[i].querySelector('.card'))out.push(id);}
  return out;}
function pickRandom(){   /* вместо «найдите карточку»: само приближаем схему к случайному участнику (не вам), а нажать на него просим человека */
  var a=randIds(),t=window.treeApi;
  rid='';
  if(!a.length||!t)return;
  rid=a[Math.floor(Math.random()*a.length)];
  try{t.focus(rid);}catch(e){rid='';return;}
  scrolling=true;hh(true);   /* пока схема летит к карточке, рука спрятана: покажем её, когда движение закончится */
  dT.push(setTimeout(function(){scrolling=false;place();},1000));}
function ridCard(){return rid?svg.querySelector('.p[data-id="'+rid+'"]>.card'):null;}
function onRid(e){var p=e.target&&e.target.closest&&e.target.closest('.p');return !!p&&!!rid&&p.getAttribute('data-id')===rid;}   /* нажата выбранная карточка */
function selCard(){   /* выбранная карточка, если она на экране и не закрыта досье (подсказку на время проверки прячем) */
  var c=ridCard(),r,e,hv;
  if(!c||!box)return c;
  r=c.getBoundingClientRect();hv=box.style.visibility;box.style.visibility='hidden';
  try{e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);}finally{box.style.visibility=hv;}
  return e&&c.parentNode.contains(e)?c:null;}
function ownDossier(){return !!pan.querySelector('.badge.green');}   /* открыто досье самого человека (метка «ЭТО ВЫ») */
function meMode(){return !ME?'ask':(ME in P?(ownDossier()?'own':'other'):'away');}   /* ask — себя ещё не выбрали; away — выбранного человека на этой странице нет */
function meChip(){   /* рука показывает на «это я» только тому, кто себя ещё не выбрал: иначе нажатие подменило бы его на чужого человека; в остальных случаях — шапка досье */
  var cs=pan.querySelectorAll('.chip'),i;
  if(meMode()==='ask')for(i=0;i<cs.length;i++)if(/^это\s/.test(cs[i].textContent)&&shown(cs[i]))return cs[i];
  return Q('#info .infoHead')||Q('#info');}
function dossierText(){
  var m=meMode(),base='Это досье: родители, супруги, дети, братья и сёстры. На схеме остаётся только его родня, а в карточках видно, кем каждый ему приходится. ';
  if(m==='ask')return base+'Если открыта ваша карточка, нажмите «это я»: подписи родства станут точными. Чужую не отмечайте, просто жмите «Дальше».';
  if(m==='own')return base+'Это ваша карточка: подписи родства считаются от вас, а свой пол можно указать в этом же профиле.';
  if(m==='other')return base+'Вы уже отмечены на схеме, поэтому «это я» на чужой карточке нажимать не нужно: подписи родства считаются от вас.';
  return base+'Вашей карточки на этой странице нет, поэтому «это я» здесь не нажимайте.';}
function dossierAl(e){   /* в досье можно нажимать родню, но «это я / это не я» только тому, кто себя ещё не выбрал */
  var c=e.target&&e.target.closest&&e.target.closest('#info .chip');
  return !!c&&(!/^это\s/.test(c.textContent)||!ME);}
function unfold(){if(pan.classList.contains('mini')){pan.classList.remove('mini');try{syncFold();dock();}catch(e){}}}
function must(s,t){return !!(s.on&&!acted&&t&&!(s.soft&&s.soft()));}   /* шаг с заданием, которое обязательно выполнить; soft — задание, которое не у каждого получится */
function clearQ(){var q=$('q');if(q&&q.value){q.value='';try{q.dispatchEvent(new Event('input',{bubbles:true}));}catch(e){}}try{q.blur();}catch(e){}}
function tgt(s){var t=s.sh&&sheetOpen()?s.sh:(typeof s.sel==='function'?s.sel():s.sel);if(typeof t==='string')t=Q(t);return t&&shown(t)?t:null;}
function clickIn(e,sel){return !!(e.target&&e.target.closest&&e.target.closest(sel));}

var S=[
{k:'Привет!',x:'Я проведу вас по всем разделам страницы за пару минут. Делайте то, на что показывает рука, или жмите «Дальше».',start:1},
{k:'Поиск',x:'Нажмите на строку поиска и начните вводить имя участника: список подскажет, а выбор перенесёт к карточке.',kx:'Введите любое имя или первые буквы: список появится ниже.',dx:'Отлично, поиск работает: список подсказывает участников, а выбор переносит к карточке. Жмите «Дальше».',sel:'#sb',ring:1,lift:14,kb:1,manual:1,on:['input'],ok:function(e){return e.target&&e.target.id==='q'&&e.target.value.length>0;},leave:clearQ},
{k:'Карточка',x:'Я приблизил случайного участника. Нажмите на его карточку, чтобы открыть досье.',sel:selCard,al:onRid,on:['click','pointerup'],ok:onRid,chk:isDossier,skip:function(){return (isDossier()&&!ownDossier())||!randIds().length;},enter:pickRandom},
{k:'Досье',x:dossierText,ring:1,sel:meChip,al:dossierAl,skip:function(){return !isDossier();},enter:function(){pan.scrollTop=0;}},
{k:'Пол для подписей',x:'Выберите пол — и подписи родства станут точными («брат», «сестра»…). Нажмите на любой вариант. Это видно только вам.',sel:function(){var r=genRow();return r&&r.querySelector('.chip');},al:function(e){var r=genRow();return !!(r&&r.contains(e.target)&&e.target.classList&&e.target.classList.contains('chip'));},on:['click'],ok:function(e){var r=genRow();return !!(r&&r.contains(e.target)&&e.target.classList&&e.target.classList.contains('chip'));},skip:function(){return !genRow();},enter:function(){scrollTo2(genRow());}},
{k:'Связь между людьми',ring:1,x:'Кнопка «Показать связь…» в досье показывает цепочку родства между двумя людьми: потом сами нажмёте её, выберете второго человека.',sel:function(){return goBtn(/^Показать связь/);},skip:function(){return !goBtn(/^Показать связь/);},enter:function(){scrollTo2(goBtn(/^Показать связь/));}},
{k:'Семья человека',ring:1,x:'«Показать семью этого человека» открывает родню любого участника так же, как «Моя семья»: если у него есть своя страница династии, я приведу туда. Попробуете сами после обучения.',sel:function(){return goBtn(/^(Показать семью|Моя семья)/);},skip:function(){return !goBtn(/^(Показать семью|Моя семья)/);},enter:function(){scrollTo2(goBtn(/^(Показать семью|Моя семья)/));}},
{k:'Свернуть досье',x:'Стрелка ▾ сворачивает досье, чтобы оно не закрывало схему; нажатие на шапку делает то же самое. Пока досье развёрнуто, миникарта и правая панель кнопок прячутся, а свернёте или закроете его — вернутся. Нажмите ▾.',sel:'#info .fold',al:'#info .fold,#info .infoHead',on:['click'],ok:function(e){return clickIn(e,'#info .fold,#info .infoHead');},chk:function(){return pan.classList.contains('mini');},skip:function(){return !isOpen();},enter:function(){unfold();scrollTo2(0);},leave:function(){if(pan.classList.contains('mini')){var f=Q('#info .fold');if(f)try{f.click();}catch(e){}}}},
{k:'Фильтр',ring:1,x:'Сверху можно оставить всех родственников, только кровных или только не кровных. Выберите вариант.',sel:'#flt',on:['click'],ok:function(e){return clickIn(e,'#flt button');},skip:function(){return !$('flt').classList.contains('on');}},
{k:'Вернуть всех',x:'Нажмите «⌂» в верхней строке: досье закроется и на схеме снова будут все.',sel:'#home',on:['click'],ok:function(e){if(clickIn(e,'#home')){homed=true;return true;}return false;},chk:function(){return !isOpen();},skip:function(){return !isOpen();}},
{k:'Масштаб',x:'В правой панели «+» и «−» меняют масштаб. Ещё можно щипком двумя пальцами или колёсиком мыши, а схему — тянуть пальцем. Сейчас нажмите «+».',sel:'#zin',al:'#zin,#zout',wheel:1,on:['click','wheel'],ok:function(e){return e.type==='wheel'||clickIn(e,'#zin,#zout');}},
{k:'Поколения',x:'В правой панели «▲» и «▼» переносят к соседнему поколению. Нажмите одну из них.',sel:'#gUp',al:'#gUp,#gDown',on:['click'],ok:function(e){return clickIn(e,'#gUp,#gDown');},skip:function(){return !shown($('gUp'));}},
{k:'Всё древо',x:'«⌂» в верхней строке показывает всё древо целиком и сбрасывает выбор. Нажмите «⌂».',sel:'#home',al:'#home',on:['click'],ok:function(e){return clickIn(e,'#home');},skip:function(){return homed;}},
{k:'Найти себя',x:'Кнопка «Найти себя» приближает схему до предела на вашей карточке. Нажмите её. Если вас на этой странице нет, я перенесу вас на вашу.',sel:'#findBtn',on:['click'],ok:function(e){return clickIn(e,'#findBtn');},nav:1,soft:function(){return !ME;},after:1,skip:function(){return !shown($('findBtn'));}},
{k:'Миникарта',x:function(){return $('mm').classList.contains('on')?'Миникарта слева внизу: по ней можно быстро переместиться. Она стоит над легендой и прячется, пока развёрнуто досье.':'Когда схема приближена, слева внизу появляется миникарта: по ней можно быстро переместиться. Пока развёрнуто досье, она прячется.';},sel:function(){return $('mm').classList.contains('on')&&shown($('mm'))?'#mm':null;}},
{k:'Моя семья',x:'«Моя семья» показывает всех ваших родственников в любом колене. Нажмите её: если откроется страница вашей династии, я продолжу рассказ там. На странице вашей собственной династии этой кнопки нет: там остаются «Найти себя» и «Всё древо».',sel:'#meBtn',on:['click'],ok:function(e){return clickIn(e,'#meBtn');},nav:1,soft:function(){return !ME;},after:1,skip:function(){return !shown($('meBtn'));}},
{k:'Общее древо чата',x:'«Всё древо» возвращает со страницы династии на общее древо чата, где видны все участники.',sel:'#allBtn',skip:function(){return !shown($('allBtn'));}},
{k:'Лента событий',x:'«≡» в правой панели — браки, разводы и усыновления от новых к старым. Нажмите её.',sx:'Это лента событий. Посмотрите и нажмите «Закрыть».',sel:'#feedBtn',sh:'#feed .cl',on:['click'],ok:function(e){return clickIn(e,'#feedBtn');},after:1,skip:function(){return !shown($('feedBtn'));}},
{k:'Время',x:'«◷» в правой панели показывает историю древа: как оно росло. Нажмите её.',sel:'#tlBtn',on:['click'],ok:function(e){return clickIn(e,'#tlBtn');},chk:function(){return document.body.classList.contains('tlon');},skip:function(){return !shown($('tlBtn'));},leave:function(){if(document.body.classList.contains('tlon'))tlOpened=true;}},
{k:'Ползунок времени',x:'Тяните ползунок или нажмите ▶: древо будет расти по событиям. Подпись под ним говорит, что случилось.',sel:'#tlRange',al:'#tlRange,#tlPlay',on:['input','click'],ok:function(e){return clickIn(e,'#tlRange,#tlPlay');},skip:function(){return !document.body.classList.contains('tlon');}},
{k:'Закрыть время',x:'Закройте ползунок кнопкой «×», чтобы вернуть обычный вид.',sel:'#tlClose',on:['click'],ok:function(e){return clickIn(e,'#tlClose');},chk:function(){return !document.body.classList.contains('tlon');},skip:function(){return !document.body.classList.contains('tlon');},leave:function(){tlOpened=false;}},
{k:'Легенда',x:'Легенда объясняет линии и значки: родство, брак, усыновление, прежние связи.',sel:'#legend',skip:function(){return !shown($('legend'));}},
{k:'Эффекты',x:'«✦» включает и выключает живые эффекты: рост ветвей и блики. Если устройство тормозит, выключите.',sel:'#fx',skip:function(){return !shown($('fx'));}},
{k:'Звук',x:'«♪» включает и выключает музыку и щелчки.',sel:'#snd',skip:function(){return !shown($('snd'));}},
{k:'Картинка',x:'Кнопка со стрелкой собирает схему в картинку: сохраняется то, что сейчас показано.',sel:'#png',skip:function(){return !shown($('png'));}},
{k:'Помощь',x:'Здесь полная справка, а кнопка «Пройти обучение» в ней запустит меня снова.',sel:'#bHelp'},
{k:'Готово!',x:'Теперь вы знаете все разделы. Приятного пользования!',end:1}
];

/* ── блокировка: пока идёт обучение, работает только то, на что показывает рука (и кнопки смайлика) ── */
function allowed(e){
  var t=e.target,s=S[idx],el;
  if(!t||!t.closest||!s)return true;
  if(t.closest('.tuB,.tuH'))return true;
  if(sheetOpen())return true;            /* окно (выбор себя, пол, лента) открыто само: им можно пользоваться */
  if(e.type==='wheel'&&!t.closest('#tree,#wrap'))return true;   /* лист панелей колёсиком не блокируем */
  if(e.type==='wheel')return !!s.wheel;
  if(s.al){if(typeof s.al==='function'){if(s.al(e))return true;}else if(t.closest(s.al))return true;}
  if(s.on){el=tgt(s);if(el&&el.contains(t))return true;}
  return false;
}
function guard(e){
  if(fin||idx<0||!box||allowed(e))return;
  e.stopImmediatePropagation();
  var k=e.type;
  if(e.cancelable&&(k==='click'||k==='dblclick'||k==='contextmenu'||k==='wheel'||k==='mousedown'||k.indexOf('key')===0))e.preventDefault();
}
function lockOn(){LOCK.forEach(function(t){window.addEventListener(t,guard,true);});}
function lockOff(){LOCK.forEach(function(t){window.removeEventListener(t,guard,true);});}
function say(){   /* случайная реплика смайлика, подряд одна и та же не играет; выключенный «♪» её тоже глушит */
  if(!SAYS.length||lsg('ftsnd')==='off')return;
  var i=Math.floor(Math.random()*SAYS.length);if(SAYS.length>1&&i===lastSay)i=(i+1)%SAYS.length;lastSay=i;
  try{if(sayA)sayA.pause();sayA=new Audio(SAYS[i]);sayA.volume=1;var p=sayA.play();if(p&&p.catch)p.catch(function(){});}catch(e){}
}
function saveGo(k){try{sessionStorage.setItem('fttourgo',Date.now()+','+shownN+','+k);}catch(e){}}   /* «Моя семья» и «Найти себя» могут открыть другую страницу: там продолжим со следующего шага */
function cmp(on){   /* шаг с окном (лента): вместо скрытия подсказка сжимается в одну строку наверху и рука показывает на «Закрыть» */
  var s=S[idx];if(!box||!s)return;
  if(on)box.setAttribute('data-cp','1');else box.removeAttribute('data-cp');
  bub.x.textContent=on?s.sx:(typeof s.x==='function'?s.x():s.x);}
function hold(){   /* окно открыто: подсказка прячется или, если у шага есть своё окно, сжимается */
  var s=S[idx];
  if(s&&s.sh&&Q(s.sh)){box.classList.remove('hid');cmp(true);place();}
  else{box.classList.add('hid');hh(true);}}
function release(){if(box.hasAttribute('data-cp'))cmp(false);if(box.classList.contains('hid')){box.classList.remove('hid');}place();}
function sync(){   /* окно (выбор себя, пол, справка) открыто: подсказку прячем, чтобы не закрывала кнопки окна */
  if(!box||fin)return;
  if(sheetOpen())hold();
  else if(box.classList.contains('hid')||box.hasAttribute('data-cp'))release();
}
function mk(){
  if(box)return;
  document.body.classList.add('tuLk');   /* досье во время обучения листать нельзя: прокручивает только обучение */
  box=el('div','tuB tu-b');box.setAttribute('role','dialog');box.setAttribute('aria-live','polite');
  if(IMG_E){var m=el('img','tuM');m.alt='';m.width=58;m.height=52;m.src=IMG_E;m.onclick=say;box.appendChild(m);}
  var c=el('div','tuC');c.appendChild(el('p','tuK'));c.appendChild(el('p','tuX'));c.appendChild(el('p','tuS'));
  var f=el('div','tuF');f.appendChild(el('span','tuN'));
  var q=el('button','tuQ','Пропустить');q.type='button';q.onclick=function(){finish(false);};f.appendChild(q);
  var n=el('button','tuG','Дальше');n.type='button';n.onclick=function(){next();};f.appendChild(n);
  c.appendChild(f);box.appendChild(c);document.body.appendChild(box);
  if(IMG_H){hand=el('div','tuH hid');var h=el('img');h.alt='';h.src=IMG_H;hand.appendChild(h);document.body.appendChild(hand);rip=el('div','tuR hid');rip.appendChild(el('i'));document.body.appendChild(rip);}
  bub={c:c,k:c.children[0],x:c.children[1],s:c.children[2],n:f.children[0],q:q,g:n};
  try{mo=new MutationObserver(sync);document.querySelectorAll('.sheet').forEach(function(x){mo.observe(x,{attributes:true,attributeFilter:['class']});});}catch(e){mo=null;}
}
function mark(on,t){var o=document.querySelectorAll('.tuOn'),i;for(i=0;i<o.length;i++)o[i].classList.remove('tuOn');if(on&&t)t.classList.add('tuOn');}
function place(){
  if(!box||idx<0)return;
  if(scrolling){hh(true);mark(false);return;}
  var s=S[idx],t=tgt(s),W=window.innerWidth,H=window.innerHeight;
  if(bub&&s.on&&!acted)bub.g.style.display=must(s,t)?'none':'';   /* пока действие не сделано, «Дальше» нет (если цель на экране и задание обязательное) */
  if(s.kb&&kbOn()){kbPlace(s);return;}
  if(box.hasAttribute('data-kb')){box.removeAttribute('data-kb');bub.x.textContent=(acted&&s.dx)?s.dx:(typeof s.x==='function'?s.x():s.x);}
  mark(true,t);
  if(!t){box.className='tuB tu-b';box.style.left=box.style.width=box.style.transform=box.style.top='';hh(true);return;}
  var r=t.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,low=cy>H*0.5,tr={l:r.left,t:r.top,r:r.right,b:r.bottom};
  function rc(x){return {l:x.left,t:x.top,r:x.right,b:x.bottom};}
  function cut(a,b,m){var w=Math.min(a.r+m,b.r)-Math.max(a.l-m,b.l),h=Math.min(a.b+m,b.b)-Math.max(a.t-m,b.t);return w>0&&h>0?w*h:0;}   /* площадь пересечения; m — запас вокруг a */
  function side(l){box.className='tuB '+(l?'tu-t':'tu-b');box.style.left=box.style.width=box.style.transform='';
    if(l){var tb=$('top');box.style.top=box.hasAttribute('data-cp')?'8px':(tb?Math.max(60,Math.round(tb.getBoundingClientRect().bottom+8)):96)+'px';}else box.style.top='';}
  function hits(){return cut(tr,rc(box.getBoundingClientRect()),6)>0;}
  function lay(flip){                           /* подсказка не должна закрывать то, на что указывает рука; flip — с другой стороны */
    if(box.hasAttribute('data-cp')){side(true);return;}   /* сжатая подсказка всегда наверху */
    side(low);
    if(hits()){side(!low);
      if(hits()){side(low);var sl=r.left-22,sr=W-r.right-22;      /* мешает с обеих сторон: сужаем и сдвигаем вбок */
        if(sl>=250){box.style.left='12px';box.style.width=sl+'px';box.style.transform='none';}
        else if(sr>=250){box.style.left=(r.right+10)+'px';box.style.width=sr+'px';box.style.transform='none';}
        else side(!low);}}
    if(flip)side(!box.classList.contains('tu-t'));
  }
  if(!hand){lay(0);return;}
  var inx=r.width>150,iny=r.height>150,X=Math.min(Math.max(cx,r.left+6),r.right-6);
  function hbox(tx,ty,a){                       /* прямоугольник повёрнутой руки: кончик пальца в (tx,ty) */
    var q=a*Math.PI/180,c=Math.cos(q),n=Math.sin(q),cs=[[0,0],[HW,0],[HW,HH],[0,HH]],l=1e9,u=1e9,rr=-1e9,bb=-1e9,i,x,y,px,py;
    for(i=0;i<4;i++){x=cs[i][0]-TX;y=cs[i][1]-TY;px=tx+x*c-y*n;py=ty+x*n+y*c;
      l=Math.min(l,px);rr=Math.max(rr,px);u=Math.min(u,py);bb=Math.max(bb,py);}
    return {l:l,t:u,r:rr,b:bb};
  }
  function pose(d){                             /* d: с какой стороны от цели рука (c — внутри высокой цели, палец вверх) */
    var tx=X,ty,a;
    if(d==='r'){tx=r.left-4+(inx?26:0);ty=Math.min(Math.max(cy,r.top+6),r.bottom-6);a=ROT;}
    else if(d==='u'){ty=r.bottom+4-(iny?26:0);a=ROT-90;}
    else if(d==='c'){ty=r.top+Math.min(r.height*0.4,90);a=ROT-90;}
    else{ty=r.top-4+(iny?26:0);a=ROT+90;}
    return {tx:tx,ty:ty,a:a,b:hbox(tx,ty,a)};
  }
  function away(b){                             /* сколько руки ушло за экран (небольшой запас допускаем) */
    var w=b.r-b.l,h=b.b-b.t,iw=Math.min(b.r,W)-Math.max(b.l,0),ih=Math.min(b.b,H)-Math.max(b.t,0);
    return Math.max(0,w*h-Math.max(0,iw)*Math.max(0,ih)-2000);
  }
  var d0=cy<H*0.3?'u':cx>W*0.7?'r':cy>H*0.55?'d':cy<H*0.5?'u':'d',ds=['u','d','r'],order=[d0],best=null,bs=1e12,k,i,p,sc,bb0;
  for(i=0;i<3;i++)if(ds[i]!==d0)order.push(ds[i]);
  if(iny)order.splice(1,0,'c');
  for(k=0;k<2&&bs>0;k++){                       /* рука не должна лежать на тексте подсказки: другая сторона руки, потом другая сторона подсказки */
    lay(k);
    if(k&&hits())break;
    bb0=rc(box.getBoundingClientRect());
    for(i=0;i<order.length;i++){
      p=pose(order[i]);sc=Math.max(0,cut(p.b,bb0,6)-600)+away(p.b);
      if(sc<bs){bs=sc;best={k:k,p:p};}
      if(!sc)break;
    }
  }
  lay(best.k);
  var px=Math.round(best.p.tx),py=Math.round(best.p.ty);
  if(s.lift)py+=py>cy?-s.lift:s.lift;   /* кончик пальца чуть ближе к самой цели */   /* рука плавно переезжает с места на место, кружок под пальцем показывает, куда нажать */
  var wasHid=hand.classList.contains('hid');   /* рука появляется сразу на месте, а не пролетает с прежнего места */
  if(wasHid)hand.style.transition='none';
  hand.style.transform='translate('+(px-TX)+'px,'+(py-TY)+'px) rotate('+best.p.a+'deg)';
  if(rip){   /* кольцо обводит саму цель; у больших целей (панели, длинные ряды) — маленькое у кончика пальца */
    var big=!s.ring&&(r.width>W*0.8||r.height>H*0.3||r.width*r.height>70000),rw=big?40:Math.round(r.width+14),rh=big?40:Math.round(r.height+14);
    rip.style.width=rw+'px';rip.style.height=rh+'px';rip.style.borderRadius=big?'50%':'14px';
    var ex=big?1.22:Math.min(1.22,1+16/rw),ey=big?1.22:Math.min(1.22,1+16/rh),sx=big?.94:Math.max(.94,1-6/rw),sy=big?.94:Math.max(.94,1-6/rh);
    rip.style.setProperty('--rsx',sx);rip.style.setProperty('--rsy',sy);rip.style.setProperty('--rex',ex);rip.style.setProperty('--rey',ey);
    rip.style.transform=big?'translate('+(px-20)+'px,'+(py-20)+'px)':'translate('+Math.round(r.left-7)+'px,'+Math.round(r.top-7)+'px)';}
  hh(false);hand.style.visibility='';if(rip)rip.style.visibility='';
  if(wasHid){void hand.offsetWidth;hand.style.transition='';}
}
function disarm(){if(arm){arm.t.forEach(function(t){document.removeEventListener(t,arm.f,true);});arm=null;}clearTimeout(tmr);}
function waitSheets(cb,n){
  if(fin||!box)return;
  if(!sheetOpen()){wt=false;if(box&&box.hasAttribute('data-cp'))cmp(false);if(box)box.classList.remove('hid');cb();return;}
  wt=true;if(box)hold();
  if((n||0)>2000){wt=false;finish(false);return;}
  setTimeout(function(){waitSheets(cb,(n||0)+1);},300);
}
function ticked(){acted=true;bub.s.textContent='✓ Отлично!';pop(bub.s);var s0=S[idx];if(s0&&s0.dx&&!box.hasAttribute('data-kb'))bub.x.textContent=s0.dx;
  var m=box&&box.querySelector('.tuM');if(m&&!still()){m.classList.add('jump');setTimeout(function(){m.classList.remove('jump');},650);}
 bub.g.textContent='Дальше';bub.g.style.display='';}
function go(i){
  if(fin||!bub)return;
  disarm();clearTimeout(tmr2);clr();mark(false);
  try{sessionStorage.removeItem('fttourgo');}catch(e){}   /* страница не сменилась: место для продолжения больше не нужно */
  var s=S[idx];if(s&&s.leave)try{s.leave();}catch(e){}
  while(i<S.length&&S[i].skip&&S[i].skip())i++;
  if(i>=S.length){finish(true);return;}
  idx=i;s=S[i];
  if(s.enter)try{s.enter();}catch(e){}
  bub.k.textContent=s.k;bub.x.textContent=typeof s.x==='function'?s.x():s.x;
  if(!s.start&&!s.end)shownN++;       /* считаем показанные шаги: часть шагов пропускается, общее число заранее неизвестно */
  bub.n.textContent=s.start||s.end?'':'Шаг '+shownN;
  acted=false;bub.g.style.display='';
  bub.s.textContent=s.on?(s.soft&&s.soft()?'Можно нажать или пропустить шаг':'Сделайте это, чтобы продолжить'):'';
  bub.q.style.display=(s.end||!ALLOW_SKIP)?'none':'';bub.q.textContent=s.start?'Не сейчас':'Пропустить';
  bub.g.textContent=s.start?'Начать':s.end?'Готово':'Дальше';
  place();tmr2=setTimeout(place,340);
  pop(bub.c);if(s.end)burst();
  say();
  if(s.on){
    var f=function(e){
      if(s.ok&&!s.ok(e))return;
      if(s.nav&&/^https?:/.test(location.protocol))saveGo(s.k);   /* кнопка может увести на другую страницу: запоминаем место до перехода */
      var fire=function(){if(idx!==i||fin||acted)return;disarm();ticked();
        if(s.manual)return;   /* шаг без автоперехода: человек сам жмёт «Дальше» */
        tmr=setTimeout(function(){var nx=function(){go(i+1);};if(s.after)waitSheets(nx);else nx();},750);};
      if(s.chk)setTimeout(function(){if(idx===i&&s.chk())fire();},320);else fire();
    };
    arm={t:s.on,f:f};s.on.forEach(function(t){document.addEventListener(t,f,true);});
  }
}
function next(){if(fin)return;var s=S[idx];if(s&&must(s,tgt(s)))return;   /* шаг с заданием пропустить нельзя */
  if(idx>=S.length-1)finish(true);else go(idx+1);}
function finish(ok){   /* ok: обучение пройдено до конца; иначе оно предложится снова при следующем входе */
  if(fin)return;fin=true;disarm();clearTimeout(tmr2);clr();
  var s=S[idx],shut=document.body.classList.contains('tlon')&&tlOpened;   /* ползунок открыли мы: закроем за собой */
  if(s&&s.leave)try{s.leave();}catch(e){}
  if(shut){try{$('tlClose').click();}catch(e){}}
  clearQ();mark(false);wt=false;
  if(mo){try{mo.disconnect();}catch(e){}mo=null;}
  try{sessionStorage.removeItem('fttourgo');}catch(e){}
  if(sayA){try{sayA.pause();}catch(e){}sayA=null;}
  lockOff();window.removeEventListener('resize',onRes);document.removeEventListener('pointerdown',onDown,true);document.removeEventListener('transitionend',onTr,true);document.removeEventListener('click',onTr,true);
  clearTimeout(kt);document.removeEventListener('focusin',onKb,true);document.removeEventListener('focusout',onKb,true);document.removeEventListener('input',onKb,true);
  if(window.visualViewport)window.visualViewport.removeEventListener('resize',onKb);
  [box,hand,rip].forEach(function(n){if(n&&n.parentNode)n.parentNode.removeChild(n);});
  document.body.classList.remove('tuLk');
  box=hand=rip=bub=null;idx=-1;window.__ftTourOn=false;
  if(ok)lss('fttour2','done');else try{sessionStorage.setItem('fttourskip','1');}catch(e){}
}
var rt=0;function onRes(){clearTimeout(rt);rt=setTimeout(place,150);}   /* и после окончания CSS-переходов панелей */
function onTr(e){if(e.target&&e.target.closest&&e.target.closest('.tuB,.tuH'))return;clearTimeout(rt);rt=setTimeout(place,60);}
function onKb(){clearTimeout(kt);kt=setTimeout(function(){place();kt=setTimeout(place,260);},60);}   /* клавиатура выехала или список изменился */
function onDown(e){if(hand&&e.target&&e.target.closest&&e.target.closest('#tree')){hand.style.visibility='hidden';if(rip)rip.style.visibility='hidden';}}
function calm(){   /* обучение запускают из любого состояния: открыт ползунок времени, идёт выбор второго человека, досье свёрнуто */
  try{if(document.body.classList.contains('tlon')){var c=$('tlClose');if(c)c.click();}}catch(e){}
  try{if(linkFrom)cancelLink();}catch(e){}
  unfold();}
function start(from,cnt){
  if(window.__ftTourOn)return;window.__ftTourOn=true;fin=false;idx=-1;tlOpened=false;homed=false;shownN=cnt||0;wt=false;resuming=false;
  calm();mk();lockOn();window.addEventListener('resize',onRes);document.addEventListener('pointerdown',onDown,true);document.addEventListener('transitionend',onTr,true);document.addEventListener('click',onTr,true);
  document.addEventListener('focusin',onKb,true);document.addEventListener('focusout',onKb,true);document.addEventListener('input',onKb,true);
  if(window.visualViewport)window.visualViewport.addEventListener('resize',onKb);
  go(from||0);
}
function idle(cb){   /* ждём, пока закроются вход и окна (до 10 минут: человек может долго выбирать себя) */
  var n=0;(function w(){if(window.__ftTourOn){resuming=false;return;}if(!sheetOpen()&&!$('intro')){cb();return;}if(++n<1200)setTimeout(w,500);else resuming=false;})();
}
function offer(){
  if(lsg('fttour2')==='done'||window.__ftTourOn||offering||resuming)return;   /* идёт продолжение после перехода на другую страницу: с начала не стартуем */   /* пока не пройдено до конца, предлагаем при каждом входе */
  try{if(sessionStorage.getItem('fttourskip')==='1')return;}catch(e){}
  offering=true;
  var n=0;(function w(){if(window.__ftTourOn){offering=false;return;}
    if(!sheetOpen()&&!$('intro')){offering=false;start();return;}
    if(++n<1200)setTimeout(w,500);else offering=false;})();   /* до 10 минут: человек может долго выбирать себя в окне «Кто вы» */
}
var gb=$('tuGo');if(gb)gb.onclick=function(){sheet(hlp,false);setTimeout(start,60);};
var rg=null;try{rg=sessionStorage.getItem('fttourgo');sessionStorage.removeItem('fttourgo');}catch(e){}
if(rg){var pr=rg.split(','),age=Date.now()-(+pr[0]);   /* пришли с «Моя семья» или «Найти себя» на другую страницу: продолжаем со следующего шага */
  if(age>=0&&age<30000&&pr[2]){resuming=true;idle(function(){var j,at=-1;for(j=0;j<S.length;j++)if(S[j].k===pr[2])at=j+1;if(at<0||at>=S.length){resuming=false;return;}start(at,+pr[1]||0);});}}
window.__ftTour={start:start,offer:offer};
})();
window.__ftReady=true;
})();
