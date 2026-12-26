import gsap from 'gsap';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import * as THREE from 'three';
gsap.registerPlugin(ScrollTrigger);

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const root=document.documentElement;
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const css=getComputedStyle(root), tok=n=>css.getPropertyValue(n).trim();
const state={sky:0,pitch:.1};
const pointer={x:0,y:0};
addEventListener('pointermove',e=>{pointer.x=e.clientX/innerWidth*2-1;pointer.y=e.clientY/innerHeight*2-1},{passive:true});

/* ---------- lavender field ---------- */
function tufts(){
  const W=1024,H=512,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  let s=11;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let v=0;v<2;v++){
    const ox=v*512+256;
    for(let i=0;i<15;i++){
      const lean=(i/14-.5)*2+(r()-.5)*.25, tipX=ox+lean*170, tipY=40+Math.abs(lean)*95+r()*70, bx=ox+lean*38;
      const q=t=>{const u=1-t,mx=bx+(tipX-bx)*.25,my=(512+tipY)/2;return[u*u*bx+2*u*t*mx+t*t*tipX,u*u*512+2*u*t*my+t*t*tipY]};
      g.strokeStyle=`hsl(${95+r()*25} 22% ${34+r()*14}%)`;g.lineWidth=3.6;g.beginPath();g.moveTo(...q(0));for(let t=.05;t<=1;t+=.05)g.lineTo(...q(t));g.stroke();
      const n=11;
      for(let k=0;k<n;k++){
        const t=.56+.44*k/(n-1),[x,y]=q(t),w=(1-Math.pow(k/(n-1),2)*.62)*12;
        for(let j=0;j<5;j++){
          g.fillStyle=`hsl(${258+r()*22} ${48+r()*22}% ${50+r()*26}%)`;
          g.beginPath();g.ellipse(x+(j-2)*w*.42,y+(r()-.5)*7,w*.42,w*.66,(j-2)*.35,0,7);g.fill();
        }
      }
    }
  }
  const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t;
}
function makeField(){
  THREE.ColorManagement.enabled=false;
  const canvas=$('#field');
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.outputColorSpace=THREE.LinearSRGBColorSpace;
  const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(48,1,.1,80);
  const keys=[0,.34,.62,1].map((at,i)=>({at,c:['t','m','h'].map(k=>new THREE.Color(tok(`--sky${i}${k}`)))}));
  const U={uTop:{value:new THREE.Color()},uMid:{value:new THREE.Color()},uHor:{value:new THREE.Color()},uSky:{value:0},uTime:{value:0},uTravel:{value:0},uHy:{value:0},uAspect:{value:1},uMap:{value:tufts()}};
  const sky=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader:`varying vec2 v;uniform vec3 uTop,uMid,uHor;uniform float uSky,uTime,uHy,uAspect;
    float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
    float ridge(float x,float s){return sin(x*1.7+s)*.5+sin(x*3.1+s*2.3)*.28+sin(x*6.3+s*.7)*.12;}
    void main(){float y=v.y-uHy;vec2 p=vec2(v.x*uAspect,y);
      vec3 c=mix(uHor,uMid,smoothstep(0.,.55,y));c=mix(c,uTop,smoothstep(.45,1.5,y));
      vec2 sp=vec2(.8*min(uAspect,1.9),mix(-.3,.62,smoothstep(.2,1.,uSky)));float d=length(p-sp);
      vec3 warm=vec3(1.,.86,.66);float on=smoothstep(.22,.6,uSky);
      c=mix(c,warm,exp(-d*2.6)*.75*on);c=mix(c,vec3(1.,.96,.86),smoothstep(.135,.115,d)*on);
      vec2 g=v*vec2(uAspect,1.)*38.;vec2 id=floor(g);float s=h(id);vec2 o=fract(g)-.5-(vec2(h(id+3.),h(id+7.))-.5)*.6;
      c+=vec3(.9,.86,1.)*step(.93,s)*smoothstep(.09,.0,length(o))*(.55+.45*sin(uTime*(.6+s)+s*60.))*(1.-smoothstep(.05,.42,uSky))*smoothstep(.05,.5,y);
      float r1=.12+.07*ridge(p.x*1.1,1.2),r2=.06+.045*ridge(p.x*1.6,4.1);
      c=mix(c,mix(uHor,uMid,.62)*mix(.72,.97,uSky),smoothstep(r1+.006,r1-.006,y));
      c=mix(c,mix(uHor,uTop,.6)*mix(.7,.93,uSky),smoothstep(r2+.006,r2-.006,y));
      gl_FragColor=vec4(c,1.);}`}));
  sky.frustumCulled=false;sky.renderOrder=-2;scene.add(sky);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(160,70).rotateX(-Math.PI/2).translate(0,0,-34),new THREE.ShaderMaterial({uniforms:U,
    vertexShader:`varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 w;uniform vec3 uHor,uMid;uniform float uSky;void main(){
      vec3 soil=mix(vec3(.075,.05,.14),vec3(.46,.38,.56),uSky);float f=smoothstep(4.,44.,-w.z);
      gl_FragColor=vec4(mix(soil,mix(uHor,uMid,.35)*mix(.62,.95,uSky),f),1.);}`}));
  scene.add(ground);
  const small=innerWidth<760, N=small?4200:9000, D=46;
  const geo=new THREE.InstancedBufferGeometry();const q=new THREE.PlaneGeometry(1,1).translate(0,.5,0);
  geo.index=q.index;geo.attributes.position=q.attributes.position;geo.attributes.uv=q.attributes.uv;
  const off=new Float32Array(N*3),mis=new Float32Array(N*4);
  for(let i=0;i<N;i++){
    const rows=30,row=Math.floor(Math.random()*rows)-rows/2+.5;
    off[i*3]=row*1.12+(Math.random()-.5)*.42;off[i*3+1]=0;off[i*3+2]=Math.random()*D;
    mis[i*4]=.72+Math.random()*.38;mis[i*4+1]=Math.random()<.5?0:.5;mis[i*4+2]=Math.random()*6.28;mis[i*4+3]=Math.random();
  }
  geo.setAttribute('aOff',new THREE.InstancedBufferAttribute(off,3));geo.setAttribute('aMis',new THREE.InstancedBufferAttribute(mis,4));geo.instanceCount=N;
  const plants=new THREE.Mesh(geo,new THREE.ShaderMaterial({uniforms:U,side:THREE.DoubleSide,alphaToCoverage:true,
    vertexShader:`attribute vec3 aOff;attribute vec4 aMis;varying vec2 vU;varying float vF,vY,vT;uniform float uTime,uTravel;
    void main(){float z=-mod(aOff.z-uTravel,${D.toFixed(1)});float y=uv.y;float k=aMis.x;
      vec3 p=vec3(aOff.x+position.x*k*1.08,position.y*k,z);
      float gust=sin(uTime*.9+aOff.x*.45+z*.35)*.6+sin(uTime*2.1+aMis.z)*.25;p.x+=gust*.085*y*y;
      vU=vec2(uv.x*.5+aMis.y,uv.y);vY=y;vT=aMis.w;vF=smoothstep(5.,42.,-z);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec2 vU;varying float vF,vY,vT;uniform sampler2D uMap;uniform vec3 uHor,uMid;uniform float uSky;
    void main(){vec4 t=texture2D(uMap,vU);float a=smoothstep(.22,.55,t.a);if(a<.08)discard;
      vec3 c=t.rgb/max(t.a,.35);vec3 night=c*vec3(.47,.35,.55);vec3 day=c*vec3(1.08,1.,1.08);
      c=mix(night,day,smoothstep(.05,.85,uSky));c*=mix(.42,1.08,vY)*mix(.86,1.1,vT);
      c+=vec3(1.,.72,.5)*pow(vY,3.)*.16*smoothstep(.2,.6,uSky);
      c=mix(c,mix(uHor,uMid,.35)*mix(.62,.95,uSky),vF*.9);
      gl_FragColor=vec4(c,a);}`}));
  plants.frustumCulled=false;scene.add(plants);
  let dpr=Math.min(devicePixelRatio||1,1.5);
  const size=()=>{renderer.setPixelRatio(dpr);renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();U.uAspect.value=cam.aspect};
  size();addEventListener('resize',size);
  let px=0,slow=0,last=0,step=0;
  const tan=Math.tan(cam.fov*Math.PI/360);
  root.classList.add('gl');
  return t=>{
    const s=state.sky;let i=0;while(i<keys.length-2&&s>keys[i+1].at)i++;
    const a=keys[i],b=keys[i+1],f=Math.min(1,Math.max(0,(s-a.at)/(b.at-a.at)));
    ['uTop','uMid','uHor'].forEach((n,k)=>U[n].value.lerpColors(a.c[k],b.c[k],f));
    U.uSky.value=s;U.uTime.value=calm?0:t;U.uTravel.value=scrollY*.0028+(calm?0:t*.12);
    px+=(pointer.x-px)*.04;cam.position.set(calm?0:px*.35,1.45,0);
    cam.rotation.set(state.pitch,0,0);U.uHy.value=-Math.tan(state.pitch)/tan;
    renderer.render(scene,cam);
    const dt=t-last;last=t;if(dt>.03&&dt<.5)slow++;else if(slow>0)slow-=.5;
    if(slow>45&&step<2){step++;slow=0;dpr=step===1?1:.75;geo.instanceCount=Math.floor(N*(step===1?.7:.45));size()}
  };
}
let draw=null;try{draw=makeField()}catch(e){console.warn('No WebGL, plain background instead')}

/* ---------- falling lavender ---------- */
const pc=$('#petals'),pg=pc.getContext('2d');let bits=[];
const hues=[tok('--lav'),tok('--sky2t'),tok('--sky2m'),tok('--sky1m'),tok('--yellow')];
const fit=()=>{pc.width=innerWidth;pc.height=innerHeight};fit();addEventListener('resize',fit);
function shower(n=170){
  if(calm)n=0;
  for(let i=0;i<n;i++)bits.push({x:Math.random()*innerWidth,y:-20-Math.random()*innerHeight*.9,v:1.3+Math.random()*2.2,s:5+Math.random()*9,a:Math.random()*6.3,w:(Math.random()-.5)*.07,p:Math.random()*6.3,c:hues[Math.random()<.1?4:Math.floor(Math.random()*4)]});
}
function fall(t){
  if(!bits.length)return;pg.clearRect(0,0,pc.width,pc.height);
  bits=bits.filter(b=>b.y<innerHeight+30);
  for(const b of bits){b.y+=b.v;b.x+=Math.sin(t*1.4+b.p)*.9;b.a+=b.w;
    pg.save();pg.translate(b.x,b.y);pg.rotate(b.a);pg.scale(1,.35+.65*Math.abs(Math.cos(t*2+b.p)));pg.fillStyle=b.c;
    pg.beginPath();pg.moveTo(0,-b.s);pg.quadraticCurveTo(b.s*.9,-b.s*.2,0,b.s);pg.quadraticCurveTo(-b.s*.9,-b.s*.2,0,-b.s);pg.fill();pg.restore()}
  if(!bits.length)pg.clearRect(0,0,pc.width,pc.height);
}

/* ---------- song ---------- */
let player=null,ready=false,want=false,playing=false;
const mini=$('#mini'),songbtn=$('#songbtn');
const label=()=>{mini.textContent=playing?'Pause song':'Play song';songbtn.textContent=playing?'Pause the song':'Play the song'};
if(location.protocol.startsWith('http')){
  window.onYouTubeIframeAPIReady=()=>{player=new YT.Player('player',{videoId:'bDUXDJ7IC-g',width:'100%',height:'100%',playerVars:{playsinline:1,rel:0,origin:location.origin},events:{
    onReady(){ready=true;mini.hidden=false;label();if(want)player.playVideo()},
    onError(e){console.warn('YouTube error',e.data)},
    onStateChange(e){if(e.data===0){player.seekTo(0);player.playVideo()}playing=e.data===1||e.data===3;label()}}})};
  const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';document.head.append(s);
}
const play=()=>{want=true;if(ready)player.playVideo()};
const toggle=()=>{if(!ready){if(location.protocol==='file:')open('https://www.youtube.com/watch?v=bDUXDJ7IC-g','_blank','noopener');else want=true;return}playing?player.pauseVideo():player.playVideo()};
mini.onclick=toggle;songbtn.onclick=toggle;

/* ---------- scroll story ---------- */
let lenis=null;
const secs=$$('main>section');
if(!calm){
  root.classList.add('motion');
  lenis=new Lenis({lerp:.09});lenis.on('scroll',ScrollTrigger.update);
}
gsap.ticker.lagSmoothing(0);
state.sky=+secs[0].dataset.sky;state.pitch=+secs[0].dataset.pitch;
secs.forEach((s,i)=>{if(!i)return;const p=secs[i-1].dataset,n=s.dataset;
  gsap.fromTo(state,{sky:+p.sky,pitch:+p.pitch},{sky:+n.sky,pitch:+n.pitch,ease:'none',immediateRender:false,overwrite:false,scrollTrigger:{trigger:s,start:'top 95%',end:'top 15%',scrub:true}});
});
if(!calm){
  const scrub=(id,extra={})=>gsap.timeline({defaults:{ease:'none'},scrollTrigger:{trigger:id,start:'top top',end:'bottom bottom',scrub:.6,...extra}});
  gsap.from('#open h1, #open .lead, #open .btn',{y:36,opacity:0,duration:1.1,stagger:.14,ease:'power3.out',delay:.15});

  // kolam: dots, one line, then the flower
  const line=$('#line'),tip=$('#tip'),len=line.getTotalLength(),head={v:0};
  const place=()=>{const p=line.getPointAtLength(len*head.v);tip.setAttribute('cx',p.x);tip.setAttribute('cy',p.y)};place();
  gsap.set('.line,.powder',{strokeDashoffset:1});gsap.set('.dots circle',{scale:0,transformOrigin:'50% 50%'});gsap.set('#poo',{scale:0,rotation:-120,svgOrigin:'0 0'});
  const says=$$('.say');gsap.set(says.slice(1),{opacity:0,y:40});
  gsap.fromTo('#kolam-svg',{rotateX:66,scale:.82},{rotateX:0,scale:1,ease:'none',scrollTrigger:{trigger:'#kolam',start:'top 70%',end:'top -110%',scrub:.6}});
  gsap.to('.dots circle',{scale:1,stagger:.01,duration:.08,ease:'none',scrollTrigger:{trigger:'#kolam',start:'top 60%',end:'top -10%',scrub:.6}});
  scrub('#kolam')
    .to(tip,{opacity:1,duration:.02},.04)
    .to('.line,.powder',{strokeDashoffset:0,duration:.68},.04)
    .to(head,{v:1,duration:.68,onUpdate:place},.04)
    .to(says[0],{opacity:0,y:-40,duration:.05},.3).to(says[1],{opacity:1,y:0,duration:.05},.35)
    .to(says[1],{opacity:0,y:-40,duration:.05},.68).to(tip,{opacity:0,duration:.02},.72)
    .to(says[2],{opacity:1,y:0,duration:.06},.73).to('#poo',{scale:1,rotation:0,duration:.14,ease:'back.out(1.6)'},.73).to({},{duration:.13});

  // three words on one ribbon
  const rib=$('#ribbon');
  scrub('#words',{invalidateOnRefresh:true}).fromTo(rib,{x:()=>innerWidth*.35},{x:()=>-(rib.scrollWidth-innerWidth),duration:.92}).to({},{duration:.08});

  // report card
  gsap.from('#sheet',{rotateX:38,y:120,transformPerspective:1300,ease:'none',scrollTrigger:{trigger:'#report',start:'top 90%',end:'top 5%',scrub:.6}});
  $$('.pen').forEach(p=>gsap.fromTo(p,{clipPath:'inset(-10% 100% -10% 0%)'},{clipPath:'inset(-10% -4% -10% 0%)',duration:.9,ease:'power1.inOut',scrollTrigger:{trigger:p,start:'top 78%'}}));

  // the two of us
  const cr=()=>innerWidth<760?'12rem':'24rem';
  gsap.timeline({defaults:{ease:'none'},scrollTrigger:{trigger:'#us',start:'top 60%',end:'bottom bottom',scrub:.6}})
    .fromTo('#arch',{clipPath:()=>`inset(38% 30% 0% 30% round ${cr()} ${cr()} 1rem 1rem)`},{clipPath:()=>`inset(0% 0% 0% 0% round ${cr()} ${cr()} 1rem 1rem)`,duration:.6},0)
    .fromTo('#arch img',{scale:1.35},{scale:1,duration:.8},0)
    .fromTo('#us h2',{opacity:0,y:70},{opacity:1,y:0,duration:.25},.4).to({},{duration:.15});

  // words that light up as she reads
  $$('.lit').forEach(el=>{const t=el.textContent;el.setAttribute('aria-label',t);el.innerHTML=t.split(' ').map(w=>`<span aria-hidden="true">${w}</span>`).join(' ')});
  scrub('#gave').fromTo('.lit span',{opacity:.16},{opacity:1,stagger:.05,duration:.06}).to({},{duration:.25});

  gsap.from('.screen',{y:90,rotateY:-16,transformPerspective:1200,ease:'none',scrollTrigger:{trigger:'#song',start:'top 85%',end:'top 10%',scrub:.6}});
  gsap.from('.note',{y:110,ease:'none',scrollTrigger:{trigger:'#letter',start:'top 95%',end:'top 25%',scrub:.6}});
  gsap.from('#finale h2',{scale:.6,opacity:0,ease:'none',scrollTrigger:{trigger:'#finale',start:'top 85%',end:'top 20%',scrub:.6}});
  ScrollTrigger.create({trigger:'#card',start:'top 75%',once:true,onEnter:()=>shower(190)});
  const rx=gsap.quickTo('#card','rotateX',{duration:.6}),ry=gsap.quickTo('#card','rotateY',{duration:.6});gsap.set('#card',{transformPerspective:1100});
  addEventListener('pointermove',()=>{rx(-pointer.y*7);ry(pointer.x*9)},{passive:true});
}
$$('img').forEach(i=>{const src=i.getAttribute('src');let n=0;const again=()=>{if(n++<4)setTimeout(()=>{i.src=src+'?r='+n},300*n)};i.addEventListener('error',again);if(i.complete&&i.src&&!i.naturalWidth&&i.loading!=='lazy')again()});
const begin=()=>{play();lenis?lenis.scrollTo('#kolam',{duration:3.2}):$('#kolam').scrollIntoView()};
$('#begin').onclick=begin;window.siteReady=true;
if(window.earlyTap){$('#begin').textContent='Begin with your song';begin()}
$('#shower').onclick=()=>shower(220);
gsap.ticker.add(t=>{lenis?.raf(t*1000);draw?.(t);fall(t)});
document.fonts.ready.then(()=>ScrollTrigger.refresh());
