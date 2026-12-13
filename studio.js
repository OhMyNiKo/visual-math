(()=>{
 const q=s=>document.querySelector(s),root=document.documentElement;
 const reset=q('#reset'),panel=q('aside'),themeButton=q('#theme');
 const row=document.createElement('div');row.className='instrument-row';row.innerHTML='<span>Experiment controls</span>';
 reset.title='Reset experiment';reset.setAttribute('aria-label',reset.title);reset.innerHTML='<i data-lucide="rotate-ccw"></i>';row.append(reset);panel.before(row);const right=document.createElement('div');right.className='studio-controls';panel.before(right);right.append(row,panel);
 const hint=()=>{let dark=root.dataset.theme==='dark';themeButton.title=dark?'Light theme':'Dark theme';themeButton.setAttribute('aria-label',themeButton.title);themeButton.innerHTML=`<i data-lucide="${dark?'sun':'moon'}"></i>`;lucide.createIcons();};hint();
 new MutationObserver(()=>{try{localStorage.setItem('pia-theme',root.dataset.theme)}catch{}hint()}).observe(root,{attributes:true,attributeFilter:['data-theme']});
 function paint(){for(const s of document.querySelectorAll('input[type=range]')){let a=Number(s.min||0),b=Number(s.max||100),t=(s.valueAsNumber-a)/(b-a);s.style.setProperty('--meter',(100*t)+'%')}}
 let busy=false;function update(){if(!busy){busy=true;requestAnimationFrame(()=>{busy=false;paint()})}}
 document.addEventListener('input',update,true);document.addEventListener('click',update,true);document.addEventListener('pointermove',e=>{if(e.buttons)update()},true);new MutationObserver(update).observe(panel,{childList:true,subtree:true});paint();
 const slider=q('#seek,#time');if(slider){slider.style.setProperty('--meter','0%');const sync=()=>{if(!document.hidden&&!slider.hidden&&slider.value!==slider.dataset.fill){slider.dataset.fill=slider.value;slider.style.setProperty('--meter',(100*slider.value/slider.max)+'%')}requestAnimationFrame(sync)};sync()}
 const stats=q('#stats,#readings');stats.setAttribute('role','group');stats.setAttribute('aria-label','Live readings');q('.tabs').setAttribute('aria-label','Experiment scene');
 for(const el of document.querySelectorAll('button[title]'))if(!el.textContent.trim()&&!el.hasAttribute('aria-label'))el.setAttribute('aria-label',el.title);
 const save=q('#save');if(save){save.title='Save diagram as PNG';save.setAttribute('aria-label',save.title);save.innerHTML='<i data-lucide="download"></i>';row.insertBefore(save,reset);lucide.createIcons()}else{const btn=document.createElement('button');btn.title='Save diagram as PNG';btn.setAttribute('aria-label',btn.title);btn.innerHTML='<i data-lucide="download"></i>';btn.onclick=()=>{const a=document.createElement('a');a.href=q('#plot').toDataURL();a.download=document.body.dataset.atlasPage.replace('.html','.png');a.click()};row.insertBefore(btn,reset);lucide.createIcons()}
})();
