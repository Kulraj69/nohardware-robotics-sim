import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {demo,pose,validate} from './motion.mjs';
for(const x of [-5,12,45,55])for(const y of [5,8,32,45])for(const z of [-34,0,34]){
 const joints=pose([x,y,z]);
 for(let i=0;i<2;i++)assert(Math.abs(Math.hypot(...joints[i].map((v,j)=>v-joints[i+1][j]))-52)<1e-8);
}
for(const bad of [[[56,5,0]],[[0,0,0]],[[NaN,5,0]],['bad'],Array(501).fill('grip')])assert.throws(()=>validate(bad));
const source=readFileSync('index.html','utf8').split('rows="10">')[1].split('</textarea>')[0];
const wrapper=readFileSync('python.js','utf8').split('runPythonAsync(`')[1].split('`')[0];
const result=execFileSync('python3',['-c','source='+JSON.stringify(source)+'\n'+wrapper.replace('json.dumps','print(json.dumps').trimEnd()+')']);
assert.deepEqual(JSON.parse(result)[0],validate(demo));
console.log('48 poses, invalid commands and Python demo parity passed');
