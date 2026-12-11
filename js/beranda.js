const BR_FORMS = [['P_DA_Registrasi','BEN'],['P_OBS_Kunjungan','BEN'],['P_PER_Tujuan','BEN'],['P_BH_Progress','BEN'],['P_EM_Capaian','BEN'],['P_EA_Capaian','BEN'],['P_PPDP_Profil','KUBIK'],['P_SEL_Sesi','KUBIK'],['P_MYP_Profil','MYP'],['P_SR_Kasus','Semua']];
const BR_PROFIL = [['P_DA_Profil','Jenis_Kelamin','Usia','Ragam_Disabilitas','Status_Anak'],['P_MYP_Profil','Jenis_Kelamin','Usia','Tipe_Disabilitas',''],['P_SEL_Sesi','Jenis_Kelamin','Usia','Jenis_Disabilitas','Status_Anak'],['P_PPDP_Profil','Jenis_Kelamin','','','']];
const BR_SHEETS = BR_FORMS.map(f=>f[0]).concat(['P_DA_Profil','P_MYP_Profil','P_SEL_Sesi','P_DA_Disabilitas','P_DA_Layanan','LogbookMYP']);

const $ = s => document.querySelector(s);
const esc = v => String(v==null?'':v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const norm = s => String(s||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g,'');
const pt = v => { const t=String(v==null?'':v).replace(/__/g,' - ').replace(/_/g,' ').trim(); return t.charAt(0).toUpperCase()+t.slice(1); };
const uniq = a => [...new Set(a.filter(Boolean))].sort();
const has = v => v!=null && String(v).trim()!=='';
const rows = (R,k) => (R[k]&&R[k].ok)?(R[k].data||[]):[];

async function api(sheets){
  const u = API_URL+'?sheets='+encodeURIComponent(sheets.join(','))+(TOKEN?'&token='+encodeURIComponent(TOKEN):'');
  const r = await fetch(u);
  const j = await r.json();
  if(!j.ok) throw new Error(j.error||'Gagal memuat data');
  return j.results||{};
}

/* Satu anak dihitung satu kali (Kode_Anak). Program dan SCN mengikuti halaman Rekap Pengisian. */
function build(R){
  const sr = {};
  rows(R,'P_SR_Kasus').forEach(r=>{ if(r.Kode_Anak && r.SCN) sr[r.Kode_Anak]=r.SCN; });
  const kids = {};
  BR_FORMS.forEach(f=>rows(R,f[0]).forEach(r=>{
    const c = r.Kode_Anak; if(!c) return;
    const k = kids[c] || (kids[c]={scn:'',cbr:'',g:new Set(),jk:'',umur:'',ragam:'',baru:''});
    if(!k.scn && r.SCN) k.scn = r.SCN;
    if(!k.cbr && r.CBR_Worker) k.cbr = r.CBR_Worker;
    if(f[1]!=='Semua') k.g.add(f[1]);
  }));
  Object.keys(kids).forEach(c=>{ if(!kids[c].scn) kids[c].scn = sr[c] || ''; });
  BR_PROFIL.forEach(s=>rows(R,s[0]).forEach(r=>{
    const k = kids[r.Kode_Anak]; if(!k) return;
    if(!k.jk && r[s[1]]) k.jk = r[s[1]];
    if(k.umur==='' && s[2] && has(r[s[2]])) k.umur = r[s[2]];
    if(!k.ragam && s[3] && r[s[3]]) k.ragam = r[s[3]];
    if(!k.baru && s[4] && r[s[4]]) k.baru = r[s[4]];
  }));
  return kids;
}
function ragamOf(v){
  const s = String(v||'').toLowerCase();
  if(!s) return 'Belum diketahui';
  if(s.indexOf('ganda')>=0) return 'Ganda';
  if(s.indexOf('penglihatan')>=0) return 'Sensorik penglihatan';
  if(s.indexOf('pendengar')>=0) return 'Sensorik pendengaran dan bicara';
  if(s.indexOf('intelek')>=0) return 'Intelektual';
  if(s.indexOf('fisik')>=0 || s.indexOf('kusta')>=0) return 'Fisik / kusta';
  return pt(v);
}
function umurOf(u){
  if(!has(u) || isNaN(parseFloat(u))) return 'Belum diketahui';
  const n = parseFloat(u);
  return n<=5 ? '0 - 5 tahun' : (n<=12 ? '6 - 12 tahun' : (n<=17 ? '13 - 17 tahun' : '18 tahun ke atas'));
}
function dist(list, fn){ const o = {}; list.forEach(x=>{ const k = fn(x); o[k]=(o[k]||0)+1; }); return o; }
function bars(o, order){
  const keys = Object.keys(o);
  const tot = keys.reduce((s,k)=>s+o[k],0);
  if(!tot) return '<div class="sub">Belum ada data.</div>';
  keys.sort((a,b)=>{
    const ua = a==='Belum diketahui', ub = b==='Belum diketahui';
    if(ua!==ub) return ua?1:-1;
    if(order) return order.indexOf(a)-order.indexOf(b);
    return o[b]-o[a] || a.localeCompare(b);
  });
  return keys.map(k=>'<div class="bar"><span>'+esc(k)+' <span class="sub">('+Math.round(o[k]/tot*100)+'%)</span></span><span><i style="width:'+(o[k]/tot*100)+'%"></i></span><span>'+o[k]+'</span></div>').join('');
}
const kpi = (n,l) => '<div class="card kpi"><b>'+n+'</b><span>'+esc(l)+'</span></div>';

function render(R){
  const kids = build(R), ks = Object.keys(kids).map(c=>kids[c]);
  const scns = uniq(ks.map(k=>k.scn));
  const cbrSet = {};
  ks.forEach(k=>{ if(k.scn && k.cbr) cbrSet[k.scn+'|'+norm(k.cbr)] = k.scn; });
  const nCbr = Object.keys(cbrSet).length;
  const prog = g => ks.filter(k=>k.g.has(g)).length;
  const dis = rows(R,'P_DA_Disabilitas');
  const disKode = {}; dis.forEach(r=>{ if(r.Kode_Anak) disKode[r.Kode_Anak]=r; });
  const dl = Object.keys(disKode).map(c=>disKode[c]);

  let h = '<div class="kpis">'+kpi(scns.length,'SCN')+kpi(nCbr,'CBR Worker')+kpi(ks.length,'anak dampingan')+kpi(prog('BEN'),'anak program BEN')+kpi(prog('KUBIK'),'anak program KUBIK')+kpi(prog('MYP'),'anak program MYP')+'</div>';
  h += '<div class="sub" style="margin:4px 0 12px">Anak dihitung satu kali per kode anak. Satu anak bisa ikut lebih dari satu program, jadi jumlah per program bisa lebih besar daripada total anak. CBR Worker dihitung dari yang tercatat di form yang sudah diisi.</div>';

  h += '<div class="cols">'
    +'<div class="card"><h3>Jenis kelamin</h3>'+bars(dist(ks,k=>k.jk==='laki_laki'?'Laki-laki':(k.jk==='perempuan'?'Perempuan':'Belum diketahui')))+'</div>'
    +'<div class="card"><h3>Ragam disabilitas</h3>'+bars(dist(ks,k=>ragamOf(k.ragam)))+'</div>'
    +'</div>';

  h += '<div class="cols" style="margin-top:12px">'
    +'<div class="card"><h3>Kelompok umur</h3>'+bars(dist(ks,k=>umurOf(k.umur)),['0 - 5 tahun','6 - 12 tahun','13 - 17 tahun','18 tahun ke atas','Belum diketahui'])+'</div>'
    +'<div class="card"><h3>Anak baru dan anak lama</h3>'+bars(dist(ks,k=>k.baru==='baru'?'Anak baru':(k.baru==='lama'?'Anak lama':'Belum diketahui')))
    +'<div class="sub" style="margin-top:6px">Dari status anak di Data Awal dan SEL Check My Tree.</div></div>'
    +'</div>';

  h += '<div class="cols" style="margin-top:12px">'
    +'<div class="card"><h3>Level disabilitas</h3>'+bars(dist(dl,r=>has(r.Level_Disabilitas)?pt(r.Level_Disabilitas):'Belum diketahui'))
    +'<div class="sub" style="margin-top:6px">Dari Data Awal, '+dl.length+' anak.</div></div>'
    +'<div class="card"><h3>Epilepsi</h3>'+bars(dist(dl,r=>String(r.Epilepsi||'').toLowerCase()==='ya'?'Ya':(String(r.Epilepsi||'').toLowerCase()==='tidak'?'Tidak':'Belum diketahui')))
    +'<div class="sub" style="margin-top:6px">Dari Data Awal, '+dl.length+' anak.</div></div>'
    +'</div>';

  const lay = {}; rows(R,'P_DA_Layanan').forEach(r=>{ if(r.Kode_Anak) lay[r.Kode_Anak]=r; });
  const ll = Object.keys(lay).map(c=>lay[c]);
  const yt = v => { const x = String(v||'').toLowerCase(); return x==='ya' ? 'Ya' : (x==='tidak' ? 'Tidak' : 'Belum diketahui'); };
  const obat = ll.map(r=>yt(r.Pengobatan_1_Tahun)).concat(rows(R,'LogbookMYP').filter(r=>r.kode_anak).map(r=>yt(r.pengobatan)));
  const sr = {}; rows(R,'P_SR_Kasus').forEach(r=>{ if(r.Kode_Anak) (sr[r.Kode_Anak]=sr[r.Kode_Anak]||{})[r.Jenis_Layanan]=1; });
  const srK = Object.keys(sr);
  const TER = {terapi_wicara:'Terapi wicara', terapi_fisik:'Terapi fisik', rehabilitasi_medis:'Rehabilitasi medis'};
  const terO = {}; Object.keys(TER).forEach(k=>{ const n = srK.filter(c=>sr[c][k]).length; if(n) terO[TER[k]] = n; });
  const ayaS = ll.filter(r=>yt(r.Pengobatan_1_Tahun)==='Ya');
  h += '<div class="cols" style="margin-top:12px">'
    +'<div class="card"><h3>Pengobatan dalam 1 tahun terakhir</h3>'+bars(dist(obat,x=>x))
    +'<div class="sub" style="margin-top:6px">Dari Data Awal (BEN) dan Logbook MYP, '+obat.length+' anak.</div></div>'
    +'<div class="card"><h3>Jenis layanan pengobatan</h3>'+bars(dist(ayaS,r=>{ const v = String(r.Layanan_Pengobatan||'').toLowerCase(); return v==='medis' ? 'Medis' : (v.indexOf('altern')===0 ? 'Alternatif' : 'Belum diketahui'); }))
    +'<div class="sub" style="margin-top:6px">Anak BEN yang menjalani pengobatan, '+ayaS.length+' anak.</div></div>'
    +'</div>';
  h += '<div class="cols" style="margin-top:12px">'
    +'<div class="card"><h3>Pernah mendapat terapi</h3>'+bars(dist(ll,r=>yt(r.Pernah_Terapi)))
    +'<div class="sub" style="margin-top:6px">Dari Data Awal (BEN), '+ll.length+' anak. Kolom jenis terapi dan pelaku terapi di Data Awal belum terisi untuk satu anak pun.</div></div>'
    +'<div class="card"><h3>Layanan terapi lewat Sistem Rujukan</h3>'+bars(terO)
    +'<div class="sub" style="margin-top:6px">Dari '+srK.length+' anak di Sistem Rujukan.</div></div>'
    +'</div>';

  h += '<div class="card" style="margin-top:12px"><h3>Per SCN</h3><div class="scroll"><table><thead><tr><th>SCN</th><th>CBR Worker</th><th>Anak</th><th>BEN</th><th>KUBIK</th><th>MYP</th></tr></thead><tbody>'
    +scns.map(s=>{
      const x = ks.filter(k=>k.scn===s);
      const nc = Object.keys(cbrSet).filter(k=>cbrSet[k]===s).length;
      return '<tr><td>'+esc(s)+'</td><td>'+nc+'</td><td><b>'+x.length+'</b></td><td>'+x.filter(k=>k.g.has('BEN')).length+'</td><td>'+x.filter(k=>k.g.has('KUBIK')).length+'</td><td>'+x.filter(k=>k.g.has('MYP')).length+'</td></tr>';
    }).join('')
    +'<tr><td><b>Total</b></td><td><b>'+nCbr+'</b></td><td><b>'+ks.filter(k=>k.scn).length+'</b></td><td><b>'+ks.filter(k=>k.scn&&k.g.has('BEN')).length+'</b></td><td><b>'+ks.filter(k=>k.scn&&k.g.has('KUBIK')).length+'</b></td><td><b>'+ks.filter(k=>k.scn&&k.g.has('MYP')).length+'</b></td></tr>'
    +'</tbody></table></div></div>';
  const noScn = ks.filter(k=>!k.scn).length;
  if(noScn) h += '<div class="sub" style="margin-top:8px">'+noScn+' anak belum diketahui SCN-nya, jadi tidak masuk tabel per SCN.</div>';
  $('#sync').textContent = ks.length+' anak dampingan di '+scns.length+' SCN';
  $('#main').innerHTML = h;
}

async function load(){
  if(!API_URL || API_URL.startsWith('PASTE')){ $('#main').innerHTML='<div class="state err">API_URL belum diisi (js/worker-data-awal-config.js).</div>'; $('#sync').textContent='Belum terhubung'; return; }
  try{ render(await api(BR_SHEETS)); }
  catch(e){ $('#main').innerHTML='<div class="state err">'+esc(e.message)+'</div>'; $('#sync').textContent='Gagal'; }
}
load();
