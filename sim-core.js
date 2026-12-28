(function(root,factory){const api=factory();if(typeof module!=='undefined')module.exports=api;root.SimCore=api;})(typeof self!=='undefined'?self:this,function(){
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function fk(angles,lengths,base={x:0,y:0}){let x=base.x,y=base.y,a=0;const pts=[{x,y}];angles.forEach((da,i)=>{a+=da;x+=lengths[i]*Math.cos(a);y+=lengths[i]*Math.sin(a);pts.push({x,y});});return pts;}
function ik(target,lengths,base={x:0,y:0},seed=[-.6,.9,-.3]){
 // CCD IK, deterministic, joint limits
 let angles=seed.slice();const limits=[[-2.8,2.8],[-2.6,2.6],[-2.6,2.6]];
 for(let iter=0;iter<120;iter++){
  for(let j=angles.length-1;j>=0;j--){
   const pts=fk(angles,lengths,base),end=pts[pts.length-1],joint=pts[j];
   const a1=Math.atan2(end.y-joint.y,end.x-joint.x),a2=Math.atan2(target.y-joint.y,target.x-joint.x);
   let d=a2-a1;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;
   angles[j]=clamp(angles[j]+d,limits[j][0],limits[j][1]);
  }
  const end=fk(angles,lengths,base).at(-1);
  if(Math.hypot(end.x-target.x,end.y-target.y)<0.5)break;
 }
 const end=fk(angles,lengths,base).at(-1);
 return {angles,end,error:Math.hypot(end.x-target.x,end.y-target.y),reachable:Math.hypot(target.x-base.x,target.y-base.y)<=lengths.reduce((a,b)=>a+b,0)};
}
function stepObject(o,dt,gravity=900,floorY=0,friction=.82){
 if(o.held)return o;
 o.vy+=gravity*dt;o.x+=o.vx*dt;o.y+=o.vy*dt;
 if(o.y>=floorY){o.y=floorY;if(Math.abs(o.vy)>80)o.vy*=-.28;else o.vy=0;o.vx*=friction;if(Math.abs(o.vx)<2)o.vx=0;}
 return o;
}
function scoreTask(obj,bin){const d=Math.hypot(obj.x-bin.x,obj.y-bin.y);return {distance:d,success:d<bin.r,score:Math.max(0,Math.round(100-d))};}
function exportPython(waypoints){return "# Exported from NoHardware Robotics Sim\n# Joint angles in radians: [shoulder, elbow, wrist]\nwaypoints = "+JSON.stringify(waypoints.map(w=>w.map(v=>+v.toFixed(4))),null,2)+"\n\nfor i, angles in enumerate(waypoints):\n    print(i, angles)  # send to your controller / ROS trajectory here\n";}
return {clamp,fk,ik,stepObject,scoreTask,exportPython};
});
