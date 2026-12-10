const SR_SHEETS = ['SistemRujukan','P_SR_Kasus','P_DA_Registrasi','P_SEL_Sesi','P_PPDP_Profil','P_MYP_Profil'];
const S = {anak:[], sel:null, tab:1, f:{q:'',scn:'',urg:'',jns:'',st:'',sa:''}, sf:{scn:''}};

const $ = s => document.querySelector(s);
const esc = v => String(v==null?'':v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const norm = s => String(s||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g,'');
const pt = v => { const t=String(v==null?'':v).replace(/__/g,' - ').replace(/_/g,' ').trim(); return t.charAt(0).toUpperCase()+t.slice(1); };
const nm = a => a.nama || ('(nama belum terisi) '+(a.kode||''));
const uniq = a => [...new Set(a.filter(Boolean))].sort();
const txt = v => (v==null||v==='')?'-':esc(v);
const has = v => v!=null && String(v).trim()!=='';
function opts(arr,sel,all){ return '<option value="">'+all+'</option>'+arr.map(v=>'<option value="'+esc(v)+'"'+(v===sel?' selected':'')+'>'+esc(pt(v))+'</option>').join(''); }

async function api(sheets){
  const u = API_URL+'?sheets='+encodeURIComponent(sheets.join(','))+(TOKEN?'&token='+encodeURIComponent(TOKEN):'');
  const r = await fetch(u);
  const j = await r.json();
  if(!j.ok) throw new Error(j.error||'Gagal memuat data');
  return j.results||{};
}

const KODE_COLS = ['Kode_Anak','Kode_Anak_kupang','Kode_Anak_tts','Kode_Anak_banyuwangi','Kode_Anak_jember','Kode_Anak_situbondo','Kode_Anak_palu','Kode_Anak_sigi'];
const kodeOf = r => KODE_COLS.map(k=>r[k]).find(has) || '';
const rows = (R,k) => (R[k]&&R[k].ok)?(R[k].data||[]):[];

/* Satu baris SistemRujukan = satu rujukan anak. SCN dan CBR diambil dari P_SR_Kasus (by kode), nama anak dari form program lain. */
function buildAnak(R){
  const names = {};
  ['P_DA_Registrasi','P_SEL_Sesi','P_PPDP_Profil','P_MYP_Profil'].forEach(k=>rows(R,k).forEach(r=>{ if(r.Kode_Anak && r.Nama_Anak && !names[r.Kode_Anak]) names[r.Kode_Anak]=r.Nama_Anak; }));
  const kas = {}; rows(R,'P_SR_Kasus').forEach(r=>{ if(r.Kode_Anak) kas[r.Kode_Anak]=r; });
  return rows(R,'SistemRujukan').map(r=>{
    const kode = kodeOf(r), k = kas[kode]||{};
    return {
      kode:kode, nama:names[kode]||'', scn:k.SCN||k.Kabupaten||'', kab:k.Kabupaten||'', prov:k.Provinsi||'', cbr:k.CBR_Worker||'',
      sa:k.Status_Anak||r.Status_Anak||'', jns:r.jenis_layanan||'', urg:r.tingkat_urgensi||'', tuj:r.layanan_tujuan||'', st:r.status_rujukan||'',
      tglId:r.tanggal_identifikasi||'', tglRj:r.tanggal_rujukan||'', r:r
    };
  }).filter(a=>a.kode);
}

async function load(){
  if(!API_URL || API_URL.startsWith('PASTE')){ $('#main').innerHTML='<div class="state err">API_URL belum diisi (js/worker-data-awal-config.js).</div>'; $('#sync').textContent='Belum terhubung'; return; }
  try{
    const R = await api(SR_SHEETS);
    S.anak = buildAnak(R);
    S.anak.sort((x,y)=>String(y.tglRj).localeCompare(String(x.tglRj)) || nm(x).localeCompare(nm(y)));
    $('#sync').textContent = S.anak.length+' rujukan';
    render();
  }catch(e){ $('#main').innerHTML='<div class="state err">'+esc(e.message)+'</div>'; $('#sync').textContent='Gagal'; }
}

function filtered(){
  const f=S.f;
  return S.anak.filter(a=>(!f.q||norm(a.nama).includes(norm(f.q))||norm(a.kode).includes(norm(f.q)))
    &&(!f.scn||a.scn===f.scn)&&(!f.urg||a.urg===f.urg)&&(!f.jns||a.jns===f.jns)&&(!f.st||a.st===f.st)&&(!f.sa||a.sa===f.sa));
}
const urgBadge = u => u ? '<span class="badge'+(u==='segera'?' warn':(u==='prioritas'?'':' ok'))+'">'+esc(pt(u))+'</span>' : '';

function tab1(){
  const L=filtered(), f=S.f;
  let h='<div class="row"><input type="search" id="q" placeholder="Cari nama / kode" value="'+esc(f.q)+'">'
    +'<select id="fs">'+opts(uniq(S.anak.map(a=>a.scn)),f.scn,'Semua wilayah')+'</select>'
    +'<select id="fu">'+opts(uniq(S.anak.map(a=>a.urg)),f.urg,'Semua urgensi')+'</select>'
    +'<select id="fj">'+opts(uniq(S.anak.map(a=>a.jns)),f.jns,'Semua jenis layanan')+'</select>'
    +'<select id="ft">'+opts(uniq(S.anak.map(a=>a.st)),f.st,'Semua status rujukan')+'</select>'
    +'<select id="fa">'+opts(uniq(S.anak.map(a=>a.sa)),f.sa,'Anak baru dan lama')+'</select></div>'
    +'<div class="sub" style="margin-bottom:8px">'+L.length+' dari '+S.anak.length+' rujukan</div><div class="list">';
  if(!L.length) h+='<div class="state">Tidak ada rujukan yang cocok.</div>';
  L.forEach(a=>{
    const i=S.anak.indexOf(a);
    h+='<button class="item" data-i="'+i+'"><span class="nm">'+esc(nm(a))+'</span><span>'+urgBadge(a.urg)+'</span>'
      +'<span class="meta">'+esc(a.kode)+' · '+esc(a.scn||'-')+' · CBR: '+esc(pt(a.cbr)||'-')+'</span><span></span>'
      +'<span class="tags"><span class="meta">'+esc(pt(a.jns)||'-')+' → '+esc(pt(a.tuj)||'-')+' · '+esc(pt(a.st)||'-')+'</span></span></button>';
  });
  return h+'</div>';
}
function bind1(){
  const set=(id,k)=>{ const e=$(id); e.addEventListener(k==='q'?'input':'change',()=>{S.f[k]=e.value; const pos=e.selectionStart; render(); if(k==='q'){const n=$('#q'); n.focus(); n.setSelectionRange(pos,pos);} }); };
  set('#q','q');set('#fs','scn');set('#fu','urg');set('#fj','jns');set('#ft','st');set('#fa','sa');
  document.querySelectorAll('.item').forEach(b=>b.addEventListener('click',()=>{S.sel=+b.dataset.i;S.tab=2;render();}));
}

function field(l,v){ return '<tr><th style="width:38%">'+esc(l)+'</th><td>'+txt(v)+'</td></tr>'; }
function card(title,rows){ return '<div class="card" style="margin-bottom:12px"><h3>'+title+'</h3><div class="scroll"><table>'+rows+'</table></div></div>'; }
function tab2(){
  if(S.sel==null) return '<div class="state">Pilih rujukan dari tab Daftar Anak.</div>';
  const a=S.anak[S.sel], r=a.r;
  let h='<button class="back" id="back">← Kembali ke daftar</button>'
   +'<div class="card" style="margin-bottom:14px"><h3 style="font-size:18px">'+esc(nm(a))+'</h3>'
   +'<div class="sub">'+esc(a.kode)+' · '+esc(a.scn||'-')+' · CBR: '+esc(pt(a.cbr)||'-')+' · '+esc(pt(a.sa)||'-')+'</div></div>';
  h+=card('Identitas',field('Provinsi',a.prov)+field('Kabupaten',a.kab)+field('CBR Worker',pt(a.cbr))+field('Status anak',pt(a.sa)));
  h+=card('Kebutuhan layanan',field('Tanggal identifikasi',r.tanggal_identifikasi)+field('Jenis layanan',pt(r.jenis_layanan))+(has(r.jenis_layanan_lainnya)?field('Jenis layanan lainnya',r.jenis_layanan_lainnya):'')
    +field('Kategori kasus',pt(r.kategori_kasus))+field('Deskripsi kebutuhan',r.deskripsi_kebutuhan)+field('Tingkat urgensi',pt(r.tingkat_urgensi))+field('Alasan urgensi',r.alasan_urgensi));
  h+=card('Rujukan',field('Layanan tujuan',pt(r.layanan_tujuan))+(has(r.layanan_tujuan_lainnya)?field('Layanan tujuan lainnya',r.layanan_tujuan_lainnya):'')
    +field('Nama lembaga tujuan',r.nama_lembaga_tujuan)+field('Petugas penghubung',r.petugas_penghubung)+field('Langkah selanjutnya',r.langkah_selanjutnya)
    +field('Status rujukan',pt(r.status_rujukan))+field('Tanggal rujukan',r.tanggal_rujukan)+field('Catatan proses rujukan',r.catatan_proses_rujukan));
  h+=card('Hasil layanan',field('Akses layanan',pt(r.akses_layanan))+(has(r.alasan_tidak_akses)?field('Alasan tidak mengakses',r.alasan_tidak_akses):'')
    +field('Hasil layanan',r.hasil_layanan)+field('Dukungan lanjutan',pt(r.dukungan_lanjutan))+field('Jenis dukungan lanjutan',r.jenis_dukungan_lanjutan));
  h+=card('Persetujuan dan akses data',field('Informed consent',pt(r.informed_consent))+field('Pemberi persetujuan',r.pemberi_persetujuan)
    +(has(r.alasan_tanpa_consent)?field('Alasan tanpa consent',r.alasan_tanpa_consent):'')+field('Hak akses data',pt(r.hak_akses_data)));
  if(has(r.foto_surat_rujukan)||has(r.foto_pendukung)||has(r.lokasi)) h+=card('Lampiran',field('Foto surat rujukan',r.foto_surat_rujukan)+field('Foto pendukung',r.foto_pendukung)+field('Lokasi',r.lokasi));
  return h;
}
function bind2(){ const b=$('#back'); if(b) b.addEventListener('click',()=>{S.tab=1;render();}); }

function tab3(){
  const f=S.sf, L=S.anak.filter(a=>!f.scn||a.scn===f.scn);
  const cnt=k=>{ const o={}; L.forEach(a=>{const v=a[k]||''; o[v]=(o[v]||0)+1;}); return o; };
  const cr=(k)=>{ const o={}; L.forEach(a=>{const v=a.r[k]||''; o[v]=(o[v]||0)+1;}); return o; };
  const bar=(lbl,n,tot)=>'<div class="bar"><span>'+esc(lbl)+'</span><span><i style="width:'+(tot?n/tot*100:0)+'%"></i></span><span>'+n+'</span></div>';
  const grp=(title,o)=>'<div class="card"><h3>'+title+'</h3>'+Object.keys(o).sort((x,y)=>o[y]-o[x]).map(k=>bar(pt(k)||'-',o[k],L.length)).join('')+'</div>';
  const kpi=(n,l)=>'<div class="card kpi"><b>'+n+'</b><span>'+l+'</span></div>';
  let h='<div class="row"><select id="sc">'+opts(uniq(S.anak.map(a=>a.scn)),f.scn,'Semua wilayah')+'</select></div>'
   +'<div class="kpis">'+kpi(L.length,'rujukan')+kpi(L.filter(a=>a.urg==='segera').length,'urgensi segera')+kpi(L.filter(a=>a.urg==='prioritas').length,'urgensi prioritas')
   +kpi(L.filter(a=>a.st==='sudah_terhubung').length,'sudah terhubung')+kpi(L.filter(a=>a.r.akses_layanan==='ya').length,'sudah mengakses layanan')+kpi(L.filter(a=>a.r.dukungan_lanjutan==='ya').length,'butuh dukungan lanjutan')+'</div>';
  if(!L.length) return h+'<div class="state">Tidak ada data.</div>';
  h+='<div class="cols">'+grp('Per wilayah',cnt('scn'))+grp('Jenis layanan',cnt('jns'))+'</div>'
   +'<div class="cols">'+grp('Tingkat urgensi',cnt('urg'))+grp('Layanan tujuan',cnt('tuj'))+'</div>'
   +'<div class="cols">'+grp('Status rujukan',cnt('st'))+grp('Anak baru dan lama',cnt('sa'))+'</div>'
   +'<div class="cols">'+grp('Akses layanan',cr('akses_layanan'))+grp('Hak akses data',cr('hak_akses_data'))+'</div>';
  return h;
}
function bind3(){ const b=$('#sc'); if(b) b.addEventListener('change',()=>{S.sf.scn=b.value;render();}); }

function render(){
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',+t.dataset.t===S.tab));
  const m=$('#main');
  if(S.tab===1){m.innerHTML=tab1();bind1();}
  else if(S.tab===2){m.innerHTML=tab2();bind2();}
  else{m.innerHTML=tab3();bind3();}
}
document.querySelectorAll('.tab').forEach(t=>t.addEventListener('click',()=>{S.tab=+t.dataset.t;render();}));
if(typeof module==='undefined') load();
