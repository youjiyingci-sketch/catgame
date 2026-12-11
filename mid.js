// === 画面の要素を取得 ===
const title = document.getElementById('title');
const title2 = document.getElementById('title2');
const textInput = document.getElementById('name');
const select = document.getElementById('modeSelect');
const partnerTitle = document.getElementById('partner-title');
const actionBtn = document.querySelector('.action-btn');

// 言語ラジオボタン
const langLabel = document.getElementById('lang-label');
const langTw = document.getElementById('lang-tw');
const langJp = document.getElementById('lang-jp');
const langEn = document.getElementById('lang-en');

// カラー と レンジ
const colorInput = document.getElementById('myColor');
const rangeInput = document.getElementById('scaleRange');

// 1匹目
const name1 = document.querySelector('#box1 .poke-name');
const img1 = document.getElementById('poke-img1');

// 2匹目
const name2 = document.querySelector('#box2 .poke-name');
const img2 = document.getElementById('poke-img2');

// 3匹目
const name3 = document.querySelector('#box3 .poke-name');
const img3 = document.getElementById('poke-img3');

// パートナー表示用の要素を取得
const partnerName = document.querySelector('#partner1 .poke-name');
const partnerImg = document.getElementById('poke-img');
const partnerBox = document.getElementById('partner1');


// === 言語ごとのテキスト（ポケモンの名前以外） ===
const texts = {
    ja: {
        title: "好きなnekoを選んでね！",
        genTitle: function (n) { return "neko 第" + n + "世代"; },
        askName: "名前を入力してください",
        hello: function (name) { return "こんにちは！ " + name + " さん！"; },
        langLabel: "言語：",
        tw: "中国語", jp: "日本語", en: "英語",
        placeholder: "名前を入力...",
        options: ["世代を選んでね", "第1世代（neko1）", "第2世代（neko2）"],
        partnerTitle: "あなたのパートナーは？",
        button: "ゲームスタート",
        alert: "冒険をはじめよう！",
        game: {
            diffTitle: "難易度をえらんでね", easy: "簡単", normal: "普通", hard: "難しい",
            ctrl1: "スペースで攻撃！ 5ポイントで必殺技！",
            ctrl2: "移動：矢印キー / WASD　攻撃：スペース　必殺技：Xキー（ポイント5以上）",
            back: "もどる", retry: "もう一度",
            score: "スコア", gauge: "必殺ゲージ", ready: "⚡ 必殺技OK！ Xキー", notEnough: "ポイント不足！",
            timeUp: "🏁 タイムアップ！ ", hpOut: "😿 HPがなくなった… ",
            result: "結果", points: "ポイント", best: "ベスト", you: "自分"
        }
    },
    tw: {
        title: "選擇你喜歡的貓咪吧！",
        genTitle: function (n) { return "neko 第" + n + "世代"; },
        askName: "請輸入你的名字",
        hello: function (name) { return "你好！" + name + "！"; },
        langLabel: "語音導覽：",
        tw: "中文", jp: "日文", en: "英文",
        placeholder: "輸入內容...",
        options: ["請選擇世代", "第1世代（neko1）", "第2世代（neko2）"],
        partnerTitle: "你的夥伴是？",
        button: "開始遊戲",
        alert: "冒險開始吧！",
        game: {
            diffTitle: "請選擇難度", easy: "簡單", normal: "普通", hard: "困難",
            ctrl1: "按空白鍵攻擊！累積5分可使用必殺技！",
            ctrl2: "移動：方向鍵 / WASD　攻擊：空白鍵　必殺技：X鍵（5分以上）",
            back: "返回", retry: "再玩一次",
            score: "分數", gauge: "必殺技量表", ready: "⚡ 可使用必殺技！按 X 鍵", notEnough: "分數不足！",
            timeUp: "🏁 時間到！ ", hpOut: "😿 HP歸零了… ",
            result: "結果", points: "分", best: "最高紀錄", you: "我"
        }
    },
    en: {
        title: "Choose your favorite neko!",
        genTitle: function (n) { return "neko 第" + n + "世代"; },
        askName: "Please enter your name",
        hello: function (name) { return "Hello, " + name + "!"; },
        langLabel: "Language:",
        tw: "Chinese", jp: "Japanese", en: "English",
        placeholder: "Type here...",
        options: ["Choose a neko", "Gen 1 (neko1)", "Gen 2 (neko2)"],
        partnerTitle: "Who is your partner?",
        button: "START GAME",
        alert: "Let's start the adventure!",
        game: {
            diffTitle: "Choose a difficulty", easy: "Easy", normal: "Normal", hard: "Hard",
            ctrl1: "Press Space to attack! Special move at 5 points!",
            ctrl2: "Move: Arrow keys / WASD   Attack: Space   Special: X key (5+ points)",
            back: "Back", retry: "Retry",
            score: "SCORE", gauge: "Special gauge", ready: "⚡ Special ready! Press X", notEnough: "Not enough points!",
            timeUp: "🏁 Time's up! ", hpOut: "😿 Out of HP… ",
            result: "RESULT", points: "points", best: "Best", you: "YOU"
        }
    }
};

let currentLang = "jp"; // 最初は「中文」にチェックが入っているので tw


// === 世代ごとのポケモンデータ ===
const generationData = {
    gen1: {
        number: 1,
        p1: { name: "neko1", img: "neko1.png" },
        p2: { name: "neko2", img: "neko2.png" },
        p3: { name: "neko3", img: "neko3.png" }
    },
    gen2: {
        number: 2,
        p1: { name: "neko4", img: "neko4.png" },
        p2: { name: "neko5", img: "neko5.png" },
        p3: { name: "neko6", img: "neko6.png" }
    }
};


// === タイトル（h1）を今の言語・世代に合わせて更新 ===
function updateTitle() {
    const t = texts[currentLang];
    const data = generationData[select.value];
    if (data) {
        title.textContent = t.genTitle(data.number);
    } else {
        title.textContent = t.title;
    }
}

// === あいさつ文（title2）を今の言語・名前に合わせて更新 ===
function updateGreeting() {
    const t = texts[currentLang];
    const name = textInput.value.trim();
    if (name === "") {
        title2.textContent = t.askName;
    } else {
        title2.textContent = t.hello(name);
    }
}

// === 言語を切り替える ===
function switchLanguage() {
    if (langJp.checked) {
        currentLang = "ja";
    } else if (langEn.checked) {
        currentLang = "en";
    } else {
        currentLang = "tw";
    }

    const t = texts[currentLang];

    updateTitle();
    updateGreeting();

    langLabel.textContent = t.langLabel;
    document.querySelector('label[for="lang-tw"]').textContent = t.tw;
    document.querySelector('label[for="lang-jp"]').textContent = t.jp;
    document.querySelector('label[for="lang-en"]').textContent = t.en;

    textInput.placeholder = t.placeholder;

    // セレクトボックスの選択肢をすべて書き換え
    for (let i = 0; i < select.options.length; i++) {
        select.options[i].textContent = t.options[i];
    }

    partnerTitle.textContent = t.partnerTitle;
    actionBtn.textContent = t.button;

    // ゲーム画面の文字（canvas内の文字は game.js が getGameText() で読み取る）
    const g = t.game;
    document.getElementById('diff-title').textContent = g.diffTitle;
    document.querySelector('.diff-btn[data-level="easy"]').textContent = g.easy;
    document.querySelector('.diff-btn[data-level="normal"]').textContent = g.normal;
    document.querySelector('.diff-btn[data-level="hard"]').textContent = g.hard;
    document.getElementById('ctrl1').textContent = g.ctrl1;
    document.getElementById('ctrl2').textContent = g.ctrl2;
    document.getElementById('back-btn').textContent = g.back;
    document.getElementById('retry-btn').textContent = g.retry;
}

window.getGameText = function () { return texts[currentLang].game; };

langTw.addEventListener('change', switchLanguage);
langJp.addEventListener('change', switchLanguage);
langEn.addEventListener('change', switchLanguage);
switchLanguage(); // 最初に1回実行して表示をそろえる


// === カラー → 背景色 ===
colorInput.addEventListener('input', function () {
    document.body.style.backgroundColor = colorInput.value;
});


// === レンジ → タイトルの色 ===
rangeInput.addEventListener('input', function () {
    // 1〜50 の値を 0〜360 の色相（hue）に変換
    const hue = Math.round((rangeInput.value - 1) / 49 * 360);
    title.style.color = "hsl(" + hue + ", 90%, 60%)";
});


// === 名前入力のイベント ===
textInput.addEventListener('input', updateGreeting);


// === 世代選択のイベント ===
select.addEventListener('change', function () {
    const data = generationData[select.value];

    if (data) {
        updateTitle();

        // 3匹の表示を更新
        name1.textContent = data.p1.name;
        img1.src = data.p1.img;

        name2.textContent = data.p2.name;
        img2.src = data.p2.img;

        name3.textContent = data.p3.name;
        img3.src = data.p3.img;
    }
});


// === ポケモンをクリックしてパートナーに選ぶ処理 ===
function setPartner(name, imgSrc, bgColor) {
    partnerName.textContent = name;
    partnerImg.src = imgSrc;

}

document.getElementById('box1').addEventListener('click', function () {
    setPartner(name1.textContent, img1.src, getComputedStyle(this).backgroundColor);
});

document.getElementById('box2').addEventListener('click', function () {
    setPartner(name2.textContent, img2.src, getComputedStyle(this).backgroundColor);
});

document.getElementById('box3').addEventListener('click', function () {
    setPartner(name3.textContent, img3.src, getComputedStyle(this).backgroundColor);
});


window.jump = function jump() {
    // パートナー未選択なら始められない
    if (partnerName.textContent === "") {
        alert("nekoを選んでね！");
        return;
    }

    // 選択画面で決めた情報をゲーム画面へ渡す
    // document.getElementById('game-greeting').textContent =
    //     texts[currentLang].alert + " " + textInput.value;

    // 画面切り替え
    document.body.classList.add('in-game');
    document.getElementById('select-screen').classList.add('hidden');
    document.getElementById('game-screen').classList.remove('hidden');

    // game.js 側でゲームを準備（猫の画像を渡す）
    initGameScreen(partnerImg.src);
};

document.getElementById('back-btn').addEventListener('click', function () {
    stopGame();
    if (window.stopBg) stopBg();
    document.body.classList.remove('in-game');
    document.getElementById('game-screen').classList.add('hidden');
    document.getElementById('select-screen').classList.remove('hidden');
});
