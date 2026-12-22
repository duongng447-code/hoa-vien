<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
<title>Hoa Viên Online</title>
<link rel="manifest" href="manifest.json"><link rel="apple-touch-icon" href="icon-180.png">
<meta name="mobile-web-app-capable" content="yes"><meta name="theme-color" content="#1d3a1f">
<link rel="stylesheet" href="style.css"></head><body>
<div id="load"><img src="icon-180.png" alt=""><h1>Hoa Viên<br>Online</h1><div class="lbar"><div id="lb"></div></div><div id="tip">Đang tải...</div></div>
<div id="auth" hidden></div>
<div id="game" hidden>
<header>
 <button id="who" class="who"></button>
 <div class="hd">Hoa Viên</div>
 <span class="pill">💰 <span id="c">0</span></span>
 <button id="addf">👥<span id="req" hidden></span></button>
 <button id="mu">🔇</button>
 <button id="set">⚙️</button>
</header>
<div class="xpb"><div id="xp"></div></div>
<div class="row2">
 <span class="pill">Lv <b id="lv">1</b></span>
 <span class="pill">🧪 <b id="fc">0</b></span>
 <span class="pill">📦 <b id="ic">0</b></span>
 <span class="pill" id="wtt">☀️</span>
 <button class="pill" id="starPill"><canvas id="starCv" width="14" height="14"></canvas> <b id="starTxt">0</b> <span id="rankTxt">Bạc</span></button>
 <button class="pill" id="wxb">🌦️</button>
</div>
<div id="scene">
 <div id="wxtint"></div><div id="wxfx"></div><div id="wxinfo" hidden></div>
 <div id="sky"><div id="orb"></div><div class="cl c1"></div><div class="cl c2"></div><div class="cl c3"></div></div>
 <div id="decorBg">
  <div id="pond"><div class="ripple"></div></div>
  <div id="bridge"></div>
  <div id="fence"></div>
  <div class="house" id="houseBld"></div>
  <div class="lamp" id="lamp1"></div>
 </div>
 <div id="horizon">
  <button class="bld" data-b="shop"><span class="bi" data-bld="shop"></span><em>Cửa hàng</em></button>
  <button class="bld" data-b="wh"><span class="bi" data-bld="wh"></span><em>Kho</em></button>
  <button class="bld" data-b="mis"><span class="bi" data-bld="mis"></span><em>Nhiệm vụ</em></button>
  <button class="bld" data-b="fr"><span class="bi" data-bld="fr"></span><em>Bạn bè</em></button>
 </div>
 <div id="ground">
  <div id="grid"></div>
  <div id="char"></div>
  <div id="petmap"></div>
  <div class="deco tree1" id="tree1"></div>
  <div class="deco flower1" id="flower1"></div>
  <div class="deco bush1" id="bush1"></div>
 </div>
</div>
<div class="sec">Hạt giống</div>
<div id="seeds"></div>
<div class="row">
 <button class="btn" id="buy">+ Ô đất</button>
 <button class="btn g" id="rankBtn">🏆 BXH</button>
 <button class="btn g" id="chatb">💬 Chat</button>
</div>
<div class="row">
 <button class="btn g" id="petBtn">🐾 Thú cưng</button>
 <button class="btn" id="pvpBtn" style="background:linear-gradient(135deg,#ff9a44,#e65100);color:#fff">⚔️ Đối đầu</button>
</div>
</div>
<div id="toast"></div><div id="m" hidden></div><div id="tu" hidden></div><div id="adm" hidden></div>
<script>
(function(){
 var lb=document.getElementById('lb'),tip=document.getElementById('tip'),load=document.getElementById('load');
 var TIPS=['Chạm ô đất để gieo hạt','Giữ cây 2 giây để mở bảng chức năng','Tưới nước giúp cây nhanh hơn','Gacha thú cưng Pixel Art','Đối đầu PvP & Bot 4 độ khó','Mỗi 2 phút có hiệu ứng thời tiết'];
 var p=0,done=false;
 var iv=setInterval(function(){
  if(done)return;p=Math.min(90,p+4+Math.random()*6);
  if(lb)lb.style.width=p+'%';
  if(tip)tip.textContent=TIPS[Math.min(TIPS.length-1,(p/12)|0)];
  if(p>=90){clearInterval(iv);if(tip)tip.textContent='Đang kết nối...';}
 },110);
 window.__hvReady=function(){done=true;clearInterval(iv);if(lb)lb.style.width='100%';setTimeout(function(){if(load)load.classList.add('off');},250);};
 function showErr(msg){done=true;clearInterval(iv);if(load)load.classList.remove('off');if(tip)tip.textContent='⚠️ Lỗi: '+msg;
  if(!document.getElementById('hvretry')){var b=document.createElement('button');b.id='hvretry';b.textContent='🔄 Tải lại';
   b.style.cssText='padding:12px 22px;border:0;border-radius:14px;background:#ffd54a;color:#3b2a00;font-weight:800;font-size:15px';
   b.onclick=function(){location.reload();};if(load)load.appendChild(b);}}
 window.addEventListener('error',function(e){var m=(e.message||'')+'';if(/ResizeObserver/.test(m))return;if(e.target&&e.target.tagName==='SCRIPT')m='Không tải được '+e.target.src;showErr(m||'Không rõ');},true);
 window.addEventListener('unhandledrejection',function(e){var r=e.reason;showErr((r&&r.message)||(''+r));});
 setTimeout(function(){if(!done&&tip)tip.textContent='Vẫn đang tải... kiểm tra mạng';},12000);
})();
</script>
<script type="module" src="app.js?v=99"></script>
</body></html>
