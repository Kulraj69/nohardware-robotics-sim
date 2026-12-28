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
export const demo=[-26,0,26].flatMap(z=>[[12,32,z],[12,5,z],'grip',[12,32,z],[45,32,z],[45,8,z],'release',[45,32,z]]);
