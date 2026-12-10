const BH_SHEETS = ['P_DA_Registrasi','P_BH_Progress','P_BH_Aktivitas'];
const BH_STATUS = {belum_mulai:'Belum mulai', sedang_proses:'Sedang proses', selesai:'Selesai', tidak_relevan:'Tidak relevan'};
const S = {anak:[], sel:null, tab:1, f:{q:'',scn:'',cbr:''}, sf:{scn:'',cbr:''}};

const $ = s => document.querySelector(s);
const esc = v => String(v==null?'':v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const norm = s => String(s||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g,'');
const pt = v => { const t=String(v==null?'':v).replace(/__/g,' - ').replace(/_/g,' ').trim(); return t.charAt(0).toUpperCase()+t.slice(1); };
const nm = a => a.nama || ('(nama belum terisi) '+(a.kode||''));
const uniq = a => [...new Set(a.filter(Boolean))].sort();
const txt = v => (v==null||v==='')?'-':esc(v);
const stLbl = s => BH_STATUS[s] || pt(s) || '-';
function opts(arr,sel,all){ return '<option value="">'+all+'</option>'+arr.map(v=>'<option value="'+esc(v)+'"'+(v===sel?' selected':'')+'>'+esc(pt(v))+'</option>').join(''); }
function stBadge(s){ return s==='selesai'?'<span class="badge ok">Selesai</span>':(s==='sedang_proses'?'<span class="badge">Sedang proses</span>':'<span class="badge warn">'+esc(stLbl(s))+'</span>'); }

async function api(sheets){
  const u = API_URL+'?sheets='+encodeURIComponent(sheets.join(','))+(TOKEN?'&token='+encodeURIComponent(TOKEN):'');
  const r = await fetch(u);
  const j = await r.json();
  if(!j.ok) throw new Error(j.error||'Gagal memuat data');
  return j.results||{};
}

/* Daftar anak dari Data Awal; entri buku harian digabung per Kode_Anak. */
function buildAnak(R){
  const rows = k => (R[k]&&R[k].ok)?(R[k].data||[]):[];
  const reg = {}; rows('P_DA_Registrasi').forEach(r=>{ if(r.Kode_Anak) reg[r.Kode_Anak]=r; });
  const prog = {}; rows('P_BH_Progress').forEach(p=>{ if(p.Kode_Anak) prog[p.Kode_Anak]=p; });
  const ent = {}; rows('P_BH_Aktivitas').forEach(e=>{ if(e.Kode_Anak) (ent[e.Kode_Anak]=ent[e.Kode_Anak]||[]).push(e); });
  const kodes = uniq(Object.keys(reg).concat(Object.keys(prog),Object.keys(ent)));
  return kodes.map(k=>{
    const r=reg[k]||{}, p=prog[k]||{};
    const e=(ent[k]||[]).slice().sort((x,y)=>(+x.Diary_Ke||0)-(+y.Diary_Ke||0));
    return {kode:k,nama:r.Nama_Anak||'',st:String(r.Status_Anak||p.Status_Anak||'').toLowerCase(),
      scn:r.SCN||p.SCN||(e[0]&&e[0].SCN)||'',cbr:r.CBR_Worker||p.CBR_Worker||(e[0]&&e[0].CBR_Worker)||'',
      jumlah:p.Jumlah_Diary!=null&&p.Jumlah_Diary!==''?+p.Jumlah_Diary:e.length,
      terakhir:p.Tanggal_Diary_Terakhir||(e.length?e.map(x=>x.Tanggal).filter(Boolean).sort().pop():''),entri:e,
      noReg:!reg[k]};
  });
}

async function load(){
  if(!API_URL || API_URL.startsWith('PASTE')){ $('#main').innerHTML='<div class="state err">API_URL belum diisi (js/worker-data-awal-config.js).</div>'; $('#sync').textContent='Belum terhubung'; return; }
  try{
    const R = await api(BH_SHEETS);
    S.anak = buildAnak(R);
    S.anak.sort((x,y)=>nm(x).localeCompare(nm(y)));
    const tot=S.anak.reduce((n,a)=>n+a.entri.length,0);
    $('#sync').textContent = S.anak.length+' anak · '+tot+' entri buku harian';
    render();
  }catch(e){ $('#main').innerHTML='<div class="state err">'+esc(e.message)+'</div>'; $('#sync').textContent='Gagal'; }
}

function filtered(){
  const f=S.f;
  return S.anak.filter(a=>(!f.q||norm(a.nama).includes(norm(f.q))||norm(a.kode).includes(norm(f.q)))&&(!f.scn||a.scn===f.scn)&&(!f.cbr||a.cbr===f.cbr));
}
function cnt(a){ const c={}; a.entri.forEach(e=>{const s=e.Status_Penyelesaian||''; c[s]=(c[s]||0)+1;}); return c; }

/* ---------- TAB 1 ---------- */
function tab1(){
  const L=filtered(), f=S.f;
  let h='<div class="row"><input type="search" id="q" placeholder="Cari nama / kode" value="'+esc(f.q)+'">'
    +'<select id="fs">'+opts(uniq(S.anak.map(a=>a.scn)),f.scn,'Semua SCN')+'</select>'
    +'<select id="fc">'+opts(uniq(S.anak.map(a=>a.cbr)),f.cbr,'Semua CBR Worker')+'</select></div>'
    +'<div class="sub" style="margin-bottom:8px">'+L.length+' dari '+S.anak.length+' anak</div><div class="list">';
  if(!L.length) h+='<div class="state">Tidak ada anak yang cocok.</div>';
  L.forEach(a=>{
    const i=S.anak.indexOf(a), c=cnt(a);
    h+='<button class="item" data-i="'+i+'"><span class="nm">'+esc(nm(a))+'</span><span><span class="badge">'+a.jumlah+' entri</span></span>'
      +'<span class="meta">'+esc(a.kode)+' · '+esc(a.scn||'-')+' · CBR: '+esc(pt(a.cbr)||'-')+'</span><span></span>'
      +'<span class="tags"><span class="meta">Terakhir: '+txt(a.terakhir)+' · Selesai '+(c.selesai||0)+' · Proses '+(c.sedang_proses||0)+' · Belum mulai '+(c.belum_mulai||0)+'</span></span></button>';
  });
  return h+'</div>';
}
function bind1(){
  const set=(id,k)=>{ const e=$(id); e.addEventListener(k==='q'?'input':'change',()=>{S.f[k]=e.value; const pos=e.selectionStart; render(); if(k==='q'){const n=$('#q'); n.focus(); n.setSelectionRange(pos,pos);} }); };
  set('#q','q');set('#fs','scn');set('#fc','cbr');
  document.querySelectorAll('.item').forEach(b=>b.addEventListener('click',()=>{S.sel=+b.dataset.i;S.tab=2;render();}));
}

/* ---------- TAB 2 ---------- */
function field(l,v){ return '<tr><th style="width:38%">'+esc(l)+'</th><td>'+txt(v)+'</td></tr>'; }
function tab2(){
  if(S.sel==null) return '<div class="state">Pilih anak dari tab Daftar Anak.</div>';
  const a=S.anak[S.sel];
  let h='<button class="back" id="back">← Kembali ke daftar</button>'
   +'<div class="card" style="margin-bottom:14px"><h3 style="font-size:18px">'+esc(nm(a))+'</h3>'
   +'<div class="sub">'+esc(a.kode)+' · '+esc(a.scn||'-')+' · CBR: '+esc(pt(a.cbr)||'-')+' · '+a.jumlah+' entri · terakhir '+txt(a.terakhir)+'</div></div>';
  if(!a.entri.length) return h+'<div class="state">Belum ada entri buku harian untuk anak ini.</div>';
  a.entri.forEach(e=>{
    h+='<div class="card" style="margin-bottom:12px"><h3>Entri ke-'+esc(e.Diary_Ke)+' · '+txt(e.Tanggal)+' '+stBadge(e.Status_Penyelesaian)+'</h3><div class="scroll"><table>'
     +field('Perkembangan',e.Perkembangan)+field('Hambatan',e.Hambatan)+field('Kesepakatan',e.Kesepakatan)+field('Tindakan lanjutan',e.Tindakan_Lanjutan)
     +field('Catatan kunjungan berikutnya',e.Catatan_Kunjungan_Berikutnya)+field('Catatan tambahan',e.Catatan_Tambahan)
     +'</table></div></div>';
  });
  return h;
}
function bind2(){ const b=$('#back'); if(b) b.addEventListener('click',()=>{S.tab=1;render();}); }

/* ---------- TAB 3 ---------- */
function groupTable(L,key,title){
  const ks=uniq(L.map(a=>a[key]));
  return '<div class="card"><h3>'+title+'</h3><div class="scroll"><table><tr><th>'+esc(title.replace('Per ',''))+'</th><th>Anak</th><th>Entri</th><th>Selesai</th></tr>'
   +ks.map(k=>{ const x=L.filter(a=>a[key]===k); const en=x.reduce((n,a)=>n+a.entri.length,0); const se=x.reduce((n,a)=>n+(cnt(a).selesai||0),0);
     return '<tr><td>'+esc(pt(k))+'</td><td>'+x.length+'</td><td>'+en+'</td><td>'+se+'</td></tr>'; }).join('')
   +'</table></div></div>';
}
function tab3(){
  const f=S.sf;
  const L=S.anak.filter(a=>(!f.scn||a.scn===f.scn)&&(!f.cbr||a.cbr===f.cbr));
  const all=[].concat(...L.map(a=>a.entri));
  let h='<div class="row"><select id="ss">'+opts(uniq(S.anak.map(a=>a.scn)),f.scn,'Semua SCN')+'</select><select id="sc">'+opts(uniq(S.anak.map(a=>a.cbr)),f.cbr,'Semua CBR Worker')+'</select></div>'
   +'<div class="kpis"><div class="card kpi"><b>'+L.length+'</b><span>anak</span></div>'
   +'<div class="card kpi"><b>'+all.length+'</b><span>entri buku harian</span></div>'
   +'<div class="card kpi"><b>'+(L.length?(all.length/L.length).toFixed(1):'0')+'</b><span>rata-rata entri per anak</span></div></div>';
  if(!all.length) return h+'<div class="state">Tidak ada data.</div>';
  const c={}; all.forEach(e=>{const s=e.Status_Penyelesaian||''; c[s]=(c[s]||0)+1;});
  const bar=(lbl,n)=>'<div class="bar"><span>'+esc(lbl)+'</span><span><i style="width:'+(all.length?n/all.length*100:0)+'%"></i></span><span>'+n+'</span></div>';
  h+='<div class="cols"><div class="card"><h3>Status penyelesaian</h3>'+Object.keys(BH_STATUS).map(k=>bar(BH_STATUS[k],c[k]||0)).join('')+'</div>'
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
