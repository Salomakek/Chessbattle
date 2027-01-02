// ==================== HAQIQIY ONLAYN O'YIN ====================
(() => {
  const URL_ = 'https://htdhnorvvzlzghwcyasg.supabase.co/rest/v1/rpc/';
  const KEY = 'sb_publishable_e6CYIoP76ZYXkPialw5XKg_q61kKbwu';
  let live = null, remote = false;
  const GRACE = 60, SAVE = 'live_game', GSAVE = 'live_ghost';
  const opp = () => me === 'w' ? 'b' : 'w';
  const read = k => { try{ return JSON.parse(localStorage.getItem(k)); }catch(e){ return null; } };
  const write = (k, v) => { try{ v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); }catch(e){} };
  const sig = (g, action) => api('cb_live_sync', { p_game: String(g.id), p_color: g.color, p_token: g.token, p_action: action || null });
  // Muhim xabar (taslim, natija): internet uzilsa, qayta yuboriladi
  const must = (g, action, n = 10) => sig(g, action).catch(() => { if(n) setTimeout(() => must(g, action, n - 1), 2000); });
  const ghostLive = () => ghost && S.mode === 'bot' && !gameOver && !game.game_over();
  const busyGame = () => !!live || ghostLive();

  async function api(fn, body){
    const r = await fetch(URL_ + fn, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if(!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }
  const send = (g, move, ply, resign) => api('cb_sync', { p_id: g.id, p_token: g.token, p_move: move, p_ply: ply, p_resign: resign });
  // Yuborilmay qolsa, keyingi sinxronda qayta yuboriladi
  function stop(){ if(live) clearInterval(live.timer); live = null; }

  window.cbDraw = yes => { closeModal(); if(live) must(live, yes ? 'accept' : 'decline'); };

  async function signals(g){
    const r = await sig(g);
    if(live !== g || gameOver || !r) return;
    if(r.result === 'draw'){ closeModal(); endGame('draw'); return toast('Durang kelishildi'); }
    if(r.result === me){ closeModal(); endGame('resign'); return; }
    if(r.result === opp()){ closeModal(); endGame('timeout_' + opp()); return toast('Siz yutdingiz! Raqib taslim bo‘ldi yoki chiqib ketdi'); }
    if(r.draw_by === opp() && !g.asked){
      g.asked = true;
      modal('<h3 class="font-black text-center">Raqib durang taklif qildi 🤝</h3><div class="grid grid-cols-2 gap-2 mt-4"><button onclick="cbDraw(false)" class="btn-dark py-3 rounded text-xs font-bold">Rad etish</button><button onclick="cbDraw(true)" class="btn-green py-3 rounded text-xs font-bold">Qabul qilish</button></div>');
    }
    if(!r.draw_by){
      if(g.offered){ g.offered = false; toast('Raqib durangni rad etdi'); }
      g.asked = false;
    }
    if(r.away >= 5) toast('Raqib chiqib ketdi. Kutilmoqda: ' + Math.max(0, GRACE - r.away) + ' s');
  }

  function persist(g){
    if(live === g && !g.restore) write(SAVE, { id: g.id, token: g.token, color: g.color, name: g.name, rating: g.rating, time: S.time, clk: S.clk, at: Date.now() });
  }

  async function poll(){
    const g = live;
    if(!g || g.busy) return;
    g.busy = true;
    try{
      persist(g);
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
      await signals(g);
      // Qayta kirganda soatni tiklash
      if(live === g && g.restore && game.history().length >= d.moves.length){
        const o = g.restore; g.restore = null;
        S.clk = { w: o.clk.w, b: o.clk.b };
        if(game.history().length) S.clk[game.turn()] = Math.max(0, S.clk[game.turn()] - (Date.now() - o.at) / 1000);
        startClock(); updateClocks();
      }
      if(live === g && !gameOver && d.loser && d.loser !== me){
        endGame('timeout_' + opp());
        toast('Siz yutdingiz! Raqib taslim bo‘ldi');
      }
    }catch(e){} finally { g.busy = false; }
  }

  function start(m, token){
    cancelSearch();
    setMode('online');
    variant = 'std'; rating = ratings[cat()]; info();
    me = m.color; S.flipped = me === 'b';
    document.getElementById('opp-name').textContent = m.name || 'O‘yinchi';
    document.getElementById('opp-rating').textContent = '(' + (m.rating || 0) + ')';
    setRightTab('play'); renderBoard();
    live = { id: m.id, token, color: m.color, name: m.name, rating: m.rating, timer: setInterval(poll, 1000) };
    must(live, null);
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

  // Haqiqiy raqib bilan o'yinda ball: yutuq +8, mag'lubiyat -8, durang 0
  function score(reason){
    if(game.history().length < 2) return;
    const res = reason === 'resign' || reason === 'timeout_' + me ? 'loss'
      : reason === 'timeout_' + opp() ? 'win'
      : game.in_checkmate() ? (game.turn() !== me ? 'win' : 'loss') : 'draw';
    const d = res === 'win' ? 8 : res === 'loss' ? -8 : 0;
    rating += d;
    ratings[cat()] = rating;
    store.set('cb_rating2', rating); store.set('cb_ratings2', ratings);
    const st = store.get('cb_stats', { win: 0, loss: 0, draw: 0, r: [] });
    st[res]++; st.r = [...(st.r || []), rating].slice(-30);
    store.set('cb_stats', st);
    setTimeout(() => { info(); stats(); toast(`Reyting: ${rating} (${d >= 0 ? '+' : ''}${d})`); }, 2500);
  }

  const eg = endGame;
  endGame = function(reason){
    if(gameOver) return;
    if(live){
      const lost = reason === 'resign' || reason === 'timeout_' + me;
      if(lost) send(live, null, 0, true).catch(() => {});
      must(live, lost ? 'resign' : reason === 'timeout_' + opp() ? 'flag' : 'end');
      write(SAVE, null);
      score(reason);
    }
    write(GSAVE, null);
    stop();
    eg(reason);
  };

  const un = undoMove;
  undoMove = function(){ if(live) return toast('Onlayn o‘yinda qaytarib bo‘lmaydi'); un(); };

  // index.html dagi barcha funksiyalar yuklangandan keyin ulanadi
  window.addEventListener('load', () => setTimeout(() => {
    // Tugamagan o'yin bor: yangi o'yin boshlab bo'lmaydi
    ['simulateMatchmaking','startGhost','setMode','resetGame','changeTC','selectBot','playAs','playEnd','endgames','arenaPlay','startLesson','openAnalysis','showOpening','watchGame','openNew','applyFen','applyPgn'].forEach(n => {
      const f = window[n];
      if(typeof f !== 'function') return;
      window[n] = function(...a){
        if(!busyGame()) return f.apply(this, a);
        closeModal(); go('play'); setRightTab('play');
        toast('Avval joriy o‘yinni tugating');
      };
    });

    const draw = offerDraw;
    offerDraw = function(){
      if(!live) return draw();
      if(gameOver) return;
      const g = live;
      sig(g, 'offer').then(() => { g.offered = true; toast('Durang taklifi raqibga yuborildi'); })
        .catch(() => toast('Taklif yuborilmadi, qayta urinib ko‘ring'));
    };

    // Tarix va statistika faqat onlayn o'yinlar uchun (oxirgi 100 ta); G'alaba/mag'lubiyat soni jami yoziladi
    const end = endGame;
    endGame = function(reason){
      if(gameOver) return;
      const real = live ? { o: live.name || 'O‘yinchi', r: live.rating || 0 } : null;
      const online = !!real || (ghost && S.mode === 'bot');
      const n = game.history().length, c = me;
      const hist = S.history.slice(), games = store.get('cb_games', []), stat = localStorage.getItem('cb_stats');
      end(reason);
      const h = S.history[0];
      if(online && n > 1){
        const g = real
          ? { ...real, res: h.res, c, m: Math.ceil(n / 2), d: new Date().toLocaleDateString('ru-RU'), p: game.pgn() }
          : store.get('cb_games', [])[0];
        store.set('cb_games', [g, ...games].slice(0, 100));
        S.history = [h, ...hist].slice(0, 100);
      }else{
        store.set('cb_games', games);
        S.history = hist;
        stat === null ? localStorage.removeItem('cb_stats') : localStorage.setItem('cb_stats', stat);
      }
      store.set('cb_hist', S.history);
      renderHistory(); stats();
    };

    // Profilda jami natijalar (100 tadan oshsa ham sanaladi)
    const prof0 = drawProfile;
    drawProfile = function(){
      prof0();
      const box = document.getElementById('x-prof')?.lastElementChild;
      const head = box && [...box.children].find(e => e.textContent.startsWith('Statistika'));
      if(!head) return;
      const t = store.get('cb_stats', { win: 0, loss: 0, draw: 0 }), all = t.win + t.loss + t.draw;
      head.textContent = `Statistika (jami ${all} o‘yin)`;
      head.nextElementSibling.querySelectorAll('b').forEach((b, i) => b.textContent = [t.win, t.loss, t.draw, (all ? Math.round(100 * t.win / all) : 0) + '%'][i]);
    };

    // Tomosha paytida o'yin tugmalari (taslim, durang, menyu, qaytarish) yashiriladi va ishlamaydi
    document.head.insertAdjacentHTML('beforeend', '<style>body.watching #x-resign,body.watching [onclick="openMenu()"],body.watching [onclick="undoMove()"]{display:none!important}</style>');
    ['askResign','resignGame','offerDraw'].forEach(n => {
      const f = window[n];
      window[n] = function(...args){ if(!document.body.classList.contains('watching')) return f.apply(this, args); };
    });

    // Tomosha: ◀ ▶ har bosishda bitta yurish (oq ham, qora ham)
    let seen = 0;
    const watch0 = watchGame;
    watchGame = function(i = 0){ seen = i; return watch0(i); };
    const nav0 = navMove, jump0 = jumpPly, toggle0 = watchToggle;
    const pause = () => { if(!W.paused) toggle0(); };
    navMove = function(d){
      if(!W) return nav0(d);
      pause();
      const n = game.history().length, cur = S.viewIdx === null ? n : S.viewIdx;
      if(d === 'next' && cur >= n){ // oxirida turibmiz: partiyaning keyingi yurishini qilamiz
        const m = game.move(GAMES[seen][4].split(' ')[W.k], { sloppy: true });
        if(!m) return;
        W.k++; W.el = 0; lastMove = { from: m.from, to: m.to }; S.viewIdx = null; snd(m.flags.includes('c') ? 'cap' : 'move');
        return renderBoard();
      }
      S.revData = null; nav0(d);
    };
    jumpPly = function(i){ if(W){ pause(); S.revData = null; } jump0(i); };
    watchToggle = function(){
      if(W && W.paused){ S.viewIdx = null; S.revData = null; renderBoard(); }
      toggle0();
    };

    // Reyting jadvali: faqat haqiqiy o'yinchilar, profil rasmi bilan
    const goodImg = v => /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+\/=]+$/.test(v || '');
    async function board(cat){
      let key = localStorage.getItem('cb_bkey'), mine = null;
      const t = store.get('cb_stats', { win: 0, loss: 0, draw: 0 }), games = t.win + t.loss + t.draw;
      if(localStorage.getItem('acc_id') && games){ // kirgan va onlayn o'ynagan o'yinchi
        if(!key) localStorage.setItem('cb_bkey', key = crypto.randomUUID());
        store.set('cb_prof', prof);
        mine = { name: prof.user, flag: prof.flag, img: goodImg(prof.img) ? prof.img : '', bullet: ratings.bullet, blitz: ratings.blitz, rapid: ratings.rapid, wins: t.win, games };
      }
      return api('cb_board_sync', { p_key: key, p_me: mine, p_cat: cat });
    }
    renderLB = async function(cat){
      document.querySelectorAll('.lbt').forEach(b => {
        b.style.display = ['classical', 'puzzles'].includes(b.dataset.lb) ? 'none' : '';
        b.className = 'lbt px-3 py-1 rounded text-xs font-bold ' + (b.dataset.lb === cat ? 'bg-cc-green text-white' : 'text-cc-muted');
      });
      const body = document.getElementById('lb-body');
      const note = x => body.innerHTML = `<tr><td colspan="4" class="px-4 py-4 text-center text-cc-muted">${x}</td></tr>`;
      note('Yuklanmoqda…');
      try{
        const rows = await board(cat);
        if(!rows.length) return note('Hali o‘yinchi yo‘q. Onlayn o‘ynab, birinchi bo‘ling!');
        body.innerHTML = rows.map((r, i) => `<tr class="${r.me ? 'bg-cc-green/20' : ''}"><td class="px-4 py-2 font-black text-cc-gold">#${i + 1}</td><td class="px-4 py-2 font-bold"><div class="flex items-center gap-2">${ava(goodImg(r.img) ? r.img : '', 36)}<span>${esc(r.flag)} ${esc(r.name)}</span></div></td><td class="px-4 py-2 text-right font-mono text-cc-green font-bold">${+r.rating}</td><td class="px-4 py-2 text-right text-cc-muted">${+r.wins}</td></tr>`).join('');
      }catch(e){ note('Jadval yuklanmadi. Internetni tekshiring.'); }
    };
    // O'yindan keyin jadvaldagi ballni yangilash
    const end1 = endGame;
    endGame = function(reason){
      if(gameOver) return;
      end1(reason);
      setTimeout(() => board('rapid').catch(() => {}), 3000);
    };
    setTimeout(() => board('rapid').catch(() => {}), 5000);

    // Kompyuter raqib bilan onlayn o'yin: 1 daqiqadan ko'p chiqib ketsa, mag'lubiyat
    const g0 = read(GSAVE);
    if(g0 && ghostLive() && Date.now() - g0.at > GRACE * 1000){ endGame('resign'); toast('1 daqiqa o‘tdi: mag‘lubiyat'); }
    else if(ghostLive()){ go('play'); setRightTab('play'); }
    setInterval(() => { if(ghostLive()) write(GSAVE, { at: Date.now() }); }, 1000);

    // Haqiqiy o'yinga qaytish (1 daqiqa o'tgan bo'lsa, server mag'lubiyat deb javob beradi)
    const o = read(SAVE);
    if(o && !live){
      S.time = o.time;
      start({ id: o.id, color: o.color, name: o.name, rating: o.rating }, o.token);
      live.restore = o; go('play');
    }
  }, 300));
})();
