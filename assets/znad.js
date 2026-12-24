/* Znad's moving portrait, used by assistant.js. mount(box) draws it; one state is shared by every copy on the page.
   The picture is in layers (body, head, two brows); the eyes, lids and mouth are drawn here.
   States: idle, listen (typing), think, talk, happy, sorry. */
(function(){"use strict";
var base=new URL("assistant/",document.currentScript.src).href,all=[],n=0,state="idle",look={x:0,y:0},goal={x:0,y:0},raf=0,back=0;
var calm=matchMedia("(prefers-reduced-motion:reduce)");
var L="M378 320C383 306 394 299 410 298C426 297 437 304 441 317C440 327 429 334 412 334C395 334 383 329 378 320Z";
var R="M505 317C509 304 518 297 534 296C551 295 565 304 570 319C565 328 554 333 537 333C520 333 509 327 505 317Z";
function eye(id,g,d,cx,cy,side){return '<clipPath id="'+id+'"><path d="'+d+'"/></clipPath><g clip-path="url(#'+id+')"><path d="'+d+'" fill="'+(side?'#e6ddd8':'#c9bcc0')+'"/><g class="zr-iris"><circle cx="'+cx+'" cy="'+cy+'" r="19.5" fill="#2a1a12"/><circle cx="'+cx+'" cy="'+(cy+2)+'" r="16.5" fill="url(#'+g+')"/><circle cx="'+cx+'" cy="'+cy+'" r="10.5" fill="#0c0705"/><circle cx="'+(cx+8)+'" cy="'+(cy-8)+'" r="4.6" fill="#fff" opacity=".9"/></g><path d="'+d+'" fill="none" stroke="#1d0f0c" stroke-opacity=".35" stroke-width="7"/><g class="zr-lid"><rect x="'+(cx-45)+'" y="'+(cy-64)+'" width="90" height="46" fill="'+(side?'#c98f74':'#8f5a4b')+'"/><rect x="'+(cx-45)+'" y="'+(cy-20)+'" width="90" height="4" fill="#1d0f0c"/></g></g>'}
function mount(box){var u="zr"+(++n),r=document.createElement("span");r.className="zr";r.setAttribute("aria-hidden","true");r.dataset.s=state;
r.innerHTML='<img src="'+base+'z-body.webp" alt=""><span class="zr-head"><img src="'+base+'z-head.webp" alt=""><svg viewBox="0 0 960 960"><defs><radialGradient id="'+u+'g" cx=".5" cy=".75" r=".7"><stop offset="0" stop-color="#a9743f"/><stop offset="1" stop-color="#4a2c1a"/></radialGradient></defs>'+eye(u+"l",u+"g",L,413,316,0)+eye(u+"r",u+"g",R,535,315,1)+'<path class="zr-mouth" d="M436 413Q480 422 522 411Q508 432 479 432Q450 432 436 413Z" fill="#4a1518"/><image class="zr-bl" href="'+base+'z-brow-l.webp" width="960" height="960"/><image class="zr-br" href="'+base+'z-brow-r.webp" width="960" height="960"/></svg></span><span class="zr-th"><i></i><i></i><b><em></em><em></em><em></em></b></span>';
box.appendChild(r);all=all.filter(function(a){return a.isConnected});all.push(r);return r}
function step(){raf=0;look.x+=(goal.x-look.x)*.14;look.y+=(goal.y-look.y)*.14;all.forEach(function(r){r.style.setProperty("--x",look.x.toFixed(3));r.style.setProperty("--y",look.y.toFixed(3))});if(Math.abs(goal.x-look.x)+Math.abs(goal.y-look.y)>.004)raf=requestAnimationFrame(step)}
function gaze(x,y){goal.x=Math.max(-1,Math.min(1,x));goal.y=Math.max(-1,Math.min(1,y));if(!raf)raf=requestAnimationFrame(step)}
function set(s,ms){clearTimeout(back);state=s;all.forEach(function(r){r.dataset.s=s});if(s==="think")gaze(.75,-.95);else if(s==="listen")gaze(document.documentElement.dir==="rtl"?-.7:.7,.7);else if(s!=="idle")gaze(0,0);if(ms)back=setTimeout(function(){set("idle")},ms)}
addEventListener("pointermove",function(e){if(calm.matches||e.pointerType==="touch"||state==="think"||state==="listen")return;var r=all.map(function(a){return a.getBoundingClientRect()}).filter(function(b){return b.width>90&&b.bottom>0&&b.top<innerHeight}).pop();if(!r)return;gaze((e.clientX-r.left-r.width/2)/(innerWidth*.35),(e.clientY-r.top-r.height*.33)/(innerHeight*.4))},{passive:true});
/* a tap makes him react too */
addEventListener("pointerdown",function(e){if(e.pointerType==="touch"&&state==="idle"&&!calm.matches){var r=all[0]&&all[0].getBoundingClientRect();if(r)gaze((e.clientX-r.left-r.width/2)/200,(e.clientY-r.top-60)/300)}},{passive:true});
(function blink(){setTimeout(function(){if(!calm.matches&&!document.hidden){all.forEach(function(r){r.classList.add("zr-blink")});setTimeout(function(){all.forEach(function(r){r.classList.remove("zr-blink")})},130)}blink()},2400+Math.random()*3200)})();
window.Znad={mount:mount,set:set,get state(){return state}};
})();
