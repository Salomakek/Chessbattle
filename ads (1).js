// ==================== REKLAMA (Monetag) ====================
const AD_ZONE = '12604987';   // Monetag zone ID
let adBusy = false;
if(AD_ZONE){
  const sc = document.createElement('script');
  sc.src = 'https://libtl.com/sdk.js';
  sc.dataset.zone = AD_ZONE; sc.dataset.sdk = 'show_' + AD_ZONE;
  document.head.appendChild(sc);
}
async function showAd(){
  const show = window['show_' + AD_ZONE];
  if(adBusy || !show) return false;
  adBusy = true;
  try{ await show(); return true; }
  catch(e){ return false; }
  finally{ adBusy = false; }
}
async function unlockRevAd(){
  closeModal();
  if(AD_ZONE && !(await showAd())) return toast('Reklama ko‘rsatilmadi, keyinroq urinib ko‘ring');
  toast('Analysis unlocked!'); showReviewPanel();
}
