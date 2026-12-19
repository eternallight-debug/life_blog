/* 冬至：九九消寒图。一枝素梅、九朵、八十一瓣，日染一瓣 */
(function () {
    'use strict';
    if (!window.Fest) return;
    var H = Fest.helpers;

    // 九个枝节点，每个节点开一朵梅花（九瓣），合计八十一瓣
    var NODES = [
        [112, 330], [170, 292], [228, 252], [286, 214], [344, 180],
        [402, 150], [458, 124], [508, 104], [552, 92]
    ];
    var BRANCH = 'M64 372 Q112 342 168 300 Q226 258 284 220 Q346 182 404 152 Q462 126 512 106 Q534 98 556 92';

    var SONG = ['一九二九不出手', '三九四九冰上走', '五九六九沿河看柳', '七九河开，八九燕来', '九九加一九，耕牛遍地走'];

    Fest.add('term-冬至', {
        name: '冬至',
        menu: { '推荐': '数九', '工具': '暖炉', '书架': '旧历', '音乐': '寒夜', '生活': '饺子' },
        html: function (ctx) {
            var day = 0;
            var flowers = NODES.map(function (n, fi) {
                var ps = '';
                for (var k = 0; k < 9; k++) {
                    day++;
                    var a = (k / 9) * Math.PI * 2 - Math.PI / 2;
                    var r = 13.5;
                    var x = n[0] + Math.cos(a) * r;
                    var y = n[1] + Math.sin(a) * r;
                    var rot = (k / 9) * 360;
                    ps += '<ellipse class="dz-petal" data-day="' + day + '" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) +
                        '" rx="4.6" ry="7.6" transform="rotate(' + rot.toFixed(0) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')" />';
                }
                return '<g class="dz-flower" data-f="' + (fi + 1) + '"><circle class="dz-eye" cx="' + n[0] + '" cy="' + n[1] + '" r="3.4" />' + ps + '</g>';
            }).join('');
            return '' +
                '<div class="dz">' +
                '<div class="dz-head">' +
                '<div class="dz-meta">' + ctx.meta + '</div>' +
                '<h1 class="dz-name"><span>冬</span><span>至</span></h1>' +
                '<p class="dz-line">' + (ctx.line || '蚯蚓结，麋角解') + '</p>' +
                '</div>' +
                '<div class="dz-figure">' +
                '<svg viewBox="0 0 620 420" role="img" aria-label="九九消寒图">' +
                '<path class="dz-branch" d="' + BRANCH + '" />' +
                '<path class="dz-branch thin" d="M170 292 Q196 340 246 360" />' +
                '<path class="dz-branch thin" d="M402 150 Q436 190 492 198" />' +
                '<path class="dz-branch thin" d="M508 104 Q534 140 578 146" />' +
                flowers +
                '</svg>' +
                '</div>' +
                '<p class="dz-count"><b class="n">0</b><i>/81</i></p>' +
                '<div class="dz-song">' + SONG.map(function (s, i) { return '<span class="dz-verse" data-g="' + (i + 1) + '">' + s + '</span>'; }).join('') + '</div>' +
                '<button class="dz-bowl" type="button" aria-label="一碗饺子"><span class="b"><i class="dm dm1"></i><i class="dm dm2"></i><i class="dm dm3"></i></span><span class="steam"><i></i><i></i><i></i></span></button>' +
                '<p class="dz-tip">点一瓣，染一瓣 —— 八十一瓣染尽，春天就来了</p>' +
                '</div>';
        },
        mount: function (root, ctx) {
            var box = H.$('.dz', root);
            var petals = H.$$('.dz-petal', root);
            var flowers = H.$$('.dz-flower', root);
            var num = H.$('.dz-count .n', root);
            var tip = H.$('.dz-tip', root);
            var bowl = H.$('.dz-bowl', root);
            var verses = H.$$('.dz-verse', root);
            var key = 'dz-' + (ctx.ymd ? ctx.ymd.y : new Date().getFullYear());
            var saved = [];
            try { saved = JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { saved = []; }

            function paint() {
                var n = 0;
                petals.forEach(function (p) {
                    var d = +p.dataset.day;
                    if (saved.indexOf(d) >= 0) { p.classList.add('dye'); n++; }
                });
                num.textContent = n;
                flowers.forEach(function (f, i) {
                    var cnt = 0;
                    H.$$('.dz-petal', f).forEach(function (p) { if (p.classList.contains('dye')) cnt++; });
                    f.classList.toggle('done', cnt === 9);
                });
                verses.forEach(function (v) {
                    var g = +v.dataset.g;
                    v.classList.toggle('lit', n >= g * 9);
                });
                if (n >= 81) tip.textContent = '九尽桃花开';
                return n;
            }

            petals.forEach(function (p) {
                p.addEventListener('click', function () {
                    var d = +p.dataset.day;
                    var idx = saved.indexOf(d);
                    if (idx >= 0) saved.splice(idx, 1); else saved.push(d);
                    try { localStorage.setItem(key, JSON.stringify(saved)); } catch (e) { }
                    var n = paint();
                    if (idx < 0 && n % 9 === 0) tip.textContent = SONG[Math.min(4, n / 9 - 1)];
                    else if (n < 81) tip.textContent = '第 ' + n + ' 瓣';
                    if (n >= 81) { box.classList.add('all'); H.burst(box, 26, { cls: 'ink', min: 40, max: 180, dmax: 2 }); }
                });
            });
            paint();

            bowl.addEventListener('click', function () {
                bowl.classList.toggle('hot');
                if (bowl.classList.contains('hot')) H.burst(bowl, 6, { cls: 'steamdot', min: 8, max: 30, dmax: 1.5 });
            });

            return function () { };
        }
    });
})();
