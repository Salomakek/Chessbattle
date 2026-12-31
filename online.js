// ==================== HAQIQIY ONLAYN O'YIN ====================
(() => {
  const URL_ = 'https://htdhnorvvzlzghwcyasg.supabase.co/rest/v1/rpc/';
  const KEY = 'sb_publishable_e6CYIoP76ZYXkPialw5XKg_q61kKbwu';
  let live = null, remote = false;

  async function api(fn, body){
    const r = await fetch(URL_ + fn, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if(!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }
  const send = (g, move, ply, resign) => api('cb_sync', { p_id: g.id, p_token: g.token, p_move: move, p_ply: ply, p_resign: resign });
  // Yuborilmay qolsa, keyingi sinxronda qayta yuboriladi
  function stop(){ if(live) clearInterval(live.timer); live = null; }

  async function poll(){
    const g = live;
    if(!g || g.busy) return;
    g.busy = true;
    try{
      const mine = game.history({ verbose: true });
      let d = await send(g, null, 0, false);
      if(live !== g || !d) return;
      // Serverga yetmagan yurishimni qayta yuborish
      if(mine.length === d.moves.length + 1){
        const m = mine[mine.length - 1];
        d = await send(g, m.from + m.to + (m.promotion || ''), d.moves.length, false);
      }
      while(live === g && !gameOver && game.history().length < d.moves.length){
        const s = d.moves[game.history().length];
        remote = true;
        try{ makeMove(s.slice(0,2), s.slice(2,4), s[4] || 'q'); } finally { remote = false; }
      }
      if(live === g && !gameOver && ((d.loser && d.loser !== me) || d.gone)){
        endGame('timeout_' + (me === 'w' ? 'b' : 'w'));
        toast(d.gone ? 'Raqib o‘yindan chiqib ketdi' : 'Raqib taslim bo‘ldi');
      }
    }catch(e){} finally { g.busy = false; }
  }

  function start(m, token){
    cancelSearch();
    setMode('online');
    me = m.color; S.flipped = me === 'b';
    document.getElementById('opp-name').textContent = m.name || 'O‘yinchi';
    document.getElementById('opp-rating').textContent = '(' + (m.rating || 0) + ')';
    setRightTab('play'); renderBoard();
    live = { id: m.id, token, timer: setInterval(poll, 1000) };
    toast('Raqib topildi: ' + (m.name || 'O‘yinchi'));
  }

  simulateMatchmaking = function(){
    cancelSearch(); stop();
    const token = crypto.randomUUID(), tc = S.time.b + '+' + S.time.inc;
    const p = store.get('cb_prof', {});
    let left = 15, busy = false;
    modal('<div class="text-center space-y-3"><div class="animate-pulse" style="font-size:64px">♟️</div><h3 class="font-black py-4" style="font-size:28px">Raqib qidirilmoqda</h3><div id="x-left">15</div><button onclick="cancelSearch()" class="btn-dark w-full py-2 rounded text-xs font-bold">Bekor qilish</button></div>');
    const mine = searchT = setInterval(async () => {
      const e = document.getElementById('x-left');
      if(e) e.textContent = Math.max(0, --left); else left--;
      if(busy) return;
      busy = true;
      const last = left <= 0;
      let m = null;
      try{ m = await api('cb_find', { p_token: token, p_name: p.user || 'O‘yinchi', p_rating: Math.round(rating), p_tc: tc, p_close: last }); }catch(err){}
      busy = false;
      if(searchT !== mine) return; // bekor qilingan
      if(m) start(m, token);
      else if(last){ cancelSearch(); startGhost(); }
    }, 1000);
  };

  const mv = makeMove;
  makeMove = function(f, t, p){
    const g = live;
    if(g && !remote && game.turn() !== me) return;
    const n = game.history().length;
    mv(f, t, p);
    if(g && !remote && game.history().length > n){
      const m = game.history({ verbose: true })[n];
      send(g, m.from + m.to + (m.promotion || ''), n, false).catch(() => {});
    }
  };

  const eg = endGame;
  endGame = function(reason){
    if(gameOver) return;
    if(live && (reason === 'resign' || reason === 'timeout_' + me)) send(live, null, 0, true).catch(() => {});
    stop();
    eg(reason);
  };

  // O'yin davomida yangi o'yin boshlansa, taslim hisoblanadi
  const rg = resetGame;
  resetGame = function(...a){
    if(live){ send(live, null, 0, true).catch(() => {}); stop(); }
    return rg.apply(this, a);
  };

  const un = undoMove;
  undoMove = function(){ if(live) return toast('Onlayn o‘yinda qaytarib bo‘lmaydi'); un(); };
})();
