/* Articles run in a sandboxed opaque-origin iframe. Only trusted, self-contained HTML should be imported. */
(function(g){
let current=null;
function close(frame){frame.removeAttribute('src');if(current){URL.revokeObjectURL(current);current=null;}}
function open(frame,html){
 close(frame);
 const policy="<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; connect-src 'none'; frame-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none'\"><meta name=\"referrer\" content=\"no-referrer\">";
 const helper="<script>document.addEventListener('click',function(e){var a=e.target.closest('a[href]');if(a&&/^https?:\\/\\//i.test(a.getAttribute('href'))){a.target='_blank';a.rel='noopener noreferrer';}},true);<"+"/script>";
 let rendered=/<head(?:\s[^>]*)?>/i.test(html)?html.replace(/<head(?:\s[^>]*)?>/i,m=>m+policy):html.replace(/^(<!doctype[^>]*>\s*)?/i,m=>m+policy);
 rendered=/<\/body\s*>/i.test(rendered)?rendered.replace(/<\/body\s*>/i,m=>helper+m):rendered+helper;
 current=URL.createObjectURL(new Blob([rendered],{type:'text/html;charset=utf-8'}));frame.src=current;
}
g.ThemeReader={open,close};
})(globalThis);
