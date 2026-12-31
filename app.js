'use strict';
const $=id=>document.getElementById(id);
let project=null, activeTheme='', visibleEntries=[], busy=false;
const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n};
function route(){if(!project)return;const hash=location.hash;const id=hash.startsWith('#lecture/')?decodeSafe(hash.slice(9)):null;
 const entry=visibleEntries.find(e=>e.id===id);
 if(entry){$('gate').hidden=true;$('archive').hidden=true;$('reader').hidden=false;$('readerTitle').textContent=entry.title;ThemeReader.open($('lectureFrame'),entry.html);return;}
 ThemeReader.close($('lectureFrame'));$('gate').hidden=true;$('reader').hidden=true;$('archive').hidden=false;
 if(hash!=='#themes')history.replaceState(null,'','#themes');
 render();window.scrollTo(0,0);
}
function decodeSafe(v){try{return decodeURIComponent(v)}catch{return ''}}
function render(){
 const types=[...new Set(visibleEntries.map(e=>e.type))].sort((a,b)=>a.localeCompare(b,'ko'));
 const type=$('typeFilter').value;$('typeFilter').replaceChildren(new Option('모든 유형',''),...types.map(t=>new Option(t,t)));$('typeFilter').value=types.includes(type)?type:'';
 const themes=[...new Set(visibleEntries.map(e=>e.theme))].sort((a,b)=>a.localeCompare(b,'ko'));
 $('themes').replaceChildren(el('h2','테마'));
 for(const t of ['',...themes]){
 const b=el('button',undefined,'themebtn');b.type='button';b.setAttribute('aria-pressed',String(activeTheme===t));b.append(el('span',t||'전체 자료'),el('span',String(visibleEntries.filter(e=>!t||e.theme===t).length),'count'));
 b.onclick=()=>{activeTheme=t;render()};$('themes').append(b);
 }
 const q=$('search').value.trim().toLocaleLowerCase(),f=$('typeFilter').value,sort=$('sort').value;
 const list=visibleEntries.filter(e=>(!activeTheme||e.theme===activeTheme)&&(!f||e.type===f)&&(!q||[e.title,e.theme,e.summary,e.type,...e.tags].join(' ').toLocaleLowerCase().includes(q))).sort((a,b)=>sort==='new'?b.date.localeCompare(a.date)||a.title.localeCompare(b.title,'ko'):a.date.localeCompare(b.date)||a.title.localeCompare(b.title,'ko'));
 $('themeTitle').textContent=activeTheme||'전체 자료';$('num').textContent=list.length+'개 자료';$('cards').replaceChildren();$('empty').hidden=list.length!==0;
 for(const e of list){
 const card=el('article',undefined,'lecture'),meta=el('div',undefined,'meta');meta.append(el('span',e.type,'type'),el('time',e.date.replaceAll('-','.')),el('span',e.theme));card.append(meta,el('h3',e.title));
 if(e.summary)card.append(el('p',e.summary));
 if(e.tags.length){const tags=el('div',undefined,'tags');e.tags.forEach(t=>tags.append(el('span',t,'tag')));card.append(tags);}
 const bottom=el('div',undefined,'lecture-bottom');bottom.append(el('span',e.theme,'help'));const b=el('button','자료 보기 →','primary');b.type='button';b.onclick=()=>{location.hash='lecture/'+encodeURIComponent(e.id)};bottom.append(b);card.append(bottom);$('cards').append(card);
 }
}
$('loginForm').addEventListener('submit',async e=>{
 e.preventDefault();if(busy)return;busy=true;$('enter').disabled=true;$('enter').textContent='확인 중…';$('loginError').textContent='';const pass=$('password').value;
 try{
 if(!crypto.subtle)throw Error('HTTPS 환경에서 접속해 주세요.');
 const res=await fetch('vault.json?v='+Date.now(),{cache:'no-store'});if(!res.ok)throw Error('강의 자료를 불러오지 못했습니다. 관리자에게 문의해 주세요.');
 const vault=await res.json();if(vault.status==='unconfigured')throw Error('강의실 준비 중입니다. 관리자에게 문의해 주세요.');
 project=await ThemeVault.decrypt(vault,pass);visibleEntries=project.entries.filter(e=>e.published);activeTheme='';
 $('password').value='';$('brandName').textContent=project.site.name;$('siteTitle').textContent=project.site.name+' 테마 강의실';$('subtitle').textContent=project.site.subtitle;$('edition').textContent=project.edition||'회원 전용';$('lock').hidden=false;route();
 }catch(err){$('loginError').textContent=err.message||'자료 확인에 실패했습니다.';project=null;visibleEntries=[];}
 finally{busy=false;$('enter').disabled=false;$('enter').textContent='강의실 입장';}
});
$('show').onclick=()=>{const shown=$('password').type==='password';$('password').type=shown?'text':'password';$('show').textContent=shown?'숨기기':'보기';$('show').setAttribute('aria-pressed',String(shown))};
function lock(){project=null;visibleEntries=[];activeTheme='';ThemeReader.close($('lectureFrame'));$('readerTitle').textContent='';$('cards').replaceChildren();$('themes').replaceChildren();$('typeFilter').replaceChildren();$('search').value='';$('subtitle').textContent='';$('edition').textContent='';$('themeTitle').textContent='';$('num').textContent='';$('siteTitle').textContent='테마 강의실';$('brandName').textContent='관심가';$('reader').hidden=true;$('archive').hidden=true;$('gate').hidden=false;$('lock').hidden=true;$('password').value='';$('loginError').textContent='';history.replaceState(null,'',location.pathname+location.search);$('password').focus();}
$('lock').onclick=lock;$('back').onclick=()=>{location.hash='themes'};window.addEventListener('hashchange',route);
$('copyLink').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);$('copyLink').textContent='복사 완료';setTimeout(()=>$('copyLink').textContent='링크 복사',1300);}catch{prompt('강의 링크를 복사하세요.',location.href)}};
for(const id of ['search','typeFilter','sort'])$(id).addEventListener(id==='search'?'input':'change',render);
