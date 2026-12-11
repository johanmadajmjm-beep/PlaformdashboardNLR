const EA_SHEETS = ['P_DA_Registrasi','P_EA_Capaian'];
const EM_STATUS = {tercapai:'Tercapai', tercapai_sebagian:'Tercapai sebagian', belum_tercapai:'Belum tercapai', perlu_dilanjutkan:'Perlu dilanjutkan'};
const EM_REK = {ditutup:'Ditutup', dilanjutkan:'Dilanjutkan', disesuaikan:'Disesuaikan', dirujuk:'Dirujuk'};
const S = {anak:[], sel:null, tab:1, f:{q:'',scn:'',cbr:'',rek:''}, sf:{scn:'',cbr:''}};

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
const stLbl = s => EM_STATUS[s] || pt(s) || '-';
const rekLbl = s => EM_REK[s] || pt(s) || '-';
function opts(arr,sel,all,lbl){ return '<option value="">'+all+'</option>'+arr.map(v=>'<option value="'+esc(v)+'"'+(v===sel?' selected':'')+'>'+esc(lbl?lbl(v):pt(v))+'</option>').join(''); }
function stBadge(s){ return s==='tercapai'?'<span class="badge ok">Tercapai</span>':(s==='tercapai_sebagian'?'<span class="badge">Tercapai sebagian</span>':'<span class="badge warn">'+esc(stLbl(s))+'</span>'); }

async function api(sheets){
  const u = API_URL+'?sheets='+encodeURIComponent(sheets.join(','))+(TOKEN?'&token='+encodeURIComponent(TOKEN):'');
  const r = await fetch(u);
  const j = await r.json();
  if(!j.ok) throw new Error(j.error||'Gagal memuat data');
  return j.results||{};
}

/* Daftar anak dari Data Awal; capaian tujuan evaluasi akhir digabung per Kode_Anak. */
function buildAnak(R){
  const rows = k => (R[k]&&R[k].ok)?(R[k].data||[]):[];
  const reg = {}; rows('P_DA_Registrasi').forEach(r=>{ if(r.Kode_Anak) reg[r.Kode_Anak]=r; });
  const cap = {}; rows('P_EA_Capaian').forEach(c=>{ if(c.Kode_Anak) (cap[c.Kode_Anak]=cap[c.Kode_Anak]||[]).push(c); });
  return uniq(Object.keys(reg).concat(Object.keys(cap))).map(k=>{
    const r=reg[k]||{};
    const t=(cap[k]||[]).slice().sort((x,y)=>(+x.Tujuan_Ke||0)-(+y.Tujuan_Ke||0));
    const f=t[0]||{};
    return {kode:k,nama:r.Nama_Anak||'',st:String(r.Status_Anak||f.Status_Anak||'').toLowerCase(),
      scn:r.SCN||f.SCN||'',cbr:r.CBR_Worker||f.CBR_Worker||'',tujuan:t,
      skor:avg(t.map(x=>x.Skor_Akhir)),rek:f.Keputusan_IRP||'',rs:f.Ringkasan_Perubahan_Anak||'',kb:f.Perubahan_Kebutuhan||'',ri:f.Riwayat_Intervensi||'',rt:f.Rujukan_Terbuka||'',rtl:f.Rencana_Tindak_Lanjut_IRP||'',alasanRek:f.Alasan_Keputusan_IRP||'',tgl:f.Tanggal_Submit||''};
  });
}

async function load(){
  if(!API_URL || API_URL.startsWith('PASTE')){ $('#main').innerHTML='<div class="state err">API_URL belum diisi (js/worker-data-awal-config.js).</div>'; $('#sync').textContent='Belum terhubung'; return; }
  try{
    const R = await api(EA_SHEETS);
    S.anak = buildAnak(R);
    S.anak.sort((x,y)=>nm(x).localeCompare(nm(y)));
    const n=S.anak.filter(a=>a.tujuan.length).length;
    $('#sync').textContent = S.anak.length+' anak · '+n+' sudah evaluasi akhir';
    render();
  }catch(e){ $('#main').innerHTML='<div class="state err">'+esc(e.message)+'</div>'; $('#sync').textContent='Gagal'; }
}

function filtered(){
  const f=S.f;
  return S.anak.filter(a=>(!f.q||norm(a.nama).includes(norm(f.q))||norm(a.kode).includes(norm(f.q)))&&(!f.scn||a.scn===f.scn)&&(!f.cbr||a.cbr===f.cbr)&&(!f.rek||a.rek===f.rek));
}

/* ---------- TAB 1 ---------- */
function tab1(){
  const L=filtered(), f=S.f;
  let h='<div class="row"><input type="search" id="q" placeholder="Cari nama / kode" value="'+esc(f.q)+'">'
    +'<select id="fr">'+opts(uniq(S.anak.map(a=>a.rek)),f.rek,'Semua keputusan',rekLbl)+'</select>'
    +'<select id="fs">'+opts(uniq(S.anak.map(a=>a.scn)),f.scn,'Semua SCN')+'</select>'
    +'<select id="fc">'+opts(uniq(S.anak.map(a=>a.cbr)),f.cbr,'Semua CBR Worker')+'</select></div>'
    +'<div class="sub" style="margin-bottom:8px">'+L.length+' dari '+S.anak.length+' anak</div><div class="list">';
  if(!L.length) h+='<div class="state">Tidak ada anak yang cocok.</div>';
  L.forEach(a=>{
    const i=S.anak.indexOf(a);
    h+='<button class="item" data-i="'+i+'"><span class="nm">'+esc(nm(a))+'</span><span>'+(a.rek?'<span class="badge">'+esc(rekLbl(a.rek))+'</span>':'<span class="badge warn">Belum evaluasi</span>')+'</span>'
      +'<span class="meta">'+esc(a.kode)+' · '+esc(a.scn||'-')+' · CBR: '+esc(pt(a.cbr)||'-')+'</span><span></span>'
      +'<span class="tags"><span class="meta">Rata-rata skor: '+f1(a.skor)+' · '+a.tujuan.length+' tujuan · '+a.tujuan.filter(t=>t.Status_Tujuan_Akhir==='tercapai').length+' tercapai</span></span></button>';
  });
  return h+'</div>';
}
function bind1(){
  const set=(id,k)=>{ const e=$(id); e.addEventListener(k==='q'?'input':'change',()=>{S.f[k]=e.value; const pos=e.selectionStart; render(); if(k==='q'){const n=$('#q'); n.focus(); n.setSelectionRange(pos,pos);} }); };
  set('#q','q');set('#fr','rek');set('#fs','scn');set('#fc','cbr');
  document.querySelectorAll('.item').forEach(b=>b.addEventListener('click',()=>{S.sel=+b.dataset.i;S.tab=2;render();}));
}

/* ---------- TAB 2 ---------- */
function field(l,v){ return '<tr><th style="width:38%">'+esc(l)+'</th><td>'+txt(v)+'</td></tr>'; }
function tab2(){
  if(S.sel==null) return '<div class="state">Pilih anak dari tab Daftar Anak.</div>';
  const a=S.anak[S.sel];
  let h='<button class="back" id="back">← Kembali ke daftar</button>'
   +'<div class="card" style="margin-bottom:14px"><h3 style="font-size:18px">'+esc(nm(a))+'</h3>'
   +'<div class="sub">'+esc(a.kode)+' · '+esc(a.scn||'-')+' · CBR: '+esc(pt(a.cbr)||'-')+' · rata-rata skor '+f1(a.skor)+' · evaluasi akhir '+txt(a.tgl)+'</div></div>';
  if(!a.tujuan.length) return h+'<div class="state">Belum ada evaluasi akhir untuk anak ini.</div>';
  a.tujuan.forEach(t=>{
    h+='<div class="card" style="margin-bottom:12px"><h3>Tujuan '+esc(t.Tujuan_Ke)+' '+stBadge(t.Status_Tujuan_Akhir)+' · Skor '+txt(t.Skor_Akhir)+'</h3><div class="scroll"><table>'
     +field('Perbandingan awal dan akhir',t.Perbandingan_Awal_Akhir)+field('Penjelasan pencapaian',t.Penjelasan_Pencapaian)+field('Alasan belum tercapai',t.Alasan_Belum_Tercapai)+field('Saran tindak lanjut',t.Saran_Tindak_Lanjut)
     +'</table></div></div>';
  });
  h+='<div class="card" style="margin-bottom:12px"><h3>Ringkasan, kebutuhan dan intervensi</h3><div class="scroll"><table>'+field('Ringkasan perubahan kondisi anak',a.rs)+field('Perubahan kebutuhan anak dan keluarga',a.kb)+field('Riwayat intervensi',a.ri)+field('Rujukan yang masih terbuka',a.rt)+'</table></div></div>';h+='<div class="card"><h3>Keputusan IRP</h3><div class="scroll"><table>'+field('Keputusan',rekLbl(a.rek))+field('Alasan',a.alasanRek)+field('Rencana tindak lanjut',a.rtl)+'</table></div></div>';
  return h;
}
function bind2(){ const b=$('#back'); if(b) b.addEventListener('click',()=>{S.tab=1;render();}); }

/* ---------- TAB 3 ---------- */
function groupTable(L,key,title){
  const ks=uniq(L.map(a=>a[key]));
  return '<div class="card"><h3>'+title+'</h3><div class="scroll"><table><tr><th>'+esc(title.replace('Per ',''))+'</th><th>Anak</th><th>Rata-rata skor</th><th>Tercapai</th></tr>'
   +ks.map(k=>{ const x=L.filter(a=>a[key]===k); const t=[].concat(...x.map(a=>a.tujuan));
     return '<tr><td>'+esc(pt(k))+'</td><td>'+x.length+'</td><td>'+f1(avg(t.map(v=>v.Skor_Akhir)))+'</td><td>'+t.filter(v=>v.Status_Tujuan_Akhir==='tercapai').length+'</td></tr>'; }).join('')
   +'</table></div></div>';
}
function tab3(){
  const f=S.sf;
  const L=S.anak.filter(a=>(!f.scn||a.scn===f.scn)&&(!f.cbr||a.cbr===f.cbr));
  const T=[].concat(...L.map(a=>a.tujuan));
  let h='<div class="row"><select id="ss">'+opts(uniq(S.anak.map(a=>a.scn)),f.scn,'Semua SCN')+'</select><select id="sc">'+opts(uniq(S.anak.map(a=>a.cbr)),f.cbr,'Semua CBR Worker')+'</select></div>'
   +'<div class="kpis"><div class="card kpi"><b>'+L.length+'</b><span>anak</span></div>'
   +'<div class="card kpi"><b>'+T.length+'</b><span>tujuan dievaluasi</span></div>'
   +'<div class="card kpi"><b>'+f1(avg(T.map(t=>t.Skor_Akhir)))+'</b><span>rata-rata skor</span></div></div>';
  if(!T.length) return h+'<div class="state">Tidak ada data.</div>';
  const cs={}; T.forEach(t=>{const s=t.Status_Tujuan_Akhir||''; cs[s]=(cs[s]||0)+1;});
  const cr={}; L.forEach(a=>{ if(a.rek) cr[a.rek]=(cr[a.rek]||0)+1; });
  const nr=Object.keys(cr).reduce((n,k)=>n+cr[k],0);
  const bar=(lbl,n,tot)=>'<div class="bar"><span>'+esc(lbl)+'</span><span><i style="width:'+(tot?n/tot*100:0)+'%"></i></span><span>'+n+'</span></div>';
  h+='<div class="cols"><div class="card"><h3>Status tujuan</h3>'+Object.keys(EM_STATUS).map(k=>bar(EM_STATUS[k],cs[k]||0,T.length)).join('')+'</div>'
   +'<div class="card"><h3>Keputusan IRP</h3>'+Object.keys(cr).sort().map(k=>bar(rekLbl(k),cr[k],nr)).join('')+'</div>'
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
var NOTE_HTML='<div class="card skor-note" style="margin-bottom:12px"><h3>Cara membaca skor</h3><div class="sub">Setiap tujuan diberi skor 1-10: 1 = tidak ada kemajuan, 10 = tercapai sepenuhnya. Angka lebih tinggi = kemajuan lebih besar. Skor ini dibandingkan dengan skor evaluasi menengah.<br>Rata-rata skor = rata-rata skor semua tujuan seorang anak. Kolom Tercapai = jumlah tujuan berstatus Tercapai.</div></div>';
(function(){var r0=render;render=function(){r0();var m=$('#main');if(m&&!m.querySelector('.skor-note')) m.insertAdjacentHTML('afterbegin',NOTE_HTML);};})();
document.querySelectorAll('.tab').forEach(t=>t.addEventListener('click',()=>{S.tab=+t.dataset.t;render();}));
if(typeof module==='undefined') load();
