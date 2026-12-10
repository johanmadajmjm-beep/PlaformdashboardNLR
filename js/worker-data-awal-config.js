/* ===== KONFIGURASI ===== */
const API_URL = 'https://script.google.com/macros/s/AKfycbwSsDYNSZVJwufe2U9yI-KpbYKILdtDmrfYqtI4_oyD-QMOACI2sl0zOG-OyYCXXPy1bw/exec';
const TOKEN   = '';   // kosongkan jika API_KEY belum dibuat di Script Properties
/* ======================= */

/* ===== CACHE DATA (hanya di browser) =====
   Data sheet disimpan sementara di browser selama 5 menit (sama dengan jeda sync).
   Buka halaman lagi dalam 5 menit = langsung tampil. Tambahkan ?fresh=1 di alamat untuk memaksa data terbaru. */
(function(){
  var TTL = 5*60*1000, PFX = 'bencache1:', origFetch = window.fetch.bind(window), inflight = {};
  var ALL = ['P_DA_Registrasi','P_DA_Profil','P_DA_Disabilitas','P_DA_Layanan','P_BH_Progress','P_BH_Aktivitas','P_OBS_Kunjungan','P_OBS_SFT','P_PER_Tujuan','P_PIHAK_Keterlibatan','P_EM_Capaian','P_EA_Capaian','P_RTL_Anak','P_RTL_Temuan','P_RTL_Pihak','P_SEL_Sesi','P_PPDP_Profil','P_MYP_Profil','P_SR_Kasus','LogbookMYP','PPDP_KUBIK','SEL_CheckMyTree','SistemRujukan'];
  var fresh = /[?&]fresh=1/.test(location.search);
  function sget(n){ try{ var s = localStorage.getItem(PFX+n); if(!s) return null; var o = JSON.parse(s); return (o && o.t) ? o : null; }catch(e){ return null; } }
  function sset(n,v){ try{ localStorage.setItem(PFX+n, JSON.stringify({t:Date.now(), v:v})); }catch(e){} }
  function names(u){ try{ if(!u || u.indexOf(API_URL)!==0) return null; var s = new URL(u).searchParams.get('sheets'); return s ? s.split(',').filter(Boolean) : null; }catch(e){ return null; } }
  function mk(res){ return new Response(JSON.stringify({ok:true, results:res}), {status:200, headers:{'Content-Type':'application/json'}}); }
  function loadSheets(list){
    var key = list.join(',');
    if(!inflight[key]){
      inflight[key] = origFetch(API_URL+'?sheets='+encodeURIComponent(key)+((typeof TOKEN!=='undefined' && TOKEN)?'&token='+encodeURIComponent(TOKEN):''))
        .then(function(r){ return r.json(); })
        .then(function(j){
          if(!j.ok) throw new Error(j.error || 'Gagal memuat data');
          var out = j.results || {};
          Object.keys(out).forEach(function(n){ if(out[n] && out[n].ok) sset(n, out[n]); });
          return out;
        });
      var clear = function(){ delete inflight[key]; };
      inflight[key].then(clear, clear);
    }
    return inflight[key];
  }
  window.fetch = function(input, init){
    var u = (typeof input === 'string') ? input : (input && input.url);
    var list = names(u);
    if(!list) return origFetch(input, init);
    var res = {}, miss = [];
    list.forEach(function(n){ var c = fresh ? null : sget(n); if(c && Date.now()-c.t < TTL) res[n] = c.v; else miss.push(n); });
    if(!miss.length) return Promise.resolve(mk(res));
    return loadSheets(miss).then(function(out){
      miss.forEach(function(n){ if(out[n]) res[n] = out[n]; });
      return mk(res);
    }).catch(function(err){
      var ok = true;
      miss.forEach(function(n){ var c = sget(n); if(c) res[n] = c.v; else ok = false; });
      if(ok) return mk(res);
      throw err;
    });
  };
  /* Di Beranda: siapkan data semua halaman di latar belakang, supaya halaman berikutnya langsung tampil. */
  if(location.pathname.indexOf('/pages/') === -1){
    setTimeout(function(){
      var need = ALL.filter(function(n){ var c = sget(n); return !(c && Date.now()-c.t < TTL); });
      if(!need.length) return;
      var half = Math.ceil(need.length/2);
      [need.slice(0,half), need.slice(half)].forEach(function(g){ if(g.length) loadSheets(g).catch(function(){}); });
    }, 400);
  }
})();
