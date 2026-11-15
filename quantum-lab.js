 'use strict';
// Analytic scalar Schroedinger states; hbar = 1. Coordinates are actual spatial dimensions.
const kind=document.body.dataset.quantum,$=id=>document.getElementById(id),PI=Math.PI;
const S={time:0,paused:false,yaw:-.62,pitch:.38,zoom:1,view:'phase',plane:'xz',slice:0,clip:false,speed:1,follow:true,render:'solid',surfaceLevel:.035,dim:kind==='box'?1:3,scene:kind==='free'?'plane':kind==='oscillator'?'coherent':'box'};
let last=0,drag=null,frame=0,metrics={},extent=5,center=[0,0,0],points=[],formulaKey='';
const Ctl={},cl=(x,a,b)=>Math.max(a,Math.min(b,x)),norm=z=>z[0]*z[0]+z[1]*z[1],mul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],cis=(r,p)=>[r*Math.cos(p),r*Math.sin(p)];
function fac(n){let r=1;for(let i=2;i<=n;i++)r*=i;return r}
function laguerre(p,a,x){if(p===0)return 1;let u=1,v=1+a-x;for(let j=2;j<=p;j++){const w=((2*j-1+a-x)*v-(j-1+a)*u)/j;u=v;v=w}return v}
function legendre(l,m,x){let a=1;for(let j=1;j<=m;j++)a*=-(2*j-1)*Math.sqrt(Math.max(0,1-x*x));if(l===m)return a;let b=x*(2*m+1)*a;if(l===m+1)return b;for(let j=m+2;j<=l;j++){const c=((2*j-1)*x*b-(j+m-1)*a)/(j-m);a=b;b=c}return b}
const ORBITALS=[];
for(const n of [1,2,3,4])ORBITALS.push({id:n+'s',label:n+'s · spherical / '+(n-1)+' radial nodes',n,l:0,m:0,type:'real'});
for(const n of [2,3,4])for(const [a,m] of [['z',0],['x',1],['y',-1]])ORBITALS.push({id:n+'p'+a,label:n+'p_'+a+' · dumbbell',n,l:1,m,type:'real'});
for(const n of [3,4])for(const [a,m] of [['z2',0],['xz',1],['yz',-1],['x2-y2',2],['xy',-2]])ORBITALS.push({id:n+'d'+a,label:n+'d_'+a+' · real',n,l:2,m,type:'real'});
for(const [a,m]of [['z3',0],['xz2',1],['yz2',-1],['z(x2-y2)',2],['xyz',-2],['x(x2-3y2)',3],['y(3x2-y2)',-3]])ORBITALS.push({id:'4f'+a,label:'4f_'+a+' · real',n:4,l:3,m,type:'real'});
ORBITALS.push({id:'2p+',label:'2p · m = +1 / circulating',n:2,l:1,m:1,type:'complex'},{id:'3d+',label:'3d · m = +2 / circulating',n:3,l:2,m:2,type:'complex'});
for(const h of ['sp','sp2','sp3'])ORBITALS.push({id:h,label:h.replace('2','²').replace('3','³')+' · hydrogenic hybrid model',hybrid:true,n:2});
const orbitalGroups=[['s','s · spheres'],['p','p · dumbbells'],['d','d · clover / ring'],['f','f · multilobes'],['complex','Circulating states'],['hybrid','sp / sp² / sp³ hybrids']];
function orbitalGroup(o){return o.hybrid?'hybrid':o.type==='complex'?'complex':['s','p','d','f'][o.l]}
function orbital(){return ORBITALS.find(o=>o.id===S.orbital)||ORBITALS.find(o=>o.id==='2pz')}
function isOrbital(){return kind==='hydrogen'||kind==='free'&&S.scene==='orbitals'}
function dimension(){return isOrbital()||kind==='superposition'?3:S.dim}
function slider(id,label,min,max,value,step=.01){Ctl[id]={label,min,max,value,step};return `<div class="ctl" data-control="${id}"><label for="${id}"><span>${label}</span><output id="${id}-out"></output></label><input id="${id}" type="range" min="${min}" max="${max}" value="${value}" step="${step}"></div>`}
function select(id,label,options,value){Ctl[id]={label,value};return `<div class="ctl" data-control="${id}"><label for="${id}">${label}</label><select id="${id}">${options.map(([v,t])=>`<option value="${v}" ${v===value?'selected':''}>${t}</option>`).join('')}</select></div>`}
let controls='';
if(kind==='free')controls+=slider('k','Mean wave number |k|',0,4,1.5)+slider('direction','Direction in active plane / °',0,180,35,1)+slider('sigma','Initial position width σ₀',.35,1.5,.65)+slider('mass','Mass m',.5,4,1)+`<label class="hint" id="follow-label"><input id="follow" type="checkbox" checked> Follow the packet center</label>`;
if(kind==='box')controls+=slider('nx','Quantum number nₓ',1,6,1,1)+slider('ny','Quantum number nᵧ',1,6,1,1)+slider('nz','Quantum number n_z',1,6,1,1)+slider('lx','Box length Lₓ',2,10,8)+slider('ly','Box length Lᵧ',2,10,4)+slider('lz','Box length L_z',2,10,4);
if(kind==='hydrogen'||kind==='free')controls+=select('orbital-family','Orbital family',orbitalGroups,'p')+select('orbital','Orbital example',ORBITALS.filter(o=>orbitalGroup(o)==='p').map(o=>[o.id,o.label]),'2pz')+'<div class="actions orbital-step" id="orbital-step"><button id="orbital-prev" aria-label="Previous orbital in this family">← Previous</button><button id="orbital-next" aria-label="Next orbital in this family">Next →</button></div>'+select('hybridaxis','Hybrid member / direction',[['0','Member 1'],['1','Member 2'],['2','Member 3'],['3','Member 4']],'0');
if(kind==='oscillator')controls+=slider('omega','Trap frequency ω',.4,2,1)+slider('displace','Initial displacement A',0,3,2)+slider('nx','Excitations nₓ',0,5,1,1)+slider('ny','Excitations nᵧ',0,5,0,1)+slider('nz','Excitations n_z',0,5,0,1);
if(kind==='superposition')controls+=select('pair','Two orthogonal eigenstates',[['hydrogen','Hydrogen · 1s + 2p_z'],['box','Cubic box · 111 + 211'],['oscillator','Harmonic trap · 000 + 100']],'hydrogen')+slider('weight','Population of state 2',0,1,.5)+slider('phase','Initial relative phase / °',-180,180,0,1);
$('model-controls').innerHTML=controls;
function sceneOptions(){if(kind==='free')return [['plane','Plane wave'],['gaussian','Gaussian wave packet'],['orbitals','Atomic orbitals / hybrids']];if(kind==='oscillator')return [['coherent','Coherent packet'],['eigen','Energy eigenstate']];return []}
function toolbar(){const opts=sceneOptions();$('scene-left').innerHTML=opts.length?`<label for="scene-choice">SCENE</label><select id="scene-choice">${opts.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select>`:kind==='box'?'<span>QUANTUM BOX</span>':kind==='hydrogen'?'<span>ATOMIC ORBITALS</span>':'<span>COHERENT SUPERPOSITION</span>';
 if($('scene-choice'))$('scene-choice').onchange=e=>{S.scene=e.target.value;S.time=0;updateControls();paint()};
 const container=kind==='box'||kind==='oscillator'?$('scene-left'):$('scene-right');if(kind!=='hydrogen'&&kind!=='superposition'){const wrap=document.createElement('div');wrap.className='dimension-switch';wrap.id='dim-switch';wrap.setAttribute('aria-label','Spatial dimensions');wrap.innerHTML=[1,2,3].map(d=>`<button data-dimension="${d}">${d}D</button>`).join('');container.append(wrap);wrap.querySelectorAll('button').forEach(b=>b.onclick=()=>{S.dim=+b.dataset.dimension;S.time=0;S.slice=0;$('slice').value=0;$('slice-out').textContent='0.00';updateControls();paint()})}}
toolbar();
function fillOrbitalFamily(family){
 const items=ORBITALS.filter(o=>orbitalGroup(o)===family);
 if(!items.some(o=>o.id===S.orbital))S.orbital=items[0].id;
 $('orbital').innerHTML=items.map(o=>`<option value="${o.id}">${o.label}</option>`).join('');
 $('orbital').value=S.orbital;
}

for(const [id,c]of Object.entries(Ctl)){S[id]=c.value;const el=$(id);function output(){if($(id+'-out'))$(id+'-out').textContent=Number(S[id]).toFixed(c.step===1?0:2)}output();el.oninput=()=>{S[id]=el.tagName==='SELECT'?el.value:+el.value;S.time=0;if(id==='orbital-family')fillOrbitalFamily(S[id]);output();updateControls();paint()}}
if($('orbital-prev'))for(const [id,step]of [['orbital-prev',-1],['orbital-next',1]])$(id).onclick=()=>{
 const list=ORBITALS.filter(o=>orbitalGroup(o)===S['orbital-family']),i=list.findIndex(o=>o.id===S.orbital);
 S.orbital=list[(i+step+list.length)%list.length].id;$('orbital').value=S.orbital;S.time=0;updateControls();paint();
};
function observationControls(){
 const observable=$('representation').value;
 $('view-control').hidden=observable!=='wavefunction';
 S.view=observable==='probability'?'density':observable==='current'?'flow':$('view').value;
 $('observation-note').textContent=S.view==='density'?'Density ρ gives probability per unit spatial measure. It has no sign or phase.':S.view==='flow'?'Amber arrows show j, the direction of probability transport; the background shows density.':S.view==='phase'?'Color is the complex phase; brightness or surface shape comes from density. In 1D the curve shows both amplitude components.':S.view==='real'?'Mint and blue distinguish positive and negative Re ψ. Density remains |ψ|².':'Mint and blue distinguish positive and negative Im ψ. Density remains |ψ|².';
}
function updateControls(){const d=dimension(),atom=isOrbital();document.querySelectorAll('[data-control]').forEach(el=>{const id=el.dataset.control;el.hidden=kind==='free'&&(['orbital-family','orbital','hybridaxis'].includes(id)?!atom:atom)||(['ny','ly'].includes(id)&&d<2)||(['nz','lz'].includes(id)&&d<3)||(kind==='free'&&id==='sigma'&&S.scene!=='gaussian')||(id==='direction'&&d===1)||(kind==='oscillator'&&(['nx','ny','nz'].includes(id)&&S.scene!=='eigen'||id==='displace'&&S.scene!=='coherent'))});if($('hybridaxis')){const o=orbital(),n=o.id==='sp'?2:o.id==='sp2'?3:4;$('hybridaxis').closest('.ctl').hidden=!atom||!o.hybrid;Array.from($('hybridaxis').options).forEach((op,i)=>op.hidden=i>=n);if(+S.hybridaxis>=n){S.hybridaxis='0';$('hybridaxis').value='0'}}
 if($('follow-label'))$('follow-label').hidden=atom||S.scene!=='gaussian';if($('dim-switch')){$('dim-switch').hidden=atom;$('dim-switch').querySelectorAll('button').forEach(b=>{b.setAttribute('aria-pressed',String(+b.dataset.dimension===d))})}for(const id of ['plane','slice','clip'])$(id).closest(id==='clip'?'label':'.ctl').hidden=d<3;$('slice-info').hidden=d<3;$('subplots').firstElementChild.hidden=false;
 if($('orbital-step'))$('orbital-step').hidden=!atom;
 $('orbital-render-controls').hidden=!atom;
 $('surface-control').hidden=S.render!=='solid';$('surface-note').hidden=S.render!=='solid';
 $('cv').setAttribute('aria-label',d===1?'One spatial coordinate and real and imaginary amplitude axes. Not a particle trajectory.':d===2?'Two-dimensional complex wave or probability density surface.':'Three-dimensional orbital or wavefunction cloud.');}
$('representation').onchange=()=>{observationControls();paint()};
$('view').onchange=()=>{observationControls();paint()};
$('orbital-render').onchange=e=>{S.render=e.target.value;updateControls();paint()};
$('surface-level').oninput=e=>{S.surfaceLevel=+e.target.value;$('surface-level-out').textContent=(100*S.surfaceLevel).toFixed(2)+'%';paint()};
$('plane').onchange=e=>{S.plane=e.target.value;paint()};$('slice').oninput=e=>{S.slice=+e.target.value;$('slice-out').textContent=S.slice.toFixed(2);paint()};$('speed').oninput=e=>{S.speed=+e.target.value;$('speed-out').textContent=S.speed.toFixed(2)+'×'};$('zoom').oninput=e=>{S.zoom=+e.target.value;$('zoom-out').textContent=S.zoom.toFixed(2)+'×';paint()};$('clip').onchange=e=>{S.clip=e.target.checked;paint()};if($('follow'))$('follow').onchange=e=>{S.follow=e.target.checked;paint()};
$('pause').onclick=()=>{S.paused=!S.paused;$('pause').textContent=S.paused?'Resume':'Pause';$('stage-pause').textContent=S.paused?'Resume':'Pause'};$('stage-pause').onclick=()=>$('pause').click();$('restart').onclick=()=>{S.time=0;paint()};$('camera').onclick=()=>{S.yaw=-.62;S.pitch=.38;S.zoom=1;$('zoom').value=1;$('zoom-out').textContent='1.00×';paint()};
function hydrogen(name,x,y,z,t){const o=ORBITALS.find(q=>q.id===name);if(o.hybrid){const j=+S.hybridaxis;let dir;if(name==='sp')dir=[j%2?-1:1,0,0];else if(name==='sp2'){const a=(j%3)*2*PI/3;dir=[Math.cos(a),Math.sin(a),0]}else dir=[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]][j%4].map(v=>v/Math.sqrt(3));const a=name==='sp'?1/Math.SQRT2:name==='sp2'?1/Math.sqrt(3):.5,b=Math.sqrt(1-a*a),s=hydrogen('2s',x,y,z,t),ps=['2px','2py','2pz'].map(n=>hydrogen(n,x,y,z,t));return [0,1].map(k=>a*s[k]+b*ps.reduce((v,p,i)=>v+dir[i]*p[k],0))}
 const {n,l,m,type}=o,r=Math.hypot(x,y,z),rho=2*r/n,radial=Math.sqrt((2/n)**3*fac(n-l-1)/(2*n*fac(n+l)))*Math.exp(-rho/2)*rho**l*laguerre(n-l-1,2*l+1,rho),a=Math.abs(m),theta=r?z/r:1,phi=Math.atan2(y,x),base=Math.sqrt((2*l+1)/(4*PI)*fac(l-a)/fac(l+a))*legendre(l,a,theta);let angular;if(type==='complex')angular=cis(base,a*phi);else angular=[base*(a?Math.SQRT2*((a%2)?-1:1)*(m>0?Math.cos(a*phi):Math.sin(a*phi)):1),0];return mul([radial*angular[0],radial*angular[1]],cis(1,t/(2*n*n)))}
function hermite(n,x){if(!n)return 1;let a=1,b=2*x;for(let j=2;j<=n;j++){const c=2*x*b-2*(j-1)*a;a=b;b=c}return b}
function ho(n,x,w){return (w/PI)**.25/Math.sqrt(2**n*fac(n))*hermite(n,Math.sqrt(w)*x)*Math.exp(-w*x*x/2)}
function boxPsi(x,y,z,nx,ny,nz,lx,ly,lz,t,d=3){const xx=[x,y,z],nn=[nx,ny,nz],ll=[lx,ly,lz];let a=1,e=0;for(let i=0;i<d;i++){if(Math.abs(xx[i])>ll[i]/2)return[0,0];a*=Math.sqrt(2/ll[i])*Math.sin(nn[i]*PI*(xx[i]/ll[i]+.5));e+=PI*PI/2*nn[i]**2/ll[i]**2}return cis(a,-e*t)}
function wavevector(){const d=dimension(),a=S.direction*PI/180;return d===1?[S.k,0,0]:d===2?[S.k*Math.cos(a),S.k*Math.sin(a),0]:[S.k*Math.sin(a),0,S.k*Math.cos(a)]}
function evaluate(x,y,z,t=S.time){const d=dimension();if(isOrbital())return hydrogen(S.orbital,x,y,z,t);if(kind==='box')return boxPsi(x,y,z,S.nx,S.ny,S.nz,S.lx,S.ly,S.lz,t,d);
 if(kind==='free'){const kv=wavevector(),rr=[x,y,z],phase=rr.reduce((a,q,i)=>a+kv[i]*q,0)-S.k**2*t/(2*S.mass);if(S.scene==='plane')return cis(1,phase);const tau=t/(2*S.mass*S.sigma**2),d2=rr.slice(0,d).reduce((a,q,i)=>a+(q-kv[i]*t/S.mass)**2,0),sd=S.sigma*Math.sqrt(1+tau*tau);return cis((2*PI*sd*sd)**(-d/4)*Math.exp(-d2/(4*sd*sd)),phase+tau*d2/(4*S.sigma**2*(1+tau*tau))-d/2*Math.atan(tau))}
 if(kind==='oscillator'){const w=S.omega;if(S.scene==='eigen'){let a=1,ns=0;[x,y,z].slice(0,d).forEach((v,i)=>{const n=[S.nx,S.ny,S.nz][i];a*=ho(n,v,w);ns+=n});return cis(a,-w*(ns+d/2)*t)}const q=S.displace*Math.cos(w*t),p=-w*S.displace*Math.sin(w*t),r2=(x-q)**2+(d>1?y*y:0)+(d>2?z*z:0);return cis((w/PI)**(d/4)*Math.exp(-w*r2/2),p*(x-q/2)-d*w*t/2)}
 let a,b;if(S.pair==='hydrogen'){a=hydrogen('1s',x,y,z,t);b=hydrogen('2pz',x,y,z,t)}else if(S.pair==='box'){a=boxPsi(x,y,z,1,1,1,4,4,4,t);b=boxPsi(x,y,z,2,1,1,4,4,4,t)}else{a=cis(ho(0,x,1)*ho(0,y,1)*ho(0,z,1),-1.5*t);b=cis(ho(1,x,1)*ho(0,y,1)*ho(0,z,1),-2.5*t)}b=mul(b,cis(Math.sqrt(S.weight),S.phase*PI/180));return[Math.sqrt(1-S.weight)*a[0]+b[0],Math.sqrt(1-S.weight)*a[1]+b[1]]}
function current(x,y,z){const p=evaluate(x,y,z),h=.0001,m=kind==='free'&&!isOrbital()?S.mass:1,d=dimension();return[0,1,2].map(i=>{if(i>=d)return 0;const a=[x,y,z],b=[x,y,z];a[i]+=h;b[i]-=h;const u=evaluate(...a),v=evaluate(...b);return(p[0]*(u[1]-v[1])-p[1]*(u[0]-v[0]))/(2*h*m)})}
function setup(){const d=dimension();center=[0,0,0];metrics={};if(kind==='free'&&!isOrbital()){const tau=S.time/(2*S.mass*S.sigma**2),sd=S.sigma*Math.sqrt(1+tau*tau);extent=S.scene==='plane'?4:Math.max(3,3.7*sd);if(S.scene==='gaussian'&&S.follow)center=wavevector().map(k=>k*S.time/S.mass);else if(S.scene==='gaussian')extent+=S.k*S.time/S.mass;metrics={'State':S.scene==='plane'?'ideal momentum eigenstate':'normalized free Gaussian','Position width σ(t)':S.scene==='plane'?'unbounded':sd.toFixed(3),'Momentum width Δp':S.scene==='plane'?'0 (ideal)':(1/(2*S.sigma)).toFixed(3),'Mean momentum |p|':S.k.toFixed(2),'Mass':S.mass.toFixed(2),'Δx Δpₓ':S.scene==='plane'?'undefined finite product':(sd/(2*S.sigma)).toFixed(3)}}
 if(isOrbital()){const o=orbital(),n=o.n;extent=n===1?5:n===2?13:n===3?26:43;metrics={'Orbital':o.label,'Energy / Hartree':(-.5/n**2).toFixed(5),'Density':'stationary','Radial nodes':o.hybrid?'mixed s / p':n-o.l-1,'Angular order l':o.hybrid?'mixed 0 and 1':o.l,'Angular state':o.hybrid?'orthonormal hybrid model':o.type==='complex'?'Lz = '+o.m+' ℏ':'real harmonic · zero current','Normalization':'∫ρ d³r = 1'};}
 if(kind==='box'){const nn=[S.nx,S.ny,S.nz].slice(0,d),ll=[S.lx,S.ly,S.lz].slice(0,d);extent=Math.max(...ll)*.65;metrics={'Energy':(PI*PI/2*nn.reduce((a,n,i)=>a+n*n/ll[i]**2,0)).toFixed(5),'Interior nodal sets':nn.reduce((a,n)=>a+n-1,0),'Nodes by active axis':nn.map(n=>n-1).join(', '),'Boundary':'ψ = 0 at every wall','Density':'time independent','Normalization':'∫ρ d'+d+'r = 1'}}
 if(kind==='oscillator'){const w=S.omega,nn=[S.nx,S.ny,S.nz].slice(0,d);extent=Math.max(4/Math.sqrt(w),S.scene==='coherent'?S.displace+3/Math.sqrt(w):Math.sqrt(2*Math.max(...nn)+1)/Math.sqrt(w)+2);metrics={'Energy':(S.scene==='coherent'?d*w/2+.5*w*w*S.displace**2:w*(nn.reduce((a,n)=>a+n,0)+d/2)).toFixed(4),'Zero-point energy':(d*w/2).toFixed(3),'Position width σₓ':(Math.sqrt(S.scene==='eigen'?2*S.nx+1:1)/Math.sqrt(2*w)).toFixed(3),'Center x':S.scene==='coherent'?(S.displace*Math.cos(w*S.time)).toFixed(3):'0','Mean momentum pₓ':S.scene==='coherent'?(-w*S.displace*Math.sin(w*S.time)).toFixed(3):'0','Classical period':(2*PI/w).toFixed(3)}}
 if(kind==='superposition'){extent=S.pair==='hydrogen'?13:S.pair==='box'?2.6:4;const de=S.pair==='hydrogen'?.375:S.pair==='box'?3*PI**2/32:1;metrics={'Population 1':(1-S.weight).toFixed(2),'Population 2':S.weight.toFixed(2),'Energy gap ΔE':de.toFixed(4),'Density beating':S.weight>0&&S.weight<1?'active':'none — single eigenstate','Selected energy-pair period':(2*PI/de).toFixed(3),'Relative phase / rad':S.weight>0&&S.weight<1?(((S.phase*PI/180-de*S.time)%(2*PI)+2*PI)%(2*PI)).toFixed(3):'not applicable — one state'}}
 metrics['Spatial dimensions']=d;metrics['Physical time']=S.time.toFixed(2);metrics['Window half-width']=extent.toFixed(2);const readHTML=Object.entries(metrics).map(([k,v])=>`<div class="row"><span>${k}</span><b>${v}</b></div>`).join('');if($('read').innerHTML!==readHTML)$('read').innerHTML=readHTML;$('time').textContent='t = '+S.time.toFixed(2);$('slice-position').textContent=(S.slice*extent+center[S.plane==='xy'?2:S.plane==='xz'?1:0]).toFixed(2);updateFormula();}
function updateFormula(){const key=[kind,S.scene,S.orbital,S.hybridaxis,dimension(),S.pair,S.weight===0||S.weight===1].join(':');if(formulaKey===key)return;formulaKey=key;const d=dimension();let psi='',rho='',extra='',note='Natural units ℏ = m = 1 unless mass is adjustable. ρ is probability density, not a second wavefunction.';
 if(kind==='free'&&!isOrbital()){note='ℏ = 1. Mass m applies to both free-particle scenes. The ideal plane wave is not normalizable on infinite space; A = 1 is a relative reference.';if(S.scene==='plane'){psi=String.raw`\psi(\mathbf r,t)=A\exp\!\left[i\left(\mathbf k\cdot\mathbf r-\frac{k^2t}{2m}\right)\right]`;rho=String.raw`\rho(\mathbf r,t)=|A|^2,\qquad \mathbf j=\frac{\mathbf k}{m}|A|^2`;extra=String.raw`d=${d},\quad \mathbf p=\mathbf k,\quad |\psi|=|A|`}
 else{psi=String.raw`\psi(\mathbf r,t)=\frac{\exp\!\left[-\frac{|\mathbf r-\mathbf k_0t/m|^2}{4\sigma_0^2(1+i\tau)}+i\mathbf k_0\cdot\mathbf r-\frac{i k_0^2t}{2m}\right]}{(2\pi\sigma_0^2)^{d/4}(1+i\tau)^{d/2}}`;rho=String.raw`\rho=\frac{\exp[-|\mathbf r-\mathbf k_0t/m|^2/(2\sigma(t)^2)]}{[2\pi\sigma(t)^2]^{d/2}}`;extra=String.raw`d=${d},\quad\tau=\frac{t}{2m\sigma_0^2},\quad\sigma(t)=\sigma_0\sqrt{1+\tau^2},\quad\Delta p_a=\frac1{2\sigma_0}`}}
 if(isOrbital()){const o=orbital();if(o.hybrid){const a=o.id==='sp'?String.raw`\frac1{\sqrt2}`:o.id==='sp2'?String.raw`\frac1{\sqrt3}`:String.raw`\frac12`,b=o.id==='sp'?String.raw`\frac1{\sqrt2}`:o.id==='sp2'?String.raw`\sqrt{\frac23}`:String.raw`\frac{\sqrt3}2`;psi=String.raw`\psi_h=${a}\psi_{2s}+${b}(d_x\psi_{2p_x}+d_y\psi_{2p_y}+d_z\psi_{2p_z})`;rho=String.raw`\rho_h=|\psi_h|^2,\qquad |\mathbf d|=1`;extra=String.raw`\psi_{2s},\psi_{2p_a}\ \text{are normalized hydrogen states},\quad E=-\frac18`;note='Illustrative hydrogenic hybrids, built from degenerate n = 2 s/p states. These are not molecular orbitals or a simulation of a real chemical bond. Choose each orthonormal hybrid member at right.'}
 else{psi=String.raw`\psi_{nlm}=R_{nl}(r)Y(\theta,\phi)e^{-iE_nt},\quad E_n=-\frac1{2n^2}`;rho=String.raw`\rho_{nlm}=|R_{nl}(r)|^2|Y(\theta,\phi)|^2`;extra=String.raw`R_{nl}=\sqrt{\left(\frac2n\right)^3\frac{(n-l-1)!}{2n(n+l)!}}e^{-u/2}u^l L_{n-l-1}^{2l+1}(u),\quad u=\frac{2r}{n}`;extra+=String.raw`\qquad n=${o.n},\ l=${o.l},\ |m|=${Math.abs(o.m)}`;extra+=String.raw`\qquad Y_l^m=\sqrt{\frac{2l+1}{4\pi}\frac{(l-m)!}{(l+m)!}}P_l^m(\cos\theta)e^{im\phi}`;if(o.type!=='complex')extra+=String.raw`\qquad Y_{\rm real}=\begin{cases}Y_l^0&m=0\\\sqrt2(-1)^{|m|}\operatorname{Re}Y_l^{|m|}&m>0\\\sqrt2(-1)^{|m|}\operatorname{Im}Y_l^{|m|}&m<0\end{cases}`;note=o.type==='complex'?'Atomic units. Complex spherical harmonic Y_l^m: stationary density may carry azimuthal current.':'Atomic units. Real p/d/f shapes use normalized real spherical harmonics (combinations of ±m). The cloud is density, not an electron orbit.'}}
 if(kind==='box'){psi=String.raw`\psi=\prod_{a=1}^{d}\sqrt{\frac2{L_a}}\sin\!\left[\frac{n_a\pi}{L_a}\left(r_a+\frac{L_a}2\right)\right]e^{-iEt}`;rho=String.raw`\rho=\prod_{a=1}^{d}\frac2{L_a}\sin^2\!\left[\frac{n_a\pi}{L_a}\left(r_a+\frac{L_a}2\right)\right]`;extra=String.raw`d=${d},\quad E=\frac{\pi^2}2\sum_{a=1}^{d}\frac{n_a^2}{L_a^2},\quad\psi=0\ \text{outside the box}`}
 if(kind==='oscillator'){if(S.scene==='eigen'){psi=String.raw`\psi_{\mathbf n}=\prod_{a=1}^d\frac{(\omega/\pi)^{1/4}H_{n_a}(\sqrt\omega r_a)e^{-\omega r_a^2/2}}{\sqrt{2^{n_a}n_a!}}e^{-iE_{\mathbf n}t}`;rho=String.raw`\rho=\prod_{a=1}^d\frac{\sqrt{\omega/\pi}H_{n_a}^2(\sqrt\omega r_a)e^{-\omega r_a^2}}{2^{n_a}n_a!}`;extra=String.raw`d=${d},\quad E_{\mathbf n}=\omega\left(\sum_a n_a+\frac d2\right)`}else{psi=String.raw`\psi_c=\left(\frac\omega\pi\right)^{d/4}e^{-\omega|\mathbf r-\mathbf q|^2/2}e^{i[p(x-q/2)-d\omega t/2]}`;rho=String.raw`\rho_c=\left(\frac\omega\pi\right)^{d/2}e^{-\omega|\mathbf r-\mathbf q|^2}`;extra=String.raw`d=${d},\quad q=A\cos\omega t,\quad p=-\omega A\sin\omega t,\quad\sigma_x=\frac1{\sqrt{2\omega}}`}}
 if(kind==='superposition'){psi=String.raw`\psi=\sqrt{1-w}\,\phi_1e^{-iE_1t}+\sqrt w\,e^{i\delta}\phi_2e^{-iE_2t}`;rho=String.raw`\rho=(1-w)|\phi_1|^2+w|\phi_2|^2+2\sqrt{w(1-w)}\operatorname{Re}[\phi_1^*\phi_2e^{i(\delta-\Delta Et)}]`;extra=String.raw`\Delta E=E_2-E_1,\quad \mathbf j=\operatorname{Im}(\psi^*\nabla\psi)`}
 const intuition=isOrbital()?'An orbital is a standing probability amplitude. The lobes show where density is large; colors distinguish phase, not electron charge.':kind==='box'?'Fitting an integer number of half-wavelengths between walls selects the allowed energies. More nodes mean a higher energy.':kind==='oscillator'?(S.scene==='coherent'?'The Gaussian moves back and forth without spreading. Its center follows the classical oscillator, while its width stays quantum.':'Each extra excitation adds a node and one quantum of energy. Even the lowest state has a nonzero width and energy.'):kind==='superposition'?(S.weight===0||S.weight===1?'Only one eigenstate is populated. Its density does not beat; the relative phase is unobservable. The quoted energy-pair period is only a reference for a mixture of these levels.':'Add amplitudes before squaring them. Their relative phase creates an interference term that can move the density.'):S.scene==='plane'?'Phase travels while density stays uniform. The wave number sets momentum; phase speed is not a particle trajectory.':'A narrower initial packet needs a wider momentum spread. Different momentum components make the packet spread over time.';
 const symbols=isOrbital()?'r: distance from the nucleus · n: principal quantum number · l: angular order · m: angular momentum index · Y: angular shape · R: radial shape':kind==='box'?'d: active spatial dimensions · nₐ: positive integer per axis · Lₐ: box length · E: energy':kind==='oscillator'?'ω: trap frequency · nₐ: excitation per axis · q: packet center · p: mean momentum · d: active dimensions':kind==='superposition'?'w: population of state 2 · δ: initial relative phase · ΔE: energy gap · φ₁, φ₂: normalized eigenstates':'k: wave vector / momentum (ℏ = 1) · m: mass · σ₀: initial position width · t: time · d: active dimensions';
 const opened=$('equations').querySelector('details')?.open;
 $('equations').innerHTML='<p class="formula-intuition">'+intuition+'</p><h4>WAVEFUNCTION · COMPLEX PROBABILITY AMPLITUDE</h4><div class="math-row">\\['+psi+'\\]</div><h4>PROBABILITY DENSITY</h4><div class="math-row">\\['+rho+'\\]</div><p class="formula-symbols hint">'+symbols+'</p><details class="formula-details" '+(opened?'open':'')+'><summary>Full expression, parameters &amp; assumptions</summary><div class="math-row">\\['+extra+'\\]</div><p class="hint">'+note+'</p></details>';window.piaRenderMath&&piaRenderMath($('equations'));}
function prepare(cv,w,h){const d=Math.min(devicePixelRatio||1,2);if(cv.width!==w*d||cv.height!==h*d){cv.width=w*d;cv.height=h*d}const g=cv.getContext('2d');g.setTransform(d,0,0,d,0,0);g.fillStyle=C.bg2;g.fillRect(0,0,w,h);return g}
function project(x,y,z){x=(x-center[0])/extent;y=(y-center[1])/extent;z=(z-center[2])/extent;const ca=Math.cos(S.yaw),sa=Math.sin(S.yaw),cp=Math.cos(S.pitch),sp=Math.sin(S.pitch),a=x*ca+z*sa,b=-x*sa+z*ca;return[450+215*S.zoom*a,320-215*S.zoom*(y*cp-b*sp),y*sp+b*cp]}
function stroke(g,a,b,color,width=1){g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}
function color(p,alpha=1){if(S.view==='density'||S.view==='flow')return C.acc;const a=S.view==='real'?p[0]:S.view==='imag'?p[1]:null;if(a!==null)return a>=0?C.acc:C.blue;return `hsl(${((Math.atan2(p[1],p[0])*180/PI+360)%360).toFixed(0)} 60% ${C.theme==='light'?43:70}%)`}
let orbitalCloud=null;
function drawScene(){const g=prepare($('cv'),900,600);g.save();g.beginPath();g.rect(0,0,900,600);g.clip();for(let axis=0;axis<3;axis++){const a=[...center],b=[...center];a[axis]-=extent;b[axis]+=extent;stroke(g,project(...a),project(...b),C.axis);const p=project(...b);g.fillStyle=[C.hot,C.acc,C.blue][axis];g.font='13px Georgia';g.fillText(['x','y','z'][axis],p[0]+7,p[1]+5)}
 if(kind==='free'&&S.scene==='gaussian'){for(let axis=0;axis<3;axis++){const a=[...center],b=[...center];a[axis]-=S.sigma;b[axis]+=S.sigma;stroke(g,project(...a),project(...b),C.amber,4)}g.fillStyle=C.amber;g.font='11px Helvetica Neue';g.fillText('Amber cross: initial ±σ₀, fixed physical length',18,552)}
 if(isOrbital()&&S.render==='solid'){drawOrbitalSurface(g);g.restore();return}
 const n=isOrbital()?29:21,cloudKey=isOrbital()?[S.orbital,S.hybridaxis,extent].join(':'):null;let vals=[],max=1e-16;
 if(cloudKey&&orbitalCloud?.key===cloudKey){vals=orbitalCloud.vals;max=orbitalCloud.max}else{
 for(let i=0;i<n;i++)for(let j=0;j<n;j++)for(let k=0;k<n;k++){const x=center[0]+extent*(2*(i+.5)/n-1),y=center[1]+extent*(2*(j+.5)/n-1),z=center[2]+extent*(2*(k+.5)/n-1),p=isOrbital()?evaluate(x,y,z,0):evaluate(x,y,z),d=norm(p);max=Math.max(max,d);vals.push({x,y,z,p,d,base:p})}
 if(cloudKey)orbitalCloud={key:cloudKey,vals,max}}
 if(cloudKey){const phase=cis(1,S.time/(2*orbital().n**2));for(const p of vals)p.p=mul(p.base,phase)}
 points=vals.filter(p=>p.d>max*.003);points.forEach(p=>p.q=project(p.x,p.y,p.z));points.sort((a,b)=>b.q[2]-a.q[2]);
 for(const p of points){const normal=p.d/max;if(S.clip){const axis=S.plane==='xy'?'z':S.plane==='xz'?'y':'x';if(p[axis]>center[['x','y','z'].indexOf(axis)]+S.slice*extent)continue}if(S.view==='real'&&Math.abs(p.p[0])<Math.sqrt(max)*.04)continue;if(S.view==='imag'&&Math.abs(p.p[1])<Math.sqrt(max)*.04)continue;g.globalAlpha=cl(Math.pow(normal,.6)*.58,.015,.58);g.fillStyle=color(p.p);g.beginPath();g.arc(p.q[0],p.q[1],cl(1.2+normal*2,1.2,3.2)*Math.sqrt(S.zoom),0,2*PI);g.fill()}g.globalAlpha=1;
 if(kind==='box'||kind==='superposition'&&S.pair==='box'){const dims=kind==='box'?[S.lx,S.ly,S.lz]:[4,4,4];for(let a=0;a<3;a++)for(const u of [-1,1])for(const v of [-1,1]){let p=[0,0,0],q=[0,0,0];p[a]=-dims[a]/2;q[a]=dims[a]/2;const other=[0,1,2].filter(i=>i!==a);for(let j=0;j<2;j++)p[other[j]]=q[other[j]]=[u,v][j]*dims[other[j]]/2;stroke(g,project(...p),project(...q),C.mut,.9)}}
 if(S.view==='flow'){for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const xyz=slicePoint(i/3,j/3),p=evaluate(...xyz),v=current(...xyz),len=Math.hypot(...v);if(norm(p)<max*.02||len<1e-9)continue;const a=project(...xyz),scale=extent*.12/(len+max/extent*.08),b=project(...xyz.map((x,k)=>x+v[k]*scale));stroke(g,a,b,C.amber,1.5);const ang=Math.atan2(b[1]-a[1],b[0]-a[0]);stroke(g,[b[0]-5*Math.cos(ang-.5),b[1]-5*Math.sin(ang-.5)],b,C.amber,1.5);stroke(g,[b[0]-5*Math.cos(ang+.5),b[1]-5*Math.sin(ang+.5)],b,C.amber,1.5)}}
 const corners=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([u,v])=>project(...slicePoint(u,v)));for(let i=1;i<corners.length;i++)stroke(g,corners[i-1],corners[i],C.amber,.7);
 g.restore();g.fillStyle=C.mut;g.font='11px Helvetica Neue, Arial';g.fillText('Drag to orbit · scroll / two-finger slide to zoom · arrows rotate',18,575);g.fillText('Axes: '+(isOrbital()||kind==='superposition'&&S.pair==='hydrogen'?'Bohr radii a₀':'natural length units')+' · marker size is illustrative',18,594);$('density-note').textContent=S.view==='flow'?'Amber arrows show probability current j, not particle paths. Arrow lengths are compressed.':'Cloud opacity is scaled to the current window maximum; compare physical values in the plots.';
}
function slicePoint(u,v){if(dimension()<3)return [u*extent+center[0],dimension()===2?v*extent+center[1]:0,0];const a=S.plane==='xy'?[u,v,S.slice]:S.plane==='xz'?[u,S.slice,v]:[S.slice,u,v];return a.map((q,i)=>q*extent+center[i])}
let orbitalSlice=null;
function drawSlice(){if(dimension()===1){drawLinePlot();return}const g=prepare($('slice-cv'),400,235),n=76;let max=1e-20;const data=[];const key=isOrbital()?[S.orbital,S.hybridaxis,S.plane,S.slice,extent].join(':'):null;
 if(key&&orbitalSlice?.key===key){max=orbitalSlice.max;const phase=cis(1,S.time/(2*orbital().n**2));for(const [i,j,p,d]of orbitalSlice.data)data.push([i,j,mul(p,phase),d])}
 else{for(let j=0;j<n;j++)for(let i=0;i<n;i++){const xyz=slicePoint(2*(i+.5)/n-1,1-2*(j+.5)/n),p=isOrbital()?evaluate(...xyz,0):evaluate(...xyz),d=norm(p);max=Math.max(d,max);data.push([i,j,p,d])}
 if(key){orbitalSlice={key,max,data:data.map(p=>p.slice())};const phase=cis(1,S.time/(2*orbital().n**2));for(const row of data)row[2]=mul(row[2],phase)}}for(const [i,j,p,d]of data){g.globalAlpha=Math.pow(d/max,.5);g.fillStyle=color(p);g.fillRect(40+i*320/n,12+j*190/n,320/n+1,190/n+1)}g.globalAlpha=1;g.strokeStyle=C.axis;g.strokeRect(40,12,320,190);g.font='10px Helvetica Neue';g.fillStyle=C.mut;g.fillText(S.plane[0]+' / '+S.plane[1]+' · relative brightness',45,223);g.fillText('peak |ψ|² = '+max.toExponential(2),45,10);$('slice-label').textContent=dimension()===1?'1D AMPLITUDE / DENSITY PROFILE':dimension()===2?'2D FIELD · X–Y':('SLICE · '+S.plane.toUpperCase()+' · fixed '+({xy:'z',xz:'y',yz:'x'}[S.plane])+' = '+$('slice-position').textContent)}
function drawProfile(){const g=prepare($('profile-cv'),400,235),arr=[],n=160;let max=1e-10;const momentum=kind==='free'&&S.scene==='gaussian';for(let i=0;i<=n;i++){const u=(i/n*2-1)*extent;let d;if(momentum){const dp=1/(2*S.sigma),p=S.k+u/extent*4*dp;d=Math.exp(-((p-S.k)**2)/(2*dp**2))/(Math.sqrt(2*PI)*dp)}else d=norm(evaluate(center[0]+u,dimension()>1?center[1]+.65*u:0,dimension()>2?center[2]+.8*u:0));max=Math.max(max,d);arr.push(d)}g.strokeStyle=C.hair;g.strokeRect(38,22,335,175);g.beginPath();arr.forEach((v,i)=>{const x=38+i/n*335,y=197-155*v/max;i?g.lineTo(x,y):g.moveTo(x,y)});g.strokeStyle=C.acc;g.lineWidth=2;g.stroke();g.font='10px Helvetica Neue';g.fillStyle=C.mut;g.fillText(momentum?'p∥ : k₀ ± 4Δp (fixed momentum distribution)':(dimension()===1?'x cross-section · density':dimension()===2?'r = center + s(1, 0.65) · density':'r = center + s(1, 0.65, 0.8) · density'),38,222);g.fillText('peak = '+max.toExponential(3),38,15);$('profile-label').textContent=momentum?'MOMENTUM MARGINAL · NORMALIZED':dimension()===1?'POSITION PROBABILITY DENSITY · 1D':'DENSITY CROSS-SECTION · NOT A MARGINAL'}
let auxiliaryKey='',captionKey='',cameraFrame=0;
function paint(cameraOnly=false){
 if(!window.C)return;
 if(cameraOnly===true&&isOrbital()){drawScene();return}
 setup();
 const ck=[kind,S.scene,S.orbital,S.hybridaxis,dimension(),S.view,S.render,S.surfaceLevel,C.theme].join(':');
 if(ck!==captionKey){captionKey=ck;updateCaptions()}
 if(dimension()<3)drawLower();else drawScene();
 const ak=isOrbital()?[S.orbital,S.hybridaxis,S.plane,S.slice,S.view,C.theme,devicePixelRatio,S.view==='density'||S.view==='flow'?'stationary':S.time].join(':'):'';
 if(!isOrbital()||ak!==auxiliaryKey){drawSlice();drawProfile();auxiliaryKey=ak}
}
function requestCameraPaint(){if(cameraFrame)return;cameraFrame=requestAnimationFrame(()=>{cameraFrame=0;paint(true)})}

const cv=$('cv');cv.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId)});cv.addEventListener('pointermove',e=>{if(!drag)return;S.yaw-=(e.clientX-drag[0])*.008;S.pitch=cl(S.pitch-(e.clientY-drag[1])*.008,-1.4,1.4);drag=[e.clientX,e.clientY];requestCameraPaint()});for(const ev of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(ev,()=>drag=null);cv.oncontextmenu=e=>e.preventDefault();cv.addEventListener('wheel',e=>{e.preventDefault();const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?600:1);S.zoom=cl(S.zoom*Math.exp(-dy*.0015),.4,3);$('zoom').value=S.zoom;$('zoom-out').textContent=S.zoom.toFixed(2)+'×';requestCameraPaint()},{passive:false});cv.tabIndex=0;cv.onkeydown=e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();S.yaw+=(e.key==='ArrowLeft'?-.1:e.key==='ArrowRight'?.1:0);S.pitch=cl(S.pitch+(e.key==='ArrowUp'?-.1:e.key==='ArrowDown'?.1:0),-1.4,1.4);paint()}};
addEventListener('resize',()=>paint());addEventListener('themechange',()=>paint());document.addEventListener('visibilitychange',()=>last=0);
function tick(now){const dt=last?Math.min(.05,(now-last)/1000):0;last=now;if(!S.paused&&!document.hidden)S.time+=dt*S.speed;if(!S.paused&&now-frame>65){paint();frame=now}requestAnimationFrame(tick)}

// In 1D the two transverse display coordinates represent complex amplitude, not position.
function lowerProject(x,y,z){const a=x*Math.cos(S.yaw)+z*Math.sin(S.yaw),b=-x*Math.sin(S.yaw)+z*Math.cos(S.yaw);return[450+S.zoom*a,330-S.zoom*(y*Math.cos(S.pitch)-b*Math.sin(S.pitch)),y*Math.sin(S.pitch)+b*Math.cos(S.pitch)]}
function drawLower(){const d=dimension(),g=prepare($('cv'),900,600),n=d===1?400:42,data=[];let peak=1e-20;
 for(let i=0;i<=n;i++)for(let j=0;j<=(d===1?0:n);j++){const u=-1+2*i/n,v=d===1?0:-1+2*j/n,p=evaluate(center[0]+u*extent,center[1]+v*extent,0),rho=norm(p);peak=Math.max(peak,rho);data.push({i,j,u,v,p,rho})}
 const maxamp=Math.sqrt(peak),density=S.view==='density',real=S.view==='real',imag=S.view==='imag',flow=S.view==='flow';let initial=kind==='free'?(S.scene==='plane'?1:(2*PI*S.sigma**2)**(-d/4)):kind==='box'?Math.sqrt(2/S.lx)*(d===2?Math.sqrt(2/S.ly):1):maxamp;const ref=Math.max(initial,maxamp,1e-12),gain=125/(density?ref*ref:ref);
 const origin=lowerProject(0,0,0);stroke(g,lowerProject(-285,0,0),lowerProject(285,0,0),C.axis,1.3);g.font='12px Georgia';g.fillStyle=C.ink;let q=lowerProject(295,0,0);g.fillText('x',q[0],q[1]);g.font='11px Helvetica Neue';g.fillStyle=C.mut;g.fillText((center[0]-extent).toFixed(2),...lowerProject(-270,0,0).slice(0,2));g.fillText((center[0]+extent).toFixed(2),...lowerProject(270,0,0).slice(0,2));
 if(d===1){stroke(g,lowerProject(0,-155,0),lowerProject(0,165,0),C.axis);if(!density&&!real&&!imag)stroke(g,lowerProject(0,0,-155),lowerProject(0,0,165),C.axis);g.fillStyle=C.blue;q=lowerProject(0,175,0);g.fillText(density?'ρ = |ψ|²':imag?'Im ψ':'Re ψ',q[0],q[1]);if(!density&&!real&&!imag){g.fillStyle=C.amber;q=lowerProject(0,0,180);g.fillText('Im ψ',q[0],q[1])}
 const xyz=p=>[p.u*270,(density?p.rho:imag?p.p[1]:p.p[0])*gain,(!density&&!real&&!imag)?p.p[1]*gain:0];for(let i=1;i<data.length;i++)stroke(g,lowerProject(...xyz(data[i-1])),lowerProject(...xyz(data[i])),color(data[i].p),2.3);
 if(!density){for(const sign of [-1,1])for(let i=1;i<data.length;i++){const a=data[i-1],b=data[i];stroke(g,lowerProject(a.u*270,sign*Math.sqrt(a.rho)*gain,0),lowerProject(b.u*270,sign*Math.sqrt(b.rho)*gain,0),C.hair,.9)}const mid=data.reduce((a,b)=>b.rho>a.rho?b:a),a=lowerProject(mid.u*270,0,0),b=lowerProject(mid.u*270,Math.sqrt(mid.rho)*gain,0);stroke(g,a,b,C.amber,2);g.fillStyle=C.amber;g.fillText('|ψ| max = '+maxamp.toFixed(4),b[0]+8,b[1]-8)}
 g.fillStyle=C.ink;g.font='13px Georgia';g.fillText(density?'Probability density along one spatial axis':real?'Real amplitude: x → Re ψ':imag?'Imaginary amplitude: x → Im ψ':'Complex amplitude: x → (Re ψ, Im ψ)',22,78);g.fillStyle=C.mut;g.font='11px Helvetica Neue';g.fillText('Transverse axes are amplitude components, not extra spatial dimensions.',22,548);g.fillText('Envelope / height scale is physical amplitude with a fixed display gain.',22,568);
 }else{stroke(g,lowerProject(0,0,-220),lowerProject(0,0,220),C.axis);q=lowerProject(0,0,230);g.fillStyle=C.ink;g.fillText('y',q[0],q[1]);stroke(g,origin,lowerProject(0,170,0),C.axis);q=lowerProject(0,180,0);g.fillText(density?'ρ':imag?'Im ψ':'Re ψ',q[0],q[1]);const at=(i,j)=>data[i*(n+1)+j],pos=p=>lowerProject(p.u*245,(density?p.rho:imag?p.p[1]:p.p[0])*gain,p.v*210);
 const cells=[];for(let i=0;i<n;i++)for(let j=0;j<n;j++){const vs=[at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)],ps=vs.map(pos);cells.push({vs,ps,z:ps.reduce((a,p)=>a+p[2],0)})}cells.sort((a,b)=>b.z-a.z);for(const c of cells){g.beginPath();c.ps.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.globalAlpha=.6;g.fillStyle=color(c.vs[0].p);g.fill();g.globalAlpha=.45;g.strokeStyle=C.axis;g.lineWidth=.5;g.stroke()}g.globalAlpha=1;g.fillStyle=C.ink;g.font='13px Georgia';g.fillText(density?'Two spatial dimensions · height = |ψ|²':'Two spatial dimensions · height = '+(imag?'Im ψ':'Re ψ')+' · color = phase / sign',22,78);g.font='11px Helvetica Neue';g.fillStyle=C.mut;g.fillText('Height is amplitude or density, not a third spatial coordinate.',22,550);g.fillStyle=C.amber;g.fillText('Peak |ψ| = '+maxamp.toFixed(4)+' · peak ρ = '+peak.toFixed(4),22,571)}
 if(flow){const samples=d===1?[-.8,-.4,0,.4,.8]:[-.6,0,.6];for(const u of samples)for(const v of d===1?[0]:samples){const xyz=[center[0]+u*extent,center[1]+v*extent,0],j=current(...xyz),len=Math.hypot(...j);if(len<1e-10)continue;const a=lowerProject(u*245,0,v*210),b=lowerProject(u*245+25*j[0]/len,0,v*210+25*j[1]/len);stroke(g,a,b,C.amber,2);const ang=Math.atan2(b[1]-a[1],b[0]-a[0]);stroke(g,[b[0]-6*Math.cos(ang-.5),b[1]-6*Math.sin(ang-.5)],b,C.amber,2);stroke(g,[b[0]-6*Math.cos(ang+.5),b[1]-6*Math.sin(ang+.5)],b,C.amber,2)}}
 $('density-note').textContent=d===1?'A 1D complex wave can trace a helix in amplitude space. This is not a particle path. Amber denotes amplitude / current.':'The two horizontal axes are position; vertical height represents amplitude or probability density. Drag to orbit.';
}
function drawLinePlot(){const g=prepare($('slice-cv'),400,235),data=[];let peak=1e-15;for(let i=0;i<=240;i++){const p=evaluate(center[0]+extent*(2*i/240-1),0,0);data.push(p);peak=Math.max(peak,S.view==='density'?norm(p):Math.abs(p[0]),S.view==='density'?0:Math.abs(p[1]))}const yy=v=>S.view==='density'?200-170*v/peak:112-82*v/peak;stroke(g,[35,yy(0)],[380,yy(0)],C.axis);for(const [key,col]of (S.view==='density'?[['rho',C.acc]]:[[0,C.blue],[1,C.amber]])){g.beginPath();data.forEach((p,i)=>{const x=35+345*i/240,y=yy(key==='rho'?norm(p):p[key]);i?g.lineTo(x,y):g.moveTo(x,y)});g.strokeStyle=col;g.lineWidth=1.7;g.stroke()}g.fillStyle=C.mut;g.font='10px Helvetica Neue';g.fillText(S.view==='density'?'ρ = |ψ|²':'Re ψ · blue / Im ψ · amber',35,16);g.fillText('x from '+(center[0]-extent).toFixed(2)+' to '+(center[0]+extent).toFixed(2),35,224);$('slice-label').textContent='ONE-DIMENSIONAL PROFILE'}


function updateCaptions(){
 const d=dimension(),solid=isOrbital()&&S.render==='solid',v=S.view;
 const legend=$('density-note').previousElementSibling;
 const phase=v==='phase',component=v==='real'?'Re ψ':'Im ψ';
 const encoding=phase?'<i class="phasebar"></i> phase −π → π (cyclic)':v==='density'?'ρ = |ψ|² · no phase color':v==='flow'?'amber arrows: probability current j':component+' · mint + / blue −';
 const geometry=d===1?(v==='density'?'curve height = density':v==='flow'?'amplitude curve + current arrows':v==='real'?'curve coordinates: x, Re ψ':v==='imag'?'curve coordinates: x, Im ψ':'curve coordinates: x, Re ψ, Im ψ'):d===2?'x–y position · height = '+(v==='density'?'ρ':v==='imag'?'Im ψ':'Re ψ'):solid?'solid boundary: ρ / peak = '+(S.surfaceLevel*100).toFixed(2)+'%':'cloud opacity ∝ relative density';
 legend.innerHTML='<span>'+encoding+'</span><span>'+geometry+'</span>';
 $('slice-cv').setAttribute('aria-label',d===1?'One-dimensional amplitude or density profile along x':d===2?'Two-dimensional field in the x-y plane':'Planar cross-section of the same three-dimensional state');
 $('profile-cv').setAttribute('aria-label',kind==='free'&&S.scene==='gaussian'?'Normalized momentum marginal along the mean momentum':d===1?'Position probability density along x':'Density along a line through the state; not a marginal');
 const label=$('cv').closest('.cwrap').querySelector('.atlas-stage-label');if(label)label.firstElementChild.textContent=(isOrbital()?'ATOMIC ORBITALS':kind==='free'?(S.scene==='plane'?'PLANE WAVE':'GAUSSIAN PACKET'):kind==='box'?'QUANTUM BOX':kind==='oscillator'?'QUANTUM OSCILLATOR':'SUPERPOSITION')+' / '+d+'D';
}

// Extract a density isosurface from the analytic state; geometry is time independent.
let orbitalSurfaceCache=null;
const orbitalMeshes=new Map();
let surfaceProjection=null;
function orbitalSurface(){
 const key=[S.orbital,S.hybridaxis,S.surfaceLevel,extent].join(':');
 if(orbitalSurfaceCache?.key===key)return orbitalSurfaceCache;
 if(orbitalMeshes.has(key)){orbitalSurfaceCache=orbitalMeshes.get(key);orbitalMeshes.delete(key);orbitalMeshes.set(key,orbitalSurfaceCache);return orbitalSurfaceCache}
 const n=orbital().n>=3?72:52,step=2*extent/n,size=n+1,values=new Float64Array(size**3),vertices=[],triangles=[];
 const index=(i,j,k)=>(i*size+j)*size+k;
 let peak=0;
 for(let i=0;i<=n;i++)for(let j=0;j<=n;j++)for(let k=0;k<=n;k++){
  const value=norm(hydrogen(S.orbital,-extent+i*step,-extent+j*step,-extent+k*step,0));values[index(i,j,k)]=value;peak=Math.max(peak,value);
 }
 const level=peak*S.surfaceLevel,corners=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]],tetra=[[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]],edgeCache=new Map();
 function crossing(a,b){
  const key=a.id<b.id?a.id+':'+b.id:b.id+':'+a.id;
  if(edgeCache.has(key))return edgeCache.get(key);
  const f=(level-a.value)/(b.value-a.value),xyz=a.xyz.map((v,i)=>v+f*(b.xyz[i]-v)),h=step*.12;
  const gradient=[0,1,2].map(i=>{const u=xyz.slice(),v=xyz.slice();u[i]+=h;v[i]-=h;return -(norm(hydrogen(S.orbital,...u,0))-norm(hydrogen(S.orbital,...v,0)))/(2*h)});
  const length=Math.hypot(...gradient)||1,vertex={xyz,normal:gradient.map(v=>v/length),psi:hydrogen(S.orbital,...xyz,0)};
  const id=vertices.push(vertex)-1;edgeCache.set(key,id);return id;
 }
 for(let i=0;i<n;i++)for(let j=0;j<n;j++)for(let k=0;k<n;k++){
  const cube=corners.map(([a,b,c])=>{const id=index(i+a,j+b,k+c);return{id,value:values[id],xyz:[-extent+(i+a)*step,-extent+(j+b)*step,-extent+(k+c)*step]}});
  if(cube.every(v=>v.value<level)||cube.every(v=>v.value>=level))continue;
  for(const t of tetra){
   const v=t.map(q=>cube[q]),inside=v.map((p,i)=>p.value>=level?i:-1).filter(i=>i>=0),outside=v.map((p,i)=>p.value<level?i:-1).filter(i=>i>=0);
   if(!inside.length||!outside.length)continue;
   if(inside.length===1||inside.length===3){const one=inside.length===1?inside[0]:outside[0],others=inside.length===1?outside:inside;triangles.push(others.map(a=>crossing(v[one],v[a])))}
   else{const [a,b]=inside,[c,d]=outside,u=crossing(v[a],v[c]),w=crossing(v[a],v[d]),x=crossing(v[b],v[c]),y=crossing(v[b],v[d]);triangles.push([u,w,x],[w,y,x])}
  }
 }
 const faces=triangles.map(ids=>({ids,normal:[0,1,2].map(a=>ids.reduce((sum,id)=>sum+vertices[id].normal[a],0)/3)}));
 orbitalSurfaceCache={key,vertices,triangles,faces,peak,level};orbitalMeshes.set(key,orbitalSurfaceCache);
 while(orbitalMeshes.size>3)orbitalMeshes.delete(orbitalMeshes.keys().next().value);
 return orbitalSurfaceCache;
}

// GPU acceleration keeps the exact analytic mesh, per-face colors and lighting.
// The original Canvas painter remains available when WebGL is unavailable.
let orbitalGPU;
function gpuOrbitalSurface(g,mesh){
 if(orbitalGPU===false)return false;
 try{
  if(!orbitalGPU){
   const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:false,preserveDrawingBuffer:false});
   if(!gl){orbitalGPU=false;return false}
   const vertex=`#version 300 es
   precision highp float;
   in vec3 position;in vec3 normal;in vec2 psi;
   uniform vec4 camera;uniform vec2 phase;uniform float extent;uniform vec2 viewport;
   out vec3 world;flat out vec2 amplitude;flat out float shade;
   void main(){
    float ca=cos(camera.x),sa=sin(camera.x),cp=cos(camera.y),sp=sin(camera.y);
    vec3 q=position/extent;float a=q.x*ca+q.z*sa,b=-q.x*sa+q.z*ca;
    vec2 pixel=vec2(450.+215.*camera.z*a,320.-215.*camera.z*(q.y*cp-b*sp));
    gl_Position=vec4(pixel.x/450.-1.,1.-pixel.y/300.,0.,1.);
    float na=normal.x*ca+normal.z*sa,nb=-normal.x*sa+normal.z*ca;
    vec3 nv=vec3(na,normal.y*cp-nb*sp,normal.y*sp+nb*cp);
    shade=clamp(.42+.58*abs(dot(nv,vec3(-.35,.65,-.68))),.35,1.);
    amplitude=vec2(psi.x*phase.x-psi.y*phase.y,psi.x*phase.y+psi.y*phase.x);world=position;
   }`;
   const fragment=`#version 300 es
   precision highp float;
   in vec3 world;flat in vec2 amplitude;flat in float shade;
   uniform int view;uniform bool lightTheme;uniform bool clipped;uniform int axis;uniform float cut;
   uniform vec3 positiveColor;uniform vec3 negativeColor;
   out vec4 outputColor;
   vec3 hsl(float hue,float l){vec3 a=clamp(abs(mod(hue*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);return l+.6*(a-.5)*(1.-abs(2.*l-1.));}
   void main(){
    if(clipped&&world[axis]>cut)discard;
    vec3 base;
    if(view==0||view==1)base=positiveColor;
    else if(view==2||view==3)base=(view==2?amplitude.x:amplitude.y)>=0.?positiveColor:negativeColor;
    else{float hue=floor(mod(atan(amplitude.y,amplitude.x)*180./3.141592653589793+360.,360.)+.5)/360.;base=hsl(hue,lightTheme?.43:.70);}
    outputColor=vec4(base*(1.-(1.-shade)*.7),1.);
   }`;
   function compile(type,source){const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));return shader}
   const program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Orbital shader link failed');gl.useProgram(program);
   const buffer=gl.createBuffer(),indices=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);
   for(const [name,size,offset]of [['position',3,0],['normal',3,12],['psi',2,24]]){const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,32,offset)}
   const uniforms={};for(const name of ['camera','phase','extent','viewport','view','lightTheme','clipped','axis','cut','positiveColor','negativeColor'])uniforms[name]=gl.getUniformLocation(program,name);
   orbitalGPU={canvas,gl,program,buffer,indices,uniforms,mesh:null,cameraKey:'',order:null};
   canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();orbitalGPU=false;surfaceProjection=null;requestCameraPaint()});
  }
  const r=orbitalGPU,{gl,uniforms:u}=r;
  if(r.canvas.width!==g.canvas.width||r.canvas.height!==g.canvas.height){r.canvas.width=g.canvas.width;r.canvas.height=g.canvas.height}
  gl.viewport(0,0,r.canvas.width,r.canvas.height);gl.useProgram(r.program);
  if(r.mesh!==mesh){
   const data=new Float32Array(mesh.triangles.length*3*8);let k=0;
   for(const face of mesh.faces)for(const id of face.ids){const xyz=mesh.vertices[id].xyz,psi=mesh.vertices[face.ids[0]].psi;data.set([...xyz,...face.normal,...psi],k);k+=8}
   gl.bindBuffer(gl.ARRAY_BUFFER,r.buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);r.mesh=mesh;r.cameraKey='';
  }
  const key=[mesh.key,S.yaw,S.pitch].join(':');
  if(key!==r.cameraKey){
   const ca=Math.cos(S.yaw),sa=Math.sin(S.yaw),cp=Math.cos(S.pitch),sp=Math.sin(S.pitch),depth=mesh.vertices.map(v=>v.xyz[1]/extent*sp+(-v.xyz[0]*sa+v.xyz[2]*ca)/extent*cp);
   const order=mesh.faces.map((face,i)=>({i,z:face.ids.reduce((sum,id)=>sum+depth[id],0)})).sort((a,b)=>b.z-a.z),indices=new Uint32Array(order.length*3);let k=0;
   for(const {i}of order){indices[k++]=i*3;indices[k++]=i*3+1;indices[k++]=i*3+2}
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,r.indices);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.DYNAMIC_DRAW);r.cameraKey=key;r.count=indices.length;
  }
  const rgb=hex=>{const v=hex.trim().slice(1);return[0,2,4].map(i=>parseInt(v.slice(i,i+2),16)/255)};
  gl.uniform4f(u.camera,S.yaw,S.pitch,S.zoom,0);gl.uniform2f(u.phase,Math.cos(S.time/(2*orbital().n**2)),Math.sin(S.time/(2*orbital().n**2)));gl.uniform1f(u.extent,extent);
  gl.uniform1i(u.view,S.view==='density'?0:S.view==='flow'?1:S.view==='real'?2:S.view==='imag'?3:4);gl.uniform1i(u.lightTheme,C.theme==='light');
  gl.uniform1i(u.clipped,S.clip);gl.uniform1i(u.axis,S.plane==='xy'?2:S.plane==='xz'?1:0);gl.uniform1f(u.cut,S.slice*extent);
  gl.uniform3fv(u.positiveColor,rgb(C.acc));gl.uniform3fv(u.negativeColor,rgb(C.blue));
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawElements(gl.TRIANGLES,r.count,gl.UNSIGNED_INT,0);
  g.drawImage(r.canvas,0,0,900,600);return true;
 }catch(error){console.warn('Orbital GPU fallback:',error.message);orbitalGPU=false;return false}
}

function drawOrbitalSurface(g){
 const mesh=orbitalSurface(),phase=cis(1,S.time/(2*orbital().n**2)),axis=S.plane==='xy'?2:S.plane==='xz'?1:0,cut=S.slice*extent;
 if(!gpuOrbitalSurface(g,mesh)){
 // Retain every original face; cache camera-space paths, normals and painter order.
 const projectionKey=[mesh.key,S.yaw,S.pitch,S.zoom,S.clip,S.plane,S.slice].join(':');
 if(surfaceProjection?.key!==projectionKey){
  const ca=Math.cos(S.yaw),sa=Math.sin(S.yaw),cp=Math.cos(S.pitch),sp=Math.sin(S.pitch),scale=215*S.zoom;
  const fastProject=xyz=>{const x=xyz[0]/extent,y=xyz[1]/extent,z=xyz[2]/extent,a=x*ca+z*sa,b=-x*sa+z*ca;return[450+scale*a,320-scale*(y*cp-b*sp),y*sp+b*cp]};
  const projected=mesh.vertices.map(v=>fastProject(v.xyz));
  const faces=mesh.faces.map(face=>({face,z:face.ids.reduce((sum,id)=>sum+projected[id][2],0)})).sort((a,b)=>b.z-a.z),paths=[];
  for(const {face}of faces){
   const {ids,normal}=face;let points;
   if(S.clip){let polygon=ids.map(i=>mesh.vertices[i].xyz),clipped=[];
    for(let i=0;i<polygon.length;i++){const a=polygon[i],b=polygon[(i+1)%polygon.length],ain=a[axis]<=cut,bin=b[axis]<=cut;if(ain)clipped.push(a);if(ain!==bin){const f=(cut-a[axis])/(b[axis]-a[axis]);clipped.push(a.map((v,j)=>v+(b[j]-v)*f))}}
    if(clipped.length<3)continue;points=clipped.map(fastProject);
   }else points=ids.map(i=>projected[i]);
   const a=normal[0]*ca+normal[2]*sa,b=-normal[0]*sa+normal[2]*ca,nv=[a,normal[1]*cp-b*sp,normal[1]*sp+b*cp],light=[-.35,.65,-.68];
   const shade=cl(.42+.58*Math.abs(nv.reduce((sum,v,i)=>sum+v*light[i],0)),.35,1),path=new Path2D();
   points.forEach((p,i)=>i?path.lineTo(p[0],p[1]):path.moveTo(p[0],p[1]));path.closePath();
   paths.push({path,psi:mesh.vertices[ids[0]].psi,shadow:'rgba(0,0,0,'+(1-shade)*.7+')'});
  }
  surfaceProjection={key:projectionKey,paths};
 }
 const colors=new Map();
 for(const face of surfaceProjection.paths){
  const psi=mul(face.psi,phase),key=S.view==='density'||S.view==='flow'?'density':S.view==='real'?String(psi[0]>=0):S.view==='imag'?String(psi[1]>=0):String(((Math.atan2(psi[1],psi[0])*180/PI+360)%360).toFixed(0));
  if(!colors.has(key))colors.set(key,color(psi));
  g.fillStyle=colors.get(key);g.fill(face.path);g.fillStyle=face.shadow;g.fill(face.path);
 }
 }
 if(S.view==='flow')for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
  const xyz=slicePoint(i/3,j/3),v=current(...xyz),length=Math.hypot(...v);if(length<1e-10||norm(evaluate(...xyz))<mesh.peak*.002)continue;
  const a=project(...xyz),b=project(...xyz.map((x,k)=>x+v[k]*extent*.16/length));stroke(g,a,b,C.amber,2);const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);for(const sign of [-1,1])stroke(g,[b[0]-6*Math.cos(angle+sign*.5),b[1]-6*Math.sin(angle+sign*.5)],b,C.amber,2);
 }
 const corners=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([u,v])=>project(...slicePoint(u,v)));for(let i=1;i<corners.length;i++)stroke(g,corners[i-1],corners[i],C.amber,.7);
 g.fillStyle=C.mut;g.font='11px Helvetica Neue, Arial';g.fillText('Textbook solid · constant density boundary · drag to rotate',18,575);g.fillText('Axes: Bohr radii a₀ · change threshold / cut away to inspect internal shells',18,594);
 $('density-note').textContent='Surface: ρ = '+mesh.level.toExponential(3)+' a₀⁻³ ('+(100*S.surfaceLevel).toFixed(2)+'% of sampled peak). This is a density boundary, not a fixed probability enclosure.'+(S.clip?' Cutaway surfaces are open.':'');
}

observationControls();updateControls();paint();requestAnimationFrame(tick);window.quantumLab={state:S,evaluate,current,paint,setup,dimension,orbitals:ORBITALS,get extent(){return extent},get metrics(){return metrics}};window.__moduleReady=true;
if(new URLSearchParams(location.search).has('embed'))document.body.classList.add('embed');
addEventListener('message',e=>{if(e.source===parent&&e.data&&e.data.type==='quantum-visibility'){S.paused=!e.data.visible;$('pause').textContent=S.paused?'Resume':'Pause';$('stage-pause').textContent=$('pause').textContent;last=0}});

if(new URLSearchParams(location.search).has('embed')){let prevHeight=0;new ResizeObserver(()=>{const height=document.documentElement.scrollHeight;if(Math.abs(height-prevHeight)>3){prevHeight=height;parent.postMessage({type:'quantum-height',height},'*')}}).observe(document.body);}
