import assert from 'node:assert/strict';
import {createSim} from './physics.mjs';
import {shuffle,standard,transfer,validate} from './motion.mjs';
let status='';
const sim=createSim(s=>status=s);
const run=seconds=>{for(let i=0;i<seconds*120;i++)sim.step()};
const at=i=>sim.cubes[i].body.position;

sim.reset(standard);run(3);
sim.play([[-5,32,0],[-5,8,0],[40,8,0]]);run(5);
assert(at(1).x>45,'The gripper must push a cube that has been resting');
assert(Math.abs(at(0).x-12)<.1&&Math.abs(at(2).x-12)<.1);

sim.reset(standard);run(3);
sim.play([[12,32,-26],[12,5,-26],'grip',[12,5,20]]);run(5);
assert(at(1).z-at(0).z>9.5&&at(2).z-at(1).z>9.5,'A held cube must push its neighbours');

sim.reset(standard);
sim.play([[20,5,-26],'grip',[45,32,0]],[1,2,3]);run(5);
assert.match(status,/^Missed cube at command 2 \(line 2\) • 1 skipped/);
assert.equal(sim.queue.length,0);

let seed=1;
const random=()=>(seed=seed*16807%2147483647)/2147483647;
for(let trial=0;trial<=50;trial++){
 const layout=trial?shuffle(random):standard;
 sim.reset(layout);sim.play(validate(transfer(layout)));run(30);
 assert.equal(status,'Finished • 3 / 3 settled','Layout '+JSON.stringify(layout));
}
console.log('Pushing, missed grips and 51 layouts passed');
