// Rigid-body scene and arm motion, without rendering. Centimetres, Y up.
import * as C from './vendor/cannon-es.mjs';
import {pose} from './motion.mjs';
export const dt=1/120;
export function createSim(say=()=>{}){
 // Sleeping stays off: the arm is teleported and never wakes a sleeping cube.
 const world=new C.World({gravity:new C.Vec3(0,-981,0),allowSleep:false});
 world.solver.iterations=24;
 world.defaultContactMaterial.friction=.55;
 world.defaultContactMaterial.restitution=.06;
 function box(size,p,type){
  const body=new C.Body({type,mass:type===C.Body.DYNAMIC?.25:0,shape:new C.Box(new C.Vec3(...size.map(v=>v/2))),position:new C.Vec3(...p)});
  world.addBody(body);
  return {size,body};
 }
 const table=box([144,5,104],[0,-2.5,0],C.Body.STATIC);
 const cubes=[0,1,2].map(()=>box([10,10,10],[0,5,0],C.Body.DYNAMIC));
 const moving=size=>box(size,[0,0,0],C.Body.KINEMATIC);
 const links=[moving([8,52,8]),moving([7,52,7])];
 const palm=moving([18,4,7]);
 const fingers=[moving([1.5,10,6]),moving([1.5,10,6])];
 const up=new C.Vec3(0,1,0);
 const sim={table,cubes,links,palm,fingers,joints:[],pos:[12,32,-26],target:[12,32,-26],held:null,queue:[]};
 let program=null;
 function place({body},p){body.position.set(...p);body.aabbNeedsUpdate=true}
 function arm(){
  const points=sim.joints=pose(sim.pos),[x,y,z]=sim.pos;
  links.forEach((l,i)=>{
   const a=new C.Vec3(...points[i]),b=new C.Vec3(...points[i+1]);
   l.body.quaternion.setFromVectors(up,b.vsub(a).unit());
   place(l,a.vadd(b).scale(.5).toArray());
  });
  place(palm,[x,y+9,z]);
  fingers.forEach((f,i)=>place(f,[x+(i?1:-1)*(sim.held?5.85:8),y+1,z]));
  if(sim.held)place(sim.held,sim.pos);
 }
 sim.grab=close=>{
  if(close&&!sim.held){
   const tool=new C.Vec3(...sim.pos);
   const cube=cubes.find(o=>o.body.position.distanceTo(tool)<2);
   if(!cube){
    let where='';
    if(program){
     const n=program.total-sim.queue.length,line=program.lines[n-1];
     where=' at command '+n+(line?' (line '+line+')':'')+' • '+sim.queue.length+' skipped';
    }
    sim.queue=[];program=null;
    say('Missed cube'+where+'. Grip within 2 cm.');
    return;
   }
   sim.held=cube;
   const b=cube.body;
   b.type=C.Body.KINEMATIC;b.velocity.setZero();b.angularVelocity.setZero();
   b.quaternion.set(0,0,0,1);b.updateMassProperties();
  }else if(!close&&sim.held){
   const b=sim.held.body;
   b.type=C.Body.DYNAMIC;b.updateMassProperties();sim.held=null;
  }
  say(sim.held?'Holding cube':'Open');
 };
 sim.halt=()=>{sim.queue=[];program=null;sim.target=sim.pos.slice()};
 sim.reset=starts=>{
  sim.halt();sim.grab(false);
  sim.pos=[12,32,-26];sim.target=sim.pos.slice();
  cubes.forEach((o,i)=>{
   const b=o.body;
   place(o,starts[i]);b.velocity.setZero();b.angularVelocity.setZero();b.quaternion.set(0,0,0,1);
  });
  arm();
 };
 sim.play=(plan,lines=[])=>{sim.queue=plan.slice();program={total:plan.length,lines,rest:0}};
 sim.settled=()=>cubes.filter(o=>{
  const b=o.body,{x,y,z}=b.position;
  return o!==sim.held&&Math.abs(x-45)<6&&Math.abs(z)<34&&Math.abs(y-5)<.35&&b.velocity.length()<1&&b.angularVelocity.length()<.1;
 }).length;
 sim.step=()=>{
  const {pos,target,queue}=sim,distance=Math.hypot(...target.map((v,i)=>v-pos[i]));
  if(distance>.001)sim.pos=pos.map((v,i)=>v+(target[i]-v)*Math.min(1,60*dt/distance));
  else if(queue.length){
   const cmd=queue.shift();
   if(Array.isArray(cmd))sim.target=cmd;
   else sim.grab(cmd==='grip');
  }else if(program&&++program.rest>=60){
   program=null;say('Finished • '+sim.settled()+' / 3 settled');
  }
  arm();world.step(dt);
 };
 return sim;
}
