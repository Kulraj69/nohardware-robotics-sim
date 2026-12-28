import * as T from 'three';
import {OrbitControls} from 'https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/controls/OrbitControls.js';
import * as C from 'https://cdn.jsdelivr.net/npm/cannon-es@0.20.0/dist/cannon-es.js';
import {pose,limits,validate,demo} from './motion.mjs';
const $=id=>document.getElementById(id), say=s=>$('status').textContent=s;
const scene=new T.Scene(), camera=new T.PerspectiveCamera(43,1,1,900);
const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
$('view').append(renderer.domElement);
const orbit=new OrbitControls(camera,renderer.domElement);
orbit.target.set(0,23,0);
orbit.maxPolarAngle=1.52;
orbit.enablePan=false;
orbit.minDistance=75;
orbit.maxDistance=380;
new ResizeObserver(()=>{
 const {clientWidth:w,clientHeight:h}=$('view');
 camera.aspect=w/h;
 camera.position.set(80,110,162).multiplyScalar(Math.max(1,1.08/camera.aspect));
 camera.updateProjectionMatrix();
 renderer.setSize(w,h);
 orbit.update();
}).observe($('view'));
scene.add(new T.HemisphereLight(0xeefaff,0xa2b2c6,1.8));
const sun=new T.DirectionalLight(0xfff4df,2.5);
sun.position.set(-55,130,65);
sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-100,right:100,top:100,bottom:-100,far:350});
sun.shadow.mapSize.set(2048,2048);
sun.shadow.bias=-.0003;
scene.add(sun);
const world=new C.World({gravity:new C.Vec3(0,-981,0),allowSleep:true});
world.solver.iterations=24;
world.defaultContactMaterial.friction=.55;
world.defaultContactMaterial.restitution=.06;
const steel=0x263038,white=0xdde6ea,lime=0xbaff64;
function mesh(geometry,color,p){
 const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color,metalness:.25,roughness:.48}));
 m.position.set(...p);m.castShadow=m.receiveShadow=true;scene.add(m);return m;
}
function box(size,color,p,type=C.Body.STATIC){
 const m=mesh(new T.BoxGeometry(...size),color,p);
 const b=new C.Body({type,mass:type===C.Body.DYNAMIC?.25:0,shape:new C.Box(new C.Vec3(...size.map(v=>v/2))),position:new C.Vec3(...p)});
 world.addBody(b);
 return {m,b,p};
}
box([144,5,104],0x344048,[0,-2.5,0]);
const grid=new T.GridHelper(100,20,0x61727a,0x47575e);
grid.scale.x=1.4;grid.position.y=.04;scene.add(grid);
const pad=mesh(new T.PlaneGeometry(22,78),0x537944,[45,.09,0]);
pad.rotation.x=-Math.PI/2;pad.castShadow=false;
for(const x of [34,56])mesh(new T.BoxGeometry(.5,.2,78),lime,[x,.1,0]);
for(const [r,h,y,c] of [[13,4,2,steel],[11,2,5,lime],[9,12,12,white]])
 mesh(new T.CylinderGeometry(r,r,h,48),c,[-35,y,0]);
const cubes=[0xff7847,0x58bafa,0xffcb52].map((c,i)=>box([10,10,10],c,[12,5,(i-1)*26],C.Body.DYNAMIC));
const moving=(size,c)=>box(size,c,[0,0,0],C.Body.KINEMATIC);
const links=[moving([8,52,8],white),moving([7,52,7],white)];
const joints=[6,5.5,5].map(r=>mesh(new T.SphereGeometry(r,32,24),steel,[0,0,0]));
const palm=moving([18,4,7],lime);
const fingers=[moving([1.5,10,6],steel),moving([1.5,10,6],steel)];
let pos,target,held,queue,worker,timer;
function place({m,b},p){
 m.position.set(...p);
 b.position.copy(m.position);b.quaternion.copy(m.quaternion);b.aabbNeedsUpdate=true;
}
function arm(){
 const points=pose(pos).map(a=>new T.Vector3(...a));
 points.forEach((p,i)=>joints[i].position.copy(p));
 links.forEach((l,i)=>{
  const a=points[i],b=points[i+1];
  l.m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize());
  place(l,a.clone().lerp(b,.5).toArray());
 });
 const [x,y,z]=pos;
 place(palm,[x,y+9,z]);
 fingers.forEach((f,i)=>place(f,[x+(i?1:-1)*(held?5.85:8),y+1,z]));
 if(held)place(held,pos);
}
function grab(close){
 if(close&&!held){
  held=cubes.find(o=>o.b.position.distanceTo(new C.Vec3(...pos))<2);
  if(!held){queue=[];say('Missed cube • move within 2 cm');return}
  held.b.type=C.Body.KINEMATIC;held.b.wakeUp();
  held.b.velocity.setZero();held.b.angularVelocity.setZero();
  held.m.quaternion.identity();held.b.updateMassProperties();
 }else if(!close&&held){
  held.b.type=C.Body.DYNAMIC;held.b.updateMassProperties();held.b.wakeUp();held=null;
 }
 $('grip').textContent=held?'Release':'Grip';
 say(held?'Holding cube':'Open');
}
function stop(){
 worker?.terminate();worker=null;clearTimeout(timer);
 queue=[];target=pos.slice();say('Stopped');
}
function reset(){
 pos=[12,32,-26];stop();grab(false);
 for(const {b,p} of cubes){
  b.position.set(...p);b.velocity.setZero();b.angularVelocity.setZero();
  b.quaternion.set(0,0,0,1);b.aabbNeedsUpdate=true;b.wakeUp();
 }
 $('log').textContent='';arm();say('Ready');
}
const sliders=limits.map(([min,max],i)=>{
 const label=document.createElement('label');
 label.innerHTML='XYZ'[i]+'<input type="range" min="'+min+'" max="'+max+'"><output></output>';
 $('axes').append(label);
 const input=label.querySelector('input');
 input.oninput=()=>{
  const next=target.slice();next[i]=+input.value;
  try{pose(next);stop();target=next;say('Manual')}catch(e){say(e.message)}
 };
 return input;
});
$('reset').onclick=reset;
$('stop').onclick=stop;
$('grip').onclick=()=>{stop();grab(!held)};
$('demo').onclick=()=>{reset();queue=validate(demo).slice();say('Demo running')};
$('save').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([$('code').value]));
 a.download='transfer.py';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
$('run').onclick=()=>{
 reset();say('Loading Python…');
 worker=new Worker('python.js');
 timer=setTimeout(()=>{stop();say('Python timed out after 60 s')},60000);
 worker.onerror=e=>{stop();say(e.message||'Python unavailable')};
 worker.onmessage=({data})=>{
  stop();
  try{
   if(data.error)throw Error(data.error);
   const [plan,out]=JSON.parse(data.result);
   queue=validate(plan);$('log').textContent=out;say(queue.length?'Playing Python moves':'Finished');
  }catch(e){say('Python error');$('log').textContent=String(e)}
 };
 worker.postMessage($('code').value);
};
const dt=1/120;
function step(){
 const distance=Math.hypot(...target.map((v,i)=>v-pos[i]));
 if(distance>.001){
  pos=pos.map((v,i)=>v+(target[i]-v)*Math.min(1,60*dt/distance));
 }else if(queue.length){
  const cmd=queue.shift();
  if(Array.isArray(cmd))target=cmd;
  else grab(cmd==='grip');
 }
 arm();world.step(dt);
}
reset();
let last=performance.now(),acc=0;
renderer.setAnimationLoop(now=>{
 acc+=Math.min(.1,(now-last)/1000);last=now;
 while(acc>=dt){step();acc-=dt}
 let count=0;
 for(const o of cubes){
  o.m.position.copy(o.b.position);o.m.quaternion.copy(o.b.quaternion);
  const {x,y,z}=o.b.position;
  if(o!==held&&Math.abs(x-45)<6&&Math.abs(z)<34&&Math.abs(y-5)<.35&&o.b.velocity.length()<1&&o.b.angularVelocity.length()<.1)count++;
 }
 sliders.forEach((el,i)=>{el.value=target[i];el.nextElementSibling.value=pos[i].toFixed(1)});
 $('score').textContent=count+' / 3 settled'+(count===3?' • Complete':'');
 $('hud').textContent='120 Hz  /  9.81 m/s²  /  '+queue.length+' queued';
 renderer.render(scene,camera);
});
