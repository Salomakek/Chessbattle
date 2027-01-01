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

// Har qanday mag'lubiyatdan keyin (botlar ham, onlayn ham). Premiumga ko'rsatilmaydi
async function showLossAd(){
  // Ilova endi ochilgan bo'lsa, reklama kutubxonasi yuklanishini kutamiz
  for(let i = 0; i < 16 && !window.Adsgram; i++) await new Promise(r => setTimeout(r, 500));
  if(!S.prem) showAd(LOSS_BLOCK);
}
const endGameNoAd = window.endGame;
window.endGame = function(reason){
  if(gameOver) return;
  endGameNoAd(reason);
  if(S.mode !== 'local' && !S.prem && S.history[0] && S.history[0].res === 'loss')
    setTimeout(showLossAd, 1200);
};
