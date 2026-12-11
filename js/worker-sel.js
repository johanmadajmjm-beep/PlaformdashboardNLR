const SEL_SHEETS = ['SEL_CheckMyTree'];
const ASP = [{k:'akarku',n:'Akarku',a:1,b:12},{k:'batangku',n:'Batangku',a:13,b:16},{k:'hutanku',n:'Hutanku',a:17,b:18},{k:'buah_buahku',n:'Buah-buahku',a:19,b:21},{k:'pohon_kehidupanku',n:'Pohon Kehidupanku',a:22,b:26}];
const S = {anak:[], sel:null, tab:1, f:{q:'',cbr:'',tahap:'',kat:''}, sf:{cbr:'',tahap:''}};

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
const f1 = v => v==null?'-':v.toFixed(2);
function opts(arr,sel,all,lbl){ return '<option value="">'+all+'</option>'+arr.map(v=>'<option value="'+esc(v)+'"'+(v===sel?' selected':'')+'>'+esc(lbl?lbl(v):pt(v))+'</option>').join(''); }
function katBadge(k){ return k==='Tinggi'?'<span class="badge ok">Tinggi</span>':(k==='Sedang'?'<span class="badge">Sedang</span>':(k?'<span class="badge warn">'+esc(k)+'</span>':'<span class="badge warn">-</span>')); }

async function api(sheets){
  const u = API_URL+'?sheets='+encodeURIComponent(sheets.join(','))+(TOKEN?'&token='+encodeURIComponent(TOKEN):'');
  const r = await fetch(u);
  const j = await r.json();
  if(!j.ok) throw new Error(j.error||'Gagal memuat data');
  return j.results||{};
}

/* Rata-rata dihitung ulang dari skor dan jumlah item terisi: kolom rata_rata_* di sheet terbaca sebagai tanggal oleh Google Sheets. */
function buildAnak(R){
  const rows = (R.SEL_CheckMyTree&&R.SEL_CheckMyTree.ok)?(R.SEL_CheckMyTree.data||[]):[];
  return rows.filter(r=>r.kode_anak||r.nama_anak).map(r=>{
    const asp = ASP.map(x=>{
      let n=0; for(let i=x.a;i<=x.b;i++) if(num(r['pernyataan_'+i])!==null) n++;
      const sk=num(r['skor_'+x.k]);
      return {k:x.k,n:x.n,item:n,total:x.b-x.a+1,skor:sk,rata:(sk!==null&&n)?sk/n:null,kat:r['kategori_'+x.k]||'',aspek:r['aspek_'+x.k]||'',refleksi:r['refleksi_'+x.k]||''};
    });
    const st=num(r.skor_total), ji=num(r.jumlah_item_diisi);
    return {kode:r.kode_anak||'',nama:r.nama_anak||'',cbr:r.cbr_worker||'',tahap:r.tahapan_sel||'',sesi:r.nomor_sesi_sel,tgl:r.tanggal_pengukuran||'',
      skor:st,item:ji,rata:(st!==null&&ji)?st/ji:null,kat:r.kategori_total||'',asp:asp,r:r};
  });
}

async function load(){
  if(!API_URL || API_URL.startsWith('PASTE')){ $('#main').innerHTML='<div class="state err">API_URL belum diisi (js/worker-data-awal-config.js).</div>'; $('#sync').textContent='Belum terhubung'; return; }
  try{
    const R = await api(SEL_SHEETS);
    S.anak = buildAnak(R);
    S.anak.sort((x,y)=>nm(x).localeCompare(nm(y)));
    $('#sync').textContent = S.anak.length+' anak dalam SEL Check My Tree';
    render();
  }catch(e){ $('#main').innerHTML='<div class="state err">'+esc(e.message)+'</div>'; $('#sync').textContent='Gagal'; }
}

function filtered(){
  const f=S.f;
  return S.anak.filter(a=>(!f.q||norm(a.nama).includes(norm(f.q))||norm(a.kode).includes(norm(f.q)))&&(!f.cbr||a.cbr===f.cbr)&&(!f.tahap||a.tahap===f.tahap)&&(!f.kat||a.kat===f.kat));
}

function tab1(){
  const L=filtered(), f=S.f;
  let h='<div class="row"><input type="search" id="q" placeholder="Cari nama / kode" value="'+esc(f.q)+'">'
    +'<select id="ft">'+opts(uniq(S.anak.map(a=>a.tahap)),f.tahap,'Semua tahapan')+'</select>'
    +'<select id="fk">'+opts(uniq(S.anak.map(a=>a.kat)),f.kat,'Semua kategori',v=>v)+'</select>'
    +'<select id="fc">'+opts(uniq(S.anak.map(a=>a.cbr)),f.cbr,'Semua CBR Worker')+'</select></div>'
    +'<div class="sub" style="margin-bottom:8px">'+L.length+' dari '+S.anak.length+' anak</div><div class="list">';
  if(!L.length) h+='<div class="state">Tidak ada anak yang cocok.</div>';
  L.forEach(a=>{
    const i=S.anak.indexOf(a);
    h+='<button class="item" data-i="'+i+'"><span class="nm">'+esc(nm(a))+'</span><span>'+katBadge(a.kat)+'</span>'
      +'<span class="meta">'+esc(a.kode)+' · CBR: '+esc(pt(a.cbr)||'-')+'</span><span></span>'
      +'<span class="tags"><span class="meta">Tahap '+esc(pt(a.tahap)||'-')+' · sesi '+txt(a.sesi)+' · skor total '+txt(a.skor)+' · rata-rata '+f1(a.rata)+'</span></span></button>';
  });
  return h+'</div>';
}
function bind1(){
  const set=(id,k)=>{ const e=$(id); e.addEventListener(k==='q'?'input':'change',()=>{S.f[k]=e.value; const pos=e.selectionStart; render(); if(k==='q'){const n=$('#q'); n.focus(); n.setSelectionRange(pos,pos);} }); };
  set('#q','q');set('#ft','tahap');set('#fk','kat');set('#fc','cbr');
  document.querySelectorAll('.item').forEach(b=>b.addEventListener('click',()=>{S.sel=+b.dataset.i;S.tab=2;render();}));
}

function field(l,v){ return '<tr><th style="width:38%">'+esc(l)+'</th><td>'+txt(v)+'</td></tr>'; }
const PNY=["Saya merasa aman di antara para pemuda/sebaya di kelompok Pembelajaran Sosial dan Emosional saya.", "Saya mampu menceritakan kisah tentang siapa saya dan bagaimana saya mendapatkan disabilitas saya.", "Saya lebih dari sekadar disabilitas saya.", "Saya merasa bangga dengan kekuatan yang saya miliki.", "Saya bisa meminta bantuan saat membutuhkannya.", "Saya tahu apa yang penting bagi saya dalam hidup.", "Saya tahu bagaimana menetapkan tujuan untuk diri saya sendiri.", "Saya menyadari emosi saya.", "Tidak apa-apa bagi saya untuk mengungkapkan emosi saya (tanpa menyakiti orang lain).", "Saya tahu bagaimana menenangkan diri saat dibutuhkan.", "Saya bisa mempertanyakan pikiran-pikiran negatif saya.", "Saya dapat memilih reaksi saya terhadap hal-hal yang terjadi dalam hidup saya.", "Saya merasa percaya diri berbicara dengan orang yang tidak saya kenal.", "Saya tahu bagaimana mengambil keputusan sendiri.", "Saya memahami bahwa setiap orang memiliki pandangan yang berbeda.", "Saya merasa nyaman bekerja sama dengan orang lain.", "Saat ini saya aktif berpartisipasi dalam kegiatan komunitas.", "Saya merasa diterima di komunitas saya.", "Saya tahu bagaimana cara merefleksikan kemajuan saya.", "Saya merasa puas dengan kemajuan yang saya capai.", "Saya mampu menghadapi tantangan.", "Secara keseluruhan, saya merasa bahagia dengan kehidupan saya saat ini.", "Saya merasa percaya diri untuk mendapatkan pekerjaan atau menjalankan bisnis sendiri.", "Saya menerima bahwa saya memiliki disabilitas.", "Aku mencintai diriku sendiri.", "Saya optimis tentang masa depan saya."];const PLBL={1:'Sangat tidak setuju',2:'Tidak setuju',3:'Tidak punya pendapat',4:'Setuju',5:'Sangat setuju'};function pnyCard(r){let t='<tr><th>No</th><th>Pernyataan</th><th>Jawaban</th></tr>';ASP.forEach(x=>{t+='<tr><th colspan="3">'+esc(x.n)+'</th></tr>';for(let i=x.a;i<=x.b;i++){const v=r['pernyataan_'+i];t+='<tr><td>'+i+'</td><td>'+esc(PNY[i-1])+'</td><td>'+(has(v)?esc(v)+' · '+esc(PLBL[+v]||''):'-')+'</td></tr>';}});return '<div class="card" style="margin-bottom:12px"><h3>Jawaban per pernyataan</h3><div class="scroll"><table>'+t+'</table></div></div>';}function tab2(){
  if(S.sel==null) return '<div class="state">Pilih anak dari tab Daftar Anak.</div>';
  const a=S.anak[S.sel], r=a.r;
  let h='<button class="back" id="back">← Kembali ke daftar</button>'
   +'<div class="card" style="margin-bottom:14px"><h3 style="font-size:18px">'+esc(nm(a))+' '+katBadge(a.kat)+'</h3>'
   +'<div class="sub">'+esc(a.kode)+' · CBR: '+esc(pt(a.cbr)||'-')+' · tahap '+esc(pt(a.tahap)||'-')+' · sesi '+txt(a.sesi)+' · '+txt(a.tgl)+'</div></div>';
  h+='<div class="card" style="margin-bottom:12px"><h3>Profil</h3><div class="scroll"><table>'+field('Jenis kelamin',pt(r.jenis_kelamin))+field('Usia',r.usia_anak)+field('Jenis disabilitas',pt(r.jenis_disabilitas))+field('Desa / kelurahan',r.desa_kelurahan)+field('Fasilitator SEL',r.fasilitator_sel)+field('Status anak',pt(r.status_anak))+'</table></div></div>';
  h+='<div class="card" style="margin-bottom:12px"><h3>Skor per aspek</h3><div class="scroll"><table><tr><th>Aspek</th><th>Item terisi</th><th>Skor</th><th>Rata-rata</th><th>Kategori</th></tr>'
   +a.asp.map(x=>'<tr><td>'+esc(x.n)+'</td><td>'+x.item+'/'+x.total+'</td><td>'+txt(x.skor)+'</td><td>'+f1(x.rata)+'</td><td>'+katBadge(x.kat)+'</td></tr>').join('')
   +'<tr><th>Total</th><th>'+txt(a.item)+'</th><th>'+txt(a.skor)+'</th><th>'+f1(a.rata)+'</th><th>'+katBadge(a.kat)+'</th></tr></table></div></div>';
  h+=pnyCard(r);h+='<div class="card" style="margin-bottom:12px"><h3>Aspek dan refleksi</h3><div class="scroll"><table>'+a.asp.map(x=>field(x.n+' - aspek',pt(x.aspek))+field(x.n+' - refleksi',x.refleksi)).join('')+'</table></div></div>';
  h+='<div class="card" style="margin-bottom:12px"><h3>Refleksi akhir anak</h3><div class="scroll"><table>'+field('Perubahan signifikan',r.perubahan_signifikan)+field('Dukungan yang membantu',r.dukungan_membantu)+field('Area pengembangan',r.area_pengembangan)+field('Pesan untuk diri sendiri',r.pesan_untuk_diri_sendiri)+'</table></div></div>';
  h+='<div class="card"><h3>Fasilitator</h3><div class="scroll"><table>'+field('Catatan fasilitator',r.catatan_fasilitator)+field('Rekomendasi',r.rekomendasi_fasilitator)+'</table></div></div>';
  return h;
}
function bind2(){ const b=$('#back'); if(b) b.addEventListener('click',()=>{S.tab=1;render();}); }

function tab3(){
  const f=S.sf, L=S.anak.filter(a=>(!f.cbr||a.cbr===f.cbr)&&(!f.tahap||a.tahap===f.tahap));
  const bar=(lbl,n,tot)=>'<div class="bar"><span>'+esc(lbl)+'</span><span><i style="width:'+(tot?n/tot*100:0)+'%"></i></span><span>'+n+'</span></div>';
  const kc={}; L.forEach(a=>{const k=a.kat||'-'; kc[k]=(kc[k]||0)+1;});
  let h='<div class="row"><select id="st">'+opts(uniq(S.anak.map(a=>a.tahap)),f.tahap,'Semua tahapan')+'</select><select id="sc">'+opts(uniq(S.anak.map(a=>a.cbr)),f.cbr,'Semua CBR Worker')+'</select></div>'
   +'<div class="kpis"><div class="card kpi"><b>'+L.length+'</b><span>anak</span></div>'
   +'<div class="card kpi"><b>'+f1(avg(L.map(a=>a.rata)))+'</b><span>rata-rata total</span></div>'
   +'<div class="card kpi"><b>'+L.filter(a=>a.kat==='Tinggi').length+'</b><span>kategori tinggi</span></div>'
   +'<div class="card kpi"><b>'+L.filter(a=>a.kat==='Rendah').length+'</b><span>kategori rendah</span></div></div>';
  if(!L.length) return h+'<div class="state">Tidak ada data.</div>';
  h+='<div class="cols"><div class="card"><h3>Kategori total</h3>'+Object.keys(kc).sort().map(k=>bar(k,kc[k],L.length)).join('')+'</div>'
   +'<div class="card"><h3>Rata-rata per aspek</h3><div class="scroll"><table><tr><th>Aspek</th><th>Anak terisi</th><th>Rata-rata</th></tr>'
   +ASP.map((x,i)=>{ const v=L.map(a=>a.asp[i].rata).filter(z=>z!==null); return '<tr><td>'+esc(x.n)+'</td><td>'+v.length+'</td><td>'+f1(avg(v))+'</td></tr>'; }).join('')+'</table></div></div>'
   +'<div class="card"><h3>Per tahapan</h3><div class="scroll"><table><tr><th>Tahapan</th><th>Anak</th><th>Rata-rata total</th></tr>'
   +uniq(L.map(a=>a.tahap)).map(t=>{ const x=L.filter(a=>a.tahap===t); return '<tr><td>'+esc(pt(t))+'</td><td>'+x.length+'</td><td>'+f1(avg(x.map(a=>a.rata)))+'</td></tr>'; }).join('')+'</table></div></div></div>';
  return h;
}
function bind3(){
  const a=$('#st'); if(a) a.addEventListener('change',()=>{S.sf.tahap=a.value;render();});
  const b=$('#sc'); if(b) b.addEventListener('change',()=>{S.sf.cbr=b.value;render();});
}

function render(){
  document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',+t.dataset.t===S.tab));
  const m=$('#main');
  if(S.tab===1){m.innerHTML=tab1();bind1();}
  else if(S.tab===2){m.innerHTML=tab2();bind2();}
  else{m.innerHTML=tab3();bind3();}
}
var NOTE_HTML='<div class="card skor-note" style="margin-bottom:12px"><h3>Cara membaca skor</h3><div class="sub">Setiap pernyataan dijawab skala 1-5: 1 = sangat tidak setuju, 2 = tidak setuju, 3 = tidak punya pendapat, 4 = setuju, 5 = sangat setuju.<br>Skor = jumlah jawaban per aspek (Akarku, Batangku, Hutanku, Buah-Buahku, Pohon Kehidupanku). Rata-rata = skor dibagi jumlah item terisi (23 item pada tahap awal, 26 pada tahap tengah dan akhir).<br>Kategori dari rata-rata: 3,6 atau lebih = Tinggi, 2,6 sampai di bawah 3,6 = Sedang, di bawah 2,6 = Rendah.</div></div>';
(function(){var r0=render;render=function(){r0();var m=$('#main');if(m&&!m.querySelector('.skor-note')) m.insertAdjacentHTML('afterbegin',NOTE_HTML);};})();
document.querySelectorAll('.tab').forEach(t=>t.addEventListener('click',()=>{S.tab=+t.dataset.t;render();}));
if(typeof module==='undefined') load();
