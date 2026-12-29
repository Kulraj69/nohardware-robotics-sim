import * as T from 'three';
import {OrbitControls} from './vendor/three/OrbitControls.js';
import {createSim,dt} from './physics.mjs';
import {pose,limits,validate,standard,transfer,shuffle} from './motion.mjs';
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
let framed=false;
new ResizeObserver(()=>{
 const {clientWidth:w,clientHeight:h}=$('view');
 camera.aspect=w/h;
 if(!framed){framed=true;camera.position.set(80,110,162).multiplyScalar(Math.max(1,1.08/camera.aspect))}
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
const sim=createSim(say);
const steel=0x263038,white=0xdde6ea,lime=0xbaff64;
function mesh(geometry,color,p){
 const m=new T.Mesh(geometry,new T.MeshStandardMaterial({color,metalness:.25,roughness:.48}));
 m.position.set(...p);m.castShadow=m.receiveShadow=true;scene.add(m);return m;
}
const bound=[];
function show({size,body},color){bound.push([mesh(new T.BoxGeometry(...size),color,[0,0,0]),body])}
show(sim.table,0x344048);
const grid=new T.GridHelper(100,20,0x61727a,0x47575e);
grid.scale.x=1.4;grid.position.y=.04;scene.add(grid);
const pad=mesh(new T.PlaneGeometry(22,78),0x537944,[45,.09,0]);
pad.rotation.x=-Math.PI/2;pad.castShadow=false;
for(const x of [34,56])mesh(new T.BoxGeometry(.5,.2,78),lime,[x,.1,0]);
for(const [r,h,y,c] of [[13,4,2,steel],[11,2,5,lime],[9,12,12,white]])
 mesh(new T.CylinderGeometry(r,r,h,48),c,[-35,y,0]);
sim.cubes.forEach((o,i)=>show(o,[0xff7847,0x58bafa,0xffcb52][i]));
sim.links.forEach(o=>show(o,white));
show(sim.palm,lime);
sim.fingers.forEach(o=>show(o,steel));
const joints=[6,5.5,5].map(r=>mesh(new T.SphereGeometry(r,32,24),steel,[0,0,0]));
let layout=standard,worker=null,job=null,timer;
// A spare Python worker loads in the background, so each run gets a clean interpreter quickly.
function warm(){
 const w=worker=new Worker('python.js');
 const fail=text=>{
  if(w!==worker)return;
  w.terminate();worker=null;
  if(job){job=null;clearTimeout(timer);say('Python unavailable');$('log').textContent=text}
 };
 w.onerror=e=>fail(e.message||'Could not load the Python worker');
 w.onmessage=({data})=>{
  if(w!==worker)return;
  if(data.failed)return fail(data.failed);
  if(data.ready){w.ready=true;if(job)send();return}
  if(!job)return;
  job=null;recycle();finish(JSON.parse(data.result));
 };
}
function recycle(){clearTimeout(timer);worker?.terminate();warm()}
function send(){
 job.sent=true;say('Running Python…');
 timer=setTimeout(()=>{stop();say('Python timed out after 60 s')},60000);
 worker.postMessage(job);
}
function finish({commands,lines,output,error}){
 $('log').textContent=[output.trimEnd(),error].filter(Boolean).join('\n');
 if(error)return say('Python error');
 try{
  validate(commands);
  if(!commands.length)return say('Finished • no commands');
  sim.play(commands,lines);say('Playing Python moves');
 }catch(e){say('Python error');$('log').textContent=String(e)}
}
function stop(){
 const sent=job?.sent;job=null;
 if(sent)recycle();
 sim.halt();say('Stopped');
}
function reset(){
 stop();sim.reset(layout);
 $('log').textContent='';say('Ready');
}
function arrange(next){
 layout=next;$('standard').hidden=layout===standard;
 reset();say(layout===standard?'Standard layout':'Shuffled layout');
}
const sliders=limits.map(([min,max],i)=>{
 const label=document.createElement('label');
 label.innerHTML='XYZ'[i]+'<input type="range" min="'+min+'" max="'+max+'"><output></output>';
 $('axes').append(label);
 const input=label.querySelector('input');
 input.oninput=()=>{
  const next=sim.target.slice();next[i]=+input.value;
  try{pose(next);stop();sim.target=next;say('Manual')}catch(e){say(e.message)}
 };
 return input;
});
$('reset').onclick=reset;
$('stop').onclick=stop;
$('grip').onclick=()=>{stop();sim.grab(!sim.held)};
$('demo').onclick=()=>{reset();sim.play(validate(transfer(layout)));say('Demo running')};
$('shuffle').onclick=()=>arrange(shuffle());
$('standard').onclick=()=>arrange(standard);
$('save').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([$('code').value]));
 a.download='transfer.py';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
$('run').onclick=()=>{
 reset();
 job={source:$('code').value,state:JSON.stringify({cubes:layout,tool:sim.pos,limits})};
 if(!worker)warm();
 if(worker.ready)send();else say('Loading Python…');
};
reset();warm();
let last=performance.now(),acc=0;
renderer.setAnimationLoop(now=>{
 acc+=Math.min(.1,(now-last)/1000);last=now;
 while(acc>=dt){sim.step();acc-=dt}
 for(const [m,b] of bound){m.position.copy(b.position);m.quaternion.copy(b.quaternion)}
 sim.joints.forEach((p,i)=>joints[i].position.set(...p));
 sliders.forEach((el,i)=>{el.value=sim.target[i];el.nextElementSibling.value=sim.pos[i].toFixed(1)});
 const count=sim.settled();
 $('grip').textContent=sim.held?'Release':'Grip';
 $('score').textContent=count+' / 3 settled'+(count===3?' • Complete':'');
 $('hud').textContent='120 Hz  /  9.81 m/s²  /  '+sim.queue.length+' queued';
 renderer.render(scene,camera);
});
