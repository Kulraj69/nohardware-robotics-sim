const assert=require('assert'),S=require('./sim-core');
const pts=S.fk([0,0,0],[100,100,100],{x:0,y:0});assert.strictEqual(pts.at(-1).x,300);
const sol=S.ik({x:620,y:360},[210,175,125],{x:300,y:650});assert(sol.error<2,sol);
const o={x:0,y:0,vx:10,vy:0,held:false};for(let i=0;i<120;i++)S.stepObject(o,1/60,900,100);assert.strictEqual(o.y,100);
assert(S.scoreTask({x:170,y:650},{x:170,y:650,r:62}).success);
assert(S.exportPython([[0,1,2]]).includes('waypoints'));
console.log('all tests pass',sol);
