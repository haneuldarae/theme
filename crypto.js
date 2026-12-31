/* Shared vault format v1. No secret values embedded. */
(function(g){
'use strict';
const ITER=600000, LIMIT=50*1024*1024, encoder=new TextEncoder(), decoder=new TextDecoder('utf-8',{fatal:true});
const aad=encoder.encode('seeit-theme-vault:v1:PBKDF2-SHA256:AES-256-GCM');
const random=n=>crypto.getRandomValues(new Uint8Array(n));
const b64=a=>{let s=''; for(let i=0;i<a.length;i+=16384)s+=String.fromCharCode(...a.subarray(i,i+16384));return btoa(s)};
const unb64=s=>{if(typeof s!=='string'||s.length>LIMIT*2)throw Error('지원하지 않는 파일 크기입니다.');return Uint8Array.from(atob(s),c=>c.charCodeAt(0));};
function checkSecure(){if(!g.crypto?.subtle)throw Error('HTTPS 또는 최신 Chrome/Edge의 로컬 파일에서 실행해 주세요.');}
function validate(p){
 if(!p||p.schema!==1||!p.site||!Array.isArray(p.entries)||p.entries.length>500)throw Error('올바른 콘텐츠 프로젝트가 아닙니다.');
 const str=(v,max)=>typeof v==='string'&&v.length<=max;
 if(!str(p.site.name,120)||!p.site.name.trim()||!str(p.site.subtitle,240))throw Error('사이트 정보가 올바르지 않습니다.');
 if(!str(p.edition||'',100))throw Error('이용 회차가 올바르지 않습니다.');
 const ids=new Set();
 for(const e of p.entries){
 if(!e||!str(e.id,100)||!e.id||ids.has(e.id)||!str(e.title,200)||!e.title.trim()||!str(e.theme,80)||!e.theme.trim()||
 !str(e.summary,500)||!str(e.type,80)||!e.type.trim()||!str(e.date,10)||!/^\d{4}-\d{2}-\d{2}$/.test(e.date)||
 !Number.isFinite(Date.parse(e.date))|| !Array.isArray(e.tags)||e.tags.length>30||!e.tags.every(t=>str(t,80))||
 typeof e.html!=='string'||!e.html.trim()||e.html.length>LIMIT||typeof e.published!=='boolean')
 throw Error('강의 항목의 필수 정보가 올바르지 않습니다.');
 ids.add(e.id);
 }
 return p;
}
async function key(password,salt,iterations){
 checkSecure();const raw=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations,hash:'SHA-256'},raw,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function encrypt(project,password){
 validate(project);if(typeof password!=='string'||password.length<16)throw Error('공유 비밀번호는 최소 16자 이상이어야 합니다.');
 const bytes=encoder.encode(JSON.stringify(project));if(bytes.length>LIMIT)throw Error('콘텐츠 총 용량은 50 MiB 이하로 관리해 주세요.');
 const salt=random(16),iv=random(12),k=await key(password,salt,ITER);
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad,tagLength:128},k,bytes);
 return {format:'seeit-theme-vault',version:1,kdf:'PBKDF2-SHA256',iterations:ITER,cipher:'AES-256-GCM',salt:b64(salt),iv:b64(iv),data:b64(new Uint8Array(cipher))};
}
async function decrypt(o,password){
 if(!o||o.format!=='seeit-theme-vault'||o.version!==1||o.kdf!=='PBKDF2-SHA256'||o.cipher!=='AES-256-GCM'||o.iterations!==ITER)throw Error('지원하지 않는 암호화 파일입니다.');
 const salt=unb64(o.salt),iv=unb64(o.iv),cipher=unb64(o.data);
 if(salt.length!==16||iv.length!==12||cipher.length<16||cipher.length>LIMIT+16)throw Error('암호화 파일이 손상되었거나 용량이 초과되었습니다.');
 const k=await key(password,salt,o.iterations);
 let plain;
 try{plain=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:aad,tagLength:128},k,cipher);}
 catch{throw Error('비밀번호가 일치하지 않거나 파일이 손상되었습니다.');}
 return validate(JSON.parse(decoder.decode(plain)));
}
g.ThemeVault=Object.freeze({encrypt,decrypt,validate,random,b64,LIMIT});
})(globalThis);
