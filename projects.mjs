import {validate} from './motion.mjs';
export const maxBytes=256*1024;
const utf=new TextEncoder();
export function parseFile(name,raw){
 if(utf.encode(raw).length>maxBytes||!raw.trim()||raw.includes('\0'))throw Error('Choose a nonempty text file up to 256 KB.');
 const ext=name.toLowerCase().split('.').pop();
 if(ext==='py')return raw;
 let commands;
 if(ext==='json'){
  const data=JSON.parse(raw);
  if(data?.format==='nohardware-1'&&typeof data.python==='string')return parseFile('project.py',data.python);
  commands=data.commands??data;
 }else if(ext==='csv'){
  const lines=raw.trim().split(/\r?\n/);
  if(/^x,\s*y,\s*z$/i.test(lines[0].trim()))lines.shift();
  commands=lines.map(line=>{
   const row=line.trim().toLowerCase();
   if(['grip','release'].includes(row))return row;
   return row.split(',').map(s=>s.trim()?Number(s):NaN);
  });
 }else throw Error('Choose .py, .json or .csv');
 if(!validate(commands).length)throw Error('No moves found');
 return commands.map(c=>Array.isArray(c)?'move('+c.join(', ')+')':c+'()').join('\n');
}
export const random=n=>crypto.getRandomValues(new Uint8Array(n));
export async function derive(password,salt){
 const base=await crypto.subtle.importKey('raw',utf.encode(password),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
export async function seal(user,key,salt,source){
 const iv=random(12);
 const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:utf.encode(user)},key,utf.encode(source));
 return JSON.stringify({salt:[...salt],iv:[...iv],data:btoa(new Uint8Array(data).reduce((s,n)=>s+String.fromCharCode(n),''))});
}
export async function unlock(user,password,raw){
 const record=JSON.parse(raw),salt=new Uint8Array(record.salt),key=await derive(password,salt);
 const data=Uint8Array.from(atob(record.data),c=>c.charCodeAt(0));
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(record.iv),additionalData:utf.encode(user)},key,data);
 return {user,key,salt,raw,source:new TextDecoder().decode(plain)};
}
