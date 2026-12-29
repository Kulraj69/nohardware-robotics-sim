// Loads Python once, then runs a single program. The page replaces this worker after each run.
const ready=(async()=>{
 const base=new URL('vendor/pyodide/',location.href).href;
 importScripts(base+'pyodide.js');
 const [py,api]=await Promise.all([loadPyodide({indexURL:base}),fetch('robot.py').then(r=>{
  if(!r.ok)throw Error('robot.py is missing');
  return r.text();
 })]);
 py.runPython(api);
 return py.globals.get('run_program');
})();
ready.then(()=>postMessage({ready:true}),e=>postMessage({failed:String(e)}));
onmessage=async({data})=>{
 const run=await ready;
 try{postMessage({result:run(data.source,data.state)})}
 catch(e){postMessage({result:JSON.stringify({commands:[],lines:[],output:'',error:String(e)})})}
};
