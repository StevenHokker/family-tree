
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
var ptrs={},moved=0,down=null,pinch=0,anim=0,goal=null,vel={x:0,y:0,t:0};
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
  halt();vel={x:0,y:0,t:e.timeStamp};
  ptrs[e.pointerId]={x:e.clientX,y:e.clientY};
  if(Object.keys(ptrs).length===1){moved=0;down=e.target;}else{moved=99;}
  pinch=0;
});
svg.addEventListener('pointermove',function(e){
  var o=ptrs[e.pointerId];if(!o)return;
  var ids=Object.keys(ptrs);
  if(ids.length===1){
    var dx=e.clientX-o.x,dy=e.clientY-o.y;moved+=Math.abs(dx)+Math.abs(dy);
    if(moved>6){var r=svg.getBoundingClientRect();var k=Math.max(vb[2]/r.width,vb[3]/r.height);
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
function focusOn(id){var r=svg.querySelector('.p[data-id="'+id+'"] .card')||svg.querySelector('.p[data-id="'+id+'"] rect');if(!r)return;
  var to=view(+r.getAttribute('x')+r.getAttribute('width')/2,+r.getAttribute('y')+r.getAttribute('height')/2,home[2]/3);
  var far=Math.hypot(to[0]+to[2]/2-vb[0]-vb[2]/2,to[1]+to[3]/2-vb[1]-vb[3]/2)/to[2];
  fly(to,far>1.2&&vb[2]<home[2]*.7?Math.min(.8,far*.25):0);}
function zoom(f){var base=goal||vb,w=Math.min(Math.max(base[2]*f,home[2]/12),home[2]*1.2),k=w/base[2];
  fly([base[0]+base[2]*(1-k)/2,base[1]+base[3]*(1-k)/2,w,base[3]*k]);}
window.treeApi={pick:function(i){if(cur!==i)pick(i);},cur:function(){return cur;},focus:focusOn,zoom:zoom,reset:reset,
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
function filterBar(on){var f=$('flt');f.classList.toggle('on',on);document.body.classList.toggle('flton',on);
  if(on){var t=$('top').getBoundingClientRect();f.style.top=(t.bottom+6)+'px';}}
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
  pan.appendChild(b);dock();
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
  if(id!==ME)famMode=false;pathMode=false;
  click();cancelLink();show(id);draw(id);
}
new MutationObserver(onSel).observe(svg,{attributes:true,attributeFilter:['class'],subtree:true});
bn.onclick=cancelLink;
document.addEventListener('keydown',function(e){if(e.key==='Escape'){cancelLink();}});
if(window.addEventListener)window.addEventListener('resize',function(){dock();filterBar($('flt').classList.contains('on'));});
/* ── поиск ── */
var qi=$('q'),res=$('res');
function runSearch(pick){res.innerHTML='';var v=qi.value.trim().toLowerCase();if(!v)return;
  var f=Object.keys(P).filter(function(i){return NM[i].toLowerCase().indexOf(v)>=0;}).slice(0,6);
  if(!f.length){res.appendChild(el('div','it mu','Никого не нашли'));return;}
  if(pick){res.innerHTML='';qi.value='';qi.blur();go(f[0]);return;}
  var MY=meRoles();
  f.forEach(function(i){var d=el('div','it'+(VIC[i]?' bad':''),NM[i]);var lb=MY[i]||RL[i];if(lb){d.appendChild(el('small',null,' · '+(MY[i]?'вам: ':'')+lb));}
    d.onclick=function(){res.innerHTML='';qi.value='';go(i);};res.appendChild(d);});}
qi.oninput=function(){runSearch(false);};
qi.onkeydown=function(e){if(e.key==='Enter')runSearch(true);};
document.addEventListener('click',function(e){if(!e.target.closest('#sb'))res.innerHTML='';});
/* ── шапка, подвал, легенда ── */
function pl(n,f){var a=n%100,b=n%10;return n+' '+(a>10&&a<20?f[2]:b===1?f[0]:b>1&&b<5?f[1]:f[2]);}
$('brandSub').textContent=META.title||'Семейное древо';
$('foot').textContent='родословная · '+pl(META.gens,['поколение','поколения','поколений'])+' · '+pl(META.people,['человек','человека','человек'])+(META.hidden?' · не показано: '+META.hidden:'');
(function(){var lg=$('legend'),L=META.legend||[];
  [['solid','','Родство'],['heart','pink','Брак'],['dashed','dashed','Усыновление'],['broken','dot','Прежняя связь'],['warn','red','Кровосмесительный брак']].forEach(function(o){
    if(L.indexOf(o[0])<0)return;var k=el('span','key');k.appendChild(el('i','sample '+o[1]));k.appendChild(document.createTextNode(o[2]));lg.appendChild(k);});})();
/* ── режимы, масштаб, поколения ── */
var hlp=$('help');
function sheet(s,on){s.classList.toggle('open',on);}
$('reset').onclick=function(){cancelLink();api.reset();};
$('zin').onclick=function(){api.zoom(1/1.4);};$('zout').onclick=function(){api.zoom(1.4);};$('home').onclick=function(){api.reset();};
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
  var vb=HV.split(' ').map(Number),H=vb[3]||1,n=0;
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
    g.appendChild(f);
  });
  svg.querySelectorAll('.p').forEach(function(g,i){
    var c=g.querySelector('.card'),y=c?+c.getAttribute('y'):0;
    g.style.animationDelay=(Math.max(0,Math.min(1,(y-vb[1])/H))*0.7+(i%4)*0.05)+'s';});
}
function fxApply(){
  document.body.classList.toggle('still',!fxOn||!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches));
  var b=$('fx');b.classList.toggle('off',!fxOn);b.title=fxOn?'Эффекты: выключить':'Эффекты: включить';
  try{if(fxOn)svg.unpauseAnimations();else svg.pauseAnimations();}catch(e){}}
function fxStart(){if(fxOn){buildFx();svg.classList.add('live');}fxApply();}
$('fx').onclick=function(){fxOn=!fxOn;ls('ftfx',fxOn?'on':'off');if(fxOn&&!fxBuilt)buildFx();fxApply();};
/* ── TREE_SITE_V1: «Это я», миникарта, лента событий, ползунок времени ── */
var MEKEY='ftme:'+(location.pathname||'').replace(/[^\/]*$/,''),ME=ls(MEKEY)||'',nt=0;
function notice(t){bn.textContent=t;bn.style.display='block';clearTimeout(nt);nt=setTimeout(function(){if(!linkFrom)bn.style.display='none';},3500);}
function paintMe(){svg.querySelectorAll('.p').forEach(function(g){g.classList.toggle('me',!!ME&&g.getAttribute('data-id')===ME);});}
function setMe(id){ME=id||'';try{if(ME)localStorage.setItem(MEKEY,ME);else localStorage.removeItem(MEKEY);}catch(e){}paintMe();}
function meRoles(){return ME&&ME in P?roles(ME).L:{};}
function meBlock(id){
  var r=el('div','row');
  if(ME===id){r.appendChild(el('span','badge green','ЭТО ВЫ'));
    var u=el('span','chip','это не я');u.onclick=function(){setMe('');var st=pan.scrollTop;show(id);pan.scrollTop=st;};r.appendChild(u);}
  else{
    var L=meRoles()[id];
    if(L){r.appendChild(el('b',null,'Кем приходится вам'));r.appendChild(el('span','chip on',L));}
    var c=el('span','chip',ME&&ME in P?'это я (сменить)':'это я');
    c.onclick=function(){setMe(id);var st=pan.scrollTop;show(id);pan.scrollTop=st;};r.appendChild(c);}
  pan.appendChild(r);
}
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
  var fam=family(ME),L=roles(ME).L,ids=Object.keys(fam);
  head('Моя семья',NM[ME],VIC[ME],INI[ME],PH[ME]);
  var n={b:0,n:0};ids.forEach(function(i){n[fam[i]]++;});
  var st=el('div','stats fam');
  [[ids.length,'родственников'],[Object.keys(walk(ME,kid)).length,'потомков'],[n.b,'кровных'],[n.n,'не кровных']].forEach(function(s){
    var d=el('div','stat');d.appendChild(el('b',null,String(s[0])));d.appendChild(el('small',null,s[1]));st.appendChild(d);});
  pan.appendChild(st);
  [['b','Кровные'],['n','Не кровные']].forEach(function(o){
    if(FLT!=='all'&&FLT!==o[0])return;
    var list=ids.filter(function(i){return fam[i]===o[0];});if(!list.length)return;
    var r=el('div','row fam');r.appendChild(el('b',null,o[1]));
    list.forEach(function(i){var c=el('span','chip k'+o[0],NM[i]+' · '+nameRole(L,i,o[0]));c.onclick=function(){go(i);};r.appendChild(c);});
    pan.appendChild(r);});
  if(!ids.length)pan.appendChild(el('div','row fam','Родственников пока нет'));
  var b=el('button','go','Это не я — выбрать другого');b.onclick=openPick;pan.appendChild(b);dock();}
function openFamily(){
  if(tlOn)tlToggle(false);cancelLink();famMode=true;pathMode=false;
  FLT='all';document.querySelectorAll('#flt button').forEach(function(x){x.classList.toggle('active',x.getAttribute('data-f')==='all');});
  lastId=ME;
  api.pick(ME);
  draw(ME);showFamily();fitView();}
function fillPick(){var box=$('pickList'),v=$('pickQ').value.trim().toLowerCase();box.innerHTML='';
  Object.keys(P).filter(function(i){return NM[i].toLowerCase().indexOf(v)>=0;}).sort(function(a,b){return NM[a].localeCompare(NM[b]);}).slice(0,50).forEach(function(i){
    var d=el('div','ev',NM[i]);d.onclick=function(){setMe(i);sheet($('pick'),false);if(!goDyn(i)){openFamily();gateCheck();}};box.appendChild(d);});}
function openPick(){$('pickQ').value='';fillPick();sheet($('pick'),true);}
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
  if(!DBG[ME]&&g!=='m'&&g!=='f')gateGender();}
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
function gateGender(){
  gateBox('Ваш пол',function(b){
    b.appendChild(el('p',null,'Нужно выбрать, чтобы подписи родства (муж или жена, брат или сестра и так далее) были правильными. Выберите один вариант.'));
    [['m','Мужской'],['f','Женский']].forEach(function(o){var x=el('button','cl',o[1]);x.onclick=function(){ownGender(o[0]);};b.appendChild(x);});});}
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
    var a=el('a','cl','Открыть Telegram и отправить');a.href='tg://msg?text='+encodeURIComponent(cmd);a.style.cssText='text-decoration:none;text-align:center';b.appendChild(a);
    var cp=el('button','cl','Скопировать команду');cp.onclick=function(){copyText(cmd,function(ok){cp.textContent=ok?'Скопировано ✓':'Не вышло скопировать, введите вручную';});};b.appendChild(cp);
    var dn=el('button','cl','Готово');dn.onclick=function(){sheet($('gate'),false);};b.appendChild(dn);});}
/* ── DYNASTY_V1: «Моя семья» открывает готовую лёгкую страницу вашей династии (кровные и супруги).
   Раскладку считает бот заранее, телефон ничего не пересчитывает: только грузит маленькую страницу. ── */
var DYN=META.dyn||{},DYNPAGE=META.dynpage||'';
function goDyn(id){var f=DYN[id];if(!f||f===DYNPAGE)return false;
  try{sessionStorage.setItem('ftin','1');}catch(e){}
  location.replace(f+'.html#me');return true;}
function openMine(){if(goDyn(ME))return;if(ME&&ME in P)openFamily();}
$('meBtn').onclick=function(){
  if(ME&&(DYN[ME]||ME in P)){openMine();return;}
  var onIndex=/(^|\/)(index\.html)?$/.test(location.pathname);
  if(ME&&/^https?:/.test(location.protocol)&&!onIndex){location.replace('index.html#me');return;}
  openPick();
};
if(DYNPAGE){var ab=$('allBtn');ab.style.display='';ab.onclick=function(){try{sessionStorage.setItem('ftin','1');}catch(e){}location.replace('index.html#all');};}
if(location.hash==='#me'&&ME&&ME in P)setTimeout(openFamily,900);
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
if(!EV.length){$('feedBtn').style.display='none';$('tlBtn').style.display='none';}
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
  if(ls('ftseen')===null){ls('ftseen','1');sheet(hlp,true);}else{gateCheck();if(window.__ftTour)window.__ftTour.offer();}
  setTimeout(function(){var i=$('intro');if(i&&i.parentNode)i.parentNode.removeChild(i);},600);}
$('enter').onclick=enter;
try{$('enter').focus();}catch(e){}
var autoIn=false;try{autoIn=(location.hash==='#me'||location.hash==='#all')&&sessionStorage.getItem('ftin')==='1';}catch(e){}
if(autoIn){enter();var again=function(){playBg();document.removeEventListener('pointerdown',again,true);};
  document.addEventListener('pointerdown',again,true);}   /* музыку браузер даёт включить только по касанию */
fxApply();

/* ── обучение: смайлик-проводник и рука (создаётся только при запуске) ── */
(function(){
var IMG_E='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIAAAAByCAMAAACsuinrAAAAwFBMVEX951nNIyT5rxYoDQLnnRxbMxz98Fn5eAT33af+5VP95E/dYhLzoRvv5tf72iT4qB75zydsSCSWaRWsopxvXlTvW1j/AABsJBJgXQK0hxTifQ2dinP/qlXkqVhgNBr3yAfifg5gMxq5dACyqRjEu7P2xQD///I/PwCMdl/mP0R3TSCEXSaqVVX/7KP4xwAAAAD4pyP+51j+/fxhNBv1twrheQ3pR0fnhg/zqBDslw/80gXecwpTKhf71i3//wD7syrvM8waAAAAQHRSTlP5/w//8foTBv+kY/Vd/w+h8f//////ARMD/6r/A/9qnl6hAwT/XQIE//+lpwMO/gD+/f/+/v3//v7+//7+/gH+upbZ+wAAC1xJREFUeNq1m4l6o7gSRhWMlxjvSTt73/TtmZ6Zuxg5liLABt7/raZKYhEgsSQZfZ2kE2Pq8FeVVCow8YeNxHHwx2oyn19fk6MahFzP55OVeiEZdkIyyPrkWRlH04Tk9rP/A4WEmEz+IYApXjsYR3tH04A/A4QzDKE3AJ50BdbltZK64fL/wABH/pp8MQCan8wJUbrHcXQoRxTH0nLJcD0HhOcvBEjQvLr4OD6YR0xKBsAEhOfpVwE4yjxYP7QOjQHzQr7xCwDQ92i+w3rGoDtiIqX7LIDj7+d9zcuIKB1xnO+7RegASBJ/Aq4/DBpxGQsTv2tiIh3yw+UPNI+DlCJAMH4cYAXBR6LDB0aUhyO5XvmTDwJABM2Pm05TxTezH9ANqw8BJHuw33n57GG33W53ruHATAR0w+oDABP/1/Wm6+Ld3elyuYzh3461BCMQ7IcCOP7//9V1+e4WLJ/UuGwNIhRumGM63t/d+/4fd/0AIPs27fYjd3e5nMoxHj+0uGHuF4bv+wB02z/sxrp5KYKJgBQE/7v7/mM8/nFXIzACTP1Vu/0I1D81hpEgJioX/ps763uVwAQwTbrsP5wM9oHANRMQ8iCdBP/GSPBHOwCUfR3xtytirzrGJxPB5gi8YDw/pqoBMSVAu/1oZ7x8KcGJGZNlXKE86XFADPZ/79DfZB/mAszJ7UNzqtpd6oKN7+7sAIn/e0f2X8ymdzvXZeZ37E41DTQnkIb9Vcf0U8T/WJo+bXPTkVW4iD1stUkD4sGqQOJ0JuClNL3bPXSYLsuUJx1BywQyLAAxAgvTaDnqXyK8aFPnj8IHpB6AXSdC070u2jArv8D0ifmo+4DUZ6DuWqPLNAvKr+rKBFPSTs1IkIl3BoAWBzAR9L1UIeBwil+glPa2bE7+j/RDMRXoAD9bMiA49wVgPITDcwAuNCeoGs3/blFgnzjWDGAu7wsgONilQQYQcqYVitnCeP/9hykGEvsUyGjYE4CJc25byYB61FZGx7waQgTaHdALgLEg5PI4GihslOAc1p0w93+aJqK2CKRdAGhb8DPnoVQ8k13+CM8iDFilRlslSRMgaRWgBaCwLVyXmhaDAF8VioFkcThpArQLYAao2FbD9H54d86g4vA4KXetpJ8ANKgDNG3Lwcz8OUO4qUtAegog9HkAbfOGbZsExUuKgWIXYZI8VwGSvWMPMHRAFl15qkNcUfNgZgE0hrOgx1KCHMBfW6d4SsVZsKrva+dtk6B5oDjLfbsOkPhtAlRSuSFslwSNA4hspVUBHH9hFYCF+nxuv66+AMEmS4REV8Bx7TkgODNlRgCjdmr5p6CLNM0SwSkBQABmBTA6QLuuMIQvN7QFQSrRQpoqPhxEnw5JFoIdq1ujwHqTYzu6XJ6eRuPfZk/jy+hG/TFulHCXP5+24+1sOVODZCvCKgeY+g5tWd4NEXCYSVPL0Wh0eXuTlpfj0a0CIIWbsHTbjm5vRvDyNueDA46y3buf5ADggbQFILAC/AYAo5sbderlaKvOP8sPkivxdvT0dpEvP+UAM7Usq0wkshJx7QCBEUCd6Wakxlj5Q/14W+oA8RheloTb2wLgoM3HBAVwaNBSi5maL1WA0e0SfhtnAG/5phQByFYeAASXAmCZVSYrCD4EmPrrNGitcW0xCACX00Uh3NzmMZBHoQK4BQFgbLejP3OAN9VOJfO9gwCwGXNp75K3AgAxAPXlJdchdzLJAYIDmwHAeJSrkI2N5gOCIUiHAsze8iy44C7johhmFYCISIAbyYhHlADxIQ/DRAKs0w8CvN2ORnKbIWUYl0GmAHAFny0l4+k0Gi0LAKKqQzJPVj7Z+447WIH8XDIIZONFv8JZVgKfgwhQwQdIUESIAiC5DwgshHQwQHEqkEBu/cHNpYECALZFS/TTGA9YVgCKPCA4C1lquR4ASwww6WHtApcZwAbqiFk2XWkRoIIkb2ASTMKhABvN2K2aivTzL4sanHIOBMun21vt+pVEsfLBikgPGIvJljsS+tmWNzc3ldMXMxHsyInwXrLDYNQBYJOUfB4ATz0rhrSi78Wo57ouFIJZFfvyMluqIFFlCaShDIEWgMA2D4HZlxc8ued553yAGfclDLSmAMVqPBsCa1Ku5r2UyCAgKgTsaWBaC+Ll7MWV5+ICTg41BpMDq40QS3ahtyWEaO4nwgPzqCwNSeLatzRqNawDqB2JwB2fRTf9z8ejK5rrC3YOEID4xLFvaSwAclfQO2bqChSZhAAwE3wAgA0KWEKMNWUOMCELSlt9YKwH7AP8E9YE4MYTEAUwJyoJ7BL0bw7l0VEFIBCSgalzeaZyLiTroqofUhOaNxCYFazeHYRwPTcRcKmSc2EJYJGA8bCX+RCvvSl3TCAGw6YKmwLA7QA4GMtyw9UL2JsYYAnlmDi8ForH9MzqABYC0Q3AQHy5NcpgYcYrdvNoCQCQsAJAOdvgRKADBBZtu9IgwO6BHLCNC/C7QCJWAnAB27cKwdHlLK4DmCXoDIJQ6x5AJITUFaoTEbI4PpIUQuOM+uibzBinpyYA7b85tG1es0VB9iH4WdA0xW6OahuGZUbHBC5LAaxplwRBI7d6ToxMb9BVw4mkABPX0rCFgAeDpsOKIAbWmBAM1wwgpZ1OwClmwPqjbilYWi740BGkJro1ljPhotblaJlj1drfyREdQs+7uvKCyPioT0qhhpFOjeVa4HS12fKGiKxncNh9Lq0H/Coboel2eupB0gZF83xCVm4fgqLTE4S2rGSyOy88afv9/du3qysWNW5rYf7rd5WdvCTrTUBtWQnzoJdbxwEEHsyJlQ4nAAi9XMOSzF+ktK8XVFPKLAGjunVJULhCX4W1d2dFqdOj3Vr0rO0SUAR418e3d7SO37UYTLX6Ru7NyHPTB9aVOZPAWGMFzL2qERQcZWrFLtduIYEHfhLHJIElG1lrFATvRgKIBVEEYqyHAIF9yTN2SAwStIpgluBw8N6vDAgVgE1ZXzECAjzLFo3Tr+9eElgkCN/fr4qhA/AcIKJFCAQpNksnqktmlMBaJLZI8FeJoGeDF5XLdRHR+NSl7BH5e8dx6QARAMEigVeYrUigAWQhgDqWfULZqjWPwFqrGyXgVzpBLgROidUSG+wHhKx+JVq3nA5DMEsQGQiu5ITEtG0WXj5EQHbPpLhhQQchWHYLSFBJgwzCy84RioOqltLing3xOwmMCBbfRGGN4C80H2glibpnsandM5INYzelve/D2IsB5tXnAq9unqbrSf2ume//23fWLQS0f0EkKmn4Laybp3ShPWiq37wGN7Qh0KDfxjw6ZEWBHEVdlJtP144/TUyP8SSQjut2BPAF64UQcMXg8dp6nroLzHvLs2QgQjeCVKJHYSi3CHppGgo07/j7xP44X5IhdDLgPTrcgAyp1kOO5uvPWhPDpxicRT8G3IxaUiQ0NCU24hHOnXQ+Uyo/SNGTQdgAAl6rBVUx4iT7Pk/VJhITGGCNaqcQ3Lpsho22SEy54097PtY7deSRziKjsGCEcttr3E7FFLam1b+kfNEbQOqQHeyAFmu5YKdpHcUaBLgDALrPACghnJ95igIH6AHD1R6cCGVnxAgAO3BReWUzxAU1CqcWvE4+Fq0S8Ip3QBKYBD78MZ8kSZTN+8o5XmUiGMPwSLmOFhFIw+nnPmml00xxOI7/KAmYDSDQf118GUBJcj+1EURH+ULZGBSP+6n/1QBQ1CNBaFiuj5iHBQDYN4Xg5wHw/vMrti5qj3FFhHIJxrJ9sBCvUHP8AwA+6DpdgzHZP8mWyc0GZunHVw+ckKqejOBm+18AINe36eLR45IiG9xbZGCh68Kv7tTykaOvAPATvLbp9PX1ETE497zHbOFVYPDrve0jT38DUKrRHKcUJN8AAAAASUVORK5CYII=',IMG_H='data:image/png;base64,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',TX=89.5,TY=12.5,ROT=22;
var box=null,hand=null,bub=null,idx=-1,arm=null,tmr=0,tmr2=0,fin=false,tlOpened=false,wasQ='';
function lsg(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function lss(k,v){try{localStorage.setItem(k,v);}catch(e){}}
function Q(s){return document.querySelector(s);}
function shown(n){if(!n)return false;var r=n.getBoundingClientRect();return r.width>0&&r.height>0;}
function sheetOpen(){return !!document.querySelector('.sheet.open,.ov');}
function isOpen(){return pan.classList.contains('open');}
function genRow(){var rs=pan.querySelectorAll('.row'),i,b;for(i=0;i<rs.length;i++){b=rs[i].firstChild;if(b&&b.textContent==='Пол для подписей')return rs[i];}return null;}
function pickCard(){
  var W=window.innerWidth,H=window.innerHeight,best=null,bd=1e12,cs=svg.querySelectorAll('.p:not(.gone):not(.tlh)>.card'),i,r,d;
  for(i=0;i<cs.length;i++){r=cs[i].getBoundingClientRect();
    if(r.width<20||r.left<4||r.right>W-4||r.top<120||r.bottom>H-120)continue;
    d=Math.abs(r.left+r.width/2-W/2)+Math.abs(r.top+r.height/2-H/2);if(d<bd){bd=d;best=cs[i];}}
  return best;}
function clearQ(){var q=$('q');if(q&&q.value){q.value='';try{q.dispatchEvent(new Event('input',{bubbles:true}));}catch(e){}}try{q.blur();}catch(e){}}
function tgt(s){var t=typeof s.sel==='function'?s.sel():s.sel;if(typeof t==='string')t=Q(t);return t&&shown(t)?t:null;}
function clickIn(e,sel){return !!(e.target&&e.target.closest&&e.target.closest(sel));}

var S=[
{k:'Привет!',x:'Я проведу вас по всем разделам страницы за пару минут. Делайте то, на что показывает рука, или жмите «Дальше».',start:1},
{k:'Поиск',x:'Начните вводить имя участника: список подскажет, а выбор перенесёт к его карточке.',sel:'#sb',on:['input'],ok:function(e){return e.target&&e.target.id==='q'&&e.target.value.length>0;},leave:clearQ},
{k:'Карточка',x:'Нажмите на любую карточку на схеме.',sel:pickCard,on:['click','pointerup'],chk:isOpen,skip:isOpen},
{k:'Досье',x:'Это досье: родители, супруги, дети, братья и сёстры. На схеме остаётся только его родня, а в карточках видно, кем каждый ему приходится. Панель можно листать.',sel:'#info',skip:function(){return !isOpen();}},
{k:'Пол для подписей',x:'Выберите пол — и подписи родства станут точными («брат», «сестра»…). Нажмите на любой вариант. Это видно только вам.',sel:function(){var r=genRow();return r&&r.querySelector('.chip');},on:['click'],ok:function(e){var r=genRow();return !!(r&&r.contains(e.target)&&e.target.classList&&e.target.classList.contains('chip'));},skip:function(){return !genRow();},enter:function(){var r=genRow();if(r&&r.scrollIntoView)try{r.scrollIntoView({block:'nearest'});}catch(e){}}},
{k:'Связь между людьми',x:'Кнопка «Показать связь…» в досье: нажмите её, затем на втором человеке, и схема покажет цепочку родства.',sel:'#info .go',skip:function(){return !Q('#info .go');},enter:function(){var b=Q('#info .go');if(b&&b.scrollIntoView)try{b.scrollIntoView({block:'nearest'});}catch(e){}}},
{k:'Фильтр',x:'Сверху можно оставить всех родственников, только кровных или только не кровных. Выберите вариант.',sel:'#flt',on:['click'],ok:function(e){return clickIn(e,'#flt button');},skip:function(){return !$('flt').classList.contains('on');}},
{k:'Вернуть всех',x:'Нажмите на пустое место схемы или на ↺, чтобы снова показать всех.',sel:'#reset',on:['click','pointerup'],chk:function(){return !isOpen();},skip:function(){return !isOpen();}},
{k:'Масштаб',x:'«+» и «−» меняют масштаб. Ещё можно щипком двумя пальцами или колёсиком мыши, а схему — тянуть пальцем. Нажмите «+».',sel:'#zin',on:['click','wheel'],ok:function(e){return e.type==='wheel'||clickIn(e,'#zin,#zout');}},
{k:'Поколения',x:'«▲» и «▼» переносят к соседнему поколению. Нажмите одну из них.',sel:'#gUp',on:['click'],ok:function(e){return clickIn(e,'#gUp,#gDown');},skip:function(){return !shown($('gUp'));}},
{k:'Всё древо',x:'«⌂» показывает всё древо целиком, «↺» сбрасывает вид. Нажмите «⌂».',sel:'#home',on:['click'],ok:function(e){return clickIn(e,'#home,#reset');}},
{k:'Миникарта',x:function(){return $('mm').classList.contains('on')?'Миникарта слева внизу: нажмите на неё или потяните, чтобы быстро переместиться.':'Когда схема приближена, слева внизу появляется миникарта: по ней можно быстро переместиться.';},sel:function(){return $('mm').classList.contains('on')?'#mm':null;}},
{k:'Моя семья',x:'«Моя семья» показывает всех ваших родственников в любом колене. В первый раз выберите себя из списка, это запомнится в браузере. Нажмёте позже.',sel:'#meBtn',skip:function(){return !shown($('meBtn'));}},
{k:'Лента событий',x:'«≡» — браки, разводы и усыновления от новых к старым. Откройте ленту и закройте её.',sel:'#feedBtn',on:['click'],ok:function(e){return clickIn(e,'#feedBtn');},after:1,skip:function(){return !shown($('feedBtn'));}},
{k:'Время',x:'«◷» показывает, как древо росло. Нажмите её.',sel:'#tlBtn',on:['click'],ok:function(e){return clickIn(e,'#tlBtn');},chk:function(){return document.body.classList.contains('tlon');},skip:function(){return !shown($('tlBtn'));},leave:function(){if(document.body.classList.contains('tlon'))tlOpened=true;}},
{k:'Ползунок времени',x:'Тяните ползунок или нажмите ▶: древо будет расти по событиям. Подпись под ним говорит, что случилось.',sel:'#tlRange',on:['input','click'],ok:function(e){return clickIn(e,'#tlRange,#tlPlay');},skip:function(){return !document.body.classList.contains('tlon');}},
{k:'Закрыть время',x:'Закройте ползунок кнопкой «×», чтобы вернуть обычный вид.',sel:'#tlClose',on:['click'],ok:function(e){return clickIn(e,'#tlClose');},chk:function(){return !document.body.classList.contains('tlon');},skip:function(){return !document.body.classList.contains('tlon');},leave:function(){tlOpened=false;}},
{k:'Легенда',x:'Легенда объясняет линии и значки: родство, брак, усыновление, прежние связи.',sel:'#legend',skip:function(){return !shown($('legend'));}},
{k:'Эффекты',x:'«✦» включает и выключает живые эффекты: рост ветвей и блики. Если устройство тормозит, выключите.',sel:'#fx',skip:function(){return !shown($('fx'));}},
{k:'Звук',x:'«♪» включает и выключает музыку и щелчки.',sel:'#snd',skip:function(){return !shown($('snd'));}},
{k:'Картинка',x:'Кнопка со стрелкой собирает схему в картинку: сохраняется то, что сейчас показано.',sel:'#png',skip:function(){return !shown($('png'));}},
{k:'Помощь',x:'Здесь полная справка, а кнопка «Пройти обучение» в ней запустит меня снова.',sel:'#bHelp'},
{k:'Готово!',x:'Теперь вы знаете все разделы. Приятного пользования!',end:1}
];

function mk(){
  if(box)return;
  box=el('div','tuB tu-b');box.setAttribute('role','dialog');box.setAttribute('aria-live','polite');
  if(IMG_E){var m=el('img','tuM');m.alt='';m.width=58;m.height=52;m.src=IMG_E;box.appendChild(m);}
  var c=el('div','tuC');c.appendChild(el('p','tuK'));c.appendChild(el('p','tuX'));c.appendChild(el('p','tuS'));
  var f=el('div','tuF');f.appendChild(el('span','tuN'));
  var q=el('button','tuQ','Пропустить');q.type='button';q.onclick=function(){finish();};f.appendChild(q);
  var n=el('button','tuG','Дальше');n.type='button';n.onclick=function(){next();};f.appendChild(n);
  c.appendChild(f);box.appendChild(c);document.body.appendChild(box);
  if(IMG_H){hand=el('div','tuH hid');var h=el('img');h.alt='';h.src=IMG_H;hand.appendChild(h);document.body.appendChild(hand);}
  bub={k:c.children[0],x:c.children[1],s:c.children[2],n:f.children[0],q:q,g:n};
}
function mark(on,t){var o=document.querySelectorAll('.tuOn'),i;for(i=0;i<o.length;i++)o[i].classList.remove('tuOn');if(on&&t)t.classList.add('tuOn');}
function place(){
  if(!box||idx<0)return;
  var s=S[idx],t=tgt(s),W=window.innerWidth,H=window.innerHeight;
  mark(true,t);
  if(!t){box.className='tuB tu-b';if(hand)hand.classList.add('hid');return;}
  var r=t.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,low=cy>H*0.5;
  function side(l){box.className='tuB '+(l?'tu-t':'tu-b');box.style.left=box.style.width=box.style.transform='';
    if(l){var tb=$('top');box.style.top=(tb?Math.max(60,Math.round(tb.getBoundingClientRect().bottom+8)):96)+'px';}else box.style.top='';}
  function hits(){var b=box.getBoundingClientRect();return b.left<r.right+6&&b.right>r.left-6&&b.top<r.bottom+6&&b.bottom>r.top-6;}
  side(low);                                    /* подсказка не должна закрывать то, на что указывает рука */
  if(hits()){side(!low);
    if(hits()){side(low);var sl=r.left-22,sr=W-r.right-22;      /* мешает с обеих сторон: сужаем и сдвигаем вбок */
      if(sl>=250){box.style.left='12px';box.style.width=sl+'px';box.style.transform='none';}
      else if(sr>=250){box.style.left=(r.right+10)+'px';box.style.width=sr+'px';box.style.transform='none';}
      else side(!low);}}
  if(!hand)return;
  var d=cy<H*0.3?'u':cx>W*0.7?'r':cy>H*0.55?'d':cy<H*0.5?'u':'d',inx=r.width>150,iny=r.height>150,tx,ty,a;
  if(d==='r'){tx=r.left-4+(inx?26:0);ty=Math.min(Math.max(cy,r.top+6),r.bottom-6);a=ROT;}
  else if(d==='u'){tx=Math.min(Math.max(cx,r.left+6),r.right-6);ty=r.bottom+4-(iny?26:0);a=ROT-90;}
  else{tx=Math.min(Math.max(cx,r.left+6),r.right-6);ty=r.top-4+(iny?26:0);a=ROT+90;}
  hand.style.transform='translate('+Math.round(tx-TX)+'px,'+Math.round(ty-TY)+'px) rotate('+a+'deg)';
  hand.classList.remove('hid');hand.style.visibility='';
}
function disarm(){if(arm){arm.t.forEach(function(t){document.removeEventListener(t,arm.f,true);});arm=null;}clearTimeout(tmr);}
function waitSheets(cb,n){
  if(!sheetOpen()){if(box)box.classList.remove('hid');cb();return;}
  if(box)box.classList.add('hid');if(hand)hand.classList.add('hid');
  if((n||0)>200){finish();return;}
  setTimeout(function(){waitSheets(cb,(n||0)+1);},300);
}
function ticked(){bub.s.textContent='✓ Отлично!';bub.g.textContent='Дальше';}
function go(i){
  disarm();clearTimeout(tmr2);
  var s=S[idx];if(s&&s.leave)try{s.leave();}catch(e){}
  while(i<S.length&&S[i].skip&&S[i].skip())i++;
  if(i>=S.length){finish();return;}
  idx=i;s=S[i];
  if(s.enter)try{s.enter();}catch(e){}
  bub.k.textContent=s.k;bub.x.textContent=typeof s.x==='function'?s.x():s.x;
  bub.n.textContent=s.start||s.end?'':(i+1)+' / '+S.length;
  bub.s.textContent=s.on?'Сделайте это — и я пойму':'';
  bub.q.style.display=s.end?'none':'';bub.q.textContent=s.start?'Не сейчас':'Пропустить';
  bub.g.textContent=s.start?'Начать':s.end?'Готово':'Дальше';
  place();tmr2=setTimeout(place,340);
  if(s.on){
    var f=function(e){
      if(s.ok&&!s.ok(e))return;
      var fire=function(){if(idx!==i||fin)return;disarm();ticked();
        tmr=setTimeout(function(){var nx=function(){go(i+1);};if(s.after)waitSheets(nx);else nx();},750);};
      if(s.chk)setTimeout(function(){if(idx===i&&s.chk())fire();},320);else fire();
    };
    arm={t:s.on,f:f};s.on.forEach(function(t){document.addEventListener(t,f,true);});
  }
}
function next(){if(fin)return;if(idx>=S.length-1)finish();else go(idx+1);}
function finish(){
  if(fin)return;fin=true;disarm();clearTimeout(tmr2);
  var s=S[idx],shut=document.body.classList.contains('tlon')&&tlOpened;   /* ползунок открыли мы: закроем за собой */
  if(s&&s.leave)try{s.leave();}catch(e){}
  if(shut){try{$('tlClose').click();}catch(e){}}
  clearQ();mark(false);
  window.removeEventListener('resize',onRes);document.removeEventListener('pointerdown',onDown,true);document.removeEventListener('transitionend',onTr,true);
  [box,hand].forEach(function(n){if(n&&n.parentNode)n.parentNode.removeChild(n);});
  box=hand=bub=null;idx=-1;lss('fttour','1');window.__ftTourOn=false;
}
var rt=0;function onRes(){clearTimeout(rt);rt=setTimeout(place,150);}   /* и после окончания CSS-переходов панелей */
function onTr(e){if(e.target&&e.target.closest&&e.target.closest('.tuB,.tuH'))return;clearTimeout(rt);rt=setTimeout(place,60);}
function onDown(e){if(hand&&e.target&&e.target.closest&&e.target.closest('#tree'))hand.style.visibility='hidden';}
function start(){
  if(window.__ftTourOn)return;window.__ftTourOn=true;fin=false;idx=-1;tlOpened=false;
  mk();window.addEventListener('resize',onRes);document.addEventListener('pointerdown',onDown,true);document.addEventListener('transitionend',onTr,true);
  go(0);
}
function offer(){
  if(lsg('fttour')!==null||window.__ftTourOn)return;lss('fttour','1');
  var n=0;(function w(){if(window.__ftTourOn)return;if(!sheetOpen()&&!$('intro')){start();return;}if(++n<120)setTimeout(w,500);})();
}
var gb=$('tuGo');if(gb)gb.onclick=function(){sheet(hlp,false);setTimeout(start,60);};
window.__ftTour={start:start,offer:offer};
})();
window.__ftReady=true;
})();
