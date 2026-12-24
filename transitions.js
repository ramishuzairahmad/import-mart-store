(function(){
'use strict';
var HOME='https://importmart.onrender.com/';
function canonical(){var id=new URLSearchParams(location.search).get('product');var href=(id&&/^\d+$/.test(id))?HOME+'?product='+id:HOME;var l=document.querySelector('link[rel="canonical"]');if(!l){l=document.createElement('link');l.rel='canonical';document.head.appendChild(l);}if(l.href!==href)l.href=href;}
canonical();
['pushState','replaceState'].forEach(function(k){var o=history[k];history[k]=function(){var r=o.apply(this,arguments);setTimeout(canonical,0);return r;};});
addEventListener('popstate',canonical);
var lastUrl=location.href;setInterval(function(){if(location.href!==lastUrl){lastUrl=location.href;canonical();}},500);
var fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
var reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
if(reduced)return;
var lastClick={x:innerWidth/2,y:80};
document.addEventListener('pointerdown',function(e){lastClick={x:e.clientX,y:e.clientY};},true);
function once(el,key){if(el.dataset[key])return false;el.dataset[key]='1';return true;}
function magnetic(el){
 if(!fine||!once(el,'imMag'))return;
 if(el.closest('[aria-label="Categories"]'))return;
 var label=(el.getAttribute('aria-label')||el.textContent||'').trim();
 if(/save|saved|favourite|favorite/i.test(label)||label.length<2)return;
 el.classList.add('im-magnetic');
 el.addEventListener('pointermove',function(e){var r=el.getBoundingClientRect();var x=(e.clientX-r.left)/r.width-.5;var y=(e.clientY-r.top)/r.height-.5;el.style.setProperty('--im-mx',(x*6)+'px');el.style.setProperty('--im-my',(y*4)+'px');});
 el.addEventListener('pointerleave',function(){el.style.setProperty('--im-mx','0px');el.style.setProperty('--im-my','0px');});
}
function movePill(box,btn){
 if(!box||!btn)return;
 box.style.setProperty('--im-pill-x',btn.offsetLeft+'px');
 box.style.setProperty('--im-pill-y',btn.offsetTop+'px');
 box.style.setProperty('--im-pill-w',btn.offsetWidth+'px');
 box.style.setProperty('--im-pill-h',btn.offsetHeight+'px');
 box.style.setProperty('--im-pill-o','1');
}
function tabs(box){
 if(!once(box,'imTabs')){var a=box.querySelector('[aria-pressed="true"],.active,.selected');if(a)movePill(box,a);return;}
 box.classList.add('im-tabs');
 box.addEventListener('click',function(e){var b=e.target.closest('button');if(b)movePill(box,b);});
 var a=box.querySelector('[aria-pressed="true"],.active,.selected')||box.querySelector('button');
 requestAnimationFrame(function(){movePill(box,a);});
}
function heart(el){
 if(!once(el,'imHeart'))return;el.classList.add('im-heart');
 el.addEventListener('click',function(){el.classList.remove('im-liquid');void el.offsetWidth;el.classList.add('im-liquid');setTimeout(function(){el.classList.remove('im-liquid');},650);});
}
function tilt(card){
 if(!fine||!once(card,'imTilt'))return;card.classList.add('im-tilt');
 var lx=0,ly=0,lt=0;
 card.addEventListener('pointermove',function(e){var r=card.getBoundingClientRect();var now=performance.now();var dt=Math.max(now-lt,16);var vx=Math.max(-1,Math.min(1,(e.clientX-lx)/dt));var vy=Math.max(-1,Math.min(1,(e.clientY-ly)/dt));lx=e.clientX;ly=e.clientY;lt=now;var x=(e.clientX-r.left)/r.width-.5;var y=(e.clientY-r.top)/r.height-.5;card.style.setProperty('--im-ry',((x*6)+(vx*2))+'deg');card.style.setProperty('--im-rx',((-y*5)-(vy*1.5))+'deg');card.style.setProperty('--im-ty','-2px');});
 card.addEventListener('pointerleave',function(){card.style.setProperty('--im-rx','0deg');card.style.setProperty('--im-ry','0deg');card.style.setProperty('--im-ty','0px');});
}
function enter(card,i){
 if(!once(card,'imEnter'))return;
 card.style.setProperty('--im-delay',((i%6)*40)+'ms');card.classList.add('im-enter');
 setTimeout(function(){card.classList.remove('im-enter');},900);
}
function origin(el){
 var r=el.getBoundingClientRect();if(!r.width)return;
 el.style.setProperty('--im-ox',Math.max(0,Math.min(100,(lastClick.x-r.left)/r.width*100))+'%');
 el.style.setProperty('--im-oy',Math.max(0,Math.min(100,(lastClick.y-r.top)/r.height*100))+'%');
 el.classList.remove('im-origin');void el.offsetWidth;el.classList.add('im-origin');
 setTimeout(function(){el.classList.remove('im-origin');},450);
}
function enhance(root){
 root=root&&root.querySelectorAll?root:document;
 root.querySelectorAll('header button,header a,article button').forEach(magnetic);
 root.querySelectorAll('[aria-label="Categories"]').forEach(tabs);
 root.querySelectorAll('button[aria-label*="Save" i],button[aria-label*="Saved" i],button[aria-label*="favourite" i],button[aria-label*="favorite" i]').forEach(heart);
 root.querySelectorAll('article').forEach(function(c,i){enter(c,i);tilt(c);});
 root.querySelectorAll('input[type="search"],input[placeholder*="Search" i]').forEach(function(inp){
  if((!inp.checkVisibility||inp.checkVisibility())&&once(inp,'imSearch')){inp.classList.add('im-search-expand');setTimeout(function(){inp.classList.remove('im-search-expand');},500);}
 });
 document.querySelectorAll('.modal.open .modal-card,.drawer.open,dialog[open],details[open]').forEach(function(el){
  if(el.getClientRects().length&&once(el,'imOrigin'))origin(el);
 });
 root.querySelectorAll('details').forEach(function(d){
  if(once(d,'imDetails'))d.addEventListener('toggle',function(){if(d.open)origin(d);});
 });
}
function start(){
 enhance(document);
 document.addEventListener('click',function(){setTimeout(function(){enhance(document);},60);setTimeout(function(){enhance(document);},300);});
 new MutationObserver(function(ms){ms.forEach(function(m){m.addedNodes.forEach(function(n){if(n.nodeType===1){enhance(n.parentNode||document);}});});}).observe(document.body,{childList:true,subtree:true});
 addEventListener('resize',function(){document.querySelectorAll('[aria-label="Categories"]').forEach(function(b){var a=b.querySelector('[aria-pressed="true"],.active,.selected');if(a)movePill(b,a);});});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
