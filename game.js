// === 猫ロケット大会（猫バトル） ===
// mid.js とグローバル変数がぶつからないよう、IIFE で包んでいます。
(function () {
    const canvas = document.getElementById('game-canvas');
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;

    const diffPanel = document.getElementById('difficulty-panel');
    const playPanel = document.getElementById('play-panel');
    const msgEl = document.getElementById('game-message');
    const retryBtn = document.getElementById('retry-btn');

    // 選択した言語のテキスト（mid.js の texts）
    function T() { return window.getGameText(); }
    function levelLabel(name) { return T()[name]; }

    // --- 定数 ---
    const ALL_CATS = ['neko1.png', 'neko2.png', 'neko3.png', 'neko4.png', 'neko5.png'];
    const PLAYER_HP = 50;
    const PLAYER_ATK = 2;
    const SPECIAL_COST = 5;        // 必殺技に必要なポイント
    const TIME_LIMIT = 60;         // 制限時間（秒）
    const PLAYER_R = 30, ENEMY_R = 26;
    const PLAYER_SPEED = 4.2;
    const REACH = 8;               // 接触とみなす余裕
    const ENEMY_ATK_INTERVAL = 50; // 敵の攻撃間隔（フレーム）

    // 敵の強さ：HP / 攻撃力
    const STRENGTH = {
        weak: { hp: 4, atk: 1, color: '#7bed9f', label: '弱', speed: 1.4 },
        mid: { hp: 8, atk: 3, color: '#ffa502', label: '中', speed: 1.8 },
        strong: { hp: 12, atk: 5, color: '#ff4757', label: '強', speed: 2.2 }
    };
    // 難易度：同時に出る数と、強さの出現割合
    const LEVELS = {
        easy: { count: 6, mix: ['weak', 'weak', 'weak', 'weak', 'mid'] },
        normal: { count: 10, mix: ['weak', 'weak', 'mid', 'mid', 'mid', 'strong'] },
        hard: { count: 14, mix: ['weak', 'mid', 'mid', 'strong', 'strong', 'strong'] }
    };
    const LEVEL_NAME = { easy: '簡単', normal: '普通', hard: '難しい' };

    const playerImg = new Image();
    const enemyImgs = {};
    let playerFile = 'neko1.png';
    let levelName = 'easy';
    let player, enemies, effects, popups, keys = {};
    let score, charge, state, frames, resultBest = 0;
    let rafId = null;

    function getImg(file) {
        if (!enemyImgs[file]) { const im = new Image(); im.src = file; enemyImgs[file] = im; }
        return enemyImgs[file];
    }

    // ========== 画面の準備（mid.js の jump() から呼ばれる） ==========
    window.initGameScreen = function (imgSrc) {
        playerFile = decodeURIComponent(imgSrc.split('/').pop().split('?')[0]);
        playerImg.src = imgSrc;
        stopGame();
        diffPanel.classList.remove('hidden');
        playPanel.classList.add('hidden');
        if (window.startBg) startBg();
    };

    window.stopGame = function () {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = null;
        lastTime = 0; acc = 0;
        state = 'idle';
        keys = {};
    };

    // ========== 入力 ==========
    document.querySelectorAll('.diff-btn[data-level]').forEach(function (btn) {
        btn.addEventListener('click', function () { startLevel(btn.dataset.level); });
    });
    retryBtn.addEventListener('click', function () { startLevel(levelName); });

    const GAME_KEYS = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyX'];
    document.addEventListener('keydown', function (e) {
        if (state !== 'play') return;
        if (GAME_KEYS.indexOf(e.code) >= 0) e.preventDefault();
        keys[e.code] = true;
        if (e.repeat) return;
        if (e.code === 'Space') attack();
        if (e.code === 'KeyX') special();
    });
    document.addEventListener('keyup', function (e) { keys[e.code] = false; });

    // ========== ステージ生成 ==========
    function startLevel(name) {
        stopGame();
        levelName = name;
        const cfg = LEVELS[name];
        player = { x: W / 2, y: H / 2, hp: PLAYER_HP, flash: 0, atkAnim: 0, face: 1 };
        enemies = []; effects = []; popups = [];
        for (let i = 0; i < cfg.count; i++) spawnEnemy(cfg, true);
        score = 0; charge = 0; frames = 0;
        state = 'play';
        retryBtn.classList.add('hidden');
        diffPanel.classList.add('hidden');
        playPanel.classList.remove('hidden');
        loop();
    }

    function spawnEnemy(cfg, initial) {
        const pool = ALL_CATS.filter(function (f) { return f !== playerFile; });
        const file = pool[Math.floor(Math.random() * pool.length)];
        const type = cfg.mix[Math.floor(Math.random() * cfg.mix.length)];
        const st = STRENGTH[type];
        let x, y;
        do {   // プレイヤーから離れた場所に出す
            x = ENEMY_R + Math.random() * (W - ENEMY_R * 2);
            y = ENEMY_R + Math.random() * (H - ENEMY_R * 2);
        } while (Math.hypot(x - player.x, y - player.y) < 250);
        const a = Math.random() * Math.PI * 2;
        enemies.push({
            x: x, y: y, vx: Math.cos(a) * st.speed, vy: Math.sin(a) * st.speed,
            type: type, hp: st.hp, maxHp: st.hp, atk: st.atk, file: file,
            cooldown: Math.floor(Math.random() * ENEMY_ATK_INTERVAL), flash: 0, turn: 0
        });
    }

    // ========== 戦闘 ==========
    function touching(e) {
        return Math.hypot(e.x - player.x, e.y - player.y) < PLAYER_R + ENEMY_R + REACH;
    }

    function addPopup(x, y, text, color) {
        popups.push({ x: x, y: y, text: text, color: color || '#fff200', t: 45 });
    }

    function killEnemy(e, bySpecial) {
        score += 1;
        if (!bySpecial) charge += 1;
        addPopup(e.x, e.y - 20, '+1');
        effects.push({ x: e.x, y: e.y, t: 0, big: bySpecial });
    }

    // スペースキー1回＝攻撃力2。接触している全ての猫に当たる
    function attack() {
        player.atkAnim = 10;
        let hit = false;
        enemies.forEach(function (e) {
            if (!touching(e)) return;
            hit = true;
            e.hp -= PLAYER_ATK;
            e.flash = 8;
            // ノックバック
            const d = Math.hypot(e.x - player.x, e.y - player.y) || 1;
            e.x += (e.x - player.x) / d * 12; e.y += (e.y - player.y) / d * 12;
            addPopup(e.x, e.y - 30, '-' + PLAYER_ATK, '#ffffff');
        });
        if (hit) effects.push({ x: player.x + player.face * 30, y: player.y, t: 0, small: true });
        const cfg = LEVELS[levelName], before = enemies.length;
        enemies = enemies.filter(function (e) {
            if (e.hp > 0) return true;
            killEnemy(e, false);
            return false;
        });
        for (let i = enemies.length; i < before; i++) spawnEnemy(cfg);
    }

    // 必殺技：今いる猫を全員消す
    function special() {
        if (charge < SPECIAL_COST) {
            addPopup(player.x, player.y - 60, T().notEnough, '#ff9f9f');
            return;
        }
        charge -= SPECIAL_COST;
        const cfg = LEVELS[levelName], n = enemies.length;
        enemies.forEach(function (e) { killEnemy(e, true); });
        enemies = [];
        effects.push({ x: player.x, y: player.y, t: 0, wave: true });
        for (let i = 0; i < n; i++) spawnEnemy(cfg);   // 少し離れた所に新しい猫が出る
    }

    function update() {
        if (state !== 'play') return;
        frames++;

        // --- プレイヤー移動 ---
        let dx = 0, dy = 0;
        if (keys.ArrowLeft || keys.KeyA) dx -= 1;
        if (keys.ArrowRight || keys.KeyD) dx += 1;
        if (keys.ArrowUp || keys.KeyW) dy -= 1;
        if (keys.ArrowDown || keys.KeyS) dy += 1;
        if (dx || dy) {
            const l = Math.hypot(dx, dy);
            player.x += dx / l * PLAYER_SPEED; player.y += dy / l * PLAYER_SPEED;
            if (dx) player.face = dx;
        }
        player.x = Math.max(PLAYER_R, Math.min(W - PLAYER_R, player.x));
        player.y = Math.max(PLAYER_R, Math.min(H - PLAYER_R, player.y));
        if (player.flash > 0) player.flash--;
        if (player.atkAnim > 0) player.atkAnim--;

        // --- 敵 ---
        enemies.forEach(function (e) {
            if (e.flash > 0) e.flash--;
            // ときどきランダムに向きを変える
            if (--e.turn <= 0) {
                e.turn = 60 + Math.random() * 90;
                const a = Math.random() * Math.PI * 2, sp = STRENGTH[e.type].speed;
                e.vx = Math.cos(a) * sp; e.vy = Math.sin(a) * sp;
            }
            e.x += e.vx; e.y += e.vy;
            if (e.x < ENEMY_R) { e.x = ENEMY_R; e.vx = Math.abs(e.vx); }
            if (e.x > W - ENEMY_R) { e.x = W - ENEMY_R; e.vx = -Math.abs(e.vx); }
            if (e.y < ENEMY_R) { e.y = ENEMY_R; e.vy = Math.abs(e.vy); }
            if (e.y > H - ENEMY_R) { e.y = H - ENEMY_R; e.vy = -Math.abs(e.vy); }

            // 接触していると攻撃してくる
            if (e.cooldown > 0) e.cooldown--;
            if (touching(e) && e.cooldown <= 0) {
                e.cooldown = ENEMY_ATK_INTERVAL;
                player.hp -= e.atk;
                player.flash = 10;
                addPopup(player.x, player.y - 50, '-' + e.atk, '#ff6b6b');
            }
        });

        // --- 演出 ---
        effects.forEach(function (f) { f.t++; });
        effects = effects.filter(function (f) { return f.t < 30; });
        popups.forEach(function (p) { p.t--; p.y -= 0.7; });
        popups = popups.filter(function (p) { return p.t > 0; });

        // --- 終了判定 ---
        if (player.hp <= 0) { player.hp = 0; finishGame('hp'); }
        else if (timeLeft() <= 0) finishGame('time');
    }

    function timeLeft() { return Math.max(0, TIME_LIMIT - frames / 60); }

    function finishGame(reason) {
        state = 'over';
        const key = 'catRocketBest_' + levelName;
        const best = Math.max(score, +(localStorage.getItem(key) || 0));
        localStorage.setItem(key, best);
        resultBest = best;
        msgEl.textContent = (reason === 'time' ? T().timeUp : T().hpOut) + levelLabel(levelName);
        retryBtn.classList.remove('hidden');
    }

    // ========== メインループ ==========
    let lastTime = 0, acc = 0;
    function loop(now) {
        now = now || performance.now();
        if (!lastTime) lastTime = now;
        // 描画が重くても、ゲームの速さは60回/秒のまま保つ（最大5回まで追いつく）
        acc = Math.min(acc + (now - lastTime), 5 * 1000 / 60);
        lastTime = now;
        while (acc >= 1000 / 60) { update(); acc -= 1000 / 60; }
        draw();
        if (state === 'over') { rafId = null; lastTime = 0; acc = 0; return; }
        rafId = requestAnimationFrame(loop);
    }

    // ========== 描画 ==========
    function draw() {
        ctx.clearRect(0, 0, W, H);
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#1b2a4e'); g.addColorStop(1, '#3d5a99');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(255,220,0,0.8)'; ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, W - 4, H - 4);

        // 敵（y順で奥から描画）
        enemies.slice().sort(function (a, b) { return a.y - b.y; }).forEach(drawEnemy);
        drawPlayer();

        // エフェクト
        effects.forEach(function (f) {
            const k = f.t / 30;
            ctx.globalAlpha = 1 - k;
            if (f.wave) {
                ctx.strokeStyle = '#fff'; ctx.lineWidth = 12;
                ctx.beginPath(); ctx.arc(f.x, f.y, k * 1300, 0, Math.PI * 2); ctx.stroke();
            } else {
                ctx.fillStyle = f.small ? '#fff3a0' : '#ff7a2f';
                ctx.beginPath(); ctx.arc(f.x, f.y, (f.small ? 22 : 45) * k + 5, 0, Math.PI * 2); ctx.fill();
            }
            ctx.globalAlpha = 1;
        });

        drawHud();

        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = 'bold 20px sans-serif';
        popups.forEach(function (p) {
            ctx.globalAlpha = Math.min(1, p.t / 20);
            ctx.fillStyle = p.color;
            ctx.fillText(p.text, p.x, p.y);
            ctx.globalAlpha = 1;
        });

        if (state === 'over') {
            ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, W, H);
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillStyle = '#fff'; ctx.font = 'bold 36px sans-serif';
            ctx.fillText(T().result, W / 2, H / 2 - 70);
            ctx.fillStyle = '#fff200'; ctx.font = 'bold 72px sans-serif';
            ctx.fillText(score + ' ' + T().points, W / 2, H / 2);
            ctx.fillStyle = '#fff'; ctx.font = 'bold 26px sans-serif';
            ctx.fillText(T().best + ': ' + resultBest, W / 2, H / 2 + 70);
        }
    }

    function drawSprite(img, x, y, r, flip) {
        ctx.save();
        ctx.translate(x, y);
        if (flip) ctx.scale(-1, 1);
        if (img.complete && img.naturalWidth > 0) {
            ctx.drawImage(img, -r * 1.6, -r * 1.6, r * 3.2, r * 3.2);
        } else {
            ctx.font = '40px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText('🐱', 0, 0);
        }
        ctx.restore();
    }

    function drawBar(x, y, w, ratio, color) {
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x - w / 2, y, w, 6);
        ctx.fillStyle = color; ctx.fillRect(x - w / 2, y, w * Math.max(0, ratio), 6);
    }

    function drawEnemy(e) {
        const st = STRENGTH[e.type];
        ctx.globalAlpha = e.flash > 0 && e.flash % 2 ? 0.4 : 1;
        // 強さリング
        ctx.strokeStyle = st.color; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(e.x, e.y, ENEMY_R + 2, 0, Math.PI * 2); ctx.stroke();
        drawSprite(getImg(e.file), e.x, e.y, ENEMY_R, e.vx < 0);
        ctx.globalAlpha = 1;
        drawBar(e.x, e.y - ENEMY_R - 14, 40, e.hp / e.maxHp, st.color);
        ctx.fillStyle = st.color; ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(e.hp + '/' + e.maxHp, e.x, e.y - ENEMY_R - 20);
    }

    function drawPlayer() {
        ctx.globalAlpha = player.flash > 0 && player.flash % 2 ? 0.4 : 1;
        const ready = charge >= SPECIAL_COST;
        ctx.strokeStyle = ready ? '#fff200' : '#54a0ff'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(player.x, player.y, PLAYER_R + 3 + (player.atkAnim > 0 ? 6 : 0), 0, Math.PI * 2); ctx.stroke();
        drawSprite(playerImg, player.x, player.y, PLAYER_R, player.face < 0);
        ctx.globalAlpha = 1;
        drawBar(player.x, player.y - PLAYER_R - 14, 50, player.hp / PLAYER_HP, '#2ed573');
        ctx.fillStyle = '#fff'; ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(T().you + ' ' + player.hp + '/' + PLAYER_HP, player.x, player.y - PLAYER_R - 20);
    }

    function drawHud() {
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillStyle = '#fff'; ctx.font = 'bold 26px sans-serif';
        ctx.fillText('HP', 16, 14);
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(56, 16, 220, 22);
        ctx.fillStyle = '#2ed573'; ctx.fillRect(56, 16, 220 * player.hp / PLAYER_HP, 22);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 16px sans-serif';
        ctx.fillText(player.hp + ' / ' + PLAYER_HP, 120, 19);

        ctx.font = 'bold 26px sans-serif'; ctx.fillStyle = '#fff200';
        ctx.fillText(T().score + ' ' + score, 16, 48);

        const ready = charge >= SPECIAL_COST;
        ctx.font = 'bold 18px sans-serif'; ctx.fillStyle = ready ? '#fff200' : '#fff';
        ctx.fillText(ready ? T().ready : T().gauge + ' ' + charge + '/' + SPECIAL_COST, 16, 84);
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(16, 110, 200, 12);
        ctx.fillStyle = ready ? '#fff200' : '#ff9f43';
        ctx.fillRect(16, 110, 200 * Math.min(1, charge / SPECIAL_COST), 12);

        ctx.textAlign = 'right'; ctx.font = 'bold 30px sans-serif'; ctx.fillStyle = '#fff';
        ctx.fillText('⏱ ' + Math.ceil(timeLeft()) + 's', W - 16, 14);
        ctx.font = 'bold 16px sans-serif';
        ctx.fillText(levelLabel(levelName), W - 16, 52);
    }
})();
