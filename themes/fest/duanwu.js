/* 端午：擂鼓划桨，龙舟靠岸剥粽子 */
(function () {
    'use strict';
    if (!window.Fest) return;
    var H = Fest.helpers;

    Fest.add('duanwu', {
        name: '端午',
        menu: { '推荐': '江上', '工具': '艾草', '书架': '楚辞', '音乐': '鼓点', '游戏': '龙舟', '生活': '粽子' },
        html: function (ctx) {
            var oars = '';
            for (var i = 0; i < 6; i++) oars += '<i class="oar"></i>';
            return '' +
                '<div class="dw">' +
                '<div class="dw-sky" aria-hidden="true"></div>' +
                '<div class="dw-hills" aria-hidden="true"><i></i><i></i></div>' +
                '<div class="dw-head">' +
                '<div class="dw-meta">' + ctx.meta + '</div>' +
                '<h1 class="dw-name">' + ctx.name + '</h1>' +
                '<p class="dw-line">' + (ctx.line || '彩线轻缠红玉臂') + '</p>' +
                '</div>' +
                '<div class="dw-river">' +
                '<div class="dw-wave w1"></div><div class="dw-wave w2"></div>' +
                '<div class="dw-boat">' +
                '<svg class="dragon" viewBox="0 0 96 68" aria-hidden="true">' +
                '<path class="d-horn" d="M44 16 C44 4 54 -1 62 6" />' +
                '<path class="d-head" d="M6 30 C16 12 40 6 58 14 L74 22 L92 26 L80 34 L88 44 L58 54 C34 60 14 48 6 30 Z" />' +
                '<path class="d-jaw" d="M22 44 C36 56 52 52 64 46 L54 54 C40 60 28 54 22 44 Z" />' +
                '<circle class="d-eye" cx="56" cy="24" r="4.6" />' +
                '<path class="d-teeth" d="M68 40 L74 44 L68 48 L62 44 Z" />' +
                '</svg>' +
                '<span class="whisk"></span><span class="whisk w2"></span>' +
                '<span class="hull"></span>' +
                '<span class="oars">' + oars + '</span>' +
                '<span class="paddle"></span>' +
                '</div>' +
                '</div>' +
                '<button class="dw-drum" type="button" aria-label="擂鼓"><span class="skin"></span><span class="rim"></span><span class="beat"></span><i class="stand"></i><i class="mallet"></i></button>' +
                '<p class="dw-tip">擂鼓，划桨</p>' +
                '<div class="dw-zong" aria-hidden="true">' +
                '<button class="zong z1" type="button"><span class="leaf l"></span><span class="leaf r"></span><span class="rice">安康</span></button>' +
                '<button class="zong z2" type="button"><span class="leaf l"></span><span class="leaf r"></span><span class="rice">安康</span></button>' +
                '</div>' +
                '</div>';
        },
        mount: function (root) {
            var box = H.$('.dw', root);
            var boat = H.$('.dw-boat', root);
            var drum = H.$('.dw-drum', root);
            var tip = H.$('.dw-tip', root);
            var zongs = H.$$('.dw-zong .zong', root);
            var strokes = 0;
            var GOAL = 12;
            var timers = [];
            function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

            drum.addEventListener('click', function () {
                if (strokes >= GOAL) return;
                strokes++;
                boat.classList.remove('row');
                void boat.offsetWidth;
                boat.classList.add('row');
                drum.classList.add('hit');
                later(function () { drum.classList.remove('hit'); }, 180);
                boat.style.setProperty('--x', (strokes / GOAL * 46).toFixed(1) + '%');
                H.burst(H.$('.dw-river', root), 4, { cls: 'spray', min: 12, max: 40, dmax: .7 });
                tip.textContent = strokes >= GOAL ? '靠岸了，剥个粽子' : '第 ' + strokes + ' 桨 · 还剩 ' + (GOAL - strokes);
                if (strokes >= GOAL) {
                    box.classList.add('arrived');
                    later(function () {
                        zongs.forEach(function (z, i) {
                            later(function () { z.classList.add('in'); }, i * 130);
                        });
                    }, 260);
                }
            });

            zongs.forEach(function (z) {
                z.addEventListener('click', function () {
                    z.classList.toggle('peel');
                    tip.textContent = z.classList.contains('peel') ? '粽叶剥开，里面是「安康」' : '靠岸了，剥个粽子';
                });
            });

            return function () { timers.forEach(clearTimeout); };
        }
    });
})();
