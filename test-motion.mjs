import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {limits,pose,standard,transfer,validate} from './motion.mjs';
for(const x of [-5,12,45,55])for(const y of [5,8,32,45])for(const z of [-34,0,34]){
 const joints=pose([x,y,z]);
 for(let i=0;i<2;i++)assert(Math.abs(Math.hypot(...joints[i].map((v,j)=>v-joints[i+1][j]))-52)<1e-8);
}
for(const bad of [[[56,5,0]],[[0,0,0]],[[NaN,5,0]],['bad'],Array(501).fill('grip')])assert.throws(()=>validate(bad));
const source=readFileSync('index.html','utf8').split('rows="12">')[1].split('</textarea>')[0];
const state=JSON.stringify({cubes:standard,tool:[12,32,-26],limits});
const python=program=>JSON.parse(execFileSync('python3',['-c','import sys\nfrom robot import run_program\nprint(run_program(sys.argv[1],sys.argv[2]))',program,state],{env:{...process.env,PYTHONDONTWRITEBYTECODE:'1'}}));
const example=python(source);
assert.equal(example.error,null);
assert.deepEqual(example.commands,validate(transfer(standard)));
assert.equal(example.lines[2],6);
const failed=python('print("before")\nmove("a",5,0)');
assert.match(failed.error,/^Line 2: TypeError: move\(\) x must be a number/);
assert.equal(failed.output,'before\n');
assert.match(python('move(12,60,0)').error,/^Line 1: ValueError: move\(\) y=60 is outside 5 to 45 cm/);
assert.match(python('move(12,float("nan"),0)').error,/outside/);
assert.match(python('x = 1\nif x\n  pass').error,/^Line 2: SyntaxError/);
assert.match(python('while True: grip()').error,/limit of 500/);
assert.deepEqual(python('from fractions import Fraction\nmove(Fraction(25,2),5,0)\nprint(get_pose())').commands,[[12.5,5,0]]);
assert.equal(python('import sys\ngrip()\nsys.exit()').error,null);
console.log('48 poses, invalid commands, Python demo parity and error reports passed');
