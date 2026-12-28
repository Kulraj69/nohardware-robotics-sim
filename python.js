onmessage=async ({data})=>{
 try{
  const base='https://cdn.jsdelivr.net/pyodide/v0.27.7/full/';
  importScripts(base+'pyodide.js');
  const py=await loadPyodide({indexURL:base});
  py.globals.set('source',data);
  const result=await py.runPythonAsync(`
import json, io, contextlib
commands = []
def move(x,y,z): commands.append([x,y,z])
def grip(): commands.append("grip")
def release(): commands.append("release")
output = io.StringIO()
with contextlib.redirect_stdout(output):
    exec(source)
json.dumps([commands,output.getvalue()[:4000]], allow_nan=False)
`);
  postMessage({result});
 }catch(e){postMessage({error:String(e)})}
};
