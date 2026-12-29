// Centimetres, Y up. Two equal links meet above the shoulder-to-wrist line.
export function pose([x,y,z]){
 const r=Math.hypot(x+35,z), h=y+12-18, d=Math.hypot(r,h);
 if(d>104)throw Error('Outside arm reach');
 const offset=Math.sqrt(52**2-d*d/4);
 const radius=r/2-h*offset/d;
 return [[-35,18,0],[-35+radius*(x+35)/r,18+h/2+r*offset/d,radius*z/r],[x,y+12,z]];
}
export const limits=[[-5,55],[5,45],[-34,34]];
export function validate(plan){
 if(!Array.isArray(plan)||plan.length>500)throw Error('Limit 500 commands');
 for(const item of plan){
  if(item==='grip'||item==='release')continue;
  if(!Array.isArray(item)||item.length!==3||!limits.every(([lo,hi],i)=>Number.isFinite(item[i])&&item[i]>=lo&&item[i]<=hi))
   throw Error('Use the slider ranges for move(x,y,z)');
  pose(item);
 }
 return plan;
}
export const standard=[[12,5,-26],[12,5,0],[12,5,26]];
// Pick each cube from its starting point and place it in its own lane on the pad.
export function transfer(cubes){
 return cubes.flatMap(([x,y,z],i)=>{
  const lane=(i-1)*26;
  return [[x,32,z],[x,y,z],'grip',[x,32,z],[45,32,lane],[45,8,lane],'release',[45,32,lane]];
 });
}
// Random starts left of the pad, spaced so the open gripper fits around each cube.
export function shuffle(random=Math.random){
 const pick=(lo,hi)=>Math.round((lo+(hi-lo)*random())*10)/10;
 for(;;){
  const c=[0,1,2].map(()=>[pick(0,22),5,pick(-32,32)]);
  if(c.every((a,i)=>c.slice(i+1).every(b=>Math.abs(a[2]-b[2])>=15)))return c;
 }
}
