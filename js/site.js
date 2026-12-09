/* SHUTTLE WORKS サイト試作：動く部分

   このファイル1つで、全ページの「押すと変わる所」を動かしています。
   それぞれのブロックは、そのページに部品があるときだけ動きます。
   1. 虫めがね          （トップ、生地、型1点）
   2. 織り上がりは1回だけ（トップ）
   3. 見本をめくる      （トップ）
   4. 枚数と種類で絞る  （選ぶ）
   5. 写真の切り替えと、枚数の計算（型1点）
   6. 色見本            （つくる）
   7. 相談フォーム      （相談する）
*/
(function () {
  'use strict';

  /* 金額を ¥12,000 の形にする */
  function yen(v) {
    return '¥' + String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  /* 条件に合う部品を、配列で全部取る */
  function all(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  /* 並んだボタンのうち、押した1つだけを「選択中」にする */
  function press(buttons, picked) {
    buttons.forEach(function (b) {
      b.setAttribute('aria-pressed', b === picked ? 'true' : 'false');
    });
  }

  /* ---------- 1. 虫めがね ---------- */
  /* data-lens が付いた生地の上でマウスを動かすと、その場所を3倍に拡大した四角が出る */
  all('[data-lens]').forEach(function (box) {
    var glass = box.querySelector('[data-lens-glass]');
    if (!glass) return;
    box.addEventListener('pointermove', function (e) {
      var r = box.getBoundingClientRect();
      var x = e.clientX - r.left;
      var y = e.clientY - r.top;
      glass.style.left = x + 'px';
      glass.style.top = y + 'px';
      /* 85 は四角の内側の半分の大きさ、3 は拡大の倍率 */
      glass.style.backgroundPosition = (85 - 3 * x) + 'px ' + (85 - 3 * y) + 'px';
      glass.style.display = 'block';
    });
    box.addEventListener('pointerleave', function () {
      glass.style.display = 'none';
    });
  });

  /* ---------- 2. 織り上がりは1回だけ ---------- */
  /* 同じ人が別のページから戻ってきたときは、動きを出さない */
  if (document.querySelector('.ori')) {
    try {
      if (sessionStorage.getItem('ori-sumi')) {
        document.body.classList.add('sumi');
      } else {
        sessionStorage.setItem('ori-sumi', '1');
      }
    } catch (e) { /* 保存できない設定のブラウザでは、毎回動く */ }
  }

  /* ---------- 3. 見本をめくる ---------- */
  var swatches = all('[data-swatch]');
  if (swatches.length) {
    var ASK = '[先方に確認]';
    /* 生地票の中身。混率が公開されているのは1つ目だけ */
    var looks = [
      { sku: 'MODI-WWBL011', name: 'ESSENTIAL ZIP BLOUSON', tint: 'none',
        rows: [['混率', 'ポリエステル100%'], ['手ざわり', '綿のよう'], ['手入れ', 'しわになりにくく、乾きが速い'], ['機能', 'ストレッチ、静電気を防ぐ糸入り']],
        prices: [['30〜50枚', '¥18,000'], ['51〜100枚', '¥12,000'], ['101〜300枚', '¥7,000']] },
      { sku: 'MODI-WWSH003', name: 'UTILITY POLO SH', tint: 'hue-rotate(-130deg) saturate(0.55)',
        rows: [['混率', ASK], ['手ざわり', ASK], ['手入れ', ASK], ['機能', ASK]],
        prices: [['30〜50枚', '¥14,000'], ['51〜100枚', '¥8,000'], ['101〜300枚', '¥5,500']] },
      { sku: 'MODI-WWPT008', name: 'WEBBING BELT CARGO PANTS', tint: 'grayscale(1)',
        rows: [['混率', ASK], ['手ざわり', ASK], ['手入れ', ASK], ['機能', ASK]],
        prices: [['30〜50枚', '¥13,000'], ['51〜100枚', '¥8,500'], ['101〜300枚', '¥7,000']] }
    ];
    var DT = '<dt style="padding: 8px 16px 8px 0; border-top: 1px solid #C9CCD4; color: #585D6C; white-space: nowrap">';
    var DD = '<dd style="margin: 0; padding: 8px 0; border-top: 1px solid #C9CCD4; font-weight: 700';
    swatches.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var t = looks[Number(btn.getAttribute('data-swatch'))];
        press(swatches, btn);
        swatches.forEach(function (b) {
          b.style.borderColor = b === btn ? '#C4262E' : '#FFFFFF';
        });
        /* 大きな生地と虫めがねの色を替える */
        all('[data-lens] > .kiji').forEach(function (el) {
          el.style.filter = t.tint;
        });
        document.getElementById('tk-sku').textContent = t.sku;
        document.getElementById('tk-name').textContent = t.name;
        document.getElementById('tk-rows').innerHTML =
          t.rows.map(function (r) { return DT + r[0] + '</dt>' + DD + '">' + r[1] + '</dd>'; }).join('') +
          t.prices.map(function (p) { return DT + p[0] + '</dt>' + DD + '; text-align: right">' + p[1] + '</dd>'; }).join('');
      });
    });
  }

  /* ---------- 4. 枚数と種類で絞る ---------- */
  /* 型のデータは erabu.html の <li data-cat="種類" data-p="3段の価格"> に書いてある */
  var list = document.getElementById('kata-list');
  if (list) {
    var tierNames = ['30〜50枚', '51〜100枚', '101〜300枚'];
    var tier = 0;
    var cat = 'all';
    var items = all('li[data-cat]', list);
    var tierButtons = all('button[data-tier]');
    var catButtons = all('button[data-cat]');
    var draw = function () {
      var shown = 0;
      items.forEach(function (li) {
        var show = cat === 'all' || li.getAttribute('data-cat') === cat;
        li.hidden = !show;
        if (show) shown += 1;
        var price = Number(li.getAttribute('data-p').split(',')[tier]);
        li.querySelector('[data-nedan]').textContent = '1枚 ' + yen(price);
      });
      document.getElementById('count').textContent =
        shown + '型を表示しています。' + tierNames[tier] + 'つくるときの価格です。';
    };
    tierButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        tier = Number(btn.getAttribute('data-tier'));
        press(tierButtons, btn);
        draw();
      });
    });
    catButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        cat = btn.getAttribute('data-cat');
        press(catButtons, btn);
        draw();
      });
    });
  }

  /* ---------- 5. 型1点：写真の切り替えと、枚数の計算 ---------- */
  var viewButtons = all('button[data-view]');
  if (viewButtons.length) {
    viewButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var isKiji = btn.getAttribute('data-view') === 'kiji';
        press(viewButtons, btn);
        document.getElementById('view-kiji').hidden = !isKiji;
        document.getElementById('view-photo').hidden = isKiji;
        document.getElementById('photo-label').textContent = '写真：' + btn.textContent;
        document.getElementById('photo-memo').textContent = btn.getAttribute('data-memo');
      });
    });
  }
  var maisu = document.getElementById('maisu');
  if (maisu) {
    /* 価格の段は kata.html の <dd data-band="下限,上限,単価"> に書いてある */
    var bands = all('[data-band]').map(function (dd) {
      var p = dd.getAttribute('data-band').split(',').map(Number);
      return { lo: p[0], hi: p[1], price: p[2], note: dd.querySelector('[data-note]') };
    });
    var calc = function () {
      var n = parseInt(maisu.value, 10);
      var hit = null;
      bands.forEach(function (b) {
        var on = n >= b.lo && n <= b.hi;
        b.note.textContent = on ? 'この枚数' : '';
        if (on) hit = b;
      });
      var unit = '枚数を入れてください';
      var total = '';
      if (hit) {
        unit = '1枚 ' + yen(hit.price);
        total = n + '枚で、合計 ' + yen(n * hit.price);
      } else if (n < 30) {
        unit = '30枚から承ります';
      } else if (n > 300) {
        unit = '301枚からは、お見積もりします';
      }
      document.getElementById('unit').textContent = unit;
      document.getElementById('total').textContent = total;
    };
    maisu.addEventListener('input', calc);
  }

  /* ---------- 6. 色見本 ---------- */
  var colours = all('button[data-iro]');
  if (colours.length) {
    colours.forEach(function (btn) {
      btn.addEventListener('click', function () {
        press(colours, btn);
        document.getElementById('iro-big').style.filter = btn.querySelector('span').style.filter;
        document.getElementById('iro-name').textContent = btn.getAttribute('aria-label');
      });
    });
  }

  /* ---------- 7. 相談フォーム ---------- */
  var form = document.getElementById('soudan-form');
  if (form) {
    var kinds = {
      mihon: { lead: '見本をお送りします。送り先を教えてください。', send: '見本を請求する' },
      mitsumori: { lead: '型や枚数が決まっていなくても、送れます。', send: '見積もりを頼む' },
      kantei: { lead: 'いまの制服で困っていることを教えてください。', send: '生地鑑定を申し込む' },
      shiryo: { lead: '会社の資料を、メールでお送りします。', send: '資料をもらう' }
    };
    var pickButtons = all('button[data-pick]');
    var groups = all('[data-kind]', form);
    var choose = function (kind) {
      pickButtons.forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-pick') === kind ? 'true' : 'false');
      });
      groups.forEach(function (g) {
        var on = g.getAttribute('data-kind') === kind;
        g.hidden = !on;
        /* 隠した欄は使えなくしておく。こうしないと、見えない「必須」の欄が送信を止める */
        all('input, select, textarea', g).forEach(function (el) { el.disabled = !on; });
      });
      document.getElementById('lead').textContent = kinds[kind].lead;
      document.getElementById('send-label').textContent = kinds[kind].send;
    };
    pickButtons.forEach(function (btn) {
      btn.addEventListener('click', function () { choose(btn.getAttribute('data-pick')); });
    });
    choose('mitsumori');

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      /* いまは、どこにも送っていません。
         公開するときは、ここに送信の処理（フォームのサービスや自社のプログラム）をつなぎます。 */
      document.getElementById('form-area').hidden = true;
      document.getElementById('done-area').hidden = false;
    });
    document.getElementById('reset').addEventListener('click', function () {
      form.reset();
      document.getElementById('done-area').hidden = true;
      document.getElementById('form-area').hidden = false;
    });
  }
})();
