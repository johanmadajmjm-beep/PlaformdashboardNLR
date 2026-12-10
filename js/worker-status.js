const ST_SHEETS = ['P_DA_Registrasi','P_DA_Profil'];
const ST_LABEL = {baru:'Anak baru', lama:'Anak lama'};
const S = {anak:[], sel:null, tab:1, f:{q:'',scn:'',cbr:'',st:''}, sf:{scn:'',cbr:''}};

const $ = s => document.querySelector(s);
const esc = v => String(v==null?'':v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const norm = s => String(s||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g,'');
const pt = v => { const t=String(v==null?'':v).replace(/__/g,' - ').replace(/_/g,' ').trim(); return t.charAt(0).toUpperCase()+t.slice(1); };
const nm = a => a.nama || ('(nama belum terisi) '+(a.kode||''));
const uniq = a => [...new Set(a.filter(Boolean))].sort();
const txt = v => (v==null||v==='')?'-':esc(v);
function opts(arr,sel,all){ return '<option value="">'+all+'</option>'+arr.map(v=>'<option value="'+esc(v)+'"'+(v===sel?' selected':'')+'>'+esc(pt(v))+'</option>').join(''); }
function stBadge(s){ return s==='baru'?'<span class="badge ok">Baru</span>':(s==='lama'?'<span class="badge">Lama</span>':'<span class="badge warn">Belum diisi</span>'); }

async function api(sheets){
  const u = API_URL+'?sheets='+encodeURIComponent(sheets.join(','))+(TOKEN?'&token='+encodeURIComponent(TOKEN):'');
  const r = await fetch(u);
  const j = await r.json();
  if(!j.ok) throw new Error(j.error||'Gagal memuat data');
  return j.results||{};
}

/* Status diambil dari Data Awal (form pendaftaran). Jika satu anak punya beberapa baris, pakai yang terbaru. */
function buildAnak(R){
  const rows = k => (R[k]&&R[k].ok)?(R[k].data||[]):[];
  const prof = {}; rows('P_DA_Profil').forEach(p=>{ if(p.Kode_Anak) prof[p.Kode_Anak]=p; });
  const m = {};
  rows('P_DA_Registrasi').forEach(r=>{
    if(!r.Kode_Anak) return;
    const old = m[r.Kode_Anak];
    if(old && String(old.tgl) > String(r.Tanggal_Submit||'')) return;
    const p = prof[r.Kode_Anak]||{};
    m[r.Kode_Anak] = {kode:r.Kode_Anak,nama:r.Nama_Anak||'',st:String(r.Status_Anak||'').toLowerCase(),scn:r.SCN||'',prov:r.Provinsi||'',cbr:r.CBR_Worker||'',
      jk:r.Jenis_Kelamin||'',usia:r.Usia,desa:r.Desa||'',kampung:r.Kampung_Dusun||'',level:p.Level_Disabilitas||'',ragam:p.Ragam_Disabilitas||'',tgl:r.Tanggal_Submit||''};
  });
  return Object.keys(m).map(k=>m[k]);
}

async function load(){
  if(!API_URL || API_URL.startsWith('PASTE')){ $('#main').innerHTML='<div class="state err">API_URL belum diisi (js/worker-data-awal-config.js).</div>'; $('#sync').textContent='Belum terhubung'; return; }
  try{
    const R = await api(ST_SHEETS);
    S.anak = buildAnak(R);
    S.anak.sort((x,y)=>nm(x).localeCompare(nm(y)));
    const b=S.anak.filter(a=>a.st==='baru').length, l=S.anak.filter(a=>a.st==='lama').length;
    $('#sync').textContent = S.anak.length+' anak · '+b+' baru · '+l+' lama';
    render();
  }catch(e){ $('#main').innerHTML='<div class="state err">'+esc(e.message)+'</div>'; $('#sync').textContent='Gagal'; }
}

function filtered(){
  const f=S.f;
  return S.anak.filter(a=>(!f.q||norm(a.nama).includes(norm(f.q))||norm(a.kode).includes(norm(f.q))||norm(a.desa).includes(norm(f.q)))&&(!f.scn||a.scn===f.scn)&&(!f.cbr||a.cbr===f.cbr)&&(!f.st||a.st===f.st));
}

/* ---------- TAB 1 ---------- */
function tab1(){
  const L=filtered(), f=S.f;
  let h='<div class="row"><input type="search" id="q" placeholder="Cari nama / kode / desa" value="'+esc(f.q)+'">'
    +'<select id="fst"><option value="">Semua status</option><option value="baru"'+(f.st==='baru'?' selected':'')+'>Anak baru</option><option value="lama"'+(f.st==='lama'?' selected':'')+'>Anak lama</option></select>'
    +'<select id="fs">'+opts(uniq(S.anak.map(a=>a.scn)),f.scn,'Semua SCN')+'</select>'
    +'<select id="fc">'+opts(uniq(S.anak.map(a=>a.cbr)),f.cbr,'Semua CBR Worker')+'</select></div>'
    +'<div class="sub" style="margin-bottom:8px">'+L.length+' dari '+S.anak.length+' anak</div><div class="list">';
  if(!L.length) h+='<div class="state">Tidak ada anak yang cocok.</div>';
  L.forEach(a=>{
    const i=S.anak.indexOf(a);
    h+='<button class="item" data-i="'+i+'"><span class="nm">'+esc(nm(a))+'</span><span>'+stBadge(a.st)+'</span>'
      +'<span class="meta">'+esc(a.kode)+' · '+esc(a.scn||'-')+' · CBR: '+esc(pt(a.cbr)||'-')+'</span><span></span>'
      +'<span class="tags"><span class="meta">'+esc(pt(a.jk)||'-')+' · '+(a.usia===''||a.usia==null?'usia -':esc(a.usia)+' tahun')+' · '+esc(a.desa||'-')+'</span></span></button>';
  });
  return h+'</div>';
}
function bind1(){
  const set=(id,k)=>{ const e=$(id); e.addEventListener(k==='q'?'input':'change',()=>{S.f[k]=e.value; const pos=e.selectionStart; render(); if(k==='q'){const n=$('#q'); n.focus(); n.setSelectionRange(pos,pos);} }); };
  set('#q','q');set('#fst','st');set('#fs','scn');set('#fc','cbr');
  document.querySelectorAll('.item').forEach(b=>b.addEventListener('click',()=>{S.sel=+b.dataset.i;S.tab=2;render();}));
}

/* ---------- TAB 2 ---------- */
function field(l,v){ return '<tr><th style="width:38%">'+esc(l)+'</th><td>'+txt(v)+'</td></tr>'; }
function tab2(){
  if(S.sel==null) return '<div class="state">Pilih anak dari tab Daftar Anak.</div>';
  const a=S.anak[S.sel];
  return '<button class="back" id="back">← Kembali ke daftar</button>'
   +'<div class="card" style="margin-bottom:14px"><h3 style="font-size:18px">'+esc(nm(a))+' '+stBadge(a.st)+'</h3>'
   +'<div class="sub">'+esc(a.kode)+' · '+esc(a.scn||'-')+' · CBR: '+esc(pt(a.cbr)||'-')+'</div></div>'
   +'<div class="cols"><div class="card"><h3>Status dan penugasan</h3><div class="scroll"><table>'
   +field('Status anak',ST_LABEL[a.st]||'Belum diisi')+field('Kode anak',a.kode)+field('SCN',a.scn)+field('Provinsi',a.prov)+field('CBR Worker',pt(a.cbr))+field('Tanggal pendaftaran',a.tgl)
   +'</table></div></div>'
   +'<div class="card"><h3>Profil anak</h3><div class="scroll"><table>'
   +field('Jenis kelamin',pt(a.jk))+field('Usia',(a.usia===''||a.usia==null)?'':a.usia+' tahun')+field('Desa',a.desa)+field('Kampung / dusun',a.kampung)
   +field('Level dukungan',pt(a.level))+field('Ragam disabilitas',pt(a.ragam))
   +'</table></div></div></div>'
   +'<div class="sub" style="margin-top:10px">Detail lengkap ada di <a href="worker-data-awal.html" style="color:var(--accent)">Data Awal</a>.</div>';
}
function bind2(){ const b=$('#back'); if(b) b.addEventListener('click',()=>{S.tab=1;render();}); }

/* ---------- TAB 3 ---------- */
function groupTable(L,key,title){
  const ks=uniq(L.map(a=>a[key]));
  return '<div class="card"><h3>'+title+'</h3><div class="scroll"><table><tr><th>'+esc(title.replace('Per ',''))+'</th><th>Baru</th><th>Lama</th><th>Total</th></tr>'
   +ks.map(k=>{ const x=L.filter(a=>a[key]===k); return '<tr><td>'+esc(pt(k))+'</td><td>'+x.filter(a=>a.st==='baru').length+'</td><td>'+x.filter(a=>a.st==='lama').length+'</td><td>'+x.length+'</td></tr>'; }).join('')
   +'</table></div></div>';
}
function tab3(){
  const f=S.sf;
  const L=S.anak.filter(a=>(!f.scn||a.scn===f.scn)&&(!f.cbr||a.cbr===f.cbr));
  const b=L.filter(a=>a.st==='baru').length, l=L.filter(a=>a.st==='lama').length, k=L.length-b-l;
  let h='<div class="row"><select id="ss">'+opts(uniq(S.anak.map(a=>a.scn)),f.scn,'Semua SCN')+'</select><select id="sc">'+opts(uniq(S.anak.map(a=>a.cbr)),f.cbr,'Semua CBR Worker')+'</select></div>'
   +'<div class="kpis"><div class="card kpi"><b>'+L.length+'</b><span>total anak</span></div>'
   +'<div class="card kpi"><b>'+b+'</b><span>anak baru</span></div>'
   +'<div class="card kpi"><b>'+l+'</b><span>anak lama</span></div>'
   +(k?'<div class="card kpi"><b>'+k+'</b><span>status belum diisi</span></div>':'')+'</div>';
  if(!L.length) return h+'<div class="state">Tidak ada data.</div>';
  const bar=(lbl,n)=>'<div class="bar"><span>'+esc(lbl)+'</span><span><i style="width:'+(L.length?n/L.length*100:0)+'%"></i></span><span>'+n+'</span></div>';
  h+='<div class="cols"><div class="card"><h3>Komposisi status</h3>'+bar('Anak baru',b)+bar('Anak lama',l)+(k?bar('Belum diisi',k):'')+'</div>'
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
