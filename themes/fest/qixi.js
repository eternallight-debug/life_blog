/* 七夕：点亮七颗星，鹊桥成形 */
(function () {
    'use strict';
    if (!window.Fest) return;
    var H = Fest.helpers;

    var STARS = [
        { x: 22, y: 42 }, { x: 34, y: 30 }, { x: 46, y: 40 }, { x: 50, y: 55 },
        { x: 58, y: 38 }, { x: 68, y: 30 }, { x: 78, y: 44 }
    ];
    var BRIDGE = [];
    for (var i = 0; i < 9; i++) {
        var t = i / 8;
        BRIDGE.push({ x: 16 + t * 68, y: 66 - Math.sin(t * Math.PI) * 12 });
    }

    Fest.add('qixi', {
        name: '七夕',
        menu: { '推荐': '星河', '工具': '针线', '书架': '诗话', '音乐': '琴声', '游戏': '乞巧', '电影': '旧梦' },
        html: function (ctx) {
            var sky = '';
            for (var i = 0; i < 70; i++) {
                sky += '<i style="left:' + (Math.random() * 100).toFixed(2) + '%;top:' + (Math.random() * 78).toFixed(2) + '%;opacity:' + (0.2 + Math.random() * 0.6).toFixed(2) + ';animation-delay:-' + (Math.random() * 6).toFixed(1) + 's"></i>';
            }
            var stars = STARS.map(function (s, i) {
                return '<button class="qx-star" type="button" style="left:' + s.x + '%;top:' + s.y + '%" aria-label="星"><i></i><b>✦</b></button>';
            }).join('');
            var bridge = BRIDGE.map(function (b, i) {
                return '<i class="qx-dot" style="left:' + b.x.toFixed(2) + '%;top:' + b.y.toFixed(2) + '%"></i>';
            }).join('');
            return '' +
                '<div class="qx">' +
                '<div class="qx-sky" aria-hidden="true">' + sky + '</div>' +
                '<div class="qx-river" aria-hidden="true"></div>' +
                '<div class="qx-head">' +
                '<div class="qx-meta">' + ctx.meta + '</div>' +
                '<h1 class="qx-name">' + ctx.name + '</h1>' +
                '<p class="qx-line">' + (ctx.line || '纤云弄巧，飞星传恨') + '</p>' +
                '</div>' +
                '<div class="qx-stage">' +
                stars +
                '<div class="qx-bridge" aria-hidden="true">' + bridge + '</div>' +
                '<div class="qx-pair" aria-hidden="true"><span class="nl"><b>牛郎</b></span><span class="zn"><b>织女</b></span></div>' +
                '</div>' +
                '<p class="qx-tip">点亮七颗星，桥就架起来了</p>' +
                '</div>';
        },
        mount: function (root) {
            var box = H.$('.qx', root);
            var stars = H.$$('.qx-star', root);
            var dots = H.$$('.qx-dot', root);
            var tip = H.$('.qx-tip', root);
            var line = H.$('.qx-line', root);
            var lit = 0;

            stars.forEach(function (s) {
                s.addEventListener('click', function () {
                    if (s.classList.contains('on') || lit >= stars.length) return;
                    s.classList.add('on');
                    H.burst(s, 6, { cls: 'star', min: 10, max: 40, dmax: 1.1 });
                    lit++;
                    if (dots[lit - 1]) dots[lit - 1].classList.add('on');
                    if (lit < stars.length) {
                        tip.textContent = '第 ' + lit + ' 颗 · 还差 ' + (stars.length - lit) + ' 颗';
                        return;
                    }
                    box.classList.add('done');
                    line.textContent = '金风玉露一相逢，便胜却人间无数';
                    tip.textContent = '鹊桥成了，一年一会';
                    setTimeout(function () {
                        dots.forEach(function (d, i) {
                            setTimeout(function () { d.classList.add('glow'); }, i * 80);
                        });
                    }, 300);
                });
            });

            return function () { };
        }
    });
})();
