import {random,derive,seal,unlock,parseFile,maxBytes} from './projects.mjs';
const $=id=>document.getElementById(id),code=$('code'),auth=$('auth');
const notice=s=>$('notice').textContent=s;
const id=user=>'nohardware.v1.'+user;
let session=null,dirty=false,revision=0;
const replace=source=>{
 $('reset').click();code.value=source;revision++;dirty=false;
};
code.oninput=()=>{revision++;dirty=true;notice('Unsaved edits')};
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=true}});
function refresh(){
 $('account').textContent=session?'Sign out · '+session.user:'Sign in';
 $('store').textContent=session?'Save to profile':'Create profile';
}
function show(create){
 $('create').checked=create;
 $('create').onchange();
 $('error').textContent='';
 auth.showModal();
}
$('create').onchange=()=>{
 const create=$('create').checked;
 $('submit').textContent=create?'Create & save editor':'Sign in';
 $('password').autocomplete=create?'new-password':'current-password';
};
auth.onclose=()=>{$('password').value=''};
$('account').onclick=()=>{
 if(!session)return show(false);
 if(dirty&&!confirm('Discard unsaved changes and sign out?'))return;
 session=null;replace(code.defaultValue);refresh();notice('Signed out');
};
function write(s,raw){
 if(localStorage.getItem(id(s.user))!==s.raw)throw Error('Profile changed in another tab. Export your work first.');
 localStorage.setItem(id(s.user),raw);s.raw=raw;
}
$('login').onsubmit=async e=>{
 e.preventDefault();
 const user=$('user').value.toLowerCase(),password=$('password').value,create=$('create').checked;
 $('submit').disabled=true;
 try{
  const raw=localStorage.getItem(id(user));
  let next;
  if(create){
   if(raw!==null)throw Error('Profile already exists here.');
   const salt=random(16),key=await derive(password,salt);
   next={user,salt,key,raw};
   const encrypted=await seal(user,key,salt,code.value);
   if(!auth.open)return;
   write(next,encrypted);
  }else{
   try{next=await unlock(user,password,raw)}catch{throw Error('Check your local username and password.')}
   if(!auth.open||dirty&&!confirm('Replace editor contents with your saved script?'))return;
   replace(next.source);
  }
  session=next;dirty=false;refresh();auth.close();notice('Local profile · '+user);
 }catch(err){$('error').textContent=err.message}
 finally{$('submit').disabled=false}
};
$('store').onclick=async()=>{
 if(!session)return show(true);
 const s=session,v=revision;
 try{
  const raw=await seal(s.user,s.key,s.salt,code.value);
  if(session!==s||v!==revision)return;
  write(s,raw);dirty=false;notice('Saved in this browser');
 }catch(err){notice(err.message)}
};
async function load(file){
 if(!file)return;
 try{
  if(file.size>maxBytes)throw Error('Maximum file size is 256 KB.');
  const source=parseFile(file.name,await file.text());
  if(dirty&&!confirm('Replace unsaved edits?'))return;
  replace(source);dirty=true;notice(file.name+' · Review before running');
 }catch(err){notice(err.message)}
}
$('file').onchange=e=>{load(e.target.files[0]);e.target.value=''};
$('import').onclick=()=>$('file').click();
window.addEventListener('dragover',e=>e.preventDefault());
window.addEventListener('drop',e=>{e.preventDefault();load(e.dataTransfer.files[0])});
$('json').onclick=()=>{
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'nohardware-1',python:code.value})]));
 a.download='robot.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
$('example').onclick=()=>{
 if(!dirty||confirm('Replace your edits with the example?')){replace(code.defaultValue);dirty=!!session;notice('Example loaded')}
};
refresh();
