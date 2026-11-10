/* theme.js: shared layer for every module of the Physics Intuition App.
   1. window.C  — the live canvas palette (dark or light); page scripts draw with C.acc, C.bg2, ...
   2. dark / light switch injected into the top bar; the choice persists in localStorage
   3. KaTeX (vendored, offline) auto-renders \( ... \) and \[ ... \] anywhere on the page
   4. "Solved live" cards get a small on/off switch that veils the readout when off
   Load this synchronously in <head>, before any page script. No network. */
(function(){
"use strict";
var DARK={bg:"#101313",panel:"#171b1b",bg2:"#121716",grid:"#202925",hair:"#303935",axis:"#46514a",
  dim:"#6d7d72",mut:"#9ca6a1",ink:"#f1f1e9",acc:"#c7f5ba",amber:"#efbf74",hot:"#f58d85",blue:"#91bff5",
  edge:"#142019",violet:"#c4b7f3",accA:"rgba(199,245,186,",amberA:"rgba(239,191,116,",hotA:"rgba(245,141,133,",blueA:"rgba(145,191,245,",inkA:"rgba(241,241,233,",mutA:"rgba(156,166,161,"};
var LIGHT={bg:"#f2f1e8",panel:"#faf9f2",bg2:"#f6f5ed",grid:"#e2e7da",hair:"#d1d8c9",axis:"#a8b7a6",
  dim:"#889685",mut:"#65746a",ink:"#1e2b25",acc:"#326245",amber:"#926018",hot:"#ba453f",blue:"#315f9e",
  edge:"#1e2b25",violet:"#795baf",accA:"rgba(50,98,69,",amberA:"rgba(146,96,24,",hotA:"rgba(186,69,63,",blueA:"rgba(49,95,158,",inkA:"rgba(30,43,37,",mutA:"rgba(101,116,106,"};
var KEY="pia-theme", KEY2="pia-solved";
function get(k){try{return localStorage.getItem(k);}catch(e){return null;}}
function set(k,v){try{localStorage.setItem(k,v);}catch(e){}}
var theme=get(KEY)==="light"?"light":"dark";
var q=/[?&]theme=(light|dark)/.exec(location.search);if(q){theme=q[1];set(KEY,theme);}
window.C=Object.assign({},theme==="light"?LIGHT:DARK);
window.C.theme=theme;
document.documentElement.setAttribute("data-theme",theme);

/* vendored assets, relative to the app folder */
var base=(function(){var s=document.currentScript&&document.currentScript.src||"";return s.replace(/theme\.js.*$/,"");})();
function css(h){var l=document.createElement("link");l.rel="stylesheet";l.href=h;document.head.appendChild(l);}
function js(h,cb){var s=document.createElement("script");s.src=h;s.defer=true;if(cb)s.onload=cb;document.head.appendChild(s);}
css(base+"vendor/katex/katex.min.css");
css(base+"theme.css");
js(base+"vendor/katex/katex.min.js",function(){js(base+"vendor/katex/contrib/auto-render.min.js",function(){renderAll();});});

function renderAll(){
  if(!window.renderMathInElement)return;
  try{
    window.renderMathInElement(document.body,{delimiters:[
      {left:"\\[",right:"\\]",display:true},{left:"\\(",right:"\\)",display:false}],
      throwOnError:false,strict:false});
  }catch(e){}
}
window.piaRenderMath=function(el){
  if(!window.renderMathInElement)return;
  try{window.renderMathInElement(el||document.body,{delimiters:[
      {left:"\\[",right:"\\]",display:true},{left:"\\(",right:"\\)",display:false}],throwOnError:false,strict:false});}catch(e){}
};

function applyTheme(t){
  theme=t;set(KEY,t);
  document.documentElement.setAttribute("data-theme",t);
  var P=t==="light"?LIGHT:DARK;for(var k in P)window.C[k]=P[k];window.C.theme=t;
  var b=document.getElementById("piaTheme");if(b)b.innerHTML=label();
  window.dispatchEvent(new Event("themechange"));
  window.dispatchEvent(new Event("resize"));   /* every module redraws on resize */
}
function label(){return theme==="light"?"&#9790; Dark":"&#9788; Light";}

function ready(fn){if(document.readyState!=="loading")fn();else document.addEventListener("DOMContentLoaded",fn);}
ready(function(){
  /* theme switch in the top bar */
  var nav=document.querySelector(".top nav");
  if(nav){
    var b=document.createElement("button");b.id="piaTheme";b.className="tswitch";b.type="button";
    b.title="Switch between the dark and the light look";b.innerHTML=label();
    b.addEventListener("click",function(){applyTheme(theme==="light"?"dark":"light");});
    nav.appendChild(b);
  }
  /* solved-live switch on every readout card */
  var on=get(KEY2)!=="off";
  var heads=document.querySelectorAll(".card h3");
  Array.prototype.forEach.call(heads,function(h){
    if(!/solved live|readout|solved/i.test(h.textContent))return;
    var card=h.parentNode;card.classList.add("solvable");
    var sw=document.createElement("label");sw.className="lsw";sw.title="Show or hide the solved values";
    sw.innerHTML='<span class="lsw-t">'+(on?"on":"off")+'</span><span class="lsw-track"><span class="lsw-knob"></span></span>';
    h.appendChild(sw);
    function paint(){card.classList.toggle("veiled",!on);sw.querySelector(".lsw-t").textContent=on?"on":"off";sw.classList.toggle("on",on);}
    sw.addEventListener("click",function(e){e.preventDefault();on=!on;set(KEY2,on?"on":"off");
      Array.prototype.forEach.call(document.querySelectorAll(".card.solvable"),function(c){c.classList.toggle("veiled",!on);});
      Array.prototype.forEach.call(document.querySelectorAll(".lsw"),function(s){s.querySelector(".lsw-t").textContent=on?"on":"off";s.classList.toggle("on",on);});});
    paint();
  });
});
})();
