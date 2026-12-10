const MYP_SHEETS = ['LogbookMYP'];
const S = {anak:[], sel:null, tab:1, f:{q:'',scn:'',cbr:'',jk:''}, sf:{scn:'',cbr:''}};

const $ = s => document.querySelector(s);
const esc = v => String(v==null?'':v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const norm = s => String(s||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g,'');
const pt = v => { const t=String(v==null?'':v).replace(/__/g,' - ').replace(/_/g,' ').trim(); return t.charAt(0).toUpperCase()+t.slice(1); };
const nm = a => a.nama || ('(nama belum terisi) '+(a.kode||''));
const uniq = a => [...new Set(a.filter(Boolean))].sort();
const txt = v => (v==null||v==='')?'-':esc(v);
const has = v => v!=null && String(v).trim()!=='';
const num = v => (v===''||v==null||isNaN(+v))?null:+v;
const avg = a => { const x=a.map(num).filter(v=>v!==null); return x.length?x.reduce((s,v)=>s+v,0)/x.length:null; };
const f1 = v => v==null?'-':v.toFixed(1);
function opts(arr,sel,all,lbl){ return '<option value="">'+all+'</option>'+arr.map(v=>'<option value="'+esc(v)+'"'+(v===sel?' selected':'')+'>'+esc(lbl?lbl(v):pt(v))+'</option>').join(''); }

async function api(sheets){
  const u = API_URL+'?sheets='+encodeURIComponent(sheets.join(','))+(TOKEN?'&token='+encodeURIComponent(TOKEN):'');
  const r = await fetch(u);
  const j = await r.json();
  if(!j.ok) throw new Error(j.error||'Gagal memuat data');
  return j.results||{};
}

/* Satu baris LogbookMYP = satu anak (profil, laporan, perencanaan, evaluasi). */
function buildAnak(R){
  const rows = (R.LogbookMYP&&R.LogbookMYP.ok)?(R.LogbookMYP.data||[]):[];
  return rows.filter(r=>r.kode_anak||r.nama_anak).map(r=>{
    const t=[1,2,3].map(i=>({i:i,desk:r['tujuan_'+i+'_deskripsi'],siapa:r['tujuan_'+i+'_siapa'],apa:r['tujuan_'+i+'_apa'],bagaimana:r['tujuan_'+i+'_bagaimana'],dimana:r['tujuan_'+i+'_dimana'],kapan:r['tujuan_'+i+'_kapan'],
      sa:num(r['tujuan_'+i+'_skor_anak']),sp:num(r['tujuan_'+i+'_skor_pengasuh']),abc:r['tujuan_'+i+'_abc']||''})).filter(x=>has(x.desk));
    const dry=[1,2,3].some(i=>has(r['diary_catatan_tujuan_'+i]))||has(r.diary_tanggal)||has(r.diary_hal_menonjol);
    return {kode:r.kode_anak||'',nama:r.nama_anak||'',scn:r.scn||'',cbr:r.cbr_worker||'',jk:String(r.jenis_kelamin||'').toLowerCase(),usia:r.usia,
      tipe:r.tipe_disabilitas||'',level:r.level_disabilitas||'',tujuan:t,diary:dry,
      em:has(r.tanggal_eval_menengah),ea:has(r.tanggal_eval_akhir),r:r};
  });
}

async function load(){
  if(!API_URL || API_URL.startsWith('PASTE')){ $('#main').innerHTML='<div class="state err">API_URL belum diisi (js/worker-data-awal-config.js).</div>'; $('#sync').textContent='Belum terhubung'; return; }
  try{
    const R = await api(MYP_SHEETS);
    S.anak = buildAnak(R);
    S.anak.sort((x,y)=>nm(x).localeCompare(nm(y)));
    $('#sync').textContent = S.anak.length+' anak dalam Logbook MYP';
    render();
  }catch(e){ $('#main').innerHTML='<div class="state err">'+esc(e.message)+'</div>'; $('#sync').textContent='Gagal'; }
}

function filtered(){
  const f=S.f;
  return S.anak.filter(a=>(!f.q||norm(a.nama).includes(norm(f.q))||norm(a.kode).includes(norm(f.q)))&&(!f.scn||a.scn===f.scn)&&(!f.cbr||a.cbr===f.cbr)&&(!f.jk||a.jk===f.jk));
}

function tab1(){
  const L=filtered(), f=S.f;
  let h='<div class="row"><input type="search" id="q" placeholder="Cari nama / kode" value="'+esc(f.q)+'">'
    +'<select id="fj">'+opts(uniq(S.anak.map(a=>a.jk)),f.jk,'Semua jenis kelamin')+'</select>'
    +'<select id="fs">'+opts(uniq(S.anak.map(a=>a.scn)),f.scn,'Semua SCN')+'</select>'
    +'<select id="fc">'+opts(uniq(S.anak.map(a=>a.cbr)),f.cbr,'Semua CBR Worker')+'</select></div>'
    +'<div class="sub" style="margin-bottom:8px">'+L.length+' dari '+S.anak.length+' anak</div><div class="list">';
  if(!L.length) h+='<div class="state">Tidak ada anak yang cocok.</div>';
  L.forEach(a=>{
    const i=S.anak.indexOf(a);
    h+='<button class="item" data-i="'+i+'"><span class="nm">'+esc(nm(a))+'</span><span>'+(a.ea?'<span class="badge ok">Evaluasi akhir</span>':(a.em?'<span class="badge">Evaluasi menengah</span>':'<span class="badge warn">Perencanaan</span>'))+'</span>'
      +'<span class="meta">'+esc(a.kode)+' · '+esc(a.scn||'-')+' · CBR: '+esc(pt(a.cbr)||'-')+'</span><span></span>'
      +'<span class="tags"><span class="meta">'+txt(a.usia)+' th · '+esc(pt(a.tipe)||'-')+' ('+esc(pt(a.level)||'-')+') · '+a.tujuan.length+' tujuan</span></span></button>';
  });
  return h+'</div>';
}
function bind1(){
  const set=(id,k)=>{ const e=$(id); e.addEventListener(k==='q'?'input':'change',()=>{S.f[k]=e.value; const pos=e.selectionStart; render(); if(k==='q'){const n=$('#q'); n.focus(); n.setSelectionRange(pos,pos);} }); };
  set('#q','q');set('#fj','jk');set('#fs','scn');set('#fc','cbr');
  document.querySelectorAll('.item').forEach(b=>b.addEventListener('click',()=>{S.sel=+b.dataset.i;S.tab=2;render();}));
}

function field(l,v){ return '<tr><th style="width:38%">'+esc(l)+'</th><td>'+txt(v)+'</td></tr>'; }
function card(title,rows){ return '<div class="card" style="margin-bottom:12px"><h3>'+title+'</h3><div class="scroll"><table>'+rows+'</table></div></div>'; }
function evalCard(r,p,title,tgl){
  if(!has(tgl)) return '<div class="card" style="margin-bottom:12px"><h3>'+title+'</h3><div class="state">Belum ada.</div></div>';
  return card(title+' ('+esc(tgl)+')',[1,2,3].map(i=>field('Tujuan '+i+' - cara',r['eval_'+p+'_t'+i+'_cara'])+field('Tujuan '+i+' - perubahan',r['eval_'+p+'_t'+i+'_perubahan'])+field('Tujuan '+i+' - penyebab',r['eval_'+p+'_t'+i+'_penyebab'])+field('Tujuan '+i+' - saran',r['eval_'+p+'_t'+i+'_saran'])).join(''));
}
function tab2(){
  if(S.sel==null) return '<div class="state">Pilih anak dari tab Daftar Anak.</div>';
  const a=S.anak[S.sel], r=a.r;
  let h='<button class="back" id="back">← Kembali ke daftar</button>'
   +'<div class="card" style="margin-bottom:14px"><h3 style="font-size:18px">'+esc(nm(a))+'</h3>'
   +'<div class="sub">'+esc(a.kode)+' · '+esc(a.scn||'-')+' · CBR: '+esc(pt(a.cbr)||'-')+'</div></div>';
  h+=card('Profil',field('Provinsi',r.provinsi)+field('Jenis kelamin',pt(r.jenis_kelamin))+field('Tempat, tanggal lahir',r.tempat_tanggal_lahir)+field('Usia',r.usia)+field('Desa',r.desa)
    +field('Nama pengasuh',r.nama_pengasuh)+field('Pengasuh lapangan',r.nama_pengasuh_lapangan)+field('Tipe disabilitas',pt(r.tipe_disabilitas))+field('Level disabilitas',pt(r.level_disabilitas))+field('Epilepsi',pt(r.epilepsi))+field('Pengobatan',pt(r.pengobatan)));
  h+=card('Laporan ('+esc(r.tanggal_laporan||'-')+')',field('Struktur dan fungsi',r.laporan_struktur_fungsi)+field('Kegiatan dan partisipasi',r.laporan_kegiatan_partisipasi)+field('Faktor personal',r.laporan_faktor_personal)+field('Faktor lingkungan',r.laporan_faktor_lingkungan));
  h+=card('Perencanaan ('+esc(r.tanggal_perencanaan||'-')+')',field('Prioritas pengasuh',pt(r.prioritas_pengasuh))+field('Prioritas pekerja',pt(r.prioritas_pekerja)));
  a.tujuan.forEach(t=>{ h+=card('Tujuan '+t.i+' · ABC: '+esc(t.abc||'-')+' · skor anak '+txt(t.sa)+' · skor pengasuh '+txt(t.sp),field('Deskripsi',t.desk)+field('Siapa',t.siapa)+field('Apa',t.apa)+field('Bagaimana',t.bagaimana)+field('Dimana',t.dimana)+field('Kapan',t.kapan)); });
  if(a.diary) h+=card('Diary ('+esc(r.diary_tanggal||'-')+')',field('Catatan tujuan 1',r.diary_catatan_tujuan_1)+field('Catatan tujuan 2',r.diary_catatan_tujuan_2)+field('Catatan tujuan 3',r.diary_catatan_tujuan_3)+field('Hal menonjol',r.diary_hal_menonjol)+field('Aktivitas di rumah',r.diary_aktivitas_rumah)+field('Perjanjian',r.diary_perjanjian)+field('Pertanyaan',r.diary_pertanyaan));
  else h+='<div class="card" style="margin-bottom:12px"><h3>Diary</h3><div class="state">Belum ada data diary.</div></div>';
  h+=evalCard(r,'m','Evaluasi menengah',r.tanggal_eval_menengah);
  h+=evalCard(r,'a','Evaluasi akhir',r.tanggal_eval_akhir);
  return h;
}
function bind2(){ const b=$('#back'); if(b) b.addEventListener('click',()=>{S.tab=1;render();}); }

function groupTable(L,key,title){
  return '<div class="card"><h3>'+title+'</h3><div class="scroll"><table><tr><th>'+esc(title.replace('Per ',''))+'</th><th>Anak</th><th>Rata-rata skor anak</th><th>Rata-rata skor pengasuh</th></tr>'
   +uniq(L.map(a=>a[key])).map(k=>{ const x=L.filter(a=>a[key]===k); const t=[].concat(...x.map(a=>a.tujuan));
     return '<tr><td>'+esc(pt(k))+'</td><td>'+x.length+'</td><td>'+f1(avg(t.map(v=>v.sa)))+'</td><td>'+f1(avg(t.map(v=>v.sp)))+'</td></tr>'; }).join('')+'</table></div></div>';
}
function tab3(){
  const f=S.sf, L=S.anak.filter(a=>(!f.scn||a.scn===f.scn)&&(!f.cbr||a.cbr===f.cbr));
  const T=[].concat(...L.map(a=>a.tujuan));
  const bar=(lbl,n,tot)=>'<div class="bar"><span>'+esc(lbl)+'</span><span><i style="width:'+(tot?n/tot*100:0)+'%"></i></span><span>'+n+'</span></div>';
  const cnt=(arr,fn)=>{ const o={}; arr.forEach(x=>{const k=fn(x)||'-'; o[k]=(o[k]||0)+1;}); return o; };
  let h='<div class="row"><select id="ss">'+opts(uniq(S.anak.map(a=>a.scn)),f.scn,'Semua SCN')+'</select><select id="sc">'+opts(uniq(S.anak.map(a=>a.cbr)),f.cbr,'Semua CBR Worker')+'</select></div>'
   +'<div class="kpis"><div class="card kpi"><b>'+L.length+'</b><span>anak</span></div>'
   +'<div class="card kpi"><b>'+T.length+'</b><span>tujuan</span></div>'
   +'<div class="card kpi"><b>'+f1(avg(T.map(t=>t.sa)))+'</b><span>rata-rata skor anak</span></div>'
   +'<div class="card kpi"><b>'+f1(avg(T.map(t=>t.sp)))+'</b><span>rata-rata skor pengasuh</span></div>'
   +'<div class="card kpi"><b>'+L.filter(a=>a.em).length+'</b><span>evaluasi menengah</span></div>'
   +'<div class="card kpi"><b>'+L.filter(a=>a.ea).length+'</b><span>evaluasi akhir</span></div></div>';
  if(!L.length) return h+'<div class="state">Tidak ada data.</div>';
  const ab=cnt(T,t=>t.abc), tp=cnt(L,a=>a.tipe), lv=cnt(L,a=>a.level), jk=cnt(L,a=>a.jk);
  const bl=(o,n,lbl)=>Object.keys(o).sort().map(k=>bar(lbl?lbl(k):pt(k),o[k],n)).join('');
  h+='<div class="cols"><div class="card"><h3>Kategori ABC tujuan</h3>'+bl(ab,T.length,k=>k)+'</div>'
   +'<div class="card"><h3>Tipe disabilitas</h3>'+bl(tp,L.length)+'</div>'
   +'<div class="card"><h3>Level disabilitas</h3>'+bl(lv,L.length)+'</div>'
   +'<div class="card"><h3>Jenis kelamin</h3>'+bl(jk,L.length)+'</div>'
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
var NOTE_HTML='<div class="card skor-note" style="margin-bottom:12px"><h3>Cara membaca skor</h3><div class="sub">Setiap tujuan punya dua skor 1-10: skor anak = kemampuan anak saat ini, skor pengasuh = kepuasan pengasuh tentang kemampuan anak.<br>ABC = jenis rencana aksi: A (Acute) = tindakan segera, B (Barriers) = meringankan beban/hambatan, C (Capacity) = perkembangan/kapasitas.</div></div>';
(function(){var r0=render;render=function(){r0();var m=$('#main');if(m&&!m.querySelector('.skor-note')) m.insertAdjacentHTML('afterbegin',NOTE_HTML);};})();
document.querySelectorAll('.tab').forEach(t=>t.addEventListener('click',()=>{S.tab=+t.dataset.t;render();}));
if(typeof module==='undefined') load();
