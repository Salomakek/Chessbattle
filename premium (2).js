// ==================== PREMIUM (Telegram Stars) ====================
(() => {
  const API = 'https://htdhnorvvzlzghwcyasg.supabase.co/functions/v1/bright-handler';
  const app = window.Telegram && window.Telegram.WebApp;

  async function call(action){
    const r = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ initData: app ? app.initData : '', action })
    });
    if(!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }

  // Stars va promo kod Premium'i bir-birini o'chirib qo'ymasin
  let promo = !!S.prem, stars = false;
  Object.defineProperty(S, 'prem', { get: () => promo || stars, set: v => { promo = !!v; }, enumerable: true, configurable: true });

  // Serverdan Premium holatini tekshirish
  async function refresh(){
    if(!app || !app.initData) return false;
    try{
      const d = await call('status');
      stars = !!d.premium;
      updatePlan();
      return S.prem;
    }catch(e){ return false; }
  }

  async function buy(){
    if(!app || !app.initData || !app.openInvoice) return toast('O‘yinni Telegram ichida oching');
    if(await refresh()) return toast('Premium allaqachon yoqilgan');
    try{
      const d = await call('invoice');
      app.openInvoice(d.link, async status => {
        if(status !== 'paid') return;
        toast('To‘lov qabul qilindi, tekshirilmoqda…');
        for(let i = 0; i < 10; i++){
          if(await refresh()){
            const w = document.getElementById('x-prem');
            if(w) w.style.display = 'none';
            return toast('Premium yoqildi! 💎');
          }
          await new Promise(res => setTimeout(res, 1500));
        }
        toast('Premium hali yoqilmadi. O‘yinni qayta oching.');
      });
    }catch(e){ toast('Server xatosi: ' + e.message); }
  }

  // Premium oynasidagi "Sotib olish" tugmasini to'lovga ulash (hozircha faqat oylik)
  const prevOpen = window.openPremium;
  window.openPremium = function(){
    plan = 'month';
    prevOpen();
    const w = document.getElementById('x-prem');
    if(!w) return;
    const tabs = w.querySelector('.grid-cols-2');
    if(tabs) tabs.style.display = 'none';
    const btn = [...w.querySelectorAll('button')].find(b => /toast\(/.test(b.getAttribute('onclick') || ''));
    if(!btn) return;
    btn.removeAttribute('onclick');
    btn.onclick = buy;
    if(btn.nextElementSibling) btn.nextElementSibling.textContent = '30 kun · Telegram Stars orqali';
  };

  refresh();
})();
