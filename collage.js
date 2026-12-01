import * as THREE from 'three';
import {stepFragment} from './fragment-physics.mjs';

const systemMotion=matchMedia('(prefers-reduced-motion: reduce)');
const scrollScene=document.querySelector('.scene-scroll');
const poster=document.querySelector('.poster');
const orbit=document.querySelector('.orbit');
const heroComposition=document.querySelector('.hero-composition');
const journey=document.querySelector('.journey-space');
const closing=document.querySelector('.closing');
const cards=[...document.querySelectorAll('.orbit-card')];
const buttons=[...document.querySelectorAll('[data-chapter]')];
let reduced=systemMotion.matches;
document.body.classList.add('scroll-scenes-ready');
let target=0,progress=0,fadePhase=0,closingPhase=0,pending=false,renderFragments=()=>{};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,n)=>{const t=clamp((n-a)/(b-a),0,1);return t*t*(3-2*t);};
function metrics(){const fade=innerHeight*.75,cover=innerHeight,hold=innerHeight*.5;return{top:scrollScene.offsetTop,fade,cover,travel:Math.max(1,scrollScene.offsetHeight-innerHeight-fade-cover-hold)};}
function motionState(){document.body.classList.toggle('motion-reduced',reduced);requestFrame();}
systemMotion.addEventListener('change',e=>{reduced=e.matches;motionState();});
buttons.forEach((button,index)=>button.addEventListener('click',()=>{const m=metrics();scrollTo({top:m.top+m.fade+index/2*m.travel,behavior:reduced?'instant':'smooth'});}));
document.querySelectorAll('a[href="#challenge"]').forEach(link=>link.addEventListener('click',event=>{event.preventDefault();const m=metrics();history.replaceState(null,'','#challenge');scrollTo({top:m.top+m.fade,behavior:reduced?'instant':'smooth'});}));
function cardPosition(value){
  if(value<.28)return 0;
  if(value<.72)return smooth(.28,.72,value);
  if(value<1.28)return 1;
  if(value<1.72)return 1+smooth(1.28,1.72,value);
  return 2;
}
function readScroll(){const m=metrics(),distance=scrollY-m.top;fadePhase=clamp(distance/m.fade,0,1);target=cardPosition(clamp((distance-m.fade)/m.travel,0,1)*2);closingPhase=clamp((distance-m.fade-m.travel)/m.cover,0,1);requestFrame();}
function requestFrame(){if(!pending&&!document.hidden){pending=true;requestAnimationFrame(update);}}
let previousTime=0;
function update(time=0){
  pending=false;
  progress=reduced||Math.abs(progress-target)<.001?target:lerp(progress,target,.12);
  const posterAlpha=reduced?(fadePhase<.5?1:0):1-smooth(.04,.72,fadePhase);
  const orbitAlpha=reduced?1-posterAlpha:smooth(.24,1,fadePhase);
  const closingReveal=reduced?(closingPhase>=.5?1:0):smooth(0,1,closingPhase);
  const curl=Math.sin(closingReveal*Math.PI);
  const motionScale=innerWidth<701?.55:1;
  // Move both scenes through one space; no separate panel enters the viewport.
  heroComposition.style.transform=`scale(${reduced?1:1-.1*smooth(0,.8,fadePhase)})`;
  journey.style.transform=reduced
    ?`translate3d(${-closingReveal*28}vw,${-closingReveal*104}svh,0)`
    :`perspective(1800px) translate3d(${-closingReveal*innerWidth*.28}px,${-closingReveal*innerHeight*1.04}px,${-curl*75*motionScale}px) rotateX(${curl*3*motionScale}deg) rotateY(${-curl*5*motionScale}deg) rotateZ(${-curl*2.5*motionScale}deg)`;
  closing.style.visibility=closingReveal>0?'visible':'hidden';
  closing.inert=closingReveal<.98;
  closing.setAttribute('aria-hidden',String(closingReveal<.5));
  poster.style.opacity=String(posterAlpha);
  orbit.style.opacity=String(orbitAlpha);
  poster.inert=posterAlpha<.08;
  poster.setAttribute('aria-hidden',String(posterAlpha<.02));
  poster.style.visibility=posterAlpha===0?'hidden':'visible';
  orbit.inert=orbitAlpha<.8||closingReveal>.01;
  orbit.setAttribute('aria-hidden',String(orbitAlpha<.5||closingReveal>.5));
  const active=Math.round(target);
  const mobile=innerWidth<701;
  const radius=mobile?Math.min(innerWidth*.72,320):Math.min(innerWidth*.31,510);
  cards.forEach((card,index)=>{
    // Reached cards remain opaque and still until the next opaque card fully covers them.
    const entering=clamp(progress-index+1,0,1);
    const distance=index-progress;
    const arriving=distance>0;
    const angle=clamp(distance,0,1)*Math.PI/2;
    const further=Math.max(0,distance-1);
    const x=reduced?0:arriving?Math.sin(angle)*radius+further*22:0;
    const y=reduced?0:arriving?(Math.cos(angle)-1)*36+further*8:0;
    const scale=reduced||!arriving?1:.86+Math.cos(angle)*.14-further*.035;
    const rotation=reduced||!arriving?0:-Math.sin(angle)*24;
    const covered=progress>=index+1-.00001;
    const opacity=reduced?(index===active?1:0):arriving
      ?(.14+.86*smooth(0,.3,entering))*(1-smooth(1,1.2,distance))
      :covered?0:1;
    card.style.transform=`translate(${x}px,${y}px) perspective(1400px) rotateY(${rotation}deg) scale(${scale})`;
    card.style.opacity=String(opacity);
    card.style.zIndex=String(10+index);
    card.style.visibility=opacity>.001?'visible':'hidden';
    card.dataset.resting=String(reduced?index===active:Math.abs(index-progress)<.001);
    card.inert=index!==active;
    card.setAttribute('aria-hidden',String(index!==active));
    buttons[index].setAttribute('aria-current',String(index===active));
  });
  if(time-previousTime>30||reduced){renderFragments(time*.001,progress);previousTime=time;}
  if((!reduced||Math.abs(progress-target)>.001)&&!document.hidden)requestFrame();
}
addEventListener('scroll',readScroll,{passive:true});
addEventListener('resize',readScroll,{passive:true});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)requestFrame();});
motionState();readScroll();

try{
  const canvas=document.querySelector('#fragment-canvas');
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(45,1,.1,50);camera.position.z=10;
  scene.add(new THREE.AmbientLight(0xffffff,1.3));
  const light=new THREE.DirectionalLight(0xe02753,4);light.position.set(2,5,6);scene.add(light);
  const white=new THREE.DirectionalLight(0xffffff,1.7);white.position.set(-4,1,5);scene.add(white);
  const material=new THREE.MeshStandardMaterial({color:0xffffff,metalness:.45,roughness:.35,transparent:true,opacity:.44});
  const object=new THREE.Object3D();
  const raycaster=new THREE.Raycaster(),pointerNdc=new THREE.Vector2();
  const cameraRight=new THREE.Vector3(),cameraUp=new THREE.Vector3();
  const pointer={x:0,y:0,vx:0,vy:0,active:false,lastMove:0};
  const pointerField={x:0,y:0,vx:0,vy:0,radius:1,speed:0,active:false};
  let pointerBounds={left:0,top:0,width:innerWidth,height:innerHeight};
  let simulationTime=0,interactionRecorded=false;
  addEventListener('pointermove',event=>{
    if(event.pointerType==='touch')return;
    const now=performance.now(),elapsed=Math.max(.008,(now-pointer.lastMove)/1000);
    pointer.vx=pointer.active?lerp(pointer.vx,(event.clientX-pointer.x)/elapsed,.5):0;
    pointer.vy=pointer.active?lerp(pointer.vy,(event.clientY-pointer.y)/elapsed,.5):0;
    pointerBounds=canvas.getBoundingClientRect();
    pointer.x=event.clientX;pointer.y=event.clientY;pointer.lastMove=now;pointer.active=true;requestFrame();
  },{passive:true});
  const leavePointer=()=>{pointer.active=false;pointer.vx=0;pointer.vy=0;};
  document.addEventListener('pointerleave',leavePointer);
  addEventListener('blur',leavePointer);
  let seed=1537;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const silhouettes=[
    // The reference's long diagonal cuts lead the mix; retain diamonds and triangles.
    {count:18,points:[[-.5,-.5],[.5,-.5],[-.5,.5]]},
    {count:32,points:[[0,-.7],[.42,0],[0,.7],[-.42,0]]},
    {count:42,points:[[-.85,-.25],[.35,-.25],[.85,.25],[-.35,.25]]},
    {count:30,points:[[-.9,-.28],[.35,-.28],[.9,.28],[-.62,.28]]},
    {count:24,points:[[-.7,-.1],[-.4,-.4],[.7,-.4],[.7,.1],[.4,.4],[-.7,.4]]},
    {count:14,points:[[-.45,-.45],[.45,-.45],[.45,.45],[-.45,.45]]}
  ];
  const batches=silhouettes.map(({count,points})=>{
    const shape=new THREE.Shape();shape.moveTo(...points[0]);points.slice(1).forEach(p=>shape.lineTo(...p));shape.closePath();
    const geometry=new THREE.ExtrudeGeometry(shape,{depth:.18,bevelEnabled:false,steps:1});
    const mesh=new THREE.InstancedMesh(geometry,material,count);scene.add(mesh);
    const fragments=Array.from({length:count},()=>({x:(rand()-.5)*17,y:(rand()-.5)*11,z:(rand()-.5)*8,size:.04+rand()*.15,phase:rand()*6.28,rx:rand()*3,ry:rand()*3,speed:.025+rand()*.065,offsetX:0,offsetY:0,velocityX:0,velocityY:0,twist:0,angularVelocity:0,mass:.8+rand()*.5}));
    fragments.forEach((_,i)=>mesh.setColorAt(i,new THREE.Color(i%5===0?0xe02753:i%3===0?0xffffff:0x8b0060)));
    return{mesh,fragments};
  });
  function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();pointerBounds=canvas.getBoundingClientRect();requestFrame();}
  addEventListener('resize',resize,{passive:true});resize();
  renderFragments=(time,scrollProgress)=>{
    const clock=reduced?0:time*1.15;
    const travel=reduced?0:smooth(0,1,closingPhase),turn=Math.sin(travel*Math.PI);
    // Keep the same fragment objects alive while moving the view gently down/right.
    camera.position.set(travel*.65,-travel*1.1,10);
    camera.rotation.set(turn*.018,-turn*.025,-turn*.035);
    camera.updateMatrixWorld();
    cameraRight.setFromMatrixColumn(camera.matrixWorld,0);
    cameraUp.setFromMatrixColumn(camera.matrixWorld,1);
    pointerNdc.set((pointer.x-pointerBounds.left)/pointerBounds.width*2-1,1-(pointer.y-pointerBounds.top)/pointerBounds.height*2);
    raycaster.setFromCamera(pointerNdc,camera);
    const delta=simulationTime?Math.min(.05,Math.max(0,time-simulationTime)):1/30;
    simulationTime=time;
    pointer.vx*=Math.exp(-delta*9);pointer.vy*=Math.exp(-delta*9);
    pointerField.active=pointer.active&&!reduced;
    pointerField.speed=Math.min(1.6,Math.hypot(pointer.vx,pointer.vy)/1500);
    batches.forEach(({mesh,fragments})=>{
      fragments.forEach((f,i)=>{
        const baseX=f.x+Math.sin(clock*f.speed+f.phase)*.25,baseY=f.y+Math.cos(clock*f.speed+f.phase)*.24;
        const halfHeight=Math.tan(camera.fov*Math.PI/360)*(camera.position.z-f.z);
        const pixelScale=halfHeight*2/pointerBounds.height;
        const ray=raycaster.ray,depth=(f.z-ray.origin.z)/ray.direction.z;
        pointerField.x=ray.origin.x+ray.direction.x*depth;
        pointerField.y=ray.origin.y+ray.direction.y*depth;
        pointerField.radius=125*pixelScale;
        pointerField.vx=(pointer.vx*cameraRight.x-pointer.vy*cameraUp.x)*pixelScale;
        pointerField.vy=(pointer.vx*cameraRight.y-pointer.vy*cameraUp.y)*pixelScale;
        const hit=stepFragment(f,baseX,baseY,pointerField,delta,reduced);
        if(hit&&!interactionRecorded){interactionRecorded=true;canvas.dataset.pointerPhysics='active';}
        object.position.set(baseX+f.offsetX,baseY+f.offsetY,f.z);
        object.rotation.set(f.rx+clock*f.speed*.3+f.twist*.2,f.ry+clock*f.speed*.4+scrollProgress*.15,f.phase+f.twist);
        object.scale.setScalar(f.size);object.updateMatrix();mesh.setMatrixAt(i,object.matrix);
      });
      mesh.instanceMatrix.needsUpdate=true;
    });
    renderer.render(scene,camera);
  };
  document.body.classList.add('fragments-ready');requestFrame();
}catch(error){console.warn('Fragment scene unavailable; illustrated content retained.',error);}
