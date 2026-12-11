const FORM_SHEETS = ['P_OBS_Kunjungan','P_PER_Tujuan','P_BH_Progress','P_EM_Capaian','P_EA_Capaian'];
const DATA_SHEETS = ['P_DA_Profil','P_DA_Registrasi','P_DA_Disabilitas','P_DA_Layanan'].concat(FORM_SHEETS);
const FORM_LABEL  = ['Observasi','Perencanaan','Buku Harian','Eval Menengah','Eval Akhir'];
const S = {anak:[], forms:{}, sel:null, tab:1, f:{q:'',scn:'',ragam:'',level:'',cbr:'',gap:''}, mode:'mel', cbrSel:''};

const $ = s => document.querySelector(s);
const esc = v => String(v==null?'':v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const norm = s => String(s||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g,'');
const yes = v => { const s=String(v==null?'':v).trim().toLowerCase(); return ['ya','yes','true','1','pernah'].includes(s); };
const num = v => { const n=parseFloat(v); return isNaN(n)?null:n; };
const gl = v => isL(v)?'Laki-laki':(v?'Perempuan':'-');
const isL = v => /^l/i.test(String(v||'').trim());
const pt = v => { const t=String(v==null?'':v).replace(/__/g,' - ').replace(/_/g,' ').trim(); return t.charAt(0).toUpperCase()+t.slice(1); };
const nm = a => a.nama || ('(nama belum terisi) '+(a.kode||''));
const guOf = u => { const n=num(u); return n==null?'':n<=5?'0-5':n<=11?'6-11':n<=17?'12-17':'18+'; };
const uniq = a => [...new Set(a.filter(Boolean))].sort();

async function api(sheets){
  const u = API_URL+'?sheets='+encodeURIComponent(sheets.join(','))+(TOKEN?'&token='+encodeURIComponent(TOKEN):'');
  const r = await fetch(u);
  const j = await r.json();
  if(!j.ok) throw new Error(j.error||'Gagal memuat data');
  return j.results||{};
}
const byKode = rows => { const m={}; (rows||[]).forEach(r=>{ if(r.Kode_Anak) m[r.Kode_Anak]=r; }); return m; };

async function load(){
  if(!API_URL || API_URL.startsWith('PASTE')){ $('#main').innerHTML='<div class="state err">API_URL belum diisi (bagian KONFIGURASI di js/worker-data-awal-config.js).</div>'; $('#sync').textContent='Belum terhubung'; return; }
  try{
    const R = await api(DATA_SHEETS);
    const rows = k => (R[k]&&R[k].ok)?(R[k].data||[]):[];
    const reg=byKode(rows('P_DA_Registrasi')), dis=byKode(rows('P_DA_Disabilitas')), lay=byKode(rows('P_DA_Layanan'));
    FORM_SHEETS.forEach(k=>{ S.forms[k]=new Set(rows(k).map(r=>r.Kode_Anak).filter(Boolean)); });
    S.anak = rows('P_DA_Profil').map(p=>{
      const g=reg[p.Kode_Anak]||{}, d=dis[p.Kode_Anak]||{}, l=lay[p.Kode_Anak]||{};
      return { kode:p.Kode_Anak, scn:p.SCN, status:p.Status_Anak, nama:p.Nama_Anak, gender:p.Jenis_Kelamin, usia:(p.Usia===''?null:p.Usia),
        desa:p.Desa, ragam:p.Ragam_Disabilitas, level:p.Level_Disabilitas, cbr:p.CBR_Worker,
        sp:p.Cantrill_Anak, sa:p.Cantrill_Pengasuh,
        pg:p.Nama_Pengasuh, spg:p.Status_Pengasuh, nka:p.Anak_Naik_Tangga, tka:p.Anak_Turun_Tangga, nkp:p.Pengasuh_Naik_Tangga, tkp:p.Pengasuh_Turun_Tangga,
        tl:g.Tanggal_Lahir, kampung:g.Kampung_Dusun, ep:d.Epilepsi,
        ob:l.Pengobatan_1_Tahun, obf:l.Fasilitas_Kesehatan, obl:l.Layanan_Pengobatan,
        tr:l.Pernah_Terapi, trj:l.Jenis_Terapi, trs:l.Pelaku_Terapi, gu:guOf(p.Usia) };
    });
    S.anak.forEach(a=>{
      a._forms = FORM_SHEETS.map(s=>S.forms[s].has(a.kode));
      a._n = a._forms.filter(Boolean).length;
      a._gap = !yes(a.ob) || !yes(a.tr);
    });
    $('#sync').textContent = S.anak.length+' anak';
    render();
  }catch(e){ $('#main').innerHTML='<div class="state err">'+esc(e.message)+'</div>'; $('#sync').textContent='Gagal'; }
}

/* ---------- TAB 1 ---------- */
function filtered(){
  const f=S.f;
  return S.anak.filter(a=>
    (!f.q || norm(a.nama).includes(norm(f.q)) || norm(a.kode).includes(norm(f.q)) || norm(a.desa).includes(norm(f.q))) && (!f.scn || a.scn===f.scn) &&
    (!f.ragam || a.ragam===f.ragam) && (!f.level || a.level===f.level) && (!f.cbr || a.cbr===f.cbr) &&
    (!f.gap || (f.gap==='ob'?!yes(a.ob):f.gap==='tr'?!yes(a.tr):a._gap))
  );
}
function opts(arr,sel,all){ return '<option value="">'+all+'</option>'+arr.map(v=>'<option value="'+esc(v)+'"'+(v===sel?' selected':'')+'>'+esc(pt(v))+'</option>').join(''); }

function tab1(){
  const L = filtered();
  const f = S.f;
  let h = '<div class="row">'
    +'<input type="search" id="q" placeholder="Cari nama / kode / desa" value="'+esc(f.q)+'">'
    +'<select id="fs">'+opts(uniq(S.anak.map(a=>a.scn)),f.scn,'Semua SCN')+'</select>'
    +'<select id="fr">'+opts(uniq(S.anak.map(a=>a.ragam)),f.ragam,'Semua ragam')+'</select>'
    +'<select id="fl">'+opts(uniq(S.anak.map(a=>a.level)),f.level,'Semua level')+'</select>'
    +'<select id="fc">'+opts(uniq(S.anak.map(a=>a.cbr)),f.cbr,'Semua CBR Worker')+'</select>'
    +'<select id="fg"><option value="">Semua layanan</option><option value="ob"'+(f.gap==='ob'?' selected':'')+'>Belum pernah pengobatan</option><option value="tr"'+(f.gap==='tr'?' selected':'')+'>Belum pernah terapi</option><option value="any"'+(f.gap==='any'?' selected':'')+'>Belum pengobatan / terapi</option></select>'
    +'</div><div class="sub" style="margin-bottom:8px">'+L.length+' dari '+S.anak.length+' anak</div><div class="list">';
  if(!L.length) h+='<div class="state">Tidak ada anak yang cocok.</div>';
  L.forEach(a=>{
    const i=S.anak.indexOf(a);
    h+='<button class="item" data-i="'+i+'"><span class="nm">'+esc(nm(a))+'</span>'
      +'<span class="badge '+(a._n===5?'ok':a._n<=1?'warn':'')+'">'+a._n+'/5 form lanjutan</span>'
      +'<span class="meta">'+esc(gl(a.gender))+' · '+esc(a.usia!=null?a.usia+' th':'-')+' · '+esc(a.desa||'-')+' · '+esc(a.scn||'-')+' · CBR: '+esc(pt(a.cbr)||'-')+'</span><span></span>'
      +'<span class="tags"><span class="badge">'+esc(pt(a.ragam)||'-')+'</span><span class="badge">'+esc(pt(a.level)||'-')+'</span>'
      +(!yes(a.ob)?'<span class="badge warn">belum pengobatan</span>':'')+(!yes(a.tr)?'<span class="badge warn">belum terapi</span>':'')+'</span></button>';
  });
  h+='</div>';
  return h;
}
function bind1(){
  const set=(id,k)=>{ const e=$(id); e.addEventListener(k==='q'?'input':'change',()=>{S.f[k]=e.value; const pos=e.selectionStart; render(); if(k==='q'){const n=$('#q'); n.focus(); n.setSelectionRange(pos,pos);} }); };
  set('#q','q');set('#fs','scn');set('#fr','ragam');set('#fl','level');set('#fc','cbr');set('#fg','gap');
  document.querySelectorAll('.item').forEach(b=>b.addEventListener('click',()=>{S.sel=+b.dataset.i;S.tab=2;render();}));
}

/* ---------- TAB 2 ---------- */
function ladder(sp,sa){
  const W=260,H=300,top=14,step=(H-top*2)/10;
  let s='<svg viewBox="0 0 '+W+' '+H+'" width="100%" style="max-width:300px" role="img" aria-label="Tangga Cantrill">';
  for(let r=10;r>=1;r--){
    const y=top+(10-r)*step;
    s+='<rect x="70" y="'+y+'" width="120" height="'+(step-4)+'" rx="4" fill="var(--h'+Math.min(4,Math.ceil(r/2.5))+')" stroke="var(--line)"/>'
      +'<text x="130" y="'+(y+step/2+1)+'" text-anchor="middle" font-size="12" font-weight="700">'+r+'</text>';
  }
  const mark=(v,col,x,lab,anchor)=>{ if(v==null)return ''; const y=top+(10-Math.round(v))*step+(step-4)/2;
    return '<circle cx="'+x+'" cy="'+y+'" r="9" fill="'+col+'"/><text x="'+x+'" y="'+(y+4)+'" text-anchor="middle" font-size="10" font-weight="700" style="fill:#fff">'+lab+'</text>'; };
  s+=mark(sp,'var(--child)',40,'A')+mark(sa,'var(--care)',220,'P');
  return s+'</svg><div class="legend"><span><i class="dot" style="background:var(--child)"></i>A = Anak ('+(sp==null?'-':sp)+')</span><span><i class="dot" style="background:var(--care)"></i>P = Pengasuh ('+(sa==null?'-':sa)+')</span></div>';
}
function tab2(){
  if(S.sel==null) return '<div class="state">Pilih anak dari tab Daftar Anak.</div>';
  const a=S.anak[S.sel];
  const nar=(l,v)=>v?'<div class="nar"><small>'+l+'</small>'+esc(v)+'</div>':'';
  return '<button class="back" id="back">← Kembali ke daftar</button>'
  +'<div class="card" style="margin-bottom:14px"><h3 style="font-size:18px">'+esc(nm(a))+'</h3><div class="sub">'+esc(a.kode||'-')+' · '+esc(a.scn||'-')+' · '+esc(pt(a.status)||'-')+' · '+esc(gl(a.gender))+' · '+esc(a.usia!=null?a.usia+' tahun':'-')+' · '+esc(a.desa||'-')+(a.kampung?', '+esc(a.kampung):'')+'</div></div>'
  +'<div class="cols">'
  +'<div class="card"><h3>Profil</h3><dl class="kv">'
    +'<dt>Tanggal lahir</dt><dd>'+esc(a.tl||'-')+'</dd><dt>Ragam</dt><dd>'+esc(pt(a.ragam)||'-')+'</dd>'
    +'<dt>Level dukungan</dt><dd>'+esc(pt(a.level)||'-')+'</dd><dt>Epilepsi</dt><dd>'+(a.ep?(yes(a.ep)?'Ya':'Tidak'):'-')+'</dd>'
    +'<dt>CBR Worker</dt><dd>'+esc(pt(a.cbr)||'-')+'</dd><dt>Pengasuh</dt><dd>'+esc(a.pg||'-')+(a.spg?' · '+esc(pt(a.spg)):'')+'</dd></dl>'
    +'<h3 style="margin-top:14px">Layanan</h3><dl class="kv">'
    +'<dt>Pengobatan</dt><dd>'+(yes(a.ob)?'Pernah'+(a.obf?' · '+esc(a.obf):'')+(a.obl?' · '+esc(pt(a.obl)):''):'<span class="badge warn">Belum pernah</span>')+'</dd>'
    +'<dt>Terapi</dt><dd>'+(yes(a.tr)?'Pernah'+(a.trj?' · '+esc(a.trj):'')+(a.trs?' · '+esc(a.trs):''):'<span class="badge warn">Belum pernah</span>')+'</dd></dl>'
    +'<h3 style="margin-top:14px">Kelengkapan form</h3><div class="tags" style="display:flex;flex-wrap:wrap;gap:4px">'
    +FORM_LABEL.map((l,i)=>'<span class="badge '+(a._forms[i]?'ok':'warn')+'">'+l+(a._forms[i]?' ✓':' –')+'</span>').join('')+'</div></div>'
  +'<div class="card"><h3>Tangga Cantrill</h3>'+ladder(num(a.sp),num(a.sa))+'</div>'
  +'<div class="card"><h3>Narasi Anak</h3>'+nar('Yang membantu naik',a.nka)+nar('Yang membuat turun',a.tka)
    +'<h3 style="margin-top:14px">Narasi Pengasuh</h3>'+nar('Yang membantu naik',a.nkp)+nar('Yang membuat turun',a.tkp)+'</div>'
  +'</div>';
}

/* ---------- TAB 3 ---------- */
function bars(map){
  const e=Object.entries(map).sort((a,b)=>b[1]-a[1]); const mx=Math.max(1,...e.map(x=>x[1]));
  return e.map(([k,v])=>'<div class="bar"><span title="'+esc(k)+'">'+esc(k)+'</span><span><i style="width:'+(v/mx*100)+'%"></i></span><span>'+v+'</span></div>').join('')||'<div class="sub">Tidak ada data.</div>';
}
const count=(arr,fn)=>arr.reduce((m,a)=>{const k=fn(a)||'-';m[k]=(m[k]||0)+1;return m;},{});
function scatter(L){
  const P=L.filter(a=>num(a.sp)!=null&&num(a.sa)!=null);
  const W=300,H=300,m=34,sx=v=>m+(v-1)/9*(W-m-10),sy=v=>H-m-(v-1)/9*(H-m-10);
  let s='<svg viewBox="0 0 '+W+' '+H+'" width="100%" style="max-width:360px" role="img" aria-label="Cantrill anak vs pengasuh">';
  for(let i=1;i<=10;i++){ s+='<line x1="'+sx(i)+'" y1="'+sy(1)+'" x2="'+sx(i)+'" y2="'+sy(10)+'" stroke="var(--line)"/><line x1="'+sx(1)+'" y1="'+sy(i)+'" x2="'+sx(10)+'" y2="'+sy(i)+'" stroke="var(--line)"/><text x="'+sx(i)+'" y="'+(H-m+14)+'" font-size="9" text-anchor="middle">'+i+'</text><text x="'+(m-8)+'" y="'+(sy(i)+3)+'" font-size="9" text-anchor="end">'+i+'</text>'; }
  s+='<line x1="'+sx(1)+'" y1="'+sy(1)+'" x2="'+sx(10)+'" y2="'+sy(10)+'" stroke="var(--muted)" stroke-dasharray="4 3"/>';
  const seen={};
  P.forEach(a=>{ const k=a.sp+'|'+a.sa; seen[k]=(seen[k]||0)+1; const j=(seen[k]-1)*5;
    s+='<circle cx="'+(sx(+a.sa)+j)+'" cy="'+(sy(+a.sp)-j)+'" r="5" fill="var(--accent)" fill-opacity=".65"><title>'+esc(nm(a))+' (anak '+a.sp+', pengasuh '+a.sa+')</title></circle>'; });
  s+='<text x="'+(W/2)+'" y="'+(H-2)+'" font-size="10" text-anchor="middle">Skor pengasuh</text><text transform="translate(10,'+(H/2)+') rotate(-90)" font-size="10" text-anchor="middle">Skor anak</text></svg>';
  return s+'<div class="sub">'+P.length+' anak punya kedua skor. Di bawah garis putus-putus = pengasuh menilai lebih tinggi dari anak.</div>';
}
const avg=a=>{const v=a.map(num).filter(x=>x!=null);return v.length?(v.reduce((x,y)=>x+y,0)/v.length):null;};
const f1=v=>v==null?'-':v.toFixed(1);

function pyramid(L){
  const gu=['0-5','6-11','12-17','18+'];
  const g=(k,male)=>L.filter(a=>(a.gu===k)&&isL(a.gender)===male).length;
  const mx=Math.max(1,...gu.map(k=>Math.max(g(k,true),g(k,false))));
  return '<table><tr><th>Usia</th><th style="text-align:right">Laki-laki</th><th></th><th>Perempuan</th></tr>'+gu.map(k=>{
    const m=g(k,true),f=g(k,false);
    return '<tr><td>'+k+'</td><td style="text-align:right"><span style="display:inline-block;height:12px;background:var(--care);width:'+(m/mx*90)+'px;border-radius:3px;vertical-align:middle"></span> '+m+'</td><td></td><td>'+f+' <span style="display:inline-block;height:12px;background:var(--child);width:'+(f/mx*90)+'px;border-radius:3px;vertical-align:middle"></span></td></tr>';
  }).join('')+'</table>';
}
function heat(L){
  const R=uniq(L.map(a=>a.ragam)), V=uniq(L.map(a=>a.level));
  let mx=1; const c={}; L.forEach(a=>{const k=a.ragam+'|'+a.level;c[k]=(c[k]||0)+1;mx=Math.max(mx,c[k]);});
  return '<div class="scroll"><table><tr><th>Ragam \\ Level</th>'+V.map(v=>'<th>'+esc(pt(v))+'</th>').join('')+'</tr>'
    +R.map(r=>'<tr><td>'+esc(pt(r))+'</td>'+V.map(v=>{const n=c[r+'|'+v]||0;const lv=n?Math.min(4,Math.ceil(n/mx*4)):0;return '<td style="background:var(--h'+lv+');text-align:center;font-weight:700;color:'+(lv>=3?'#fff':'var(--fg)')+'">'+(n||'')+'</td>';}).join('')+'</tr>').join('')+'</table></div>';
}
function perCbr(L){
  const W=uniq(L.map(a=>a.cbr));
  return '<div class="scroll"><table><tr><th>CBR Worker</th><th>Anak</th><th>Rata skor anak</th><th>Rata skor pengasuh</th><th>Belum pengobatan</th><th>Belum terapi</th><th>Rata form lanjutan</th></tr>'
  +W.map(w=>{const x=L.filter(a=>a.cbr===w);return '<tr><td>'+esc(pt(w))+'</td><td>'+x.length+'</td><td>'+f1(avg(x.map(a=>a.sp)))+'</td><td>'+f1(avg(x.map(a=>a.sa)))+'</td><td>'+x.filter(a=>!yes(a.ob)).length+'</td><td>'+x.filter(a=>!yes(a.tr)).length+'</td><td>'+f1(avg(x.map(a=>a._n)))+'/5</td></tr>';}).join('')+'</table></div>';
}
function gapBlock(L){
  const nob=L.filter(a=>!yes(a.ob)), ntr=L.filter(a=>!yes(a.tr));
  const kenaMon = L.filter(a=>!yes(a.ob)&&!yes(a.tr)).length;
  return '<div class="kpis" style="margin-bottom:0"><div class="card kpi"><b>'+nob.length+'</b><span>belum pernah pengobatan</span></div><div class="card kpi"><b>'+ntr.length+'</b><span>belum pernah terapi</span></div><div class="card kpi"><b>'+kenaMon+'</b><span>belum keduanya</span></div></div>'
    +'<h3 style="margin-top:12px">Belum terapi per ragam</h3>'+bars(count(ntr,a=>pt(a.ragam)));
}
function detLay(L){
  const sp=(arr,fn)=>{ const m={}; arr.forEach(a=>String(fn(a)||'').split(/[,;]+/).map(v=>v.trim()).filter(Boolean).forEach(v=>{ const k=pt(v); m[k]=(m[k]||0)+1; })); return m; };
  const ob=L.filter(a=>yes(a.ob)), tr=L.filter(a=>yes(a.tr));
  const blk=(t,m,n)=>'<h3 style="margin-top:12px">'+t+'</h3>'+bars(m)+'<div class="sub">'+n+'</div>';
  return blk('Layanan pengobatan',sp(ob,a=>a.obl),ob.length+' anak yang pernah pengobatan')
    +blk('Fasilitas kesehatan',sp(ob,a=>a.obf),ob.length+' anak yang pernah pengobatan')
    +blk('Jenis terapi',sp(tr,a=>a.trj),tr.length+' anak yang pernah terapi')
    +blk('Pelaku terapi',sp(tr,a=>a.trs),tr.length+' anak yang pernah terapi');
}

function tab3(){
  const mel=S.mode==='mel';
  const base = mel ? S.anak : S.anak.filter(a=>!S.cbrSel||a.cbr===S.cbrSel);
  let h='<div class="row" style="align-items:center"><div class="seg"><button data-m="mel" class="'+(mel?'on':'')+'">Tampilan MEL</button><button data-m="cbr" class="'+(!mel?'on':'')+'">Tampilan CBR Worker</button></div>';
  if(!mel) h+='<select id="cs">'+opts(uniq(S.anak.map(a=>a.cbr)),S.cbrSel,'Semua CBR Worker')+'</select>';
  h+='</div><div class="kpis">'
    +'<div class="card kpi"><b>'+base.length+'</b><span>anak</span></div>'
    +'<div class="card kpi"><b>'+f1(avg(base.map(a=>a.sp)))+'</b><span>rata skor anak</span></div>'
    +'<div class="card kpi"><b>'+f1(avg(base.map(a=>a.sa)))+'</b><span>rata skor pengasuh</span></div>'
    +'<div class="card kpi"><b>'+base.filter(a=>a._n===5).length+'</b><span>form lanjutan lengkap</span></div></div>';
  h+='<div class="cols">';
  h+='<div class="card"><h3>Distribusi ragam disabilitas</h3>'+bars(count(base,a=>pt(a.ragam)))+'</div>';
  h+='<div class="card"><h3>Cantrill: anak vs pengasuh</h3>'+scatter(base)+'</div>';
  h+='<div class="card"><h3>Gap layanan</h3>'+gapBlock(base)+'</div>';
  h+='<div class="card"><h3>Rincian pengobatan dan terapi</h3>'+detLay(base)+'</div>';
  if(mel){
    h+='<div class="card" style="grid-column:1/-1"><h3>Ringkasan per CBR Worker</h3>'+perCbr(base)+'</div>';
    h+='<div class="card"><h3>Piramida usia × gender</h3>'+pyramid(base)+'</div>';
    h+='<div class="card"><h3>Heatmap level × ragam</h3>'+heat(base)+'</div>';
    h+='<div class="card"><h3>Cantrill agregat per skor</h3>'+cantrillDist(base)+'</div>';
  }else{
    h+='<div class="card"><h3>Anak perlu perhatian</h3>'+attention(base)+'</div>';
  }
  return h+'</div>';
}
function cantrillDist(L){
  const a={},p={}; L.forEach(x=>{const s=num(x.sp),q=num(x.sa); if(s!=null)a[Math.round(s)]=(a[Math.round(s)]||0)+1; if(q!=null)p[Math.round(q)]=(p[Math.round(q)]||0)+1;});
  let r='<table><tr><th>Skor</th><th>Anak</th><th>Pengasuh</th></tr>';
  for(let i=10;i>=1;i--) r+='<tr><td>'+i+'</td><td>'+(a[i]||0)+'</td><td>'+(p[i]||0)+'</td></tr>';
  return r+'</table>';
}
function attention(L){
  const x=L.filter(a=>(num(a.sp)!=null&&num(a.sp)<=3)||a._gap).sort((p,q)=>(num(p.sp)||99)-(num(q.sp)||99)).slice(0,10);
  if(!x.length) return '<div class="sub">Tidak ada.</div>';
  return '<div class="list">'+x.map(a=>'<button class="item" data-i="'+S.anak.indexOf(a)+'"><span class="nm">'+esc(nm(a))+'</span><span class="badge warn">skor anak '+(a.sp==null?'-':a.sp)+'</span><span class="meta">'+(!yes(a.ob)?'belum pengobatan ':'')+(!yes(a.tr)?'belum terapi':'')+'</span><span></span></button>').join('')+'</div>';
}
function bind3(){
  document.querySelectorAll('[data-m]').forEach(b=>b.addEventListener('click',()=>{S.mode=b.dataset.m;render();}));
  const c=$('#cs'); if(c) c.addEventListener('change',()=>{S.cbrSel=c.value;render();});
  document.querySelectorAll('.item').forEach(b=>b.addEventListener('click',()=>{S.sel=+b.dataset.i;S.tab=2;render();}));
}

/* ---------- RENDER ---------- */
function render(){
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',+t.dataset.t===S.tab));
  const m=$('#main');
  if(S.tab===1){m.innerHTML=tab1();bind1();}
  else if(S.tab===2){m.innerHTML=tab2();const b=$('#back');if(b)b.addEventListener('click',()=>{S.tab=1;render();});}
  else{m.innerHTML=tab3();bind3();}
}
var NOTE_HTML='<div class="card skor-note" style="margin-bottom:12px"><h3>Cara membaca skor</h3><div class="sub">Skor Cantrill memakai anak tangga 1-10: 1 = paling buruk, 10 = paling sempurna. Angka lebih tinggi = lebih baik.<br>Dinilai terpisah: skor anak (A) dari anak, skor pengasuh (P) dari pengasuh.</div></div>';
(function(){var r0=render;render=function(){r0();var m=$('#main');if(m&&!m.querySelector('.skor-note')) m.insertAdjacentHTML('afterbegin',NOTE_HTML);};})();
document.querySelectorAll('.tab').forEach(t=>t.addEventListener('click',()=>{S.tab=+t.dataset.t;render();}));
load();
