const PP_SHEETS = ['PPDP_KUBIK'];
const S = {anak:[], sel:null, tab:1, f:{q:'',cbr:'',jk:''}, sf:{cbr:''}};

const $ = s => document.querySelector(s);
const esc = v => String(v==null?'':v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const norm = s => String(s||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g,'');
const pt = v => { const t=String(v==null?'':v).replace(/__/g,' - ').replace(/_/g,' ').trim(); return t.charAt(0).toUpperCase()+t.slice(1); };
const nm = a => a.nama || ('(nama belum terisi) '+(a.kode||''));
const uniq = a => [...new Set(a.filter(Boolean))].sort();
const txt = v => (v==null||v==='')?'-':esc(v);
const has = v => v!=null && String(v).trim()!=='';
function opts(arr,sel,all,lbl){ return '<option value="">'+all+'</option>'+arr.map(v=>'<option value="'+esc(v)+'"'+(v===sel?' selected':'')+'>'+esc(lbl?lbl(v):pt(v))+'</option>').join(''); }

async function api(sheets){
  const u = API_URL+'?sheets='+encodeURIComponent(sheets.join(','))+(TOKEN?'&token='+encodeURIComponent(TOKEN):'');
  const r = await fetch(u);
  const j = await r.json();
  if(!j.ok) throw new Error(j.error||'Gagal memuat data');
  return j.results||{};
}

/* Satu baris PPDP_KUBIK = satu anak. */
function buildAnak(R){
  const rows = (R.PPDP_KUBIK&&R.PPDP_KUBIK.ok)?(R.PPDP_KUBIK.data||[]):[];
  return rows.filter(r=>r.kode_anak||r.nama_anak).map(r=>({
    kode:r.kode_anak||'', nama:r.nama_anak||'', cbr:r.cbr_worker||'', jk:String(r.jenis_kelamin||'').toLowerCase(),
    impian:r.impian_pekerjaan||'', program:r.nama_program||'',
    tujuan:[1,2,3].map(i=>({t:r['tujuan_'+i],l:r['langkah_'+i]})).filter(x=>has(x.t)||has(x.l)),
    why:[1,2,3,4,5].map(i=>r['why_'+i]).filter(has),
    log:has(r.log_aksi)||has(r.log_hasil)||has(r.log_pikiran)||has(r.log_perasaan)||has(r.log_komentar)||has(r.log_tindak_lanjut),
    r:r}));
}

async function load(){
  if(!API_URL || API_URL.startsWith('PASTE')){ $('#main').innerHTML='<div class="state err">API_URL belum diisi (js/worker-data-awal-config.js).</div>'; $('#sync').textContent='Belum terhubung'; return; }
  try{
    const R = await api(PP_SHEETS);
    S.anak = buildAnak(R);
    S.anak.sort((x,y)=>nm(x).localeCompare(nm(y)));
    $('#sync').textContent = S.anak.length+' anak dalam PPDP KUBIK';
    render();
  }catch(e){ $('#main').innerHTML='<div class="state err">'+esc(e.message)+'</div>'; $('#sync').textContent='Gagal'; }
}

function filtered(){
  const f=S.f;
  return S.anak.filter(a=>(!f.q||norm(a.nama).includes(norm(f.q))||norm(a.kode).includes(norm(f.q)))&&(!f.cbr||a.cbr===f.cbr)&&(!f.jk||a.jk===f.jk));
}

function tab1(){
  const L=filtered(), f=S.f;
  let h='<div class="row"><input type="search" id="q" placeholder="Cari nama / kode" value="'+esc(f.q)+'">'
    +'<select id="fj">'+opts(uniq(S.anak.map(a=>a.jk)),f.jk,'Semua jenis kelamin')+'</select>'
    +'<select id="fc">'+opts(uniq(S.anak.map(a=>a.cbr)),f.cbr,'Semua CBR Worker')+'</select></div>'
    +'<div class="sub" style="margin-bottom:8px">'+L.length+' dari '+S.anak.length+' anak</div><div class="list">';
  if(!L.length) h+='<div class="state">Tidak ada anak yang cocok.</div>';
  L.forEach(a=>{
    const i=S.anak.indexOf(a);
    h+='<button class="item" data-i="'+i+'"><span class="nm">'+esc(nm(a))+'</span><span>'+(a.jk?'<span class="badge">'+esc(pt(a.jk))+'</span>':'')+'</span>'
      +'<span class="meta">'+esc(a.kode)+' · CBR: '+esc(pt(a.cbr)||'-')+'</span><span></span>'
      +'<span class="tags"><span class="meta">Impian: '+txt(a.impian)+' · '+a.tujuan.length+' tujuan</span></span></button>';
  });
  return h+'</div>';
}
function bind1(){
  const set=(id,k)=>{ const e=$(id); e.addEventListener(k==='q'?'input':'change',()=>{S.f[k]=e.value; const pos=e.selectionStart; render(); if(k==='q'){const n=$('#q'); n.focus(); n.setSelectionRange(pos,pos);} }); };
  set('#q','q');set('#fj','jk');set('#fc','cbr');
  document.querySelectorAll('.item').forEach(b=>b.addEventListener('click',()=>{S.sel=+b.dataset.i;S.tab=2;render();}));
}

function field(l,v){ return '<tr><th style="width:38%">'+esc(l)+'</th><td>'+txt(v)+'</td></tr>'; }
function card(title,rows){ return '<div class="card" style="margin-bottom:12px"><h3>'+title+'</h3><div class="scroll"><table>'+rows+'</table></div></div>'; }
function tab2(){
  if(S.sel==null) return '<div class="state">Pilih anak dari tab Daftar Anak.</div>';
  const a=S.anak[S.sel], r=a.r;
  let h='<button class="back" id="back">← Kembali ke daftar</button>'
   +'<div class="card" style="margin-bottom:14px"><h3 style="font-size:18px">'+esc(nm(a))+'</h3>'
   +'<div class="sub">'+esc(a.kode)+' · CBR: '+esc(pt(a.cbr)||'-')+' · '+esc(r.nama_program||'-')+'</div></div>';
  h+=card('Profil',field('Jenis kelamin',pt(r.jenis_kelamin))+field('Tempat, tanggal lahir',r.tempat_tanggal_lahir)+field('Alamat / lembaga',r.alamat_lembaga)+field('No. telepon',r.no_telp)
    +field('Nama caregiver',r.nama_caregiver)+field('Nomor caregiver',r.nomor_caregiver)+field('Nama mentor',r.nama_mentor)+field('Nomor mentor',r.nomor_mentor)
    +field('Nama fasilitator',r.nama_fasilitator)+field('Organisasi mitra',r.organisasi_mitra)+field('Informasi medis',r.informasi_medis)
    +field('Latar belakang pendidikan',r.latar_belakang_pendidikan)+field('Nomor kartu disabilitas',r.nomor_kartu_disabilitas)+field('Informasi penting lainnya',r.informasi_penting_lainnya));
  h+=card('Impian',field('Impian pekerjaan',r.impian_pekerjaan)+field('Visi tanpa hambatan',r.visi_tanpa_hambatan)
    +[1,2,3,4,5].map(i=>field('Mengapa '+i,r['why_'+i])).join('')+field('Visualisasi impian',r.visualisasi_impian));
  h+=card('Tujuan dan langkah',[1,2,3].map(i=>field('Tujuan '+i,r['tujuan_'+i])+field('Langkah '+i,r['langkah_'+i])).join(''));
  h+=card('Peta jalanku: di atas permukaan',field('Tindakan',r.atas_permukaan_tindakan)+field('Rayakan',r.atas_permukaan_rayakan)+field('Tantangan',r.atas_permukaan_tantangan)+field('Akuntabel',r.atas_permukaan_akuntabel));
  h+=card('Peta jalanku: di bawah permukaan',field('Pikiran',r.bawah_permukaan_pikiran)+field('Rayakan',r.bawah_permukaan_rayakan)+field('Tantangan',r.bawah_permukaan_tantangan)+field('Akuntabel',r.bawah_permukaan_akuntabel));
  h+=card('Komitmen',field('Komitmen saya',r.komitmen_saya)+field('Tanggal komitmen',r.tanggal_komitmen));
  if(a.log) h+=card('Logbook',field('Tanggal',r.tanggal_logbook)+field('Diperbarui oleh',r.diperbaharui_oleh)+field('Aksi',r.log_aksi)+field('Hasil',r.log_hasil)+field('Pikiran',r.log_pikiran)+field('Perasaan',r.log_perasaan)+field('Komentar',r.log_komentar)+field('Tindak lanjut',r.log_tindak_lanjut));
  else h+='<div class="card"><h3>Logbook</h3><div class="state">Belum ada data logbook.</div></div>';
  return h;
}
function bind2(){ const b=$('#back'); if(b) b.addEventListener('click',()=>{S.tab=1;render();}); }

function tab3(){
  const f=S.sf, L=S.anak.filter(a=>!f.cbr||a.cbr===f.cbr);
  const cnt=k=>{ const o={}; L.forEach(a=>{const v=a[k]||''; o[v]=(o[v]||0)+1;}); return o; };
  const bar=(lbl,n,tot)=>'<div class="bar"><span>'+esc(lbl)+'</span><span><i style="width:'+(tot?n/tot*100:0)+'%"></i></span><span>'+n+'</span></div>';
  const jk=cnt('jk'), cb=cnt('cbr');
  let h='<div class="row"><select id="sc">'+opts(uniq(S.anak.map(a=>a.cbr)),f.cbr,'Semua CBR Worker')+'</select></div>'
   +'<div class="kpis"><div class="card kpi"><b>'+L.length+'</b><span>anak</span></div>'
   +'<div class="card kpi"><b>'+L.filter(a=>has(a.impian)).length+'</b><span>impian terisi</span></div>'
   +'<div class="card kpi"><b>'+L.filter(a=>a.tujuan.length>=3).length+'</b><span>3 tujuan lengkap</span></div>'
   +'<div class="card kpi"><b>'+L.filter(a=>has(a.r.komitmen_saya)).length+'</b><span>komitmen terisi</span></div>'
   +'<div class="card kpi"><b>'+L.filter(a=>a.log).length+'</b><span>logbook terisi</span></div></div>';
  if(!L.length) return h+'<div class="state">Tidak ada data.</div>';
  h+='<div class="cols"><div class="card"><h3>Jenis kelamin</h3>'+Object.keys(jk).sort().map(k=>bar(pt(k)||'-',jk[k],L.length)).join('')+'</div>'
   +'<div class="card"><h3>Per CBR Worker</h3>'+Object.keys(cb).sort().map(k=>bar(pt(k)||'-',cb[k],L.length)).join('')+'</div></div>';
  return h;
}
function bind3(){ const b=$('#sc'); if(b) b.addEventListener('change',()=>{S.sf.cbr=b.value;render();}); }

function render(){
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',+t.dataset.t===S.tab));
  const m=$('#main');
  if(S.tab===1){m.innerHTML=tab1();bind1();}
  else if(S.tab===2){m.innerHTML=tab2();bind2();}
  else{m.innerHTML=tab3();bind3();}
}
document.querySelectorAll('.tab').forEach(t=>t.addEventListener('click',()=>{S.tab=+t.dataset.t;render();}));
if(typeof module==='undefined') load();
