const MR_SHEETS = ['P_MYP_Profil','P_MYP_Rencana'];
const S = {anak:[], sel:null, tab:1, f:{q:'',scn:'',cbr:'',abc:''}, sf:{scn:'',cbr:''}};

const $ = s => document.querySelector(s);
const esc = v => String(v==null?'':v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const norm = s => String(s||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g,'');
const pt = v => { const t=String(v==null?'':v).replace(/__/g,' - ').replace(/_/g,' ').trim(); return t.charAt(0).toUpperCase()+t.slice(1); };
const nm = a => a.nama || ('(nama belum terisi) '+(a.kode||''));
const uniq = a => [...new Set(a.filter(Boolean))].sort();
const txt = v => (v==null||v==='')?'-':esc(v);
const num = v => (v===''||v==null||isNaN(+v))?null:+v;
const avg = a => { const x=a.map(num).filter(v=>v!==null); return x.length?x.reduce((s,v)=>s+v,0)/x.length:null; };
const f1 = v => v==null?'-':v.toFixed(1);
const ABC_LBL = {A:'A - Aksi anak sendiri',B:'B - Bantuan pihak lain',C:'C - Cara/alat bantu'};
function opts(arr,sel,all,lbl){ return '<option value="">'+all+'</option>'+arr.map(v=>'<option value="'+esc(v)+'"'+(v===sel?' selected':'')+'>'+esc(lbl?lbl(v):pt(v))+'</option>').join(''); }

async function api(sheets){
  const u = API_URL+'?sheets='+encodeURIComponent(sheets.join(','))+(TOKEN?'&token='+encodeURIComponent(TOKEN):'');
  const r = await fetch(u);
  const j = await r.json();
  if(!j.ok) throw new Error(j.error||'Gagal memuat data');
  return j.results||{};
}

function buildAnak(R){
  const rows = k => (R[k]&&R[k].ok)?(R[k].data||[]):[];
  const prof = {}; rows('P_MYP_Profil').forEach(r=>{ if(r.Kode_Anak) prof[r.Kode_Anak]=r; });
  const ren = {}; rows('P_MYP_Rencana').forEach(r=>{ if(r.Kode_Anak) (ren[r.Kode_Anak]=ren[r.Kode_Anak]||[]).push(r); });
  return uniq(Object.keys(prof).concat(Object.keys(ren))).map(k=>{
    const p=prof[k]||{}, t=(ren[k]||[]).slice().sort((x,y)=>(+x.Tujuan_Ke||0)-(+y.Tujuan_Ke||0)), f=t[0]||{};
    return {kode:k,nama:p.Nama_Anak||f.Nama_Anak||'',scn:p.SCN||f.SCN||'',cbr:p.CBR_Worker||f.CBR_Worker||'',tujuan:t,
      sa:avg(t.map(x=>x.Skor_Anak)),sp:avg(t.map(x=>x.Skor_Pengasuh)),tgl:f.Tanggal_Submit||'',abc:uniq(t.map(x=>x.Rencana_Aksi_ABC))};
  });
}

async function load(){
  if(!API_URL || API_URL.startsWith('PASTE')){ $('#main').innerHTML='<div class="state err">API_URL belum diisi (js/worker-data-awal-config.js).</div>'; $('#sync').textContent='Belum terhubung'; return; }
  try{
    const R = await api(MR_SHEETS);
    S.anak = buildAnak(R);
    S.anak.sort((x,y)=>nm(x).localeCompare(nm(y)));
    $('#sync').textContent = S.anak.length+' anak · '+S.anak.filter(a=>a.tujuan.length).length+' sudah punya rencana';
    render();
  }catch(e){ $('#main').innerHTML='<div class="state err">'+esc(e.message)+'</div>'; $('#sync').textContent='Gagal'; }
}

function filtered(){
  const f=S.f;
  return S.anak.filter(a=>(!f.q||norm(a.nama).includes(norm(f.q))||norm(a.kode).includes(norm(f.q)))&&(!f.scn||a.scn===f.scn)&&(!f.cbr||a.cbr===f.cbr)&&(!f.abc||a.abc.includes(f.abc)));
}

function tab1(){
  const L=filtered(), f=S.f;
  let h='<div class="row"><input type="search" id="q" placeholder="Cari nama / kode" value="'+esc(f.q)+'">'
    +'<select id="fa">'+opts(['A','B','C'],f.abc,'Semua rencana aksi (ABC)',k=>ABC_LBL[k])+'</select>'
    +'<select id="fs">'+opts(uniq(S.anak.map(a=>a.scn)),f.scn,'Semua SCN')+'</select>'
    +'<select id="fc">'+opts(uniq(S.anak.map(a=>a.cbr)),f.cbr,'Semua CBR Worker')+'</select></div>'
    +'<div class="sub" style="margin-bottom:8px">'+L.length+' dari '+S.anak.length+' anak</div><div class="list">';
  if(!L.length) h+='<div class="state">Tidak ada anak yang cocok.</div>';
  L.forEach(a=>{
    const i=S.anak.indexOf(a);
    h+='<button class="item" data-i="'+i+'"><span class="nm">'+esc(nm(a))+'</span><span>'+(a.tujuan.length?'<span class="badge">'+a.tujuan.length+' tujuan</span>':'<span class="badge warn">Belum ada rencana</span>')+'</span>'
      +'<span class="meta">'+esc(a.kode)+' · '+esc(a.scn||'-')+' · CBR: '+esc(pt(a.cbr)||'-')+'</span><span></span>'
      +'<span class="tags"><span class="meta">Skor anak: '+f1(a.sa)+' · skor pengasuh: '+f1(a.sp)+' · ABC: '+esc(a.abc.join(', ')||'-')+'</span></span></button>';
  });
  return h+'</div>';
}
function bind1(){
  const set=(id,k)=>{ const e=$(id); e.addEventListener(k==='q'?'input':'change',()=>{S.f[k]=e.value; const pos=e.selectionStart; render(); if(k==='q'){const n=$('#q'); n.focus(); n.setSelectionRange(pos,pos);} }); };
  set('#q','q');set('#fa','abc');set('#fs','scn');set('#fc','cbr');
  document.querySelectorAll('.item').forEach(b=>b.addEventListener('click',()=>{S.sel=+b.dataset.i;S.tab=2;render();}));
}

function field(l,v){ return '<tr><th style="width:38%">'+esc(l)+'</th><td>'+txt(v)+'</td></tr>'; }
function tab2(){
  if(S.sel==null) return '<div class="state">Pilih anak dari tab Daftar Anak.</div>';
  const a=S.anak[S.sel];
  let h='<button class="back" id="back">← Kembali ke daftar</button>'
   +'<div class="card" style="margin-bottom:14px"><h3 style="font-size:18px">'+esc(nm(a))+'</h3>'
   +'<div class="sub">'+esc(a.kode)+' · '+esc(a.scn||'-')+' · CBR: '+esc(pt(a.cbr)||'-')+' · disusun '+txt(a.tgl)+'</div></div>';
  if(!a.tujuan.length) return h+'<div class="state">Belum ada rencana MYP untuk anak ini.</div>';
  a.tujuan.forEach(t=>{
    h+='<div class="card" style="margin-bottom:12px"><h3>Tujuan '+esc(t.Tujuan_Ke)+' <span class="badge">ABC: '+esc(t.Rencana_Aksi_ABC||'-')+'</span> <span class="sub">skor anak '+txt(t.Skor_Anak)+' · skor pengasuh '+txt(t.Skor_Pengasuh)+'</span></h3><div class="scroll"><table>'
     +field('Tujuan',t.Tujuan)+field('Siapa',t.Siapa)+field('Apa',t.Apa)+field('Bagaimana',t.Bagaimana)+field('Dimana',t.Dimana)+field('Kapan',t.Kapan)
     +'</table></div></div>';
  });
  return h;
}
function bind2(){ const b=$('#back'); if(b) b.addEventListener('click',()=>{S.tab=1;render();}); }

function groupTable(L,key,title){
  const ks=uniq(L.map(a=>a[key]));
  return '<div class="card"><h3>'+title+'</h3><div class="scroll"><table><tr><th>'+esc(title.replace('Per ',''))+'</th><th>Anak</th><th>Tujuan</th><th>Skor anak</th><th>Skor pengasuh</th></tr>'
   +ks.map(k=>{ const x=L.filter(a=>a[key]===k); const t=[].concat(...x.map(a=>a.tujuan));
     return '<tr><td>'+esc(pt(k))+'</td><td>'+x.length+'</td><td>'+t.length+'</td><td>'+f1(avg(t.map(v=>v.Skor_Anak)))+'</td><td>'+f1(avg(t.map(v=>v.Skor_Pengasuh)))+'</td></tr>'; }).join('')
   +'</table></div></div>';
}
function tab3(){
  const f=S.sf;
  const L=S.anak.filter(a=>(!f.scn||a.scn===f.scn)&&(!f.cbr||a.cbr===f.cbr));
  const T=[].concat(...L.map(a=>a.tujuan));
  let h='<div class="row"><select id="ss">'+opts(uniq(S.anak.map(a=>a.scn)),f.scn,'Semua SCN')+'</select><select id="sc">'+opts(uniq(S.anak.map(a=>a.cbr)),f.cbr,'Semua CBR Worker')+'</select></div>'
   +'<div class="kpis"><div class="card kpi"><b>'+L.length+'</b><span>anak</span></div>'
   +'<div class="card kpi"><b>'+L.filter(a=>a.tujuan.length).length+'</b><span>punya rencana</span></div>'
   +'<div class="card kpi"><b>'+T.length+'</b><span>tujuan</span></div>'
   +'<div class="card kpi"><b>'+f1(avg(T.map(t=>t.Skor_Anak)))+'</b><span>rata-rata skor anak</span></div>'
   +'<div class="card kpi"><b>'+f1(avg(T.map(t=>t.Skor_Pengasuh)))+'</b><span>rata-rata skor pengasuh</span></div></div>';
  if(!T.length) return h+'<div class="state">Tidak ada data.</div>';
  const c={}; T.forEach(t=>{const k=t.Rencana_Aksi_ABC||''; c[k]=(c[k]||0)+1;});
  const bar=(lbl,n,tot)=>'<div class="bar"><span>'+esc(lbl)+'</span><span><i style="width:'+(tot?n/tot*100:0)+'%"></i></span><span>'+n+'</span></div>';
  h+='<div class="cols"><div class="card"><h3>Rencana aksi (ABC)</h3>'+Object.keys(c).sort().map(k=>bar(ABC_LBL[k]||pt(k)||'-',c[k],T.length)).join('')+'</div>'
   +groupTable(L,'scn','Per SCN')+groupTable(L,'cbr','Per CBR Worker')+'</div>';
  return h;
}
function bind3(){
  const a=$('#ss'); if(a) a.addEventListener('change',()=>{S.sf.scn=a.value;render();});
  const b=$('#sc'); if(b) b.addEventListener('change',()=>{S.sf.cbr=b.value;render();});
}

function render(){
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',+t.dataset.t===S.tab));
  const m=$('#main');
  if(S.tab===1){m.innerHTML=tab1();bind1();}
  else if(S.tab===2){m.innerHTML=tab2();bind2();}
  else{m.innerHTML=tab3();bind3();}
}
document.querySelectorAll('.tab').forEach(t=>t.addEventListener('click',()=>{S.tab=+t.dataset.t;render();}));
if(typeof module==='undefined') load();
