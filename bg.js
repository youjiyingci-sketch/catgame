// グローバル関数 setup/draw ではなく、インスタンスモードで他のスクリプトと分離しています。
(function () {
    let bg = null;

    const sketch = function (p) {
        p.setup = function () {
            p.pixelDensity(1);   // 高解像度画面での描画負荷を下げる
            const c = p.createCanvas(p.windowWidth, p.windowHeight);
            c.parent('p5-bg');
            p.frameRate(60);
        };

        p.draw = function () {
            p.background(15, 23, 42, 25);

            p.randomSeed(99);
            p.noStroke();
            for (let i = 0; i < 80; i++) {
                let sx = p.random(p.width);
                let sy = p.random(p.height);
                let sSize = p.random(1, 4);
                p.fill(255, 255, 255, p.random(100, 200));
                p.circle(sx, sy, sSize);
            }

            let time = p.frameCount;

            for (let i = 0; i < p.height; i += 90) {
                let r = p.map(p.sin(time * 0.2), -1, 1, 20, 50);
                let x1 = p.map(p.sin(time * 0.02), -1, 1, 20, p.width - 20);
                let x2 = p.map(p.sin(time * 0.02), -1, 1, p.width - 20, 20);

                p.fill(151, 0, 0, 200);
                p.circle(x1, i, r);

                p.fill(244, 15, 0, 200);
                p.circle(x2, i + 45, r);
            }
        };

        p.windowResized = function () {
            p.resizeCanvas(p.windowWidth, p.windowHeight);
        };
    };

    // ゲーム画面を開いたとき
    window.startBg = function () {
        if (!bg) {
            bg = new p5(sketch);
        } else {
            bg.clear();
            bg.loop();
        }
    };

    // 選択画面に戻ったとき（無駄な描画を止める）
    window.stopBg = function () {
        if (bg) bg.noLoop();
    };

    // === 背景をクリックすると、ランダムな猫がポンッと出てすぐ消える ===
    const CAT_IMGS = ['neko1.png', 'neko2.png', 'neko3.png', 'neko4.png', 'neko5.png'];

    document.addEventListener('mousedown', function (e) {
        // ゲーム画面のときだけ
        if (!document.body.classList.contains('in-game')) return;
        // ボタン・ゲームのキャンバスなどをクリックしたときは出さない
        if (e.target.closest('button, input, select, label, #game-canvas')) return;

        const img = document.createElement('img');
        img.src = CAT_IMGS[Math.floor(Math.random() * CAT_IMGS.length)];
        img.className = 'pop-cat';
        const size = 80 + Math.random() * 80;               // 80〜160px
        img.style.width = size + 'px';
        img.style.left = (e.clientX - size / 2) + 'px';
        img.style.top = (e.clientY - size / 2) + 'px';
        img.style.setProperty('--rot', (Math.random() * 60 - 30) + 'deg');
        document.body.appendChild(img);

        // アニメーションが終わったら削除
        img.addEventListener('animationend', function () { img.remove(); });
    });
})();
