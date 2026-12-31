// ==================== REKLAMA (AdsGram) ====================
const REWARD_BLOCK = '69104';      // tahlilni ochish
const LOSS_BLOCK = 'int-69105';    // mag'lubiyatdan keyin
let adBusy = false;
const adSdk = document.createElement('script');
adSdk.src = 'https://sad.adsgram.ai/js/sad.min.js';
document.head.appendChild(adSdk);
const adCtrl = {};

async function showAd(blockId){
  if(adBusy || !window.Adsgram) return false;
  adBusy = true;
  try{
    adCtrl[blockId] = adCtrl[blockId] || window.Adsgram.init({ blockId });
    await adCtrl[blockId].show();
    return true;
  }catch(e){ return false; }
  finally{ adBusy = false; }
}

// Reklama to'liq ko'rilgandagina tahlil ochiladi
window.unlockRevAd = async function(){
  closeModal();
  if(!(await showAd(REWARD_BLOCK))) return toast('Reklama ko‘rsatilmadi, keyinroq urinib ko‘ring');
  toast('Analysis unlocked!');
  showReviewPanel();
};

// Faqat yutqazganga, Premium va local o'yinda ko'rsatilmaydi
const endGameNoAd = window.endGame;
window.endGame = function(reason){
  if(gameOver) return;
  endGameNoAd(reason);
  // Faqat onlayn o'yin; "Botlar" orqali o'yinda reklama yo'q
  const online = S.mode === 'online' || ghost;
  if(!online){
    const box = [...document.querySelectorAll('div')].find(d => d.firstElementChild && d.firstElementChild.textContent.trim() === 'Advertisement (Loss-Only)' || d.firstElementChild && d.firstElementChild.textContent.trim() === 'Reklama (faqat yutqazganda)');
    if(box) box.remove();
  }
  if(online && !S.prem && S.history[0] && S.history[0].res === 'loss')
    setTimeout(() => showAd(LOSS_BLOCK), 1200);
};
