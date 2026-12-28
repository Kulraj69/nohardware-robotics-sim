import * as T from 'three';
import {OrbitControls} from 'https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/controls/OrbitControls.js';
import {STLLoader} from 'https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/loaders/STLLoader.js';
import {MeshBVH} from 'https://cdn.jsdelivr.net/npm/three-mesh-bvh@0.8.3/build/index.module.js';
import {samples,torque,summarize} from './motor.mjs';
const $=id=>document.getElementById(id),val=id=>$(id).valueAsNumber,rad=T.MathUtils.degToRad;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(39,1,.1,100000);
const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
$('view').append(renderer.domElement);
const orbit=new OrbitControls(cam,renderer.domElement);
scene.add(new T.HemisphereLight(0xffffff,0x8faabd,1.9));
const light=new T.DirectionalLight(0xfff7e9,2.6);light.position.set(2,4,5);scene.add(light);
const grid=new T.GridHelper(500,25,0x71828c,0x425159);
grid.rotation.x=Math.PI/2;grid.position.z=-54;scene.add(grid);
const pivot=new T.Group();scene.add(pivot);
function add(parent,geo,color,x,y,z){
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,metalness:.25,roughness:.4,side:T.DoubleSide}));
 m.position.set(x,y,z);parent.add(m);return m;
}
add(scene,new T.BoxGeometry(58,58,36),0x28333b,0,0,-31);
for(const x of [-22,22])for(const y of [-22,22])add(scene,new T.SphereGeometry(3),0x8996a4,x,y,-12);
add(scene,new T.CylinderGeometry(17,17,7,48),0xa2afbb,0,0,-10).rotation.x=Math.PI/2;
add(pivot,new T.CylinderGeometry(6,6,26,40),0xbaff64,0,0,1).rotation.x=Math.PI/2;
add(pivot,new T.BoxGeometry(8,2,1),0x152432,1,0,14);
const colors=[0x59b9ff,0xffaf39],names=['Lever','Stop'];
const parts=[add(pivot,new T.BoxGeometry(124,18,12),colors[0],52,0,0),add(scene,new T.BoxGeometry(22,22,30),colors[1],72,64,0)];
for(const p of parts)p.geometry.boundsTree=new MeshBVH(p.geometry);
const selected=()=>parts[$('part').selectedIndex];
let running=false,rows=[],direction=1,first=null,busy=false;
function stop(){running=false;$('play').textContent='▶ Move'}
function invalidate(){
 stop();rows=[];first=null;$('strip').replaceChildren();
 $('jump').disabled=$('csv').disabled=true;
 $('report').textContent='Settings changed. Run Sweep again.';
 $('hint').textContent='Sweep checks every whole degree.';
}
function settings(){
 if([...document.querySelectorAll('input[type=number]')].some(el=>!el.validity.valid||!Number.isFinite(el.valueAsNumber)))throw Error('Check the numeric inputs and their ranges.');
 return samples(val('lo'),val('hi'));
}
function fit(){
 const size=Math.max(85,...parts.map(p=>p.position.length()+p.geometry.boundingSphere.radius));
 const dist=size*1.35/Math.sin(Math.atan(Math.tan(rad(cam.fov/2))*Math.min(1,cam.aspect)));
 orbit.target.set(0,0,0);
 cam.position.set(.28,.19,1).normalize().multiplyScalar(dist);
 cam.far=Math.max(10000,dist*10);cam.updateProjectionMatrix();orbit.update();
}
for(const axis of 'xyz'){
 const el=document.createElement('label');
 el.innerHTML=axis.toUpperCase()+'<input id="'+axis+'" type="number" min="-5000" max="5000" step="any">';
 $('offset').append(el);
}
function inspect(){
 const p=selected(),g=p.geometry;
 g.computeBoundingBox();g.computeBoundingSphere();
 const dims=g.boundingBox.getSize(new T.Vector3()).toArray().map(v=>v.toFixed(1));
 $('dims').textContent=names[parts.indexOf(p)]+' · '+(g.index.count/3).toLocaleString()+' triangles\n'+dims.join(' × ')+' mm';
 for(const k of 'xyz')$(k).value=p.position[k];
 $('mount').value=Math.round(T.MathUtils.radToDeg(p.rotation.z));
}
for(const p of parts)p.geometry.computeBoundingSphere();
$('part').onchange=inspect;inspect();
$('focus').onclick=fit;
$('wire').onclick=()=>{for(const p of parts)p.material.wireframe=!p.material.wireframe};
$('reset').onclick=()=>location.reload();
$('upload').onclick=()=>$('pick').click();
$('pick').onchange=async e=>{
 const file=e.target.files[0],p=selected();e.target.value='';
 if(!file)return;
 invalidate();
 try{
  if(!/\.stl$/i.test(file.name)||file.size>5000084)throw Error('Select an STL under 5 MB.');
  const data=await file.arrayBuffer();
  if(data.byteLength>=84&&new DataView(data).getUint32(80,true)>100000&&!/^\s*solid/i.test(new TextDecoder().decode(data.slice(0,80))))throw Error('Invalid STL header.');
  const g=new STLLoader().parse(data);
  const a=g.attributes.position;
  if(!a||a.count<3||a.count%3||a.count>300000||!a.array.every(Number.isFinite))throw Error('Invalid mesh or more than 100,000 triangles.');
  g.center();g.computeBoundingSphere();
  if(!(g.boundingSphere.radius>0&&g.boundingSphere.radius<10000))throw Error('Check STL dimensions in mm.');
  g.computeVertexNormals();g.boundsTree=new MeshBVH(g);
  p.geometry.dispose();p.geometry=g;names[parts.indexOf(p)]=file.name;
  invalidate();inspect();fit();$('report').textContent='Loaded locally. Check shaft offsets and load inputs before sweeping.';
 }catch(err){$('report').textContent=err.message}
};
function sync(){
 invalidate();
 try{
  settings();
  const p=selected();p.position.set(val('x'),val('y'),val('z'));p.rotation.z=rad(val('mount'));
  $('angle').min=val('lo');$('angle').max=val('hi');
 }catch(e){$('report').textContent=e.message}
}
for(const el of document.querySelectorAll('input[type=number]'))el.oninput=sync;
const relative=new T.Matrix4();
function contact(a){
 pivot.rotation.z=rad(a);
 for(const p of parts)p.updateWorldMatrix(true,false);
 relative.copy(parts[0].matrixWorld).invert().multiply(parts[1].matrixWorld);
 return parts[0].geometry.boundsTree.intersectsGeometry(parts[1].geometry,relative);
}
const load=a=>torque(a,val('mass'),val('radius'));
function sweep(){
 if(busy)return;
 invalidate();
 try{
  const angles=settings();
  busy=true;
  rows=angles.map(a=>({a,hit:contact(a),load:load(a)}));
  const {hits,peak,over}=summarize(rows,val('limit'));
  first=hits[0]?.a;
  for(const r of rows){
   const cell=document.createElement('i');cell.style.background=r.hit?'#ff6559':'#a2e66f';
   cell.title=r.a+'°';cell.onclick=()=>{stop();$('angle').value=r.a};$('strip').append(cell);
  }
  $('hint').textContent=hits.length?hits.length+' / '+rows.length+' angles touch · first at '+first+'°':'No surface contacts at '+rows.length+' sampled angles';
  $('report').textContent='Peak '+peak.load.toFixed(4)+' N·m at '+peak.a+'°\n'+(over?'Above':'Within')+' entered holding torque';
  $('report').className=over?'warn':'';
  $('jump').disabled=!hits.length;$('csv').disabled=false;
 }catch(e){$('report').textContent=e.message}
 finally{busy=false}
}
$('scan').onclick=sweep;
$('jump').onclick=()=>{stop();$('angle').value=first};
$('angle').oninput=stop;
$('play').onclick=()=>{
 if(running)return stop();
 try{settings()}catch(e){$('report').textContent=e.message;return}
 direction=val('angle')>=val('hi')?-1:1;
 running=true;$('play').textContent='Pause';
};
$('csv').onclick=()=>{
 const a=document.createElement('a');
 const csv=['angle_deg,surface_contact,static_Nm',...rows.map(r=>[r.a,+r.hit,r.load].join(','))].join('\n');
 a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='motor-sweep.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
new ResizeObserver(()=>{
 const {clientWidth:w,clientHeight:h}=$('view');cam.aspect=w/h;renderer.setSize(w,h);fit();
}).observe($('view'));
let last=performance.now(),angle=0;
$('angle').addEventListener('change',()=>angle=val('angle'));
sweep();
renderer.setAnimationLoop(now=>{
 const dt=Math.min(.05,(now-last)/1000);last=now;
 if(running){
  angle+=direction*6*val('rpm')*dt;
  if(angle>=val('hi')||angle<=val('lo')){angle=T.MathUtils.clamp(angle,val('lo'),val('hi'));direction*=-1}
  $('angle').value=angle;
 }else angle=val('angle');
 const hit=contact(angle);
 parts.forEach((p,i)=>p.material.color.set(hit?0xff493d:colors[i]));
 $('deg').textContent=angle.toFixed(1)+'°';
 $('readout').textContent=(hit?'CONTACT':'No surface contact')+' · '+load(angle).toFixed(4)+' N·m';
 renderer.render(scene,cam);
});
