const ME_SHEETS = ['P_MYP_Profil','P_MYP_Evaluasi'];
const S = {anak:[], sel:null, tab:1, f:{q:'',scn:'',cbr:'',jns:''}, sf:{scn:'',cbr:''}};

const $ = s => document.querySelector(s);
const esc = v => String(v==null?'':v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const norm = s => String(s||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g,'');
const pt = v => { const t=String(v==null?'':v).replace(/__/g,' - ').replace(/_/g,' ').trim(); return t.charAt(0).toUpperCase()+t.slice(1); };
const nm = a => a.nama || ('(nama belum terisi) '+(a.kode||''));
const uniq = a => [...new Set(a.filter(Boolean))].sort();
const txt = v => (v==null||v==='')?'-':esc(v);
const JNS = ['Menengah','Akhir'];
function opts(arr,sel,all,lbl){ return '<option value="">'+all+'</option>'+arr.map(v=>'<option value="'+esc(v)+'"'+(v===sel?' selected':'')+'>'+esc(lbl?lbl(v):pt(v))+'</option>').join(''); }

async function api(sheets){
  const u = API_URL+'?sheets='+encodeURIComponent(sheets.join(','))+(TOKEN?'&token='+encodeURIComponent(TOKEN):'');
  const r = await fetch(u);
  const j = await r.json();
  if(!j.ok) throw new Error(j.error||'Gagal memuat data');
  return j.results||{};
}

function buildAnak(R){
  const rows = k => (R[k]&&R[k].ok)?(R[k].data||[]):[];
  const prof = {}; rows('P_MYP_Profil').forEach(r=>{ if(r.Kode_Anak) prof[r.Kode_Anak]=r; });
  const ev = {}; rows('P_MYP_Evaluasi').forEach(r=>{ if(r.Kode_Anak) (ev[r.Kode_Anak]=ev[r.Kode_Anak]||[]).push(r); });
  return uniq(Object.keys(prof).concat(Object.keys(ev))).map(k=>{
    const p=prof[k]||{}, e=(ev[k]||[]), f=e[0]||{};
    const by={}; JNS.forEach(j=>{ by[j]=e.filter(x=>x.Jenis_Evaluasi===j).sort((x,y)=>(+x.Tujuan_Ke||0)-(+y.Tujuan_Ke||0)); });
    return {kode:k,nama:p.Nama_Anak||f.Nama_Anak||'',scn:p.SCN||f.SCN||'',cbr:p.CBR_Worker||f.CBR_Worker||'',by:by,n:e.length,
      jns:JNS.filter(j=>by[j].length),tgl:{Menengah:(by.Menengah[0]||{}).Tanggal_Evaluasi||'',Akhir:(by.Akhir[0]||{}).Tanggal_Evaluasi||''}};
  });
}

async function load(){
  if(!API_URL || API_URL.startsWith('PASTE')){ $('#main').innerHTML='<div class="state err">API_URL belum diisi (js/worker-data-awal-config.js).</div>'; $('#sync').textContent='Belum terhubung'; return; }
  try{
    const R = await api(ME_SHEETS);
    S.anak = buildAnak(R);
    S.anak.sort((x,y)=>nm(x).localeCompare(nm(y)));
    $('#sync').textContent = S.anak.length+' anak · '+S.anak.filter(a=>a.jns.length).length+' sudah dievaluasi';
    render();
  }catch(e){ $('#main').innerHTML='<div class="state err">'+esc(e.message)+'</div>'; $('#sync').textContent='Gagal'; }
}

function filtered(){
  const f=S.f;
  return S.anak.filter(a=>(!f.q||norm(a.nama).includes(norm(f.q))||norm(a.kode).includes(norm(f.q)))&&(!f.scn||a.scn===f.scn)&&(!f.cbr||a.cbr===f.cbr)&&(!f.jns||a.jns.includes(f.jns)));
}

function tab1(){
  const L=filtered(), f=S.f;
  let h='<div class="row"><input type="search" id="q" placeholder="Cari nama / kode" value="'+esc(f.q)+'">'
    +'<select id="fj">'+opts(JNS,f.jns,'Semua jenis evaluasi')+'</select>'
    +'<select id="fs">'+opts(uniq(S.anak.map(a=>a.scn)),f.scn,'Semua SCN')+'</select>'
    +'<select id="fc">'+opts(uniq(S.anak.map(a=>a.cbr)),f.cbr,'Semua CBR Worker')+'</select></div>'
    +'<div class="sub" style="margin-bottom:8px">'+L.length+' dari '+S.anak.length+' anak</div><div class="list">';
  if(!L.length) h+='<div class="state">Tidak ada anak yang cocok.</div>';
  L.forEach(a=>{
    const i=S.anak.indexOf(a);
    h+='<button class="item" data-i="'+i+'"><span class="nm">'+esc(nm(a))+'</span><span>'+(a.jns.length?a.jns.map(j=>'<span class="badge ok">'+j+'</span>').join(' '):'<span class="badge warn">Belum evaluasi</span>')+'</span>'
      +'<span class="meta">'+esc(a.kode)+' · '+esc(a.scn||'-')+' · CBR: '+esc(pt(a.cbr)||'-')+'</span><span></span>'
      +'<span class="tags"><span class="meta">Menengah: '+txt(a.tgl.Menengah)+' · Akhir: '+txt(a.tgl.Akhir)+'</span></span></button>';
  });
  return h+'</div>';
}
function bind1(){
  const set=(id,k)=>{ const e=$(id); e.addEventListener(k==='q'?'input':'change',()=>{S.f[k]=e.value; const pos=e.selectionStart; render(); if(k==='q'){const n=$('#q'); n.focus(); n.setSelectionRange(pos,pos);} }); };
  set('#q','q');set('#fj','jns');set('#fs','scn');set('#fc','cbr');
  document.querySelectorAll('.item').forEach(b=>b.addEventListener('click',()=>{S.sel=+b.dataset.i;S.tab=2;render();}));
}

function field(l,v){ return '<tr><th style="width:38%">'+esc(l)+'</th><td>'+txt(v)+'</td></tr>'; }
function tab2(){
  if(S.sel==null) return '<div class="state">Pilih anak dari tab Daftar Anak.</div>';
  const a=S.anak[S.sel];
  let h='<button class="back" id="back">← Kembali ke daftar</button>'
   +'<div class="card" style="margin-bottom:14px"><h3 style="font-size:18px">'+esc(nm(a))+'</h3>'
   +'<div class="sub">'+esc(a.kode)+' · '+esc(a.scn||'-')+' · CBR: '+esc(pt(a.cbr)||'-')+'</div></div>';
  if(!a.n) return h+'<div class="state">Belum ada evaluasi MYP untuk anak ini.</div>';
  JNS.forEach(j=>{
    const t=a.by[j];
    if(!t.length){ h+='<div class="card" style="margin-bottom:12px"><h3>Evaluasi '+j.toLowerCase()+'</h3><div class="state">Belum ada.</div></div>'; return; }
    h+='<div class="sub" style="margin:8px 0">Evaluasi '+j.toLowerCase()+' · '+txt(a.tgl[j])+'</div>';
    t.forEach(x=>{
      h+='<div class="card" style="margin-bottom:12px"><h3>'+j+' · Tujuan '+esc(x.Tujuan_Ke)+'</h3><div class="scroll"><table>'
       +field('Cara mencapai tujuan',x.Cara_Mencapai)+field('Apa yang berubah',x.Perubahan)+field('Penyebab perubahan',x.Penyebab_Perubahan)+field('Saran',x.Saran)
       +'</table></div></div>';
    });
  });
  return h;
}
function bind2(){ const b=$('#back'); if(b) b.addEventListener('click',()=>{S.tab=1;render();}); }

function groupTable(L,key,title){
  const ks=uniq(L.map(a=>a[key]));
  return '<div class="card"><h3>'+title+'</h3><div class="scroll"><table><tr><th>'+esc(title.replace('Per ',''))+'</th><th>Anak</th><th>Eval. menengah</th><th>Eval. akhir</th></tr>'
   +ks.map(k=>{ const x=L.filter(a=>a[key]===k);
     return '<tr><td>'+esc(pt(k))+'</td><td>'+x.length+'</td><td>'+x.filter(a=>a.jns.includes('Menengah')).length+'</td><td>'+x.filter(a=>a.jns.includes('Akhir')).length+'</td></tr>'; }).join('')
   +'</table></div></div>';
}
function tab3(){
  const f=S.sf;
  const L=S.anak.filter(a=>(!f.scn||a.scn===f.scn)&&(!f.cbr||a.cbr===f.cbr));
  const m=L.filter(a=>a.jns.includes('Menengah')).length, k=L.filter(a=>a.jns.includes('Akhir')).length, both=L.filter(a=>a.jns.length===2).length;
  let h='<div class="row"><select id="ss">'+opts(uniq(S.anak.map(a=>a.scn)),f.scn,'Semua SCN')+'</select><select id="sc">'+opts(uniq(S.anak.map(a=>a.cbr)),f.cbr,'Semua CBR Worker')+'</select></div>'
   +'<div class="kpis"><div class="card kpi"><b>'+L.length+'</b><span>anak</span></div>'
   +'<div class="card kpi"><b>'+m+'</b><span>evaluasi menengah</span></div>'
   +'<div class="card kpi"><b>'+k+'</b><span>evaluasi akhir</span></div>'
   +'<div class="card kpi"><b>'+both+'</b><span>lengkap (menengah + akhir)</span></div>'
   +'<div class="card kpi"><b>'+L.filter(a=>!a.jns.length).length+'</b><span>belum dievaluasi</span></div></div>';
  if(!L.length) return h+'<div class="state">Tidak ada data.</div>';
  h+='<div class="cols">'+groupTable(L,'scn','Per SCN')+groupTable(L,'cbr','Per CBR Worker')+'</div>';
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
document.querySelectorAll('.tab').forEach(t=>t.addEventListener('click',()=>{S.tab=+t.dataset.t;render();}));
if(typeof module==='undefined') load();
