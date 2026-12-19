// The PIN screen, served by the middleware instead of the app until the PIN is entered.
export function pinPage(join) {
  const guest = !!join;
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>FabiFlow</title>
<style>
:root{color-scheme:dark}*{box-sizing:border-box}
html,body{height:100%;margin:0}
body{min-height:100vh;display:flex;align-items:center;justify-content:center;background:#082A2E;background:radial-gradient(90% 80% at 50% 20%,#1B6670,#082A2E);color:#F5F1E8;font:16px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;padding:20px}
main{width:100%;max-width:380px;text-align:center}
h1{font-size:30px;margin:0 0 6px}p{margin:0 0 18px;color:#B7CDC9}
.dots{display:flex;justify-content:center;margin:0 0 20px}.dots i{width:18px;height:18px;margin:0 9px;border-radius:50%;border:2px solid #F5F1E8}.dots i.on{background:#F59A3C;border-color:#F59A3C}
.pad{display:flex;flex-wrap:wrap;justify-content:center;margin:0 -6px}
.pad button{width:calc(33.33% - 12px);margin:6px;height:68px;font-size:28px;font-weight:600;border-radius:16px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.07);color:#F5F1E8;cursor:pointer}
.pad button:focus{outline:3px solid #F59A3C;outline-offset:2px}
.pad .sm{font-size:16px}
label{display:flex;align-items:center;justify-content:center;margin:18px 0 0;color:#F5F1E8;min-height:44px}
label input{width:22px;height:22px;margin:0 10px 0 0;accent-color:#F59A3C}
#msg{min-height:24px;margin:14px 0 0;color:#FFB4A2}
.shake{animation:sh .35s}@keyframes sh{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
</style></head><body><main>
<h1>${guest ? 'Join a practice' : 'FabiFlow'}</h1>
<p>${guest ? 'Enter the 4-digit PIN your friend sent you.' : 'Enter your PIN.'}</p>
<div class="dots" id="dots" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
<div class="pad" id="pad" role="group" aria-label="PIN keypad">
${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-k="${n}">${n}</button>`).join('')}
<button type="button" class="sm" data-k="c" aria-label="Clear">Clear</button><button type="button" data-k="0">0</button><button type="button" class="sm" data-k="b" aria-label="Delete last digit">Delete</button>
</div>
${guest ? '' : '<label><input type="checkbox" id="rem" checked> Remember this device</label>'}
<p id="msg" role="status" aria-live="polite"></p>
</main>
<script>
(function(){
var pin='',busy=false,join=${JSON.stringify(join || '')};
var dots=document.getElementById('dots').children,msg=document.getElementById('msg');
function draw(){for(var i=0;i<4;i++)dots[i].className=i<pin.length?'on':''}
function key(k){if(busy)return;if(k==='c')pin='';else if(k==='b')pin=pin.slice(0,-1);else if(pin.length<4)pin+=k;draw();if(pin.length===4)send()}
function send(){busy=true;msg.textContent='Checking…';var rem=document.getElementById('rem');
var x=new XMLHttpRequest();x.open('POST','/api/login');x.setRequestHeader('content-type','application/json');
x.onload=function(){var r={};try{r=JSON.parse(x.responseText)}catch(e){}
if(x.status===200){msg.textContent='Welcome';location.replace(join?'/?join='+encodeURIComponent(join):'/');return}
busy=false;pin='';draw();var m=document.querySelector('main');m.className='shake';setTimeout(function(){m.className=''},400);
msg.textContent=r.wait?('Too many tries. Wait '+Math.ceil(r.wait/60)+' min.'):(r.error||'Wrong PIN, try again.')};
x.onerror=function(){busy=false;pin='';draw();msg.textContent='No connection. Try again.'};
x.send(JSON.stringify({pin:pin,remember:rem?rem.checked:false,join:join||undefined}))}
document.getElementById('pad').addEventListener('click',function(e){var b=e.target.closest?e.target.closest('button'):e.target;if(b&&b.getAttribute('data-k'))key(b.getAttribute('data-k'))});
document.addEventListener('keydown',function(e){if(/^[0-9]$/.test(e.key))key(e.key);else if(e.key==='Backspace')key('b')});
var f=document.querySelector('.pad button');if(f)f.focus();
})();
</script></body></html>`;
}
