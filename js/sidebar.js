(function(){
  var cs = document.currentScript;
  var root = cs ? cs.src.replace(/js\/sidebar\.js(\?.*)?$/, '') : '';
  var s = null;
  try{ s = JSON.parse(localStorage.getItem('sbAuth') || sessionStorage.getItem('sbAuth') || 'null'); }catch(e){}
  if(s && s.exp && s.exp < Date.now()) s = null;
  if(!s){
    try{ localStorage.removeItem('sbAuth'); sessionStorage.removeItem('sbAuth'); }catch(e){}
    document.documentElement.style.visibility = 'hidden';
    location.replace(root + 'login.html?next=' + encodeURIComponent(location.pathname + location.search));
    return;
  }
  window.__authUser = s;
})();

(function(){
  if(!window.__authUser) return;
  var cs = document.currentScript;
  var base = cs ? cs.src.replace(/js\/sidebar\.js(\?.*)?$/, '') : '';
  var ITEMS = [{t:'Beranda',h:'index.html'},{t:'Status Anak',h:'pages/worker-status.html'},{g:'Program BEN',c:[{t:'Data Awal',h:'pages/worker-data-awal.html'},{t:'Observasi',h:'pages/worker-obs.html'},{t:'RTL',h:'pages/worker-rtl.html'},{t:'Perencanaan',h:'pages/worker-per.html'},{t:'Buku Harian',h:'pages/worker-diary.html'},{t:'Evaluasi Menengah',h:'pages/worker-eval-menengah.html'},{t:'Evaluasi Akhir',h:'pages/worker-eval-akhir.html'}]},{g:'Program KUBIK',c:[{t:'PPDP KUBIK',h:'pages/worker-ppdp.html'},{t:'SEL',h:'pages/worker-sel.html'}]},{g:'Program MYP',c:[{t:'Logbook MYP',h:'pages/worker-myp.html'},{t:'Rencana MYP',h:'pages/worker-myp-rencana.html'},{t:'Evaluasi MYP',h:'pages/worker-myp-evaluasi.html'}]},{t:'Sistem Rujukan',h:'pages/worker-sr.html'},{t:'Rekap Pengisian',h:'pages/worker-rekap.html'},{t:'MEL',h:'pages/worker-mel.html'},{t:'Tentang',h:'pages/worker-tentang.html'}];
  function isActive(h){
    if(!h) return false;
    if(h === 'index.html') return location.pathname.indexOf('/pages/') === -1;
    return location.pathname.slice(-(h.length - 6)) === h.slice(6);
  }
  var css = ''
    + ':root{--sbw:220px}'
    + '.sb{position:fixed;top:0;left:0;bottom:0;width:var(--sbw);background:var(--card);border-right:1px solid var(--line);padding:16px 10px;overflow-y:auto;z-index:50;transition:transform .2s}'
    + '.sb-brand{padding:4px 10px 14px;border-bottom:1px solid var(--line);margin-bottom:10px}'
    + '.sb-brand b{display:block;font-size:14px;color:var(--fg)}'
    + '.sb-brand span{font-size:11px;color:var(--muted)}'
    + '.sb nav{display:flex;flex-direction:column;gap:2px}'
    + '.sb a,.sb .sb-off{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:9px 10px;border-radius:8px;color:var(--fg);text-decoration:none;font-weight:600;font-size:13px}'
    + '.sb a:hover{background:var(--accent-soft)}'
    + '.sb-grp{display:flex;align-items:center;justify-content:space-between;width:100%;margin-top:6px;padding:9px 10px;background:none;border:0;border-radius:8px;font:inherit;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);cursor:pointer;text-align:left}'
    + '.sb-grp:hover{background:var(--accent-soft)}'
    + '.sb-grp i{font-style:normal;font-size:12px;transition:transform .15s}'
    + '.sb-grp.open i{transform:rotate(90deg)}'
    + '.sb-box{display:flex;flex-direction:column;gap:2px}'
    + '.sb-box[hidden]{display:none}'
    + '.sb{display:flex;flex-direction:column}'
    + '.sb-user{margin-top:auto;padding-top:12px;border-top:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;gap:8px}'
    + '.sb-user span{font-size:12px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.sb-out{background:none;border:1px solid var(--line);border-radius:8px;color:var(--fg);font:inherit;font-size:12px;font-weight:600;padding:6px 10px;cursor:pointer}'
    + '.sb-out:hover{background:var(--accent-soft)}'
    + '.sb a.sb-sub{padding-left:22px;font-weight:500}'
    + '.sb a.on{background:var(--accent-soft);color:var(--accent)}'
    + '.sb .sb-off{color:var(--muted);opacity:.7;cursor:default}'
    + '.sb .sb-off i{font-style:normal;font-size:10px;font-weight:700;border:1px solid var(--line);border-radius:99px;padding:0 6px}'
    + '.sb-top{display:none}'
    + '.sb-scrim{display:none}'
    + 'body.has-sb{padding-left:var(--sbw)}'
    + '@media (max-width:860px){'
    +   'body.has-sb{padding-left:0;padding-top:48px}'
    +   '.sb{transform:translateX(-100%);box-shadow:0 0 24px rgba(0,0,0,.25)}'
    +   'body.sb-open .sb{transform:none}'
    +   '.sb-top{display:flex;align-items:center;gap:10px;position:fixed;top:0;left:0;right:0;height:48px;padding:0 max(12px,env(safe-area-inset-left,0px));background:var(--card);border-bottom:1px solid var(--line);z-index:40}'
    +   '.sb-top button{background:none;border:1px solid var(--line);border-radius:8px;color:var(--fg);font:inherit;font-size:18px;line-height:1;padding:5px 10px;cursor:pointer}'
    +   '.sb-top b{font-size:14px}'
    +   'body.sb-open .sb-scrim{display:block;position:fixed;inset:0;background:rgba(0,0,0,.35);z-index:45}'
    + '}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function sbGet(){ try{ return JSON.parse(localStorage.getItem('sbOpen')||'{}'); }catch(e){ return {}; } }
  function sbSet(m){ try{ localStorage.setItem('sbOpen',JSON.stringify(m)); }catch(e){} }
  function sbOpen(it){ if(it.c.some(function(c){return isActive(c.h);})) return true; var m=sbGet(); return m[it.g]===true; }
  function build(){
    var nav = ITEMS.map(function(it){
      if(it.g){ var open=sbOpen(it); return '<button type="button" class="sb-grp'+(open?' open':'')+'" data-g="'+it.g+'" aria-expanded="'+open+'"><span>'+it.g+'</span><i>&#9656;</i></button><div class="sb-box"'+(open?'':' hidden')+'>'+it.c.map(function(c){ return '<a class="sb-sub'+(isActive(c.h)?' on':'')+'" href="'+base+c.h+'"'+(isActive(c.h)?' aria-current="page"':'')+'>'+c.t+'</a>'; }).join('')+'</div>'; }
      if(!it.h) return '<div class="sb-off">'+it.t+'<i>segera</i></div>';
      return '<a href="'+base+it.h+'"'+(isActive(it.h)?' class="on" aria-current="page"':'')+'>'+it.t+'</a>';
    }).join('');
    var aside = document.createElement('aside');
    aside.className = 'sb'; aside.id = 'sb';
    aside.innerHTML = '<div class="sb-brand"><b>Dashboard BEN</b><span>NLR Indonesia</span></div><nav>'+nav+'</nav><div class="sb-user"><span>'+(window.__authUser.n||window.__authUser.u)+'</span><button type="button" class="sb-out">Keluar</button></div>';
    var top = document.createElement('div');
    top.className = 'sb-top';
    top.innerHTML = '<button type="button" aria-label="Buka menu" aria-controls="sb">&#9776;</button><b>Dashboard BEN</b>';
    var scrim = document.createElement('div'); scrim.className = 'sb-scrim';
    document.body.classList.add('has-sb');
    document.body.appendChild(aside); document.body.appendChild(top); document.body.appendChild(scrim);
    top.querySelector('button').addEventListener('click', function(){ document.body.classList.toggle('sb-open'); });
    scrim.addEventListener('click', function(){ document.body.classList.remove('sb-open'); });
    aside.addEventListener('click', function(e){
      if(e.target.closest && e.target.closest('.sb-out')){ try{ localStorage.removeItem('sbAuth'); sessionStorage.removeItem('sbAuth'); }catch(x){} location.href = base + 'login.html'; return; }
      var g = e.target.closest ? e.target.closest('.sb-grp') : null;
      if(g){ var box = g.nextElementSibling, o = box.hasAttribute('hidden'); if(o) box.removeAttribute('hidden'); else box.setAttribute('hidden',''); g.classList.toggle('open', o); g.setAttribute('aria-expanded', o); var m = sbGet(); m[g.getAttribute('data-g')] = o; sbSet(m); return; }
      if(e.target.tagName === 'A') document.body.classList.remove('sb-open');
    });
  }
  if(document.body) build(); else document.addEventListener('DOMContentLoaded', build);
})();

/* Deep link: halaman ?kode=KODE_ANAK langsung membuka tab Detail anak tersebut. */
;(function(){
  try{
    var k=new URLSearchParams(location.search).get('kode'); if(!k) return;
    var n=0, iv=setInterval(function(){
      n++;
      try{
        if(typeof S!=='undefined' && S && S.anak && S.anak.length && typeof render==='function'){
          clearInterval(iv);
          var i=S.anak.findIndex(function(a){return a.kode===k;});
          if(i>=0){ S.sel=i; S.tab=2; render(); }
        }
      }catch(e){}
      if(n>100) clearInterval(iv);
    },100);
  }catch(e){}
})();
