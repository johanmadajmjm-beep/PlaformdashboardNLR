const MEL_SHEETS = ['P_MEL_Kunjungan','P_DA_Registrasi','P_OBS_Kunjungan','P_BH_Aktivitas','P_MYP_Laporan','P_SEL_Sesi','P_PER_Tujuan','P_SR_Kasus','P_SR_Layanan','P_EM_Capaian','P_EA_Capaian','P_OBS_SFT','P_DA_Disabilitas','P_DA_Profil','P_MYP_Profil','P_PPDP_Profil'];
const S = {kj:[], R:{}, tab:1, f:{scn:'', bln:'', b2:''}, fromPivot:false, kid:{}, perTuj:{}};

const $ = s => document.querySelector(s);
const esc = v => String(v==null?'':v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const norm = s => String(s||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g,'');
const pt = v => { const t=String(v==null?'':v).replace(/__/g,' - ').replace(/_/g,' ').trim(); return t.charAt(0).toUpperCase()+t.slice(1); };
const uniq = a => [...new Set(a.filter(Boolean))].sort();
const has = v => v!=null && String(v).trim()!=='';
const BLN = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const blnLabel = b => { const p=String(b||'').split('-'); return p.length===2 ? (BLN[+p[1]-1]||p[1])+' '+p[0] : (b||'-'); };
function opts(arr,sel,all,fmt){ return (all?'<option value="">'+all+'</option>':'')+arr.map(v=>'<option value="'+esc(v)+'"'+(v===sel?' selected':'')+'>'+esc(fmt?fmt(v):pt(v))+'</option>').join(''); }

/* Gaya tambahan untuk angka yang bisa diklik dan modal */
(function(){
  const st = document.createElement('style');
  st.textContent = 'a.dd{cursor:pointer;color:var(--accent);font-weight:700;text-decoration:underline dotted}'
   +'.kpi.cl{cursor:pointer}.kpi.cl:hover{border-color:var(--accent)}'
   +'#md{position:fixed;inset:0;background:rgba(0,0,0,.45);display:none;z-index:50;align-items:flex-start;justify-content:center;padding:16px max(16px,env(safe-area-inset-right,0px)) 16px max(16px,env(safe-area-inset-left,0px))}'
   +'#md.on{display:flex}'
   +'#md .box{background:var(--card);color:var(--fg);border:1px solid var(--line);border-radius:12px;width:100%;max-width:1000px;max-height:calc(100vh - 32px);display:flex;flex-direction:column;overflow:hidden}'
   +'#md .hd{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:12px 14px;border-bottom:1px solid var(--line)}'
   +'#md .hd h3{margin:0;font-size:15px}'
   +'#md .ct{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:10px 14px 0}'
   +'#md .bd{padding:10px 14px 14px;overflow:auto}'
   +'#md button{background:var(--card);color:var(--fg);border:1px solid var(--line);border-radius:8px;padding:7px 12px;font:inherit;font-weight:600;cursor:pointer}'
   +'#md button:hover{border-color:var(--accent)}';
  document.head.appendChild(st);
})();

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

/* Data anak untuk modal: nama, JK, umur, ragam (urutan sumber sama seperti List Anak di Rekap Pengisian), SCN, CBR, program */
function buildKid(R){
  const src = [['P_DA_Profil','Nama_Anak','Jenis_Kelamin','Usia','Ragam_Disabilitas'],['P_MYP_Profil','Nama_Anak','Jenis_Kelamin','Usia','Tipe_Disabilitas'],['P_SEL_Sesi','Nama_Anak','Jenis_Kelamin','Usia','Jenis_Disabilitas'],['P_PPDP_Profil','Nama_Anak','Jenis_Kelamin','','']];
  const m = {};
  const get = c => m[c] || (m[c]={nama:'',jk:'',umur:'',ragam:'',scn:'',cbr:'',g:new Set()});
  src.forEach(s=>rows(R,s[0]).forEach(r=>{
    const c = r.Kode_Anak; if(!c) return;
    const o = get(c);
    if(!o.nama && r[s[1]]) o.nama = r[s[1]];
    if(!o.jk && r[s[2]]) o.jk = r[s[2]];
    if(o.umur==='' && s[3] && has(r[s[3]])) o.umur = r[s[3]];
    if(!o.ragam && s[4] && r[s[4]]) o.ragam = r[s[4]];
  }));
  S.kj.forEach(x=>{
    if(!x.kode) return;
    const o = get(x.kode);
    if(!o.scn && x.scn) o.scn = x.scn;
    if(!o.cbr && x.cbr) o.cbr = x.cbr;
    o.g.add(x.src==='SEL Check My Tree' ? 'KUBIK' : (x.src==='Logbook MYP' ? 'MYP' : 'BEN'));
  });
  ['P_PER_Tujuan','P_SR_Kasus','P_EM_Capaian','P_EA_Capaian','P_DA_Disabilitas','P_OBS_Kunjungan','P_DA_Registrasi'].forEach(n=>rows(R,n).forEach(r=>{
    const c = r.Kode_Anak; if(!c) return;
    const o = get(c);
    if(!o.scn && r.SCN) o.scn = r.SCN;
    if(!o.cbr && r.CBR_Worker) o.cbr = r.CBR_Worker;
    if(n!=='P_SR_Kasus') o.g.add('BEN');
  }));
  S.kid = m;
  const pt2 = {};
  rows(R,'P_PER_Tujuan').forEach(r=>{ if(r.Kode_Anak) pt2[r.Kode_Anak+'|'+r.Tujuan_Ke] = r.Tujuan; });
  S.perTuj = pt2;
}

async function load(){
  if(!API_URL || API_URL.startsWith('PASTE')){ $('#main').innerHTML='<div class="state err">API_URL belum diisi (js/worker-data-awal-config.js).</div>'; $('#sync').textContent='Belum terhubung'; return; }
  try{
    S.R = await api(MEL_SHEETS);
    S.kj = buildKunjungan(S.R);
    buildKid(S.R);
    const b = uniq(S.kj.map(x=>x.bln));
    S.f.bln = b.length ? b[b.length-1] : '';
    $('#sync').textContent = S.kj.length+' kunjungan tercatat';
    render();
  }catch(e){ $('#main').innerHTML='<div class="state err">'+esc(e.message)+'</div>'; $('#sync').textContent='Gagal'; }
}

/* ---------- Angka yang bisa diklik: daftar fungsi pembuat modal, di-reset tiap render ---------- */
let DR = [];
function dd(fn){ DR.push(fn); return DR.length-1; }
function cl(n,fn){ if(!n) return '0'; return '<a class="dd" data-d="'+dd(fn)+'" tabindex="0" role="button">'+n+'</a>'; }
const kpi = (n,l,fn)=> fn && n ? '<div class="card kpi cl" data-d="'+dd(fn)+'" tabindex="0" role="button"><b>'+n+'</b><span>'+l+'</span></div>' : '<div class="card kpi"><b>'+n+'</b><span>'+l+'</span></div>';
const bar = (lbl,n,tot,fn)=>'<div class="bar"><span>'+esc(lbl)+'</span><span><i style="width:'+(tot?n/tot*100:0)+'%"></i></span><span>'+(fn?cl(n,fn):n)+'</span></div>';
const uc = (L,k)=>uniq(L.map(x=>x[k])).length;
function byScn(L,scn){ return scn ? L.filter(x=>x.scn===scn) : L; }
const sfx = scn => scn ? ' · '+scn : '';
function countBy(L,k){ const o={}; L.forEach(x=>{ if(x[k]) o[x[k]]=(o[x[k]]||0)+1; }); return o; }

/* ---------- Modal ---------- */
const MD = {d:null, q:'', head:[], rows:[], merge:-1};
function kidRow(c){
  const o = S.kid[c] || {};
  const jk = o.jk==='laki_laki' ? 'Laki-laki' : (o.jk==='perempuan' ? 'Perempuan' : pt(o.jk||''));
  return {kode:c, nama:o.nama||'', jk:jk, umur:(o.umur===undefined?'':o.umur), ragam:pt(o.ragam||''), prog:o.g?[...o.g].sort().join(', '):'', scn:o.scn||'', cbr:pt(o.cbr||'')};
}
function drillBuild(d){
  let head, rs, merge = -1;
  if(d.type==='anak'){
    head = ['Nama Anak','ID Anak','JK','Umur','Ragam Disabilitas','Program','SCN','Nama CBR'];
    if(d.cnt) head.push(d.cntLabel||'Kunjungan');
    rs = d.items.map(c=>{ const a=kidRow(c); const r=[a.nama||'-', a.kode, a.jk||'-', a.umur===''?'-':a.umur, a.ragam||'-', a.prog||'-', a.scn||'-', a.cbr||'-']; if(d.cnt) r.push(d.cnt[c]||0); return r; });
    rs.sort((x,y)=>String(x[6]==='-'?'~':x[6]).localeCompare(String(y[6]==='-'?'~':y[6])) || String(x[0]).localeCompare(String(y[0])));
    merge = 0;
  } else if(d.type==='cbr'){
    head = ['Nama CBR','SCN','Kunjungan','Anak','Kunjungan terakhir'];
    rs = d.items.map(k=>{
      const p = d.kjP.filter(x=>x.cbr===k), a = d.kjA.filter(x=>x.cbr===k);
      const last = a.reduce((m,x)=>x.tgl>m?x.tgl:m,'');
      const s = a.find(x=>x.scn);
      return [pt(k), s?s.scn:'-', p.length, uniq(p.map(x=>x.kode)).length, last||'-'];
    });
    rs.sort((x,y)=>y[2]-x[2] || String(x[0]).localeCompare(String(y[0])));
  } else if(d.type==='kunj'){
    head = ['Tanggal','Nama Anak','ID Anak','SCN','Nama CBR','Form'];
    rs = d.items.slice().sort((x,y)=>x.tgl<y.tgl?1:(x.tgl>y.tgl?-1:0)).map(x=>{ const a=kidRow(x.kode); return [x.tgl, a.nama||'-', x.kode||'-', x.scn||a.scn||'-', pt(x.cbr)||'-', x.src||'-']; });
    merge = 1;
  } else if(d.type==='ruj'){
    head = ['Nama Anak','ID Anak','SCN','Jenis Layanan','Layanan Tujuan','Lembaga Tujuan','Status','Tanggal Rujukan'];
    rs = d.items.map(r=>{ const a=kidRow(r.Kode_Anak); return [a.nama||'-', r.Kode_Anak||'-', r.SCN||a.scn||'-', pt(r.Jenis_Layanan)||'-', pt(r.Layanan_Tujuan)||'-', r.Nama_Lembaga_Tujuan||'-', pt(r.Status_Rujukan)||'-', tgl10(r.Tanggal_Rujukan)||'-']; });
    rs.sort((x,y)=>String(x[2]).localeCompare(String(y[2])) || String(x[0]).localeCompare(String(y[0])));
    merge = 0;
  } else {
    head = ['Nama Anak','ID Anak','SCN','Nama CBR','Tujuan Ke','Tujuan','Status','Skor'];
    rs = d.items.map(r=>{ const a=kidRow(r.Kode_Anak); const sk=r[d.skF]; return [a.nama||'-', r.Kode_Anak||'-', r.SCN||a.scn||'-', pt(r.CBR_Worker||a.cbr)||'-', r.Tujuan_Ke||'-', S.perTuj[r.Kode_Anak+'|'+r.Tujuan_Ke]||'-', pt(r[d.stF])||'-', has(sk)?sk:'-']; });
    rs.sort((x,y)=>String(x[2]).localeCompare(String(y[2])) || String(x[0]).localeCompare(String(y[0])) || String(x[4]).localeCompare(String(y[4])));
    merge = 0;
  }
  return {head:head, rows:rs, merge:merge};
}
function drillRows(){
  const q = norm(MD.q);
  return q ? MD.rows.filter(r=>norm(r.join(' ')).indexOf(q)>=0) : MD.rows;
}
function drillTable(){
  const L = drillRows(), m = MD.merge, d = MD.d;
  const cell = (r,i) => {
    if(i===m) return '<td>'+esc(r[i])+'<div class="sub">'+esc(r[i+1])+'</div></td>';
    if(i===m+1) return '';
    if(d.type==='anak' && i===3) return '<td>'+esc(r[i]==='-'?'-':r[i]+' th')+'</td>';
    return '<td>'+esc(r[i])+'</td>';
  };
  const th = MD.head.map((h,i)=> i===m+1 && m>=0 ? '' : '<th>'+esc(h)+'</th>').join('');
  const body = L.length ? L.map(r=>'<tr>'+r.map((v,i)=>cell(r,i)).join('')+'</tr>').join('') : '<tr><td colspan="'+MD.head.length+'">Tidak ada data.</td></tr>';
  return '<div class="sub" style="margin-bottom:8px">'+L.length+' '+esc(d.unit||'')+(d.note?' · '+esc(d.note):'')+'</div><div class="card"><div class="scroll"><table><thead><tr>'+th+'</tr></thead><tbody>'+body+'</tbody></table></div></div>';
}
function drillClose(){ const m=$('#md'); if(m) m.classList.remove('on'); document.body.style.overflow=''; }
function drillXls(){
  const msg = $('#mdm'), L = drillRows();
  const go = () => { try{
    const ws = XLSX.utils.aoa_to_sheet([MD.head].concat(L));
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Data');
    const nm = String(MD.d.title||'MEL').replace(/[^A-Za-z0-9]+/g,'_').substring(0,40);
    XLSX.writeFile(wb, 'MEL_'+nm+'_'+new Date().toISOString().slice(0,10)+'.xlsx');
    if(msg) msg.textContent = L.length+' baris diunduh.';
  }catch(e){ if(msg) msg.textContent = 'Gagal membuat file: '+e.message; } };
  if(window.XLSX) return go();
  if(msg) msg.textContent = 'Menyiapkan file...';
  const s = document.createElement('script');
  s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
  s.onload = go;
  s.onerror = () => { if(msg) msg.textContent = 'Gagal memuat pustaka Excel. Cek koneksi internet lalu coba lagi.'; };
  document.head.appendChild(s);
}
function drillOpen(fn){
  const d = fn(); const b = drillBuild(d);
  MD.d = d; MD.q = ''; MD.head = b.head; MD.rows = b.rows; MD.merge = b.merge;
  let m = $('#md');
  if(!m){
    m = document.createElement('div'); m.id = 'md';
    m.addEventListener('click',e=>{ if(e.target===m) drillClose(); });
    document.body.appendChild(m);
  }
  m.innerHTML = '<div class="box" role="dialog" aria-modal="true"><div class="hd"><h3>'+esc(d.title||'')+'</h3><button type="button" id="mdx">Tutup</button></div>'
    +'<div class="ct"><input id="mdq" type="search" placeholder="Cari nama, kode, atau CBR"><button type="button" id="mdd">Unduh Excel</button><span class="sub" id="mdm"></span></div>'
    +'<div class="bd" id="mdt">'+drillTable()+'</div></div>';
  $('#mdx').addEventListener('click',drillClose);
  $('#mdd').addEventListener('click',drillXls);
  $('#mdq').addEventListener('input',e=>{ MD.q = e.target.value; $('#mdt').innerHTML = drillTable(); });
  m.classList.add('on'); document.body.style.overflow = 'hidden';
}
function bindDrill(){
  const mn = $('#main');
  const hit = e => { const t = e.target.closest ? e.target.closest('[data-d]') : null; if(t && DR[+t.dataset.d]) drillOpen(DR[+t.dataset.d]); };
  mn.addEventListener('click',hit);
  mn.addEventListener('keydown',e=>{ if(e.key==='Enter' || e.key===' '){ const t=e.target.closest?e.target.closest('[data-d]'):null; if(t){ e.preventDefault(); hit(e); } } });
  document.addEventListener('keydown',e=>{ if(e.key==='Escape') drillClose(); });
}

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
  const dik = uniq(L.map(x=>x.kode));
  const bl0 = blnLabel(f.bln)+sfx(f.scn);
  const cbrSpec = (keys,t)=>()=>({type:'cbr',unit:'CBR',title:t,items:keys,kjP:L,kjA:all});
  let h='<div class="row"><select id="fs">'+opts(uniq(S.kj.map(x=>x.scn)),f.scn,'Semua SCN')+'</select>'
   +'<select id="fb">'+opts(uniq(S.kj.map(x=>x.bln)).reverse(),f.bln,'',blnLabel)+'</select></div>'
   +'<div class="sub" style="margin-bottom:8px">Klik angka untuk melihat daftarnya.</div>'
   +'<div class="kpis">'
   +kpi(cbrBln.length,'CBR mengisi di '+blnLabel(f.bln),cbrSpec(cbrBln,'CBR mengisi · '+bl0))
   +kpi(cbrAll.length,'CBR pernah mengisi',cbrSpec(cbrAll,'CBR pernah mengisi'+sfx(f.scn)))
   +kpi(dik.length,'anak dikunjungi',()=>({type:'anak',unit:'anak',title:'Anak dikunjungi · '+bl0,items:dik,cnt:countBy(L,'kode')}))
   +kpi(L.length,'kunjungan',()=>({type:'kunj',unit:'kunjungan',title:'Kunjungan · '+bl0,items:L}))
   +kpi(belum.length,'CBR belum mengisi bulan ini',cbrSpec(belum,'CBR belum mengisi · '+bl0))
   +'</div>';
  if(!all.length) return h+'<div class="state">Belum ada data kunjungan.</div>';
  const per={}; L.forEach(x=>{ const k=x.cbr||'(tanpa nama)'; (per[k]=per[k]||{n:0,kd:{},scn:x.scn,src:{}}); per[k].n++; per[k].kd[x.kode]=1; per[k].src[x.src]=(per[k].src[x.src]||0)+1; });
  h+='<div class="card" style="margin-bottom:12px"><h3>Per CBR Worker, '+esc(blnLabel(f.bln))+'</h3><div class="scroll"><table><thead><tr><th>CBR Worker</th><th>SCN</th><th>Kunjungan</th><th>Anak</th><th>Rincian form</th></tr></thead><tbody>'
   +Object.keys(per).sort((a,b)=>per[b].n-per[a].n).map(k=>{
      const mine = L.filter(x=>(x.cbr||'(tanpa nama)')===k);
      return '<tr><td>'+esc(pt(k))+'</td><td>'+esc(per[k].scn||'-')+'</td>'
       +'<td>'+cl(per[k].n,()=>({type:'kunj',unit:'kunjungan',title:'Kunjungan '+pt(k)+' · '+blnLabel(f.bln),items:mine}))+'</td>'
       +'<td>'+cl(Object.keys(per[k].kd).length,()=>({type:'anak',unit:'anak',title:'Anak dikunjungi '+pt(k)+' · '+blnLabel(f.bln),items:uniq(mine.map(x=>x.kode)),cnt:countBy(mine,'kode')}))+'</td>'
       +'<td>'+esc(Object.keys(per[k].src).map(s=>s+' '+per[k].src[s]).join(', '))+'</td></tr>';
    }).join('')
   +'</tbody></table></div></div>';
  if(belum.length) h+='<div class="card" style="margin-bottom:12px"><h3>CBR yang belum mengisi di '+esc(blnLabel(f.bln))+'</h3><div class="sub">'+belum.map(c=>esc(pt(c))).join(', ')+'</div></div>';
  const bl = uniq(all.map(x=>x.bln));
  h+='<div class="card" style="margin-bottom:12px"><h3>Per bulan</h3><div class="scroll"><table><thead><tr><th>Bulan</th><th>CBR mengisi</th><th>Anak dikunjungi</th><th>Kunjungan</th></tr></thead><tbody>'
   +bl.map(b=>{
      const x = all.filter(y=>y.bln===b), t = blnLabel(b)+sfx(f.scn);
      return '<tr><td>'+esc(blnLabel(b))+'</td>'
       +'<td>'+cl(uc(x,'cbr'),()=>({type:'cbr',unit:'CBR',title:'CBR mengisi · '+t,items:uniq(x.map(y=>y.cbr)),kjP:x,kjA:all}))+'</td>'
       +'<td>'+cl(uc(x,'kode'),()=>({type:'anak',unit:'anak',title:'Anak dikunjungi · '+t,items:uniq(x.map(y=>y.kode)),cnt:countBy(x,'kode')}))+'</td>'
       +'<td>'+cl(x.length,()=>({type:'kunj',unit:'kunjungan',title:'Kunjungan · '+t,items:x}))+'</td></tr>';
    }).join('')
   +'</tbody></table></div></div>';
  return h+noteCard();
}
function bind1(){
  $('#fs').addEventListener('change',e=>{S.f.scn=e.target.value;render();});
  $('#fb').addEventListener('change',e=>{S.f.bln=e.target.value;render();});
}

/* ---------- Tab 2: Capaian ITT ---------- */
function capData(kode,scn,bln){
  const all = byScn(S.kj,scn), kj = all.filter(x=>!bln||x.bln===bln);
  const rs = a => scn ? a.filter(r=>r.SCN===scn) : a;
  const perKode = uniq(rs(rows(S.R,'P_PER_Tujuan')).map(r=>r.Kode_Anak));
  const dik = uniq(kj.map(x=>x.kode));
  const cnt = countBy(kj,'kode');
  if(kode==='IOA.1') return {type:'anak',unit:'anak',items:perKode.filter(k=>dik.indexOf(k)>=0),cnt:cnt};
  if(kode==='IOB.2') return {type:'cbr',unit:'CBR',items:uniq(kj.map(x=>x.cbr)),kjP:kj,kjA:all};
  if(kode==='IOB.1') return {type:'ruj',unit:'rujukan',items:rs(rows(S.R,'P_SR_Kasus')).filter(r=>r.Status_Rujukan==='sudah_terhubung' && (!bln || tgl10(r.Tanggal_Rujukan).substring(0,7)===bln))};
  if(kode==='2.1.1') return {type:'anak',unit:'anak',items:dik,cnt:cnt};
  if(kode==='2.1.3') return {type:'kunj',unit:'kunjungan',items:kj};
  return {type:'anak',unit:'anak',items:[]};
}
function tab2(){
  const scn=S.f.scn, bln=S.f.b2;
  let h='<div class="row"><select id="fs">'+opts(uniq(S.kj.map(x=>x.scn)),scn,'Semua SCN')+'</select>'
   +'<select id="fb">'+opts(uniq(S.kj.map(x=>x.bln)).reverse(),bln,'Semua bulan',blnLabel)+'</select></div>'
   +'<div class="sub" style="margin-bottom:8px">ITT berlaku untuk semua SCN, jadi halaman ini hanya menampilkan capaian. Periode: '+(bln?esc(blnLabel(bln)):'semua bulan (kumulatif)')+'. Klik angka capaian untuk melihat daftarnya.</div>'
   +'<div class="card" style="margin-bottom:12px"><div class="scroll"><table><thead><tr><th>Kode</th><th>Indikator</th><th>Capaian</th><th>Dasar</th></tr></thead><tbody>';
  MEL_ITT.forEach(i=>{
    const n = capData(i.kode,scn,bln).items.length;
    h+='<tr><td>'+esc(i.kode)+'</td><td>'+esc(i.ind)+'<div class="sub">'+esc(i.cara)+'</div></td><td><b>'+cl(n,()=>Object.assign({title:i.kode+' · '+(bln?blnLabel(bln):'Semua bulan')+sfx(scn)},capData(i.kode,scn,bln)))+'</b></td>'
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
  const goals={};
  const unk={n:0};
  rs(rows(S.R,'P_PER_Tujuan')).forEach(r=>{
    if(!r.Kode_Anak) return;
    const k=ruleOf(r.Tujuan); goals[r.Kode_Anak]=goals[r.Kode_Anak]||{};
    if(k) goals[r.Kode_Anak][k]=1; else unk.n++;
  });
  const da={}; rs(rows(S.R,'P_DA_Disabilitas')).forEach(r=>{ if(r.Kode_Anak) da[r.Kode_Anak]=r; });
  const last={}; rs(rows(S.R,'P_OBS_SFT')).forEach(r=>{ if(!r.Kode_Anak) return; const t=tgl10(r.Tanggal_Kunjungan); if(!last[r.Kode_Anak]||t>last[r.Kode_Anak]) last[r.Kode_Anak]=t; });
  const obs={}; rs(rows(S.R,'P_OBS_SFT')).forEach(r=>{ if(!r.Kode_Anak||tgl10(r.Tanggal_Kunjungan)!==last[r.Kode_Anak]) return; const v=parseFloat(r.Skala); if(isNaN(v)) return; (obs[r.Kode_Anak]=obs[r.Kode_Anak]||{})[r.Domain]=v; });
  const kids=uniq(Object.keys(goals));
  const A=[], B=[];
  MEL_RULES.forEach(rule=>{
    const punya=kids.filter(k=>goals[k][rule.key]);
    if(rule.da){
      const kond=Object.keys(da).filter(k=>daMatch(rule,da[k]));
      const sej=kond.filter(k=>goals[k]&&goals[k][rule.key]);
      A.push({rule:rule,kond:kond,sej:sej,tanpa:kond.filter(k=>sej.indexOf(k)<0),tjTanpa:punya.filter(k=>!(da[k]&&daMatch(rule,da[k])))});
    }
    if(rule.icf.length){
      const berat=Object.keys(obs).filter(k=>rule.icf.some(d=>obs[k][d]>=MEL_ICF_MIN));
      const sej=berat.filter(k=>goals[k]&&goals[k][rule.key]);
      B.push({rule:rule,berat:berat,sej:sej,tanpa:berat.filter(k=>sej.indexOf(k)<0),tjTanpa:punya.filter(k=>!(obs[k]&&rule.icf.some(d=>obs[k][d]>=MEL_ICF_MIN)))});
    }
  });
  const C=[];
  Object.keys(MEL_DOM).forEach(d=>{
    const berat=Object.keys(obs).filter(k=>obs[k][d]>=MEL_ICF_MIN);
    if(!berat.length) return;
    const rules=MEL_RULES.filter(r=>r.icf.indexOf(d)>=0);
    const sej=berat.filter(k=>goals[k]&&rules.some(r=>goals[k][r.key]));
    C.push({dom:d,berat:berat,sej:sej,tanpa:berat.filter(k=>sej.indexOf(k)<0),ada:rules.length>0});
  });
  C.sort((x,y)=>y.berat.length-x.berat.length);
  return {kids:kids.length,nObs:Object.keys(obs).length,nDa:Object.keys(da).length,A:A,B:B,C:C,unk:unk.n};
}
function tab3(){
  const scn=S.f.scn, rs=a=>scn?a.filter(r=>r.SCN===scn):a;
  const em=rs(rows(S.R,'P_EM_Capaian')), ea=rs(rows(S.R,'P_EA_Capaian'));
  const per=rs(rows(S.R,'P_PER_Tujuan'));
  const kPer=uniq(per.map(r=>r.Kode_Anak)), kEm=uniq(em.map(r=>r.Kode_Anak)), kEa=uniq(ea.map(r=>r.Kode_Anak));
  const ls=(arr,t)=>()=>({type:'anak',unit:'anak',title:t+sfx(scn),items:arr});
  const grp=(title,o,src,stF,skF)=>{ const t=Object.keys(o).reduce((s,k)=>s+o[k],0); return '<div class="card"><h3>'+title+'</h3>'+(t?Object.keys(o).sort((x,y)=>o[y]-o[x]).map(k=>bar(pt(k),o[k],t,()=>({type:'tuj',unit:'tujuan',title:title+' · '+pt(k)+sfx(scn),items:src.filter(r=>r[stF]===k),stF:stF,skF:skF}))).join(''):'<div class="sub">Belum ada data.</div>')+'</div>'; };
  const an=analisis(scn);
  const tb=(head,body)=>'<div class="scroll"><table><thead><tr>'+head.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div>';
  let h='<div class="row"><select id="fs">'+opts(uniq(S.kj.map(x=>x.scn)),scn,'Semua SCN')+'</select></div>'
   +'<div class="sub" style="margin-bottom:8px">Klik angka untuk melihat daftarnya.</div>'
   +'<div class="kpis">'+kpi(kPer.length,'anak punya IRP',ls(kPer,'Anak punya IRP'))+kpi(kEm.length,'anak sudah evaluasi menengah',ls(kEm,'Anak sudah evaluasi menengah'))+kpi(kEa.length,'anak sudah evaluasi akhir',ls(kEa,'Anak sudah evaluasi akhir'))+'</div>'
   +'<div class="cols">'+grp('Status tujuan, evaluasi menengah',dist(em,'Status_Tujuan'),em,'Status_Tujuan','Skor')+grp('Status tujuan, evaluasi akhir',dist(ea,'Status_Tujuan_Akhir'),ea,'Status_Tujuan_Akhir','Skor_Akhir')+'</div>';
  h+='<div class="card" style="margin:12px 0"><h3>Apakah perencanaan sejalan dengan temuan masalah?</h3><div class="sub" style="line-height:1.5">'
   +'Tujuan IRP dicocokkan dengan temuan di Data Awal (ragam disabilitas dan epilepsi) dan di Observasi ICF (kunjungan terakhir tiap anak, skala '+MEL_ICF_MIN+' ke atas dianggap temuan berat). '
   +'Pencocokan memakai kata kunci pada teks tujuan IRP dan aturannya tertulis di js/mel-config.js. '+an.kids+' anak punya IRP, '+an.nDa+' anak punya Data Awal, '+an.nObs+' anak punya Observasi.</div></div>';
  h+='<div class="card" style="margin-bottom:12px"><h3>1. Kondisi di Data Awal dan tujuan IRP</h3>'
   +tb(['Jenis tujuan','Anak dengan kondisi di Data Awal','Sudah ada tujuan sejalan','Belum ada tujuan','Tujuan tanpa kondisi di Data Awal'],
     an.A.map(x=>'<tr><td>'+esc(x.rule.label)+'</td><td>'+cl(x.kond.length,ls(x.kond,x.rule.label+' · kondisi di Data Awal'))+'</td><td>'+cl(x.sej.length,ls(x.sej,x.rule.label+' · sudah ada tujuan sejalan'))+'</td><td>'+cl(x.tanpa.length,ls(x.tanpa,x.rule.label+' · belum ada tujuan'))+'</td><td>'+cl(x.tjTanpa.length,ls(x.tjTanpa,x.rule.label+' · tujuan tanpa kondisi di Data Awal'))+'</td></tr>').join(''))+'</div>';
  h+='<div class="card" style="margin-bottom:12px"><h3>2. Temuan berat di Observasi ICF dan tujuan IRP</h3>'
   +tb(['Jenis tujuan','Anak dengan temuan berat','Sudah ada tujuan sejalan','Belum ada tujuan','Tujuan tanpa temuan berat'],
     an.B.map(x=>'<tr><td>'+esc(x.rule.label)+'</td><td>'+cl(x.berat.length,ls(x.berat,x.rule.label+' · temuan berat'))+'</td><td>'+cl(x.sej.length,ls(x.sej,x.rule.label+' · sudah ada tujuan sejalan'))+'</td><td>'+cl(x.tanpa.length,ls(x.tanpa,x.rule.label+' · belum ada tujuan'))+'</td><td>'+cl(x.tjTanpa.length,ls(x.tjTanpa,x.rule.label+' · tujuan tanpa temuan berat'))+'</td></tr>').join(''))+'</div>';
  h+='<div class="card" style="margin-bottom:12px"><h3>3. Domain ICF dengan temuan berat</h3>'
   +(an.C.length?tb(['Domain','Anak temuan berat','Punya tujuan sejalan','Keterangan'],
     an.C.map(x=>'<tr><td>'+esc(MEL_DOM[x.dom])+'</td><td>'+cl(x.berat.length,ls(x.berat,MEL_DOM[x.dom]+' · temuan berat'))+'</td><td>'+(x.ada?cl(x.sej.length,ls(x.sej,MEL_DOM[x.dom]+' · punya tujuan sejalan')):'-')+'</td><td>'+(x.ada?(x.tanpa.length>0?cl(x.tanpa.length,ls(x.tanpa,MEL_DOM[x.dom]+' · belum punya tujuan sejalan'))+' anak belum punya tujuan sejalan':'Semua sudah punya tujuan sejalan'):'Belum ada jenis tujuan IRP untuk domain ini')+'</td></tr>').join('')):'<div class="sub">Tidak ada temuan berat.</div>')+'</div>';
  if(an.unk) h+='<div class="sub" style="margin-bottom:12px">'+an.unk+' tujuan IRP tidak cocok dengan aturan mana pun, jadi tidak ikut dianalisis.</div>';
  h+='<div class="card"><h3>Catatan</h3><div class="sub" style="line-height:1.5">Batas "menunjukkan kemajuan" untuk indikator O2.1 belum ditetapkan, jadi status tujuan di atas ditampilkan apa adanya dan belum dihitung sebagai capaian ITT.</div></div>';
  return h;
}
function bind3(){ $('#fs').addEventListener('change',e=>{S.f.scn=e.target.value;render();}); }

function render(){
  DR = [];
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',+t.dataset.t===S.tab));
  const m=$('#main');
  if(S.tab===1){m.innerHTML=tab1();bind1();}
  else if(S.tab===2){m.innerHTML=tab2();bind2();}
  else{m.innerHTML=tab3();bind3();}
}
document.querySelectorAll('.tab').forEach(t=>t.addEventListener('click',()=>{S.tab=+t.dataset.t;render();}));
bindDrill();
if(typeof module==='undefined') load();
