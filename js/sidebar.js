(function(){
  var cs = document.currentScript;
  var base = cs ? cs.src.replace(/js\/sidebar\.js(\?.*)?$/, '') : '';
  var ITEMS = [
    {t:'Beranda', h:'index.html'},
    {t:'Data Awal', h:'pages/worker-data-awal.html'},
    {t:'Observasi', h:'pages/worker-obs.html'},
    {t:'RTL', h:'pages/worker-rtl.html'},
    {t:'Perencanaan', h:'pages/worker-per.html'},
    {t:'Buku Harian', h:null},
    {t:'Evaluasi Menengah', h:null},
    {t:'Evaluasi Akhir', h:null}
  ];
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

  function build(){
    var nav = ITEMS.map(function(it){
      if(!it.h) return '<div class="sb-off">'+it.t+'<i>segera</i></div>';
      return '<a href="'+base+it.h+'"'+(isActive(it.h)?' class="on" aria-current="page"':'')+'>'+it.t+'</a>';
    }).join('');
    var aside = document.createElement('aside');
    aside.className = 'sb'; aside.id = 'sb';
    aside.innerHTML = '<div class="sb-brand"><b>Dashboard BEN SCN</b><span>Yayasan Ayo Indonesia</span></div><nav>'+nav+'</nav>';
    var top = document.createElement('div');
    top.className = 'sb-top';
    top.innerHTML = '<button type="button" aria-label="Buka menu" aria-controls="sb">&#9776;</button><b>Dashboard BEN SCN</b>';
    var scrim = document.createElement('div'); scrim.className = 'sb-scrim';
    document.body.classList.add('has-sb');
    document.body.appendChild(aside); document.body.appendChild(top); document.body.appendChild(scrim);
    top.querySelector('button').addEventListener('click', function(){ document.body.classList.toggle('sb-open'); });
    scrim.addEventListener('click', function(){ document.body.classList.remove('sb-open'); });
    aside.addEventListener('click', function(e){ if(e.target.tagName === 'A') document.body.classList.remove('sb-open'); });
  }
  if(document.body) build(); else document.addEventListener('DOMContentLoaded', build);
})();
(function(){
  var cs = document.currentScript;
  var base = cs ? cs.src.replace(/js\/sidebar\.js(\?.*)?$/, '') : '';
  var ITEMS = [
    {t:'Beranda', h:'index.html'},
    {t:'Data Awal', h:'pages/worker-data-awal.html'},
    {t:'Observasi', h:'pages/worker-obs.html'},
    {t:'Perencanaan', h:'pages/worker-per.html'},
    {t:'Buku Harian', h:null},
    {t:'Evaluasi Menengah', h:null},
    {t:'Evaluasi Akhir', h:null}
  ];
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

  function build(){
    var nav = ITEMS.map(function(it){
      if(!it.h) return '<div class="sb-off">'+it.t+'<i>segera</i></div>';
      return '<a href="'+base+it.h+'"'+(isActive(it.h)?' class="on" aria-current="page"':'')+'>'+it.t+'</a>';
    }).join('');
    var aside = document.createElement('aside');
    aside.className = 'sb'; aside.id = 'sb';
    aside.innerHTML = '<div class="sb-brand"><b>Dashboard BEN SCN</b><span>Yayasan Ayo Indonesia</span></div><nav>'+nav+'</nav>';
    var top = document.createElement('div');
    top.className = 'sb-top';
    top.innerHTML = '<button type="button" aria-label="Buka menu" aria-controls="sb">&#9776;</button><b>Dashboard BEN SCN</b>';
    var scrim = document.createElement('div'); scrim.className = 'sb-scrim';
    document.body.classList.add('has-sb');
    document.body.appendChild(aside); document.body.appendChild(top); document.body.appendChild(scrim);
    top.querySelector('button').addEventListener('click', function(){ document.body.classList.toggle('sb-open'); });
    scrim.addEventListener('click', function(){ document.body.classList.remove('sb-open'); });
    aside.addEventListener('click', function(e){ if(e.target.tagName === 'A') document.body.classList.remove('sb-open'); });
  }
  if(document.body) build(); else document.addEventListener('DOMContentLoaded', build);
})();
