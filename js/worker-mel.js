const MEL_SHEETS = ['P_MEL_Kunjungan','P_DA_Registrasi','P_OBS_Kunjungan','P_BH_Aktivitas','P_MYP_Laporan','P_SEL_Sesi','P_PER_Tujuan','P_SR_Kasus','P_SR_Layanan','P_EM_Capaian','P_EA_Capaian','P_OBS_SFT','P_DA_Disabilitas'];
const S = {kj:[], R:{}, tab:1, f:{scn:'', bln:'', b2:''}, fromPivot:false};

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
function capaian(kode,scn,bln){
  const kj = byScn(S.kj,scn).filter(x=>!bln||x.bln===bln);
  const rs = a => scn ? a.filter(r=>r.SCN===scn) : a;
  const perKode = uniq(rs(rows(S.R,'P_PER_Tujuan')).map(r=>r.Kode_Anak));
  const dikunjungi = uniq(kj.map(x=>x.kode));
  if(kode==='IOA.1') return perKode.filter(k=>dikunjungi.indexOf(k)>=0).length;
  if(kode==='IOB.2') return uc(kj,'cbr');
  if(kode==='IOB.1') return rs(rows(S.R,'P_SR_Kasus')).filter(r=>r.Status_Rujukan==='sudah_terhubung' && (!bln || tgl10(r.Tanggal_Rujukan).substring(0,7)===bln)).length;
  if(kode==='2.1.1') return dikunjungi.length;
  if(kode==='2.1.3') return kj.length;
  return 0;
}
function tab2(){
  const scn=S.f.scn, bln=S.f.b2;
  let h='<div class="row"><select id="fs">'+opts(uniq(S.kj.map(x=>x.scn)),scn,'Semua SCN')+'</select>'
   +'<select id="fb">'+opts(uniq(S.kj.map(x=>x.bln)).reverse(),bln,'Semua bulan',blnLabel)+'</select></div>'
   +'<div class="sub" style="margin-bottom:8px">ITT berlaku untuk semua SCN, jadi halaman ini hanya menampilkan capaian. Periode: '+(bln?esc(blnLabel(bln)):'semua bulan (kumulatif)')+'.</div>'
   +'<div class="card" style="margin-bottom:12px"><div class="scroll"><table><thead><tr><th>Kode</th><th>Indikator</th><th>Capaian</th><th>Dasar</th></tr></thead><tbody>';
  MEL_ITT.forEach(i=>{
    h+='<tr><td>'+esc(i.kode)+'</td><td>'+esc(i.ind)+'<div class="sub">'+esc(i.cara)+'</div></td><td><b>'+capaian(i.kode,scn,bln)+'</b></td>'
     +'<td><span class="badge'+(i.basis==='langsung'?' ok':' warn')+'">'+(i.basis==='langsung'?'Langsung':'Perkiraan')+'</span></td></tr>';
  });
  h+='</tbody></table></div></div>'
   +'<div class="card"><h3>Catatan</h3><div class="sub" style="line-height:1.5">Capaian dihitung dari data Kobo yang sudah masuk, bukan dari laporan ITT manual. Indikator yang datanya tidak tercatat per anak di Kobo (pelatihan, forum orang tua, DPO, kampanye) tidak ditampilkan di sini.</div></div>';
  return h;
}
function bind2(){
  $('#fs').addEventListener('change',e=>{S.f.scn=e.target.value;render();});
  $('#fb').addEventListener('change',e=>{S.f.b2=e.target.value;render();});
}

/* ---------- Tab 3: Evaluasi ---------- */
function dist(L,k){ const o={}; L.forEach(r=>{ const v=r[k]; if(has(v)) o[v]=(o[v]||0)+1; }); return o; }

/* Kesesuaian IRP dengan Data Awal dan Observasi ICF */
function ruleOf(tujuan){
  const t=String(tujuan||'').toLowerCase();
  for(let i=0;i<MEL_RULES.length;i++){ if(MEL_RULES[i].kata.some(k=>t.indexOf(k)>=0)) return MEL_RULES[i].key; }
  return '';
}
function daMatch(rule,da){
  if(!rule.da||!da) return false;
  if(rule.da.epilepsi) return String(da.Epilepsi||'').toLowerCase()==='ya';
  const rg=String(da.Ragam_Disabilitas||'').toLowerCase();
  return (rule.da.ragam||[]).some(k=>rg.indexOf(k)>=0);
}
function analisis(scn){
  const rs=a=>scn?a.filter(r=>r.SCN===scn):a;
  const goals={}; // kode -> {rule:true}
  const unk={n:0};
  rs(rows(S.R,'P_PER_Tujuan')).forEach(r=>{
    if(!r.Kode_Anak) return;
    const k=ruleOf(r.Tujuan); goals[r.Kode_Anak]=goals[r.Kode_Anak]||{};
    if(k) goals[r.Kode_Anak][k]=1; else unk.n++;
  });
  const da={}; rs(rows(S.R,'P_DA_Disabilitas')).forEach(r=>{ if(r.Kode_Anak) da[r.Kode_Anak]=r; });
  // observasi terakhir per anak
  const last={}; rs(rows(S.R,'P_OBS_SFT')).forEach(r=>{ if(!r.Kode_Anak) return; const t=tgl10(r.Tanggal_Kunjungan); if(!last[r.Kode_Anak]||t>last[r.Kode_Anak]) last[r.Kode_Anak]=t; });
  const obs={}; rs(rows(S.R,'P_OBS_SFT')).forEach(r=>{ if(!r.Kode_Anak||tgl10(r.Tanggal_Kunjungan)!==last[r.Kode_Anak]) return; const v=parseFloat(r.Skala); if(isNaN(v)) return; (obs[r.Kode_Anak]=obs[r.Kode_Anak]||{})[r.Domain]=v; });
  const kids=uniq(Object.keys(goals));
  const A=[], B=[];
  MEL_RULES.forEach(rule=>{
    const punyaTujuan=kids.filter(k=>goals[k][rule.key]);
    if(rule.da){
      const kondisi=Object.keys(da).filter(k=>daMatch(rule,da[k]));
      const sejalan=kondisi.filter(k=>goals[k]&&goals[k][rule.key]);
      A.push({rule:rule,kondisi:kondisi.length,sejalan:sejalan.length,tanpa:kondisi.length-sejalan.length,tujuanTanpaKondisi:punyaTujuan.filter(k=>!(da[k]&&daMatch(rule,da[k]))).length,tujuan:punyaTujuan.length});
    }
    if(rule.icf.length){
      const berat=Object.keys(obs).filter(k=>rule.icf.some(d=>obs[k][d]>=MEL_ICF_MIN));
      const sejalan=berat.filter(k=>goals[k]&&goals[k][rule.key]);
      B.push({rule:rule,berat:berat.length,sejalan:sejalan.length,tanpa:berat.length-sejalan.length,tujuanTanpaTemuan:punyaTujuan.filter(k=>!(obs[k]&&rule.icf.some(d=>obs[k][d]>=MEL_ICF_MIN))).length,tujuan:punyaTujuan.length});
    }
  });
  // domain ICF dengan temuan berat
  const C=[];
  Object.keys(MEL_DOM).forEach(d=>{
    const berat=Object.keys(obs).filter(k=>obs[k][d]>=MEL_ICF_MIN);
    if(!berat.length) return;
    const rules=MEL_RULES.filter(r=>r.icf.indexOf(d)>=0);
    const sejalan=berat.filter(k=>goals[k]&&rules.some(r=>goals[k][r.key]));
    C.push({dom:d,berat:berat.length,sejalan:sejalan.length,ada:rules.length>0});
  });
  C.sort((x,y)=>y.berat-x.berat);
  return {kids:kids.length,nObs:Object.keys(obs).length,nDa:Object.keys(da).length,A:A,B:B,C:C,unk:unk.n};
}
function tab3(){
  const scn=S.f.scn, rs=a=>scn?a.filter(r=>r.SCN===scn):a;
  const em=rs(rows(S.R,'P_EM_Capaian')), ea=rs(rows(S.R,'P_EA_Capaian'));
  const per=rs(rows(S.R,'P_PER_Tujuan'));
  const nPer=uniq(per.map(r=>r.Kode_Anak)).length, nEm=uniq(em.map(r=>r.Kode_Anak)).length, nEa=uniq(ea.map(r=>r.Kode_Anak)).length;
  const grp=(title,o)=>{ const t=Object.keys(o).reduce((s,k)=>s+o[k],0); return '<div class="card"><h3>'+title+'</h3>'+(t?Object.keys(o).sort((x,y)=>o[y]-o[x]).map(k=>bar(pt(k),o[k],t)).join(''):'<div class="sub">Belum ada data.</div>')+'</div>'; };
  const an=analisis(scn);
  const tb=(head,body)=>'<div class="scroll"><table><thead><tr>'+head.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div>';
  let h='<div class="row"><select id="fs">'+opts(uniq(S.kj.map(x=>x.scn)),scn,'Semua SCN')+'</select></div>'
   +'<div class="kpis">'+kpi(nPer,'anak punya IRP')+kpi(nEm,'anak sudah evaluasi menengah')+kpi(nEa,'anak sudah evaluasi akhir')+'</div>'
   +'<div class="cols">'+grp('Status tujuan, evaluasi menengah',dist(em,'Status_Tujuan'))+grp('Status tujuan, evaluasi akhir',dist(ea,'Status_Tujuan_Akhir'))+'</div>';
  h+='<div class="card" style="margin:12px 0"><h3>Apakah perencanaan sejalan dengan temuan masalah?</h3><div class="sub" style="line-height:1.5">'
   +'Tujuan IRP dicocokkan dengan temuan di Data Awal (ragam disabilitas dan epilepsi) dan di Observasi ICF (kunjungan terakhir tiap anak, skala '+MEL_ICF_MIN+' ke atas dianggap temuan berat). '
   +'Pencocokan memakai kata kunci pada teks tujuan IRP dan aturannya tertulis di js/mel-config.js. '+an.kids+' anak punya IRP, '+an.nDa+' anak punya Data Awal, '+an.nObs+' anak punya Observasi.</div></div>';
  h+='<div class="card" style="margin-bottom:12px"><h3>1. Kondisi di Data Awal dan tujuan IRP</h3>'
   +tb(['Jenis tujuan','Anak dengan kondisi di Data Awal','Sudah ada tujuan sejalan','Belum ada tujuan','Tujuan tanpa kondisi di Data Awal'],
     an.A.map(x=>'<tr><td>'+esc(x.rule.label)+'</td><td>'+x.kondisi+'</td><td>'+x.sejalan+'</td><td>'+x.tanpa+'</td><td>'+x.tujuanTanpaKondisi+'</td></tr>').join(''))+'</div>';
  h+='<div class="card" style="margin-bottom:12px"><h3>2. Temuan berat di Observasi ICF dan tujuan IRP</h3>'
   +tb(['Jenis tujuan','Anak dengan temuan berat','Sudah ada tujuan sejalan','Belum ada tujuan','Tujuan tanpa temuan berat'],
     an.B.map(x=>'<tr><td>'+esc(x.rule.label)+'</td><td>'+x.berat+'</td><td>'+x.sejalan+'</td><td>'+x.tanpa+'</td><td>'+x.tujuanTanpaTemuan+'</td></tr>').join(''))+'</div>';
  h+='<div class="card" style="margin-bottom:12px"><h3>3. Domain ICF dengan temuan berat</h3>'
   +(an.C.length?tb(['Domain','Anak temuan berat','Punya tujuan sejalan','Keterangan'],
     an.C.map(x=>'<tr><td>'+esc(MEL_DOM[x.dom])+'</td><td>'+x.berat+'</td><td>'+(x.ada?x.sejalan:'-')+'</td><td>'+(x.ada?(x.berat-x.sejalan>0?(x.berat-x.sejalan)+' anak belum punya tujuan sejalan':'Semua sudah punya tujuan sejalan'):'Belum ada jenis tujuan IRP untuk domain ini')+'</td></tr>').join('')):'<div class="sub">Tidak ada temuan berat.</div>')+'</div>';
  if(an.unk) h+='<div class="sub" style="margin-bottom:12px">'+an.unk+' tujuan IRP tidak cocok dengan aturan mana pun, jadi tidak ikut dianalisis.</div>';
  h+='<div class="card"><h3>Catatan</h3><div class="sub" style="line-height:1.5">Batas "menunjukkan kemajuan" untuk indikator O2.1 belum ditetapkan, jadi status tujuan di atas ditampilkan apa adanya dan belum dihitung sebagai capaian ITT.</div></div>';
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
