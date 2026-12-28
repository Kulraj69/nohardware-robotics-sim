const assert=require('assert'),S=require('./sim-core');
const pts=S.fk([0,0,0],[100,100,100],{x:0,y:0});assert.strictEqual(pts.at(-1).x,300);
const sol=S.ik({x:620,y:360},[210,175,125],{x:300,y:650});assert(sol.error<2,sol);
const o={x:0,y:0,vx:10,vy:0,held:false};for(let i=0;i<120;i++)S.stepObject(o,1/60,900,100);assert.strictEqual(o.y,100);
assert(S.scoreTask({x:170,y:650},{x:170,y:650,r:62}).success);
assert(S.exportPython([[0,1,2]]).includes('waypoints'));
console.log('all tests pass',sol);

// Exercise the real page loop without a DOM dependency.
const vm=require('node:vm');
const script=require('node:fs').readFileSync('classic.html','utf8').split('<script>')[1].split('</script>')[0];
const canvas=new Proxy({},{get:()=>()=>{}});
for(const [speed,gravity] of [[1,0],[5,900],[10,1800]])
for(const selectedIndex of [0,1,2]){
 const ui={task:{selectedIndex},speed:{value:speed},gravity:{value:gravity},c:{getContext:()=>canvas}};
 const context=vm.createContext({SimCore:S,window:{},performance:{now:()=>0},
  requestAnimationFrame(){},document:{getElementById:id=>ui[id]??={}}});
 const run=code=>vm.runInContext(code,context);
 run(script);
 ui.auto.onclick();
 ui.reset.onclick();
 assert(run('!auto && !held && score===0'));
 for(let step=1;step<=3;step++){
  ui.auto.onclick();
  run('for(let i=0;i<2400 && auto;i++)frame(last+1000/60)');
  assert.strictEqual(run('score'),step*100,run('JSON.stringify({mode,stage,auto,e:end(),blocks})'));
 }
 assert(ui.auto.disabled);
 ui.reset.onclick();
 assert.strictEqual(run('stage'),0);
}
console.log('All three demos complete');
