const MEL_SHEETS = ['P_MEL_Kunjungan','P_DA_Registrasi','P_OBS_Kunjungan','P_BH_Aktivitas','P_MYP_Laporan','P_SEL_Sesi','P_PER_Tujuan','P_SR_Kasus','P_SR_Layanan','P_EM_Capaian','P_EA_Capaian'];
const S = {kj:[], R:{}, tab:1, f:{scn:'', bln:''}, fromPivot:false};

const $ = s => document.querySelector(s);
const esc = v => String(v==null?'':v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pt = v => { const t=String(v==null?'':v).replace(/__/g,' - ').replace(/_/g,' ').trim(); return t.charAt(0).toUpperCase()+t.slice(1); };
const uniq = a => [...new Set(a.filter(Boolean))].sort();
const has = v => v!=null && String(v).trim()!=='';
const BLN = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const blnLabel = b => { const p=String(b||'').split('-'); return p.length===2 ? (BLN[+p[1]-1]||p[1])+' '+p[0] : (b||'-'); };
function opts(arr,sel,all,fmt){ return (all?'<option value="">'+all+'</option>':'')+arr.map(v=>'<option value="'+esc(v)+'"'+(v===sel?' selected':'')+'>'+esc(fmt?fmt(v):pt(v))+'</option>').join(''); }

async function api(sheets){
  const u = API_URL+'?sheets='+encodeURIComponent(sheets.join(','))+(TOKEN?'&token='+encodeURIComponent(TOKEN):'');
  const r = await fetch(u);
  const j = await r.json();
  if(!j.ok) throw new Error(j.error||'Gagal memuat data');
  return j.results||{};
}
const rows = (R,k) => (R[k]&&R[k].ok)?(R[k].data||[]):[];

/* Tanggal harus berbentuk YYYY-MM-DD di awal teks */
function tgl10(v){
  const s = String(v==null?'':v).trim();
  if(s.length>=10 && s.charAt(4)==='-' && s.charAt(7)==='-') return s.substring(0,10);
  return '';
}

/* Satu baris = satu kunjungan CBR. Memakai P_MEL_Kunjungan kalau ada; kalau belum, dibangun dari pivot yang sudah ada. */
function buildKunjungan(R){
  const pv = rows(R,'P_MEL_Kunjungan');
  if(pv.length){
    S.fromPivot = true;
    return pv.map(r=>({tgl:tgl10(r.Tanggal), bln:String(r.Bulan||'').substring(0,7), scn:r.SCN||'', cbr:r.CBR_Worker||'', kode:r.Kode_Anak||'', src:r.Sumber||''})).filter(x=>x.tgl);
  }
  S.fromPivot = false;
  const src = [['P_DA_Registrasi','Waktu_Kunjungan','Pendataan Awal'],['P_OBS_Kunjungan','Tanggal_Kunjungan','Observasi'],['P_BH_Aktivitas','Tanggal','Buku Harian'],['P_MYP_Laporan','Tanggal_Laporan','Logbook MYP'],['P_SEL_Sesi','Tanggal_Pengukuran','SEL Check My Tree']];
  const scnBy = {};
  src.forEach(s=>rows(R,s[0]).forEach(r=>{ if(r.Kode_Anak && r.SCN) scnBy[r.Kode_Anak]=r.SCN; }));
  const out = [];
  src.forEach(s=>rows(R,s[0]).forEach(r=>{
    const t = tgl10(r[s[1]]); if(!t) return;
    out.push({tgl:t, bln:t.substring(0,7), scn:r.SCN||scnBy[r.Kode_Anak]||'', cbr:r.CBR_Worker||'', kode:r.Kode_Anak||'', src:s[2]});
  }));
  return out;
}

async function load(){
  if(!API_URL || API_URL.startsWith('PASTE')){ $('#main').innerHTML='<div class="state err">API_URL belum diisi (js/worker-data-awal-config.js).</div>'; $('#sync').textContent='Belum terhubung'; return; }
  try{
    S.R = await api(MEL_SHEETS);
    S.kj = buildKunjungan(S.R);
    const b = uniq(S.kj.map(x=>x.bln));
    S.f.bln = b.length ? b[b.length-1] : '';
    $('#sync').textContent = S.kj.length+' kunjungan tercatat';
    render();
  }catch(e){ $('#main').innerHTML='<div class="state err">'+esc(e.message)+'</div>'; $('#sync').textContent='Gagal'; }
}

const kpi = (n,l)=>'<div class="card kpi"><b>'+n+'</b><span>'+l+'</span></div>';
const bar = (lbl,n,tot)=>'<div class="bar"><span>'+esc(lbl)+'</span><span><i style="width:'+(tot?n/tot*100:0)+'%"></i></span><span>'+n+'</span></div>';
const uc = (L,k)=>uniq(L.map(x=>x[k])).length;
function byScn(L,scn){ return scn ? L.filter(x=>x.scn===scn) : L; }

function noteCard(){
  return '<div class="card" style="margin-bottom:12px"><h3>Cara menghitung</h3><div class="sub" style="line-height:1.5">'
   +'Satu entri Kobo yang punya tanggal kunjungan dihitung satu kunjungan CBR. Sumber tanggal: Pendataan Awal, Observasi, Buku Harian (satu entri per hari), Logbook MYP, SEL Check My Tree'
   +(S.fromPivot?', dan Perencanaan (tanggal form dibuka di lapangan).':'. Perencanaan belum dihitung sampai sheet P_MEL_Kunjungan tersedia.')
   +' Edukasi dan informasi kepada anak atau orang tua disampaikan lisan oleh CBR saat kunjungan dan tidak tercatat di Kobo, jadi dihitung dari kunjungan.</div></div>';
}

/* ---------- Tab 1: Monitoring ---------- */
function tab1(){
  const f=S.f, all=byScn(S.kj,f.scn), L=all.filter(x=>x.bln===f.bln);
  const cbrAll = uniq(all.map(x=>x.cbr)), cbrBln = uniq(L.map(x=>x.cbr));
  const belum = cbrAll.filter(c=>cbrBln.indexOf(c)<0);
  let h='<div class="row"><select id="fs">'+opts(uniq(S.kj.map(x=>x.scn)),f.scn,'Semua SCN')+'</select>'
   +'<select id="fb">'+opts(uniq(S.kj.map(x=>x.bln)).reverse(),f.bln,'',blnLabel)+'</select></div>'
   +'<div class="kpis">'+kpi(cbrBln.length,'CBR mengisi di '+blnLabel(f.bln))+kpi(cbrAll.length,'CBR pernah mengisi')+kpi(uc(L,'kode'),'anak dikunjungi')+kpi(L.length,'kunjungan')+kpi(belum.length,'CBR belum mengisi bulan ini')+'</div>';
  if(!all.length) return h+'<div class="state">Belum ada data kunjungan.</div>';
  const per={}; L.forEach(x=>{ const k=x.cbr||'(tanpa nama)'; (per[k]=per[k]||{n:0,kd:{},scn:x.scn,src:{}}); per[k].n++; per[k].kd[x.kode]=1; per[k].src[x.src]=(per[k].src[x.src]||0)+1; });
  h+='<div class="card" style="margin-bottom:12px"><h3>Per CBR Worker, '+esc(blnLabel(f.bln))+'</h3><div class="scroll"><table><thead><tr><th>CBR Worker</th><th>SCN</th><th>Kunjungan</th><th>Anak</th><th>Rincian form</th></tr></thead><tbody>'
   +Object.keys(per).sort((a,b)=>per[b].n-per[a].n).map(k=>'<tr><td>'+esc(pt(k))+'</td><td>'+esc(per[k].scn||'-')+'</td><td>'+per[k].n+'</td><td>'+Object.keys(per[k].kd).length+'</td><td>'+esc(Object.keys(per[k].src).map(s=>s+' '+per[k].src[s]).join(', '))+'</td></tr>').join('')
   +'</tbody></table></div></div>';
  if(belum.length) h+='<div class="card" style="margin-bottom:12px"><h3>CBR yang belum mengisi di '+esc(blnLabel(f.bln))+'</h3><div class="sub">'+belum.map(c=>esc(pt(c))).join(', ')+'</div></div>';
  const bl = uniq(all.map(x=>x.bln));
  h+='<div class="card" style="margin-bottom:12px"><h3>Per bulan</h3><div class="scroll"><table><thead><tr><th>Bulan</th><th>CBR mengisi</th><th>Anak dikunjungi</th><th>Kunjungan</th></tr></thead><tbody>'
   +bl.map(b=>{ const x=all.filter(y=>y.bln===b); return '<tr><td>'+esc(blnLabel(b))+'</td><td>'+uc(x,'cbr')+'</td><td>'+uc(x,'kode')+'</td><td>'+x.length+'</td></tr>'; }).join('')
   +'</tbody></table></div></div>';
  return h+noteCard();
}
function bind1(){
  $('#fs').addEventListener('change',e=>{S.f.scn=e.target.value;render();});
  $('#fb').addEventListener('change',e=>{S.f.bln=e.target.value;render();});
}

/* ---------- Tab 2: Capaian ITT ---------- */
function capaian(kode,scn){
  const kj = byScn(S.kj,scn);
  const rs = a => scn ? a.filter(r=>r.SCN===scn) : a;
  const perKode = uniq(rs(rows(S.R,'P_PER_Tujuan')).map(r=>r.Kode_Anak));
  const dikunjungi = uniq(kj.map(x=>x.kode));
  if(kode==='IOA.1') return perKode.filter(k=>dikunjungi.indexOf(k)>=0).length;
  if(kode==='IOB.2') return uc(kj,'cbr');
  if(kode==='IOB.1') return rs(rows(S.R,'P_SR_Kasus')).filter(r=>r.Status_Rujukan==='sudah_terhubung').length;
  if(kode==='2.1.1') return dikunjungi.length;
  if(kode==='2.1.3') return kj.length;
  return 0;
}
function tab2(){
  const scn=S.f.scn;
  let h='<div class="row"><select id="fs">'+opts(uniq(S.kj.map(x=>x.scn)),scn,'Semua SCN')+'</select></div>'
   +'<div class="sub" style="margin-bottom:8px">Target dari ITT Manggarai 2026. Kalau memilih SCN lain atau semua SCN, angka capaian tetap dihitung, tetapi target hanya berlaku untuk Manggarai.</div>'
   +'<div class="card" style="margin-bottom:12px"><div class="scroll"><table><thead><tr><th>Kode</th><th>Indikator</th><th>Target</th><th>Capaian</th><th>%</th><th>Dasar</th></tr></thead><tbody>';
  MEL_ITT.forEach(i=>{
    const c=capaian(i.kode,scn), p=i.target?Math.round(c/i.target*100):0;
    h+='<tr><td>'+esc(i.kode)+'</td><td>'+esc(i.ind)+'<div class="sub">'+esc(i.cara)+'</div></td><td>'+i.target+'</td><td>'+c+'</td>'
     +'<td><div class="bar"><span></span><span><i style="width:'+Math.min(100,p)+'%"></i></span><span>'+p+'%</span></div></td>'
     +'<td><span class="badge'+(i.basis==='langsung'?' ok':' warn')+'">'+(i.basis==='langsung'?'Langsung':'Perkiraan')+'</span></td></tr>';
  });
  h+='</tbody></table></div></div>'
   +'<div class="card"><h3>Catatan</h3><div class="sub" style="line-height:1.5">Capaian dihitung dari data Kobo yang sudah masuk, bukan dari laporan ITT manual. Indikator yang datanya tidak tercatat per anak di Kobo (pelatihan, forum orang tua, DPO, kampanye) tidak ditampilkan di sini.</div></div>';
  return h;
}
function bind2(){ $('#fs').addEventListener('change',e=>{S.f.scn=e.target.value;render();}); }

/* ---------- Tab 3: Evaluasi ---------- */
function dist(L,k){ const o={}; L.forEach(r=>{ const v=r[k]; if(has(v)) o[v]=(o[v]||0)+1; }); return o; }
function tab3(){
  const scn=S.f.scn, rs=a=>scn?a.filter(r=>r.SCN===scn):a;
  const em=rs(rows(S.R,'P_EM_Capaian')), ea=rs(rows(S.R,'P_EA_Capaian'));
  const per=rs(rows(S.R,'P_PER_Tujuan'));
  const nPer=uniq(per.map(r=>r.Kode_Anak)).length, nEm=uniq(em.map(r=>r.Kode_Anak)).length, nEa=uniq(ea.map(r=>r.Kode_Anak)).length;
  const grp=(title,o)=>{ const t=Object.keys(o).reduce((s,k)=>s+o[k],0); return '<div class="card"><h3>'+title+'</h3>'+(t?Object.keys(o).sort((x,y)=>o[y]-o[x]).map(k=>bar(pt(k),o[k],t)).join(''):'<div class="sub">Belum ada data.</div>')+'</div>'; };
  let h='<div class="row"><select id="fs">'+opts(uniq(S.kj.map(x=>x.scn)),scn,'Semua SCN')+'</select></div>'
   +'<div class="kpis">'+kpi(nPer,'anak punya IRP')+kpi(nEm,'anak sudah evaluasi menengah')+kpi(nEa,'anak sudah evaluasi akhir')+'</div>'
   +'<div class="cols">'+grp('Status tujuan, evaluasi menengah',dist(em,'Status_Tujuan'))+grp('Status tujuan, evaluasi akhir',dist(ea,'Status_Tujuan_Akhir'))+'</div>'
   +'<div class="card"><h3>Catatan</h3><div class="sub" style="line-height:1.5">Angka di atas menghitung isian Evaluasi Menengah dan Evaluasi Akhir apa adanya. Batas "menunjukkan kemajuan" untuk indikator O2.1 belum ditetapkan, jadi belum dihitung sebagai capaian ITT.</div></div>';
  return h;
}
function bind3(){ $('#fs').addEventListener('change',e=>{S.f.scn=e.target.value;render();}); }

function render(){
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',+t.dataset.t===S.tab));
  const m=$('#main');
  if(S.tab===1){m.innerHTML=tab1();bind1();}
  else if(S.tab===2){m.innerHTML=tab2();bind2();}
  else{m.innerHTML=tab3();bind3();}
}
document.querySelectorAll('.tab').forEach(t=>t.addEventListener('click',()=>{S.tab=+t.dataset.t;render();}));
if(typeof module==='undefined') load();
