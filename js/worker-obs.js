const OBS_SHEETS = ['P_OBS_SFT','P_DA_Profil'];
const CAT = {sft:'Struktur & Fungsi Tubuh', kp:'Kegiatan & Partisipasi', fp:'Faktor Personal', fl:'Faktor Lingkungan'};
const CAT_KEYS = ['sft','kp','fp','fl'];
const DOM = {
  sft:{mental:'Fungsi Mental dan Sistem Saraf',indra:'Fungsi Indra',suara:'Fungsi Suara dan Ucapan',jantung:'Fungsi Jantung dan Pernafasan',pencernaan:'Fungsi Pencernaan dan Metabolisme',reproduksi:'Fungsi Genitourinaria dan Reproduksi',gerak:'Fungsi Neuromuskuloskeletal dan Gerak',kulit:'Fungsi Kulit dan Struktur Terkait'},
  kp:{belajar:'Mempelajari dan Menerapkan Pengetahuan',tugas:'Tugas dan Tuntutan Umum',komunikasi:'Komunikasi',mobilitas:'Mobilitas',perawatan_diri:'Perawatan Diri',rumah_tangga:'Kehidupan Rumah Tangga',interaksi:'Interaksi dan Hubungan Interpersonal',pendidikan:'Area Kehidupan Utama (Pendidikan)',sosial:'Kehidupan Bermasyarakat dan Sosial'},
  fp:{coping:'Coping dan Resiliensi',gaya_hidup:'Gaya Hidup',sosial:'Latar Belakang Sosial',pendidikan:'Pendidikan dan Minat',karakter:'Karakter dan Kepribadian',kebiasaan:'Kebiasaan dan Rutinitas',preferensi:'Preferensi',agama:'Agama'},
  fl:{produk:'Produk dan Teknologi',alam:'Lingkungan Alam',dukungan:'Dukungan dan Hubungan',sikap:'Sikap Masyarakat',layanan:'Layanan Sistem dan Kebijakan',ekonomi:'Situasi Ekonomi'}
};
const S = {anak:[], sel:null, obsIdx:null, tab:1, f:{q:'',scn:'',cbr:''}, sf:{scn:'',cbr:''}};

const $ = s => document.querySelector(s);
const esc = v => String(v==null?'':v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const norm = s => String(s||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g,'');
const num = v => { if(v===''||v==null) return null; const n=parseFloat(v); return isNaN(n)?null:n; };
const pt = v => { const t=String(v==null?'':v).replace(/__/g,' - ').replace(/_/g,' ').trim(); return t.charAt(0).toUpperCase()+t.slice(1); };
const nm = a => a.nama || ('(nama belum terisi) '+(a.kode||''));
const uniq = a => [...new Set(a.filter(Boolean))].sort();
const f1 = v => v==null?'-':v.toFixed(1);
const avg = a => { const v=a.filter(x=>x!=null); return v.length?v.reduce((x,y)=>x+y,0)/v.length:null; };
const chip = v => v==null?'<span class="chip">-</span>':'<span class="chip" style="background:var(--h'+Math.min(4,Math.max(0,Math.round(v)))+');color:'+(Math.round(v)>=3?'#fff':'var(--fg)')+'">'+(Number.isInteger(v)?v:v.toFixed(1))+'</span>';
function opts(arr,sel,all){ return '<option value="">'+all+'</option>'+arr.map(v=>'<option value="'+esc(v)+'"'+(v===sel?' selected':'')+'>'+esc(pt(v))+'</option>').join(''); }

async function api(sheets){
  const u = API_URL+'?sheets='+encodeURIComponent(sheets.join(','))+(TOKEN?'&token='+encodeURIComponent(TOKEN):'');
  const r = await fetch(u);
  const j = await r.json();
  if(!j.ok) throw new Error(j.error||'Gagal memuat data');
  return j.results||{};
}

/* Kelompokkan baris P_OBS_SFT (format panjang) menjadi satu objek per observasi.
   Baris berurutan dengan Kode_Anak+Tanggal sama = satu observasi; mulai observasi baru
   jika kunci berubah atau domain yang sama muncul lagi. */
function groupObs(rows){
  const out=[]; let cur=null;
  rows.forEach(r=>{
    if(!r.Kode_Anak) return;
    const key=r.Kode_Anak+'|'+r.Tanggal_Kunjungan+'|'+r.Tanggal_Submit;
    const dk=r.Kategori+'_'+r.Domain;
    if(!cur || cur.key!==key || cur.d[dk]){
      cur={key:key,kode:r.Kode_Anak,tgl:r.Tanggal_Kunjungan||r.Tanggal_Submit||'',sub:r.Tanggal_Submit||'',cbr:r.CBR_Worker,scn:r.SCN,d:{}};
      out.push(cur);
    }
    cur.d[dk]={sk:num(r.Skala),st:r.Status||'',su:r.Sumber||'',ct:r.Catatan||''};
  });
  return out;
}
const catAvg = (o,c) => avg(Object.keys(DOM[c]).map(d=>o.d[c+'_'+d]?o.d[c+'_'+d].sk:null));
const allAvg = o => avg(Object.keys(o.d).map(k=>o.d[k].sk));
const last = a => a.obs[a.obs.length-1];

async function load(){
  if(!API_URL || API_URL.startsWith('PASTE')){ $('#main').innerHTML='<div class="state err">API_URL belum diisi (js/worker-data-awal-config.js).</div>'; $('#sync').textContent='Belum terhubung'; return; }
  try{
    const R = await api(OBS_SHEETS);
    const rows = k => (R[k]&&R[k].ok)?(R[k].data||[]):[];
    const prof = {}; rows('P_DA_Profil').forEach(p=>{ if(p.Kode_Anak) prof[p.Kode_Anak]=p; });
    const m = {};
    groupObs(rows('P_OBS_SFT')).forEach(o=>{
      const p=prof[o.kode]||{};
      const a = m[o.kode] || (m[o.kode]={kode:o.kode,nama:p.Nama_Anak||'',scn:p.SCN||o.scn||'',cbr:p.CBR_Worker||o.cbr||'',desa:p.Desa||'',obs:[]});
      a.obs.push(o);
    });
    S.anak = Object.keys(m).map(k=>m[k]);
    S.anak.forEach(a=>a.obs.sort((x,y)=>String(x.tgl).localeCompare(String(y.tgl))));
    S.anak.sort((x,y)=>nm(x).localeCompare(nm(y)));
    $('#sync').textContent = S.anak.length+' anak · '+S.anak.reduce((n,a)=>n+a.obs.length,0)+' observasi';
    render();
  }catch(e){ $('#main').innerHTML='<div class="state err">'+esc(e.message)+'</div>'; $('#sync').textContent='Gagal'; }
}

/* ---------- TAB 1: daftar ---------- */
function filtered(){
  const f=S.f;
  return S.anak.filter(a=>(!f.q||norm(a.nama).includes(norm(f.q))||norm(a.kode).includes(norm(f.q))||norm(a.desa).includes(norm(f.q)))&&(!f.scn||a.scn===f.scn)&&(!f.cbr||a.cbr===f.cbr));
}
function tab1(){
  const L=filtered(), f=S.f;
  let h='<div class="row"><input type="search" id="q" placeholder="Cari nama / kode / desa" value="'+esc(f.q)+'">'
    +'<select id="fs">'+opts(uniq(S.anak.map(a=>a.scn)),f.scn,'Semua SCN')+'</select>'
    +'<select id="fc">'+opts(uniq(S.anak.map(a=>a.cbr)),f.cbr,'Semua CBR Worker')+'</select></div>'
    +'<div class="sub" style="margin-bottom:8px">'+L.length+' dari '+S.anak.length+' anak</div><div class="list">';
  if(!L.length) h+='<div class="state">Tidak ada anak yang cocok.</div>';
  L.forEach(a=>{
    const o=last(a), i=S.anak.indexOf(a);
    const sem=Object.keys(o.d).filter(k=>o.d[k].st==='sementara').length;
    h+='<button class="item" data-i="'+i+'"><span class="nm">'+esc(nm(a))+'</span><span class="badge">'+a.obs.length+' observasi</span>'
      +'<span class="meta">'+esc(a.kode)+' · '+esc(a.scn||'-')+' · CBR: '+esc(pt(a.cbr)||'-')+' · terakhir '+esc(o.tgl||'-')+'</span><span></span>'
      +'<span class="tags">'+CAT_KEYS.map(c=>'<span class="badge">'+esc(c.toUpperCase())+' '+f1(catAvg(o,c))+'</span>').join('')
      +(sem?'<span class="badge warn">'+sem+' domain sementara</span>':'')+'</span></button>';
  });
  return h+'</div>';
}
function bind1(){
  const set=(id,k)=>{ const e=$(id); e.addEventListener(k==='q'?'input':'change',()=>{S.f[k]=e.value; const pos=e.selectionStart; render(); if(k==='q'){const n=$('#q'); n.focus(); n.setSelectionRange(pos,pos);} }); };
  set('#q','q');set('#fs','scn');set('#fc','cbr');
  document.querySelectorAll('.item').forEach(b=>b.addEventListener('click',()=>{S.sel=+b.dataset.i;S.obsIdx=null;S.tab=2;render();}));
}

/* ---------- TAB 2: detail ---------- */
function catCard(o,prev,c){
  const rows=Object.keys(DOM[c]).map(d=>{
    const k=c+'_'+d, x=o.d[k], p=prev&&prev.d[k];
    if(!x) return '<tr><td>'+esc(DOM[c][d])+'</td><td colspan="4" class="sub">tidak diisi</td></tr>';
    let dl='';
    if(p&&p.sk!=null&&x.sk!=null){ const df=x.sk-p.sk; dl=df===0?'<span class="sub">=</span>':'<span class="badge '+(df>0?'warn':'ok')+'">'+(df>0?'+':'')+df+'</span>'; }
    return '<tr><td>'+esc(DOM[c][d])+'</td><td>'+chip(x.sk)+(dl?' '+dl:'')+'</td>'
      +'<td>'+(x.st?'<span class="badge '+(x.st==='final'?'ok':'warn')+'">'+esc(pt(x.st))+'</span>':'-')+'</td>'
      +'<td>'+esc(pt(x.su)||'-')+'</td><td class="note">'+esc(x.ct||'-')+'</td></tr>';
  }).join('');
  return '<div class="card" style="grid-column:1/-1"><h3>'+esc(CAT[c])+' <span class="sub">rata-rata skala '+f1(catAvg(o,c))+'</span></h3><div class="scroll"><table><tr><th>Domain</th><th>Skala'+(prev?' (vs sebelumnya)':'')+'</th><th>Status</th><th>Sumber</th><th>Catatan</th></tr>'+rows+'</table></div></div>';
}
function tab2(){
  if(S.sel==null) return '<div class="state">Pilih anak dari tab Daftar Anak.</div>';
  const a=S.anak[S.sel];
  const ix = S.obsIdx==null ? a.obs.length-1 : S.obsIdx;
  const o=a.obs[ix], prev=ix>0?a.obs[ix-1]:null;
  let h='<button class="back" id="back">← Kembali ke daftar</button>'
   +'<div class="card" style="margin-bottom:14px"><h3 style="font-size:18px">'+esc(nm(a))+'</h3><div class="sub">'+esc(a.kode)+' · '+esc(a.scn||'-')+' · CBR: '+esc(pt(a.cbr)||'-')+' · '+esc(a.desa||'-')+'</div>'
   +'<div class="row" style="margin:10px 0 0;align-items:center"><label class="sub" for="oi">Observasi</label><select id="oi">'
   +a.obs.map((x,i)=>'<option value="'+i+'"'+(i===ix?' selected':'')+'>'+esc(x.tgl||'(tanggal kosong)')+' · rata-rata '+f1(allAvg(x))+'</option>').join('')+'</select></div>'
   +'<div class="legend">Skala ICF 0–4, warna makin pekat = angka makin tinggi = masalah makin berat'+(prev?' · selisih dibandingkan observasi '+esc(prev.tgl||'sebelumnya'):'')+'</div></div>'
   +'<div class="cols">';
  CAT_KEYS.forEach(c=>{ h+=catCard(o,prev,c); });
  h+='<div class="card" style="grid-column:1/-1"><h3>Riwayat observasi</h3><div class="scroll"><table><tr><th>Tanggal</th>'+CAT_KEYS.map(c=>'<th>'+esc(c.toUpperCase())+'</th>').join('')+'<th>Semua</th><th>Domain sementara</th></tr>'
   +a.obs.map((x,i)=>'<tr'+(i===ix?' style="font-weight:700"':'')+'><td>'+esc(x.tgl||'-')+'</td>'+CAT_KEYS.map(c=>'<td>'+chip(catAvg(x,c))+'</td>').join('')+'<td>'+chip(allAvg(x))+'</td><td>'+Object.keys(x.d).filter(k=>x.d[k].st==='sementara').length+'</td></tr>').join('')
   +'</table></div>'+(a.obs.length<2?'<div class="sub" style="margin-top:8px">Baru 1 observasi, perbandingan muncul setelah ada observasi berikutnya.</div>':'')+'</div>';
  return h+'</div>';
}
function bind2(){
  const b=$('#back'); if(b) b.addEventListener('click',()=>{S.tab=1;render();});
  const s=$('#oi'); if(s) s.addEventListener('change',()=>{S.obsIdx=+s.value;render();});
}

/* ---------- TAB 3: statistik ---------- */
function tab3(){
  const f=S.sf;
  const L=S.anak.filter(a=>(!f.scn||a.scn===f.scn)&&(!f.cbr||a.cbr===f.cbr));
  const lat=L.map(last);
  const ent=[]; lat.forEach(o=>Object.keys(o.d).forEach(k=>ent.push({k:k,x:o.d[k]})));
  const sem=ent.filter(e=>e.x.st==='sementara').length;
  let h='<div class="row"><select id="ss">'+opts(uniq(S.anak.map(a=>a.scn)),f.scn,'Semua SCN')+'</select><select id="sc">'+opts(uniq(S.anak.map(a=>a.cbr)),f.cbr,'Semua CBR Worker')+'</select></div>'
   +'<div class="kpis"><div class="card kpi"><b>'+L.length+'</b><span>anak diobservasi</span></div>'
   +'<div class="card kpi"><b>'+L.reduce((n,a)=>n+a.obs.length,0)+'</b><span>total observasi</span></div>'
   +'<div class="card kpi"><b>'+f1(avg(ent.map(e=>e.x.sk)))+'</b><span>rata-rata skala (observasi terakhir)</span></div>'
   +'<div class="card kpi"><b>'+(ent.length?Math.round(sem/ent.length*100):0)+'%</b><span>penilaian masih sementara</span></div></div>';
  if(!L.length) return h+'<div class="state">Tidak ada data.</div>';
  h+='<div class="cols">';
  CAT_KEYS.forEach(c=>{
    const e=Object.keys(DOM[c]).map(d=>{ const v=lat.map(o=>o.d[c+'_'+d]?o.d[c+'_'+d].sk:null); return [DOM[c][d],avg(v)]; }).sort((x,y)=>(y[1]==null?-1:y[1])-(x[1]==null?-1:x[1]));
    h+='<div class="card"><h3>'+esc(CAT[c])+'</h3>'+e.map(r=>'<div class="bar"><span title="'+esc(r[0])+'">'+esc(r[0])+'</span><span><i style="width:'+(r[1]==null?0:r[1]/4*100)+'%"></i></span><span>'+f1(r[1])+'</span></div>').join('')+'</div>';
  });
  const W=uniq(L.map(a=>a.cbr));
  h+='<div class="card" style="grid-column:1/-1"><h3>Ringkasan per CBR Worker</h3><div class="scroll"><table><tr><th>CBR Worker</th><th>Anak</th><th>Observasi</th>'+CAT_KEYS.map(c=>'<th>'+c.toUpperCase()+'</th>').join('')+'<th>Semua</th></tr>'
   +W.map(w=>{ const x=L.filter(a=>a.cbr===w), lo=x.map(last); return '<tr><td>'+esc(pt(w))+'</td><td>'+x.length+'</td><td>'+x.reduce((n,a)=>n+a.obs.length,0)+'</td>'+CAT_KEYS.map(c=>'<td>'+f1(avg(lo.map(o=>catAvg(o,c))))+'</td>').join('')+'<td>'+f1(avg(lo.map(allAvg)))+'</td></tr>'; }).join('')
   +'</table></div></div></div>';
  return h;
}
function bind3(){
  const a=$('#ss'); if(a) a.addEventListener('change',()=>{S.sf.scn=a.value;render();});
  const b=$('#sc'); if(b) b.addEventListener('change',()=>{S.sf.cbr=b.value;render();});
}

/* ---------- RENDER ---------- */
function render(){
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',+t.dataset.t===S.tab));
  const m=$('#main');
  if(S.tab===1){m.innerHTML=tab1();bind1();}
  else if(S.tab===2){m.innerHTML=tab2();bind2();}
  else{m.innerHTML=tab3();bind3();}
}
var NOTE_HTML='<div class="card skor-note" style="margin-bottom:12px"><h3>Cara membaca skor</h3><div class="sub">Skala ICF 0-4 menunjukkan BESAR MASALAH: 0 = tidak ada masalah, 1 = masalah ringan, 2 = masalah sedang, 3 = masalah berat, 4 = masalah total/lengkap.<br>Angka lebih tinggi = masalah lebih berat (bukan lebih baik).<br>SFT = Struktur &amp; Fungsi Tubuh, KP = Kegiatan &amp; Partisipasi, FP = Faktor Personal, FL = Faktor Lingkungan. Angkanya rata-rata skor sub-domain dari observasi terakhir tiap anak. Semua = rata-rata seluruh sub-domain.<br>Status penilaian: sementara atau final.</div></div>';
(function(){var r0=render;render=function(){r0();var m=$('#main');if(m&&!m.querySelector('.skor-note')) m.insertAdjacentHTML('afterbegin',NOTE_HTML);};})();
document.querySelectorAll('.tab').forEach(t=>t.addEventListener('click',()=>{S.tab=+t.dataset.t;render();}));
if(typeof module==='undefined') load();
