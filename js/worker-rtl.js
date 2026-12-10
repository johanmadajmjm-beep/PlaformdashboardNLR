const RTL_SHEETS = ['P_RTL_Anak','P_RTL_Temuan','P_RTL_Pihak'];
const JENIS = ['Dukungan/Layanan','Turun Tangga','ICF'];
const JENIS_INFO = {
  'Dukungan/Layanan':'Level dukungan dan layanan yang diterima anak (Data Awal)',
  'Turun Tangga':'Narasi alasan turun tangga anak dan pengasuh, serta skor Cantrill (Data Awal)',
  'ICF':'Skor ICF dari observasi terakhir (skala 2 ke atas: 2 = masalah sedang, 3 = masalah berat, 4 = masalah total/lengkap; angka makin tinggi = masalah makin berat)'
};
const TKT_ORD = {'Prioritas':0,'Masalah':1,'Perlu dibaca':2};
const S = {anak:[], sel:null, tab:1, f:{q:'',scn:'',cbr:'',kritis:false}, sf:{scn:'',cbr:''}};

const $ = s => document.querySelector(s);
const esc = v => String(v==null?'':v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const norm = s => String(s||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g,'');
const pt = v => { const t=String(v==null?'':v).replace(/__/g,' - ').replace(/_/g,' ').trim(); return t.charAt(0).toUpperCase()+t.slice(1); };
const nm = a => a.nama || ('(nama belum terisi) '+(a.kode||''));
const uniq = a => [...new Set(a.filter(Boolean))].sort();
const txt = v => (v==null||v==='')?'-':esc(v);
function opts(arr,sel,all){ return '<option value="">'+all+'</option>'+arr.map(v=>'<option value="'+esc(v)+'"'+(v===sel?' selected':'')+'>'+esc(pt(v))+'</option>').join(''); }
function tktBadge(t){ const c = t==='Prioritas'?'bad':(t==='Masalah'?'warn':'info'); return '<span class="badge '+c+'">'+esc(t||'-')+'</span>'; }

async function api(sheets){
  const u = API_URL+'?sheets='+encodeURIComponent(sheets.join(','))+(TOKEN?'&token='+encodeURIComponent(TOKEN):'');
  const r = await fetch(u);
  const j = await r.json();
  if(!j.ok) throw new Error(j.error||'Gagal memuat data');
  return j.results||{};
}

function buildAnak(R){
  const rows = k => (R[k]&&R[k].ok)?(R[k].data||[]):[];
  const m = {};
  rows('P_RTL_Anak').forEach(r=>{
    if(!r.Kode_Anak) return;
    m[r.Kode_Anak] = {kode:r.Kode_Anak,nama:r.Nama_Anak||'',scn:r.SCN||'',cbr:r.CBR_Worker||'',level:r.Level_Dukungan||'',
      cA:r.Cantrill_Anak,cP:r.Cantrill_Pengasuh,tglObs:r.Tanggal_Obs_Terakhir||'',n:+r.Jml_Temuan||0,nP:+r.Jml_Prioritas||0,
      kritis:r.Kritis==='ya',alasan:r.Alasan_Kritis||'',nL:+r.N_Dukungan_Layanan||0,nT:+r.N_Turun_Tangga||0,nI:+r.N_ICF||0,temuan:[],pihak:[]};
  });
  rows('P_RTL_Temuan').forEach(r=>{ const a=m[r.Kode_Anak]; if(a) a.temuan.push(r); });
  rows('P_RTL_Pihak').forEach(r=>{ const a=m[r.Kode_Anak]; if(a) a.pihak.push(r); });
  const out = Object.keys(m).map(k=>m[k]);
  out.forEach(a=>a.temuan.sort((x,y)=>(TKT_ORD[x.Tingkat]==null?9:TKT_ORD[x.Tingkat])-(TKT_ORD[y.Tingkat]==null?9:TKT_ORD[y.Tingkat])));
  return out;
}

async function load(){
  if(!API_URL || API_URL.startsWith('PASTE')){ $('#main').innerHTML='<div class="state err">API_URL belum diisi (js/worker-data-awal-config.js).</div>'; $('#sync').textContent='Belum terhubung'; return; }
  try{
    const R = await api(RTL_SHEETS);
    S.anak = buildAnak(R);
    S.anak.sort((x,y)=>(y.kritis-x.kritis)||(y.nP-x.nP)||nm(x).localeCompare(nm(y)));
    const kr = S.anak.filter(a=>a.kritis).length;
    $('#sync').textContent = S.anak.length+' anak · '+S.anak.reduce((n,a)=>n+a.n,0)+' temuan · '+kr+' kritis';
    render();
  }catch(e){ $('#main').innerHTML='<div class="state err">'+esc(e.message)+'</div>'; $('#sync').textContent='Gagal'; }
}

/* ---------- filter ---------- */
function filtered(){
  const f=S.f;
  return S.anak.filter(a=>(!f.q||norm(a.nama).includes(norm(f.q))||norm(a.kode).includes(norm(f.q)))&&(!f.scn||a.scn===f.scn)&&(!f.cbr||a.cbr===f.cbr)&&(!f.kritis||a.kritis));
}

/* ---------- TAB 1 ---------- */
function tab1(){
  const L=filtered(), f=S.f;
  let h='<div class="row"><input type="search" id="q" placeholder="Cari nama / kode" value="'+esc(f.q)+'">'
    +'<select id="fs">'+opts(uniq(S.anak.map(a=>a.scn)),f.scn,'Semua SCN')+'</select>'
    +'<select id="fc">'+opts(uniq(S.anak.map(a=>a.cbr)),f.cbr,'Semua CBR Worker')+'</select>'
    +'<label class="sub" style="display:flex;align-items:center;gap:4px"><input type="checkbox" id="fk"'+(f.kritis?' checked':'')+'> Hanya kritis</label>'
    +'<button class="btn" id="dlAll"'+(L.length?'':' disabled')+'>Unduh PDF rekap ('+L.length+' anak)</button></div>'
    +'<div class="sub" style="margin-bottom:8px">'+L.length+' dari '+S.anak.length+' anak</div><div class="list">';
  if(!L.length) h+='<div class="state">Tidak ada anak yang cocok.</div>';
  L.forEach(a=>{
    const i=S.anak.indexOf(a);
    h+='<button class="item" data-i="'+i+'"><span class="nm">'+esc(nm(a))+'</span><span>'
      +(a.kritis?'<span class="badge bad">Kritis</span> ':'')+'<span class="badge">'+a.n+' temuan</span></span>'
      +'<span class="meta">'+esc(a.kode)+' · '+esc(a.scn||'-')+' · CBR: '+esc(pt(a.cbr)||'-')+' · '+esc(pt(a.level)||'level -')+'</span><span></span>'
      +'<span class="tags"><span class="meta">Layanan '+a.nL+' · Turun tangga '+a.nT+' · ICF '+a.nI+(a.nP?' · Prioritas '+a.nP:'')+'</span></span></button>';
  });
  return h+'</div>';
}
function bind1(){
  const set=(id,k)=>{ const e=$(id); e.addEventListener(k==='q'?'input':'change',()=>{S.f[k]=e.value; const pos=e.selectionStart; render(); if(k==='q'){const n=$('#q'); n.focus(); n.setSelectionRange(pos,pos);} }); };
  set('#q','q');set('#fs','scn');set('#fc','cbr');
  $('#fk').addEventListener('change',e=>{S.f.kritis=e.target.checked;render();});
  $('#dlAll').addEventListener('click',()=>pdfRekap(filtered()));
  document.querySelectorAll('.item').forEach(b=>b.addEventListener('click',()=>{S.sel=+b.dataset.i;S.tab=2;render();}));
}

/* ---------- TAB 2 ---------- */
function tab2(){
  if(S.sel==null) return '<div class="state">Pilih anak dari tab Daftar Anak.</div>';
  const a=S.anak[S.sel];
  let h='<button class="back" id="back">← Kembali ke daftar</button>'
   +'<div class="card" style="margin-bottom:14px"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:flex-start">'
   +'<div><h3 style="font-size:18px">'+esc(nm(a))+' '+(a.kritis?'<span class="badge bad">Kritis</span>':'')+'</h3>'
   +'<div class="sub">'+esc(a.kode)+' · '+esc(a.scn||'-')+' · CBR: '+esc(pt(a.cbr)||'-')+'</div>'
   +'<div class="sub">Level dukungan: '+esc(pt(a.level)||'-')+' · Cantrill anak: '+txt(a.cA)+' · Cantrill pengasuh: '+txt(a.cP)+' · Observasi terakhir: '+txt(a.tglObs)+'</div>'
   +(a.kritis?'<div class="sub" style="color:var(--warn);font-weight:700;margin-top:4px">Alasan kritis: '+esc(a.alasan)+'</div>':'')
   +'</div><button class="btn" id="dl1">Unduh PDF anak ini</button></div>'
   +'<p class="note2">Rencana di bawah adalah saran awal dari data Data Awal dan Observasi. CBR Worker yang menentukan rencana akhir, serta mengisi frekuensi dan tenggat.</p></div>';
  if(!a.temuan.length) h+='<div class="state">Tidak ada temuan untuk anak ini.</div>';
  JENIS.forEach(j=>{
    const T=a.temuan.filter(t=>t.Jenis_RTL===j);
    if(!T.length) return;
    h+='<div class="card jenis"><h3>'+esc(j)+' <span class="badge">'+T.length+'</span></h3><div class="sub" style="margin-bottom:6px">'+esc(JENIS_INFO[j]||'')+'</div>'
     +'<div class="scroll"><table class="rt"><tr><th>Temuan</th><th>Tingkat</th><th>Tindak lanjut</th><th>Ukuran capaian</th><th>Frekuensi</th><th>Tenggat</th></tr>';
    T.forEach(t=>{
      h+='<tr><td class="n">'+esc(t.Temuan)+(t.Status_Penilaian==='sementara'?' <span class="badge warn">sementara, perlu dikonfirmasi</span>':'')+'<div class="sub">'+esc(t.Sumber)+' · '+esc(t.Rujukan)+(t.Tanggal_Data?' · '+esc(t.Tanggal_Data):'')+'</div></td>'
       +'<td>'+tktBadge(t.Tingkat)+'</td><td class="n">'+esc(t.Tindak_Lanjut)+'</td>'
       +'<td class="n"><b>'+esc(t.Indikator)+'</b><div class="sub">Target: '+esc(t.Target)+'</div></td>'
       +'<td><span class="blank"></span></td><td><span class="blank"></span></td></tr>';
    });
    h+='</table></div></div>';
  });
  if(a.pihak.length){
    h+='<div class="card jenis"><h3>Pihak yang disarankan dilibatkan</h3><div class="sub" style="margin-bottom:6px">Berdasarkan jenis temuan. CBR memilih pihak yang benar-benar dilibatkan di lapangan.</div>'
     +'<div class="scroll"><table class="rt"><tr><th>Kelas pihak</th><th>Anggota</th><th>Temuan terkait</th></tr>';
    a.pihak.forEach(p=>{
      h+='<tr><td class="w"><b>'+esc(p.Kelas_Pihak)+'</b><div class="sub">'+esc(p.Jml_Temuan)+' temuan · '+esc(p.Jenis_Temuan)+'</div></td>'
       +'<td class="n">'+String(p.Anggota||'').split(/\s+/).filter(Boolean).map(x=>'<span class="badge">'+esc(pt(x))+'</span>').join(' ')+'</td>'
       +'<td class="n">'+esc(p.Temuan_Terkait)+'</td></tr>';
    });
    h+='</table></div></div>';
  }
  h+='<div class="sub">Setelah rencana ditetapkan, lanjutkan ke <a href="worker-per.html" style="color:var(--accent)">Perencanaan IRP</a>.</div>';
  return h;
}
function bind2(){
  const b=$('#back'); if(b) b.addEventListener('click',()=>{S.tab=1;render();});
  const d=$('#dl1'); if(d) d.addEventListener('click',()=>pdfAnak(S.anak[S.sel]));
}

/* ---------- TAB 3 ---------- */
function tab3(){
  const f=S.sf;
  const L=S.anak.filter(a=>(!f.scn||a.scn===f.scn)&&(!f.cbr||a.cbr===f.cbr));
  const sum = k => L.reduce((n,a)=>n+a[k],0);
  let h='<div class="row"><select id="ss">'+opts(uniq(S.anak.map(a=>a.scn)),f.scn,'Semua SCN')+'</select><select id="sc">'+opts(uniq(S.anak.map(a=>a.cbr)),f.cbr,'Semua CBR Worker')+'</select></div>'
   +'<div class="kpis"><div class="card kpi"><b>'+L.length+'</b><span>anak dianalisis</span></div>'
   +'<div class="card kpi"><b>'+L.filter(a=>a.kritis).length+'</b><span>anak kritis</span></div>'
   +'<div class="card kpi"><b>'+sum('n')+'</b><span>total temuan</span></div>'
   +'<div class="card kpi"><b>'+sum('nP')+'</b><span>temuan prioritas</span></div></div>';
  if(!L.length) return h+'<div class="state">Tidak ada data.</div>';
  const bar = (lbl,n,mx)=>'<div class="bar"><span>'+esc(lbl)+'</span><span><i style="width:'+(mx?n/mx*100:0)+'%"></i></span><span>'+n+'</span></div>';
  const jn = [['Dukungan/Layanan',sum('nL')],['Turun Tangga',sum('nT')],['ICF',sum('nI')]];
  const jmx = Math.max.apply(null, jn.map(x=>x[1]).concat([1]));
  const kp={}; L.forEach(a=>a.pihak.forEach(p=>{ kp[p.Kelas_Pihak]=(kp[p.Kelas_Pihak]||0)+1; }));
  const kents = Object.keys(kp).map(k=>[k,kp[k]]).sort((x,y)=>y[1]-x[1]);
  const kmx = kents.length?kents[0][1]:1;
  const tk={}; L.forEach(a=>a.temuan.forEach(t=>{ tk[t.Tingkat]=(tk[t.Tingkat]||0)+1; }));
  h+='<div class="cols"><div class="card"><h3>Temuan per jenis</h3>'+jn.map(x=>bar(x[0],x[1],jmx)).join('')+'</div>'
   +'<div class="card"><h3>Temuan per tingkat</h3>'+['Prioritas','Masalah','Perlu dibaca'].map(k=>bar(k,tk[k]||0,Math.max.apply(null,Object.keys(tk).map(x=>tk[x]).concat([1])))).join('')+'</div>'
   +'<div class="card"><h3>Anak per kelas pihak yang disarankan</h3>'+kents.map(x=>bar(x[0],x[1],kmx)).join('')+'</div>'
   +'<div class="card"><h3>Anak kritis</h3>'+(L.filter(a=>a.kritis).map(a=>'<div style="padding:4px 0"><b>'+esc(nm(a))+'</b><div class="sub">'+esc(a.alasan)+'</div></div>').join('')||'<div class="sub">Tidak ada.</div>')+'</div></div>';
  return h;
}
function bind3(){
  const a=$('#ss'); if(a) a.addEventListener('change',()=>{S.sf.scn=a.value;render();});
  const b=$('#sc'); if(b) b.addEventListener('change',()=>{S.sf.cbr=b.value;render();});
}

/* ---------- PDF ---------- */
/* Font bawaan jsPDF hanya Latin-1: ganti karakter di luar itu agar tidak rusak. */
function L1(v){
  return String(v==null?'':v).replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/[–—]/g,'-')
    .replace(/≤/g,'<=').replace(/≥/g,'>=').replace(/→/g,'->').replace(/[^\x09\x0A\x20-\x7E\xA0-\xFF]/g,'?');
}
function pdfReady(){
  if(!(window.jspdf&&window.jspdf.jsPDF)){ alert('Pustaka PDF belum termuat. Periksa koneksi internet lalu muat ulang halaman.'); return null; }
  const doc = new window.jspdf.jsPDF({orientation:'landscape',unit:'mm',format:'a4'});
  if(typeof doc.autoTable!=='function'){ alert('Pustaka tabel PDF belum termuat. Muat ulang halaman.'); return null; }
  return doc;
}
function tglCetak(){ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
function pdfFooter(doc){
  const n=doc.internal.getNumberOfPages(), W=doc.internal.pageSize.getWidth(), H=doc.internal.pageSize.getHeight();
  for(let i=1;i<=n;i++){ doc.setPage(i); doc.setFontSize(8); doc.setTextColor(120);
    doc.text(L1('Program BEN - Yayasan Ayo Indonesia / NLR Indonesia. Saran awal otomatis dari Data Awal dan Observasi; rencana akhir ditetapkan CBR Worker.'),14,H-8);
    doc.text('Halaman '+i+' dari '+n,W-14,H-8,{align:'right'}); }
}
const HEAD_STYLE = {fillColor:[15,110,110],textColor:255,fontSize:9};
const BODY_STYLE = {fontSize:8.5,cellPadding:2,valign:'top',overflow:'linebreak'};

function pdfAnak(a){
  const doc=pdfReady(); if(!doc) return;
  doc.setFontSize(15); doc.setTextColor(20); doc.text(L1('Laporan Permasalahan Anak dan Rencana Tindak Lanjut'),14,16);
  doc.setFontSize(10); doc.setTextColor(60);
  doc.text(L1(nm(a)+'  |  '+a.kode+'  |  '+(a.scn||'-')+'  |  CBR: '+(pt(a.cbr)||'-')),14,23);
  doc.text(L1('Level dukungan: '+(pt(a.level)||'-')+'  |  Cantrill anak: '+(a.cA===''||a.cA==null?'-':a.cA)+'  |  Cantrill pengasuh: '+(a.cP===''||a.cP==null?'-':a.cP)+'  |  Observasi terakhir: '+(a.tglObs||'-')),14,29);
  doc.text(L1('Total temuan: '+a.n+' (prioritas: '+a.nP+')  |  Dicetak: '+tglCetak()),14,35);
  let y=39;
  if(a.kritis){ doc.setTextColor(180,35,24); doc.setFontSize(10); doc.text(L1('KRITIS: '+a.alasan),14,y+3); y+=8; }
  doc.setTextColor(20);
  JENIS.forEach(j=>{
    const T=a.temuan.filter(t=>t.Jenis_RTL===j); if(!T.length) return;
    doc.setFontSize(11); doc.text(L1(j+' ('+T.length+')'),14,y+4);
    doc.autoTable({startY:y+6,margin:{left:14,right:14,bottom:14},head:[['Temuan','Tingkat','Tindak lanjut','Ukuran capaian','Frekuensi','Tenggat']],
      body:T.map(t=>[L1(t.Temuan+(t.Status_Penilaian==='sementara'?' (sementara, perlu dikonfirmasi)':'')),L1(t.Tingkat),L1(t.Tindak_Lanjut),L1(t.Indikator+'. Target: '+t.Target),'','']),
      headStyles:HEAD_STYLE,styles:BODY_STYLE,
      columnStyles:{0:{cellWidth:70},1:{cellWidth:20},2:{cellWidth:65},3:{cellWidth:55},4:{cellWidth:22},5:{cellWidth:22}}});
    y=doc.lastAutoTable.finalY+7;
  });
  if(a.pihak.length){
    doc.setFontSize(11); if(y>175){doc.addPage();y=14;} doc.text(L1('Pihak yang disarankan dilibatkan'),14,y+4);
    doc.autoTable({startY:y+6,margin:{left:14,right:14,bottom:14},head:[['Kelas pihak','Anggota','Temuan terkait']],
      body:a.pihak.map(p=>[L1(p.Kelas_Pihak+' ('+p.Jml_Temuan+' temuan)'),L1(String(p.Anggota||'').split(/\s+/).filter(Boolean).map(pt).join(', ')),L1(p.Temuan_Terkait)]),
      headStyles:HEAD_STYLE,styles:BODY_STYLE,columnStyles:{0:{cellWidth:60},1:{cellWidth:110},2:{cellWidth:66}}});
  }
  pdfFooter(doc);
  doc.save('RTL_'+(a.kode||'anak').replace(/[^A-Za-z0-9_-]/g,'')+'_'+tglCetak()+'.pdf');
}

function pdfRekap(L){
  if(!L.length) return;
  const doc=pdfReady(); if(!doc) return;
  const f=S.f;
  doc.setFontSize(15); doc.setTextColor(20); doc.text(L1('Rekap Permasalahan Anak dan Rencana Tindak Lanjut'),14,16);
  doc.setFontSize(10); doc.setTextColor(60);
  doc.text(L1('Cakupan: '+(f.scn||'Semua SCN')+'  |  '+(f.cbr?'CBR: '+pt(f.cbr):'Semua CBR Worker')+(f.kritis?'  |  Hanya anak kritis':'')+'  |  '+L.length+' anak  |  Dicetak: '+tglCetak()),14,23);
  doc.autoTable({startY:28,margin:{left:14,right:14,bottom:14},
    head:[['Anak','Kode','SCN','CBR Worker','Level dukungan','Kritis','Temuan','Prioritas','Layanan','Turun tangga','ICF']],
    body:L.map(a=>[L1(nm(a)),L1(a.kode),L1(a.scn),L1(pt(a.cbr)),L1(pt(a.level)),a.kritis?'Ya':'-',a.n,a.nP,a.nL,a.nT,a.nI]),
    headStyles:HEAD_STYLE,styles:BODY_STYLE,
    didParseCell:d=>{ if(d.section==='body'&&d.column.index===5&&d.cell.raw==='Ya'){ d.cell.styles.textColor=[180,35,24]; d.cell.styles.fontStyle='bold'; } }});
  const kr=L.filter(a=>a.kritis);
  if(kr.length){
    doc.setFontSize(11); doc.setTextColor(20); let y=doc.lastAutoTable.finalY+8; if(y>180){doc.addPage();y=14;}
    doc.text(L1('Anak kritis dan alasannya'),14,y);
    doc.autoTable({startY:y+3,margin:{left:14,right:14,bottom:14},head:[['Anak','Alasan kritis']],body:kr.map(a=>[L1(nm(a)),L1(a.alasan)]),headStyles:HEAD_STYLE,styles:BODY_STYLE,columnStyles:{0:{cellWidth:70}}});
  }
  /* Rincian temuan: Prioritas dan Masalah (narasi "Perlu dibaca" diringkas di PDF per anak) */
  doc.addPage();
  doc.setFontSize(12); doc.setTextColor(20); doc.text(L1('Rincian temuan dan tindak lanjut per anak'),14,16);
  const body=[];
  L.forEach(a=>a.temuan.forEach(t=>body.push([L1(nm(a)),L1(t.Jenis_RTL),L1(t.Tingkat),L1(t.Temuan),L1(t.Tindak_Lanjut),L1(t.Indikator+'. Target: '+t.Target),L1(t.Kelas_Pihak)])));
  doc.autoTable({startY:20,margin:{left:14,right:14,bottom:14},
    head:[['Anak','Jenis','Tingkat','Temuan','Tindak lanjut','Ukuran capaian','Pihak yang disarankan']],body:body,
    headStyles:HEAD_STYLE,styles:Object.assign({},BODY_STYLE,{fontSize:7.5}),
    columnStyles:{0:{cellWidth:28},1:{cellWidth:20},2:{cellWidth:16},3:{cellWidth:55},4:{cellWidth:52},5:{cellWidth:42},6:{cellWidth:50}}});
  pdfFooter(doc);
  doc.save('RTL_Rekap_'+(f.scn||'SemuaSCN').replace(/[^A-Za-z0-9_-]/g,'')+'_'+tglCetak()+'.pdf');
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
