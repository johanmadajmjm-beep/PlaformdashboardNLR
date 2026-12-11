const PER_SHEETS = ['P_PER_Tujuan','P_PIHAK_Keterlibatan','P_DA_Profil'];
const S = {anak:[], pihak:[], sel:null, tab:1, f:{q:'',scn:'',cbr:''}, sf:{scn:'',cbr:''}};

const $ = s => document.querySelector(s);
const esc = v => String(v==null?'':v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const norm = s => String(s||'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g,'');
const pt = v => { const t=String(v==null?'':v).replace(/__/g,' - ').replace(/_/g,' ').trim(); return t.charAt(0).toUpperCase()+t.slice(1); };
const nm = a => a.nama || ('(nama belum terisi) '+(a.kode||''));
const uniq = a => [...new Set(a.filter(Boolean))].sort();
const txt = v => (v==null||v==='')?'-':esc(v);
function opts(arr,sel,all){ return '<option value="">'+all+'</option>'+arr.map(v=>'<option value="'+esc(v)+'"'+(v===sel?' selected':'')+'>'+esc(pt(v))+'</option>').join(''); }

/* Tujuan_Ke dari pivot kadang terbaca sebagai tanggal (1899-12-31 = 1, 1900-01-01 = 2, 1900-01-02 = 3). Kembalikan ke angka. */
function tujuanNo(v, fallback){
  if(typeof v==='number') return v;
  const s=String(v==null?'':v).trim();
  if(/^\d+$/.test(s)) return +s;
  const m=s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if(m){ const d=Math.round((Date.UTC(+m[1],+m[2]-1,+m[3])-Date.UTC(1899,11,30))/86400000); if(d>=1&&d<=10) return d; }
  return fallback;
}

async function api(sheets){
  const u = API_URL+'?sheets='+encodeURIComponent(sheets.join(','))+(TOKEN?'&token='+encodeURIComponent(TOKEN):'');
  const r = await fetch(u);
  const j = await r.json();
  if(!j.ok) throw new Error(j.error||'Gagal memuat data');
  return j.results||{};
}

/* Satu rencana = baris P_PER_Tujuan dengan Kode_Anak + Tanggal_Submit sama. */
function buildAnak(rows, prof){
  const m={};
  rows.forEach(r=>{
    if(!r.Kode_Anak) return;
    const p=prof[r.Kode_Anak]||{};
    const a=m[r.Kode_Anak]||(m[r.Kode_Anak]={kode:r.Kode_Anak,nama:p.Nama_Anak||'',scn:p.SCN||r.SCN||'',cbr:p.CBR_Worker||r.CBR_Worker||'',desa:p.Desa||'',plans:[]});
    let pl=a.plans.find(x=>x.sub===r.Tanggal_Submit);
    if(!pl){ pl={sub:r.Tanggal_Submit||'',status:r.Status_Anak||'',cd:r.Catatan_Diskusi_Prioritas,lok:r.Lokasi_Penyusunan,pa:r.Prioritas_Anak,pk:r.Prioritas_Keluarga,pc:r.Prioritas_CBR_Worker,ks:r.Kesepakatan_Prioritas,t:[]}; a.plans.push(pl); }
    pl.t.push({no:tujuanNo(r.Tujuan_Ke,pl.t.length+1),tujuan:r.Tujuan,kb:r.Kebutuhan_Prioritas,aktor:r.Aktor,bagaimana:r.Bagaimana,dimana:r.Dimana,kapan:r.Kapan,abc:r.Rencana_Aksi_ABC,rp:r.Rencana_Per_Aktor,ind:r.Indikator_Kemajuan,hasil:r.Hasil_Diharapkan});
  });
  const out=Object.keys(m).map(k=>m[k]);
  out.forEach(a=>{ a.plans.sort((x,y)=>String(x.sub).localeCompare(String(y.sub))); a.plans.forEach(p=>p.t.sort((x,y)=>x.no-y.no)); });
  return out;
}
const lastPlan = a => a.plans[a.plans.length-1];

async function load(){
  if(!API_URL || API_URL.startsWith('PASTE')){ $('#main').innerHTML='<div class="state err">API_URL belum diisi (js/worker-data-awal-config.js).</div>'; $('#sync').textContent='Belum terhubung'; return; }
  try{
    const R = await api(PER_SHEETS);
    const rows = k => (R[k]&&R[k].ok)?(R[k].data||[]):[];
    const prof = {}; rows('P_DA_Profil').forEach(p=>{ if(p.Kode_Anak) prof[p.Kode_Anak]=p; });
    S.anak = buildAnak(rows('P_PER_Tujuan'), prof);
    S.anak.sort((x,y)=>nm(x).localeCompare(nm(y)));
    S.pihak = rows('P_PIHAK_Keterlibatan');
    $('#sync').textContent = S.anak.length+' anak · '+S.anak.reduce((n,a)=>n+lastPlan(a).t.length,0)+' tujuan';
    render();
  }catch(e){ $('#main').innerHTML='<div class="state err">'+esc(e.message)+'</div>'; $('#sync').textContent='Gagal'; }
}

/* ---------- TAB 1 ---------- */
function filtered(){
  const f=S.f;
  return S.anak.filter(a=>(!f.q||norm(a.nama).includes(norm(f.q))||norm(a.kode).includes(norm(f.q))||norm(a.desa).includes(norm(f.q)))&&(!f.scn||a.scn===f.scn)&&(!f.cbr||a.cbr===f.cbr));
}
function tab1(){
  const L=filtered(), f=S.f;
  let h='<div class="row"><input type="search" id="q" placeholder="Cari nama / kode / desa" value="'+esc(f.q)+'">'
    +'<select id="fs">'+opts(uniq(S.anak.map(a=>a.scn)),f.scn,'Semua SCN')+'</select>'
    +'<select id="fc">'+opts(uniq(S.anak.map(a=>a.cbr)),f.cbr,'Semua CBR Worker')+'</select></div>'
    +'<div class="sub" style="margin-bottom:8px">'+L.length+' dari '+S.anak.length+' anak</div><div class="list">';
  if(!L.length) h+='<div class="state">Tidak ada anak yang cocok.</div>';
  L.forEach(a=>{
    const p=lastPlan(a), i=S.anak.indexOf(a);
    h+='<button class="item" data-i="'+i+'"><span class="nm">'+esc(nm(a))+'</span><span class="badge">'+p.t.length+' tujuan</span>'
      +'<span class="meta">'+esc(a.kode)+' · '+esc(a.scn||'-')+' · CBR: '+esc(pt(a.cbr)||'-')+' · disusun '+esc(p.sub||'-')+'</span><span></span>'
      +'<span class="tags">'+(p.ks?'<span class="meta">'+esc(p.ks)+'</span>':'')+'</span></button>';
  });
  return h+'</div>';
}
function bind1(){
  const set=(id,k)=>{ const e=$(id); e.addEventListener(k==='q'?'input':'change',()=>{S.f[k]=e.value; const pos=e.selectionStart; render(); if(k==='q'){const n=$('#q'); n.focus(); n.setSelectionRange(pos,pos);} }); };
  set('#q','q');set('#fs','scn');set('#fc','cbr');
  document.querySelectorAll('.item').forEach(b=>b.addEventListener('click',()=>{S.sel=+b.dataset.i;S.pi=null;S.tab=2;render();}));
}

/* ---------- TAB 2 ---------- */
function field(l,v){ return '<tr><th style="width:38%">'+esc(l)+'</th><td class="note">'+txt(v)+'</td></tr>'; }
function tab2(){
  if(S.sel==null) return '<div class="state">Pilih anak dari tab Daftar Anak.</div>';
  const a=S.anak[S.sel];
  const pi = S.pi==null ? a.plans.length-1 : S.pi;
  const p=a.plans[pi];
  let h='<button class="back" id="back">← Kembali ke daftar</button>'
   +'<div class="card" style="margin-bottom:14px"><h3 style="font-size:18px">'+esc(nm(a))+'</h3><div class="sub">'+esc(a.kode)+' · '+esc(a.scn||'-')+' · CBR: '+esc(pt(a.cbr)||'-')+' · '+esc(a.desa||'-')+'</div>'
   +(a.plans.length>1?'<div class="row" style="margin:10px 0 0;align-items:center"><label class="sub" for="pi">Rencana</label><select id="pi">'+a.plans.map((x,i)=>'<option value="'+i+'"'+(i===pi?' selected':'')+'>disusun '+esc(x.sub||'-')+' · '+x.t.length+' tujuan</option>').join('')+'</select></div>':'<div class="sub" style="margin-top:6px">Disusun '+esc(p.sub||'-')+(p.status?' · status anak: '+esc(pt(p.status)):'')+'</div>')
   +'</div><div class="cols">'
   +'<div class="card" style="grid-column:1/-1"><h3>Prioritas</h3><div class="scroll"><table>'
   +field('Prioritas anak',p.pa)+field('Prioritas keluarga',p.pk)+field('Prioritas CBR Worker',p.pc)+field('Kesepakatan prioritas',p.ks)+field('Catatan diskusi prioritas',p.cd)+field('Lokasi penyusunan rencana',p.lok)
   +'</table></div></div>';
  p.t.forEach(t=>{
    h+='<div class="card"><h3>Tujuan '+t.no+' <span class="sub">'+txt(t.tujuan)+'</span></h3><div class="scroll"><table>'
     +field('Kebutuhan prioritas',t.kb)
     +'<tr><th>Pihak terlibat</th><td class="note">'+(t.aktor?String(t.aktor).split(/\s+/).map(x=>'<span class="badge">'+esc(pt(x))+'</span>').join(' '):'-')+'</td></tr>'
     +'<tr><th style="width:38%">Rencana per pihak</th><td style="white-space:pre-line">'+txt(t.rp)+'</td></tr>'+field('Bagaimana',t.bagaimana)+field('Dimana',t.dimana)+field('Kapan',t.kapan)
     +field('Rencana aksi (ABC)',t.abc)+field('Indikator kemajuan',t.ind)+field('Hasil diharapkan',t.hasil)
     +'</table></div></div>';
  });
  return h+'</div>';
}
function bind2(){
  const b=$('#back'); if(b) b.addEventListener('click',()=>{S.tab=1;render();});
  const s=$('#pi'); if(s) s.addEventListener('change',()=>{S.pi=+s.value;render();});
}

/* ---------- TAB 3 ---------- */
function tab3(){
  const f=S.sf;
  const L=S.anak.filter(a=>(!f.scn||a.scn===f.scn)&&(!f.cbr||a.cbr===f.cbr));
  const plans=L.map(lastPlan);
  const nT=plans.reduce((n,p)=>n+p.t.length,0);
  let h='<div class="row"><select id="ss">'+opts(uniq(S.anak.map(a=>a.scn)),f.scn,'Semua SCN')+'</select><select id="sc">'+opts(uniq(S.anak.map(a=>a.cbr)),f.cbr,'Semua CBR Worker')+'</select></div>'
   +'<div class="kpis"><div class="card kpi"><b>'+L.length+'</b><span>anak punya rencana (IRP)</span></div>'
   +'<div class="card kpi"><b>'+nT+'</b><span>total tujuan</span></div>'
   +'<div class="card kpi"><b>'+(L.length?(nT/L.length).toFixed(1):'-')+'</b><span>rata-rata tujuan per anak</span></div></div>';
  if(!L.length) return h+'<div class="state">Tidak ada data.</div>';
  /* hitung pihak dari data yang tampil (ikut filter) */
  const cnt={}; plans.forEach(p=>p.t.forEach(t=>String(t.aktor||'').split(/\s+/).filter(Boolean).forEach(x=>{cnt[x]=(cnt[x]||0)+1;})));
  const kat={}; S.pihak.forEach(r=>{ kat[r.Nama_Aktor]=r.Kategori; });
  const ent=Object.keys(cnt).map(k=>[k,cnt[k],kat[k]||'']).sort((x,y)=>y[1]-x[1]||x[0].localeCompare(y[0]));
  const mx=ent.length?ent[0][1]:1;
  h+='<div class="cols"><div class="card"><h3>Pihak yang terlibat <span class="sub">jumlah tujuan yang menyebut pihak ini</span></h3>'
   +(ent.length?ent.map(r=>'<div class="bar"><span title="'+esc(r[2])+'">'+esc(pt(r[0]))+(r[2]?' <span class="sub">· '+esc(r[2])+'</span>':'')+'</span><span><i style="width:'+(r[1]/mx*100)+'%"></i></span><span>'+r[1]+'</span></div>').join(''):'<div class="sub">Belum ada data pihak.</div>')+'</div>';
  const W=uniq(L.map(a=>a.cbr));
  h+='<div class="card"><h3>Ringkasan per CBR Worker</h3><div class="scroll"><table><tr><th>CBR Worker</th><th>Anak</th><th>Tujuan</th></tr>'
   +W.map(w=>{ const x=L.filter(a=>a.cbr===w); return '<tr><td>'+esc(pt(w))+'</td><td>'+x.length+'</td><td>'+x.reduce((n,a)=>n+lastPlan(a).t.length,0)+'</td></tr>'; }).join('')
   +'</table></div></div></div>';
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
