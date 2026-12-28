// Vertical plane, +Z shaft, COM on local +X. Static gravity only.
export function torque(degrees,grams,mm){
 return Math.abs(Math.cos(degrees*Math.PI/180))*9.80665*grams*mm/1e6;
}
export function samples(start,end){
 if(!Number.isInteger(start)||!Number.isInteger(end)||start< -180||end>180||start>=end)throw Error('Choose increasing whole degrees from −180 to 180.');
 return Array.from({length:end-start+1},(_,i)=>start+i);
}
export function summarize(rows,limit){
 const hits=rows.filter(r=>r.hit);
 const peak=rows.reduce((a,b)=>a.load>=b.load?a:b);
 return {hits,peak,over:peak.load>limit};
}
