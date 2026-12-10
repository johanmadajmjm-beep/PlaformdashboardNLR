const RK_SHEETS = ['P_DA_Registrasi','P_OBS_Kunjungan','P_PER_Tujuan','P_BH_Progress','P_EM_Capaian','P_EA_Capaian','P_PPDP_Profil','P_SEL_Sesi','P_MYP_Profil','P_SR_Kasus'];
const FORMS = [
  {k:'Data Awal',s:'P_DA_Registrasi',g:'BEN'}, {k:'Observasi',s:'P_OBS_Kunjungan',g:'BEN'}, {k:'Perencanaan',s:'P_PER_Tujuan',g:'BEN'},
  {k:'Buku Harian',s:'P_BH_Progress',g:'BEN'}, {k:'Evaluasi Menengah',s:'P_EM_Capaian',g:'BEN'}, {k:'Evaluasi Akhir',s:'P_EA_Capaian',g:'BEN'},
  {k:'PPDP KUBIK',s:'P_PPDP_Profil',g:'KUBIK'}, {k:'SEL Check My Tree',s:'P_SEL_Sesi',g:'KUBIK'},
  {k:'Logbook MYP',s:'P_MYP_Profil',g:'MYP'}, {k:'Sistem Rujukan',s:'P_SR_Kasus',g:'Semua'}
];
const S = {d:null, tab:1, scn:'', q:'', s4:''};

const $ = s => document.querySelector(s);
const esc = v => String(v==null?'':v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const norm = s => String(s||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g,'');
const pt = v => { const t=String(v==null?'':v).replace(/__/g,' - ').replace(/_/g,' ').trim(); return t.charAt(0).toUpperCase()+t.slice(1); };
const uniq = a => [...new Set(a.filter(Boolean))].sort();
const rows = (R,k) => (R[k]&&R[k].ok)?(R[k].data||[]):[];

async function api(sheets){
  const u = API_URL+'?sheets='+encodeURIComponent(sheets.join(','))+(TOKEN?'&token='+encodeURIComponent(TOKEN):'');
  const r = await fetch(u);
  const j = await r.json();
  if(!j.ok) throw new Error(j.error||'Gagal memuat data');
  return j.results||{};
}

/* Satu anak dihitung satu kali per form (berdasarkan Kode_Anak). SCN diambil dari form itu sendiri;
   form tanpa kolom SCN (PPDP, SEL) memakai SCN anak yang sama di Sistem Rujukan. */
function build(R){
  const srScn = {};
  rows(R,'P_SR_Kasus').forEach(r=>{ if(r.Kode_Anak && r.SCN) srScn[r.Kode_Anak]=r.SCN; });
  const kids = {};
  const forms = FORMS.map(f=>{
    const set = new Set();
    rows(R,f.s).forEach(r=>{
      const kode = r.Kode_Anak; if(!kode) return;
      set.add(kode);
      const k = kids[kode] || (kids[kode]={kode:kode, scn:'', cbr:'', cbrKey:'', g:new Set()});
      if(!k.scn && r.SCN) k.scn = r.SCN;
      if(!k.cbr && r.CBR_Worker){ k.cbr = r.CBR_Worker; k.cbrKey = norm(r.CBR_Worker); }
      k.g.add(f.g);
    });
    return {k:f.k, g:f.g, set:set};
  });
  Object.keys(kids).forEach(c=>{ if(!kids[c].scn) kids[c].scn = srScn[c] || ''; });
  return {forms:forms, kids:kids};
}

async function load(){
  if(!API_URL || API_URL.startsWith('PASTE')){ $('#main').innerHTML='<div class="state err">API_URL belum diisi (js/worker-data-awal-config.js).</div>'; $('#sync').textContent='Belum terhubung'; return; }
  try{
    const RR = await api(RK_SHEETS.concat(['P_DA_Profil']));
    S.d = build(RR); S.d.list = buildList(RR, S.d.kids);
    $('#sync').textContent = Object.keys(S.d.kids).length+' anak tercatat di semua form';
    render();
  }catch(e){ $('#main').innerHTML='<div class="state err">'+esc(e.message)+'</div>'; $('#sync').textContent='Gagal'; }
}

const bar=(lbl,n,tot,extra)=>'<div class="bar"><span>'+esc(lbl)+(extra||'')+'</span><span><i style="width:'+(tot?Math.min(100,n/tot*100):0)+'%"></i></span><span>'+n+'</span></div>';
const kpi=(n,l)=>'<div class="card kpi"><b>'+n+'</b><span>'+esc(l)+'</span></div>';

function inScn(kode){ return !S.scn || S.d.kids[kode].scn===S.scn; }
function allScn(){ return uniq(Object.keys(S.d.kids).map(c=>S.d.kids[c].scn)); }

/* Daftar anak: satu baris per Kode_Anak. Data diambil dari form pertama yang punya isinya,
   urutan: Profil Data Awal, Logbook MYP, SEL, PPDP. Anak yang hanya ada di Sistem Rujukan: kolom lain kosong. */
function buildList(R, kids){
  const src = [['P_DA_Profil','Nama_Anak','Jenis_Kelamin','Usia','Ragam_Disabilitas'],['P_MYP_Profil','Nama_Anak','Jenis_Kelamin','Usia','Tipe_Disabilitas'],['P_SEL_Sesi','Nama_Anak','Jenis_Kelamin','Usia','Jenis_Disabilitas'],['P_PPDP_Profil','Nama_Anak','Jenis_Kelamin','','']];
  const m = {};
  src.forEach(s=>rows(R,s[0]).forEach(r=>{
    const c = r.Kode_Anak; if(!c) return;
    const o = m[c] || (m[c]={nama:'',jk:'',umur:'',ragam:''});
    if(!o.nama && r[s[1]]) o.nama = r[s[1]];
    if(!o.jk && r[s[2]]) o.jk = r[s[2]];
    if(o.umur==='' && s[3] && r[s[3]]!=='' && r[s[3]]!=null) o.umur = r[s[3]];
    if(!o.ragam && s[4] && r[s[4]]) o.ragam = r[s[4]];
  }));
  return Object.keys(kids).map(c=>{
    const k = kids[c], o = m[c] || {nama:'',jk:'',umur:'',ragam:''};
    const jk = o.jk==='laki_laki' ? 'Laki-laki' : (o.jk==='perempuan' ? 'Perempuan' : pt(o.jk));
    return {kode:c, nama:o.nama, jk:jk, umur:o.umur, ragam:pt(o.ragam), prog:[...k.g].filter(g=>g!=='Semua').sort().join(', '), scn:k.scn, cbr:pt(k.cbr)};
  }).sort((a,b)=>(a.scn||'~').localeCompare(b.scn||'~')||a.nama.localeCompare(b.nama));
}

/* Tab 1: jumlah anak yang sudah mengisi tiap form */
function tab1(){
  const kids = Object.keys(S.d.kids).filter(inScn);
  const grpTot = g => kids.filter(c=>S.d.kids[c].g.has(g)).length;
  let h = '<div class="row"><select id="fs"><option value="">Semua SCN</option>'+allScn().map(s=>'<option value="'+esc(s)+'"'+(s===S.scn?' selected':'')+'>'+esc(s)+'</option>').join('')+'</select></div>'
    +'<div class="kpis">'+kpi(kids.length,'anak tercatat')+kpi(grpTot('BEN'),'anak BEN')+kpi(grpTot('KUBIK'),'anak KUBIK')+kpi(grpTot('MYP'),'anak MYP')+'</div>';
  if(!kids.length) return h+'<div class="state">Tidak ada data.</div>';
  const mx = Math.max.apply(null, S.d.forms.map(f=>[...f.set].filter(inScn).length).concat([1]));
  const card = (title,list) => { const ns=list.map(f=>[...f.set].filter(inScn).length);
    return '<div class="card" style="margin-bottom:12px"><h3>'+title+'</h3>'+list.map((f,i)=>bar(f.k,ns[i],mx)).join('')+'</div>'; };
  h += card('Program BEN',S.d.forms.filter(f=>f.g==='BEN'));
  h += card('Program KUBIK',S.d.forms.filter(f=>f.g==='KUBIK'));
  h += card('Program MYP',S.d.forms.filter(f=>f.g==='MYP'));
  h += card('Untuk semua program',S.d.forms.filter(f=>f.g==='Semua'));
  return h;
}
function bind1(){ const e=$('#fs'); if(e) e.addEventListener('change',()=>{S.scn=e.value;render();}); }

/* Tab 2: per SCN, jumlah anak per form */
function tab2(){
  const scns = allScn(), kids = S.d.kids;
  const cell = (scn,f) => [...f.set].filter(c=>kids[c].scn===scn).length;
  const total = scn => Object.keys(kids).filter(c=>kids[c].scn===scn).length;
  let h = '<div class="sub" style="margin-bottom:8px">Jumlah anak yang sudah mengisi, per SCN dan per form.</div><div class="card"><div class="scroll"><table><thead><tr><th>SCN</th><th>Anak</th><th>Form terisi</th>'
    +S.d.forms.map(f=>'<th title="'+esc(f.g)+'">'+esc(f.k)+'</th>').join('')+'</tr></thead><tbody>';
  scns.forEach(s=>{
    const c = S.d.forms.map(f=>cell(s,f));
    h += '<tr><td><b>'+esc(s)+'</b></td><td>'+total(s)+'</td><td>'+c.filter(n=>n>0).length+' dari '+c.length+'</td>'+c.map(n=>'<td'+(n?'':' style="opacity:.4"')+'>'+n+'</td>').join('')+'</tr>';
  });
  const tt = S.d.forms.map(f=>f.set.size);
  h += '<tr><td><b>Total</b></td><td><b>'+Object.keys(kids).length+'</b></td><td></td>'+tt.map(n=>'<td><b>'+n+'</b></td>').join('')+'</tr></tbody></table></div></div>';
  const noScn = Object.keys(kids).filter(c=>!kids[c].scn).length;
  if(noScn) h += '<div class="sub" style="margin-top:8px">'+noScn+' anak belum diketahui SCN-nya, jadi tidak masuk tabel per SCN.</div>';
  return h;
}

/* Tab 3: jumlah CBR Worker per SCN */
function tab3(){
  const kids = S.d.kids, by = {};
  Object.keys(kids).forEach(c=>{
    const k = kids[c]; if(!k.scn || !k.cbrKey) return;
    const s = by[k.scn] || (by[k.scn]={});
    const w = s[k.cbrKey] || (s[k.cbrKey]={nama:k.cbr, n:0, g:new Set()});
    w.n++; k.g.forEach(g=>w.g.add(g));
  });
  const scns = Object.keys(by).sort();
  const totalCbr = scns.reduce((a,s)=>a+Object.keys(by[s]).length,0);
  let h = '<div class="kpis">'+kpi(totalCbr,'CBR Worker')+kpi(scns.length,'SCN')+'</div>'
    +'<div class="sub" style="margin-bottom:8px">CBR Worker dihitung dari yang tercatat pada form yang sudah diisi.</div>'
    +'<div class="card" style="margin-bottom:12px"><h3>Jumlah CBR Worker per SCN</h3>'+scns.map(s=>bar(s,Object.keys(by[s]).length,Math.max.apply(null,scns.map(x=>Object.keys(by[x]).length)))).join('')+'</div>';
  scns.forEach(s=>{
    const ws = Object.keys(by[s]).map(k=>by[s][k]).sort((a,b)=>b.n-a.n || pt(a.nama).localeCompare(pt(b.nama)));
    h += '<div class="card" style="margin-bottom:12px"><h3>'+esc(s)+' · '+ws.length+' CBR Worker</h3><div class="scroll"><table><thead><tr><th>CBR Worker</th><th>Jumlah anak</th><th>Program</th></tr></thead><tbody>'
      +ws.map(w=>'<tr><td>'+esc(pt(w.nama))+'</td><td>'+w.n+'</td><td>'+[...w.g].filter(g=>g!=='Semua').sort().join(', ')+'</td></tr>').join('')+'</tbody></table></div></div>';
  });
  return h;
}

/* Tab 4: daftar anak */
function listRows(){
  const q = norm(S.q);
  return S.d.list.filter(a=>(!S.s4||a.scn===S.s4)&&(!q||norm(a.nama+a.kode+a.cbr).indexOf(q)>=0));
}
function listTable(){
  const L = listRows();
  return '<div class="sub" style="margin-bottom:8px">'+L.length+' anak</div><div class="card"><div class="scroll"><table><thead><tr><th>Nama Anak</th><th>JK</th><th>Umur</th><th>Ragam Disabilitas</th><th>Program</th><th>SCN</th><th>Nama CBR</th></tr></thead><tbody>'
    + (L.length ? L.map(a=>'<tr><td>'+esc(a.nama||'-')+'<div class="meta">'+esc(a.kode)+'</div></td><td>'+esc(a.jk||'-')+'</td><td>'+(a.umur===''?'-':esc(a.umur)+' th')+'</td><td>'+esc(a.ragam||'-')+'</td><td>'+esc(a.prog||'-')+'</td><td>'+esc(a.scn||'-')+'</td><td>'+esc(a.cbr||'-')+'</td></tr>').join('') : '<tr><td colspan="7">Tidak ada data.</td></tr>')
    + '</tbody></table></div></div>'
    + '<div class="sub" style="margin-top:8px">Tanda - berarti belum ada datanya di form yang sudah diisi. Umur dan ragam disabilitas diambil dari Profil Data Awal, lalu Logbook MYP, lalu SEL. Anak yang baru mengisi PPDP KUBIK belum punya umur, ragam disabilitas, dan SCN di form itu.</div>';
}
/* Unduh Excel: baris yang sedang tampil (ikut filter SCN dan pencarian), kolom sama dengan tabel. Pustaka SheetJS dimuat saat tombol ditekan. */
const XL_HEAD = ['Nama Anak','ID Anak','JK','Umur','Ragam Disabilitas','Program','SCN','Nama CBR'];
function listAoa(L){
  return [XL_HEAD].concat(L.map(a=>[a.nama||'-', a.kode, a.jk||'-', a.umur===''?'-':a.umur, a.ragam||'-', a.prog||'-', a.scn||'-', a.cbr||'-']));
}
function listWb(L){
  const ws = XLSX.utils.aoa_to_sheet(listAoa(L));
  ws['!cols'] = [{wch:28},{wch:14},{wch:11},{wch:7},{wch:30},{wch:14},{wch:14},{wch:24}];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'List Anak');
  return wb;
}
function dlList(){
  const msg = $('#lm'), L = listRows();
  const go = () => { try{ XLSX.writeFile(listWb(L), 'List_Anak_'+new Date().toISOString().slice(0,10)+'.xlsx'); if(msg) msg.textContent = L.length+' anak diunduh.'; }catch(e){ if(msg) msg.textContent = 'Gagal membuat file: '+e.message; } };
  if(window.XLSX) return go();
  if(msg) msg.textContent = 'Menyiapkan file...';
  const s = document.createElement('script');
  s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
  s.onload = go;
  s.onerror = () => { if(msg) msg.textContent = 'Gagal memuat pustaka Excel. Cek koneksi internet lalu coba lagi.'; };
  document.head.appendChild(s);
}

function tab4(){
  return '<div class="row"><input id="lq" type="search" placeholder="Cari nama, kode, atau CBR" value="'+esc(S.q)+'"><select id="ls"><option value="">Semua SCN</option>'+allScn().map(s=>'<option value="'+esc(s)+'"'+(S.s4===s?' selected':'')+'>'+esc(s)+'</option>').join('')+'</select><button id="lx" class="tab" type="button">Unduh Excel</button><span class="meta" id="lm"></span></div><div id="lt">'+listTable()+'</div>';
}
function bind4(){
  const q=$('#lq'), s=$('#ls'), x=$('#lx');
  if(x) x.addEventListener('click',dlList);
  if(q) q.addEventListener('input',()=>{S.q=q.value;$('#lt').innerHTML=listTable();});
  if(s) s.addEventListener('change',()=>{S.s4=s.value;$('#lt').innerHTML=listTable();});
}

function render(){
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',+t.dataset.t===S.tab));
  const m=$('#main');
  if(!S.d) return;
  if(S.tab===1){m.innerHTML=tab1();bind1();}
  else if(S.tab===2){m.innerHTML=tab2();}
  else if(S.tab===3){m.innerHTML=tab3();}
  else{m.innerHTML=tab4();bind4();}
}
document.querySelectorAll('.tab').forEach(t=>t.addEventListener('click',()=>{S.tab=+t.dataset.t;render();}));
if(typeof module==='undefined') load();
