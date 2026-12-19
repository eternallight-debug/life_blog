/* 国家公祭日：一支烛、一朵白菊、一个数字 */
(function () {
    'use strict';
    if (!window.Fest) return;
    var H = Fest.helpers;

    function pts() {
        var out = '';
        for (var i = 0; i < 12; i++) out += '<i class="pt" style="--a:' + (i * 30).toFixed(1) + '"></i>';
        for (var j = 0; j < 8; j++) out += '<i class="pt in" style="--a:' + (j * 45 + 22).toFixed(1) + '"></i>';
        return out;
    }

    Fest.add('memory', {
        name: '国家公祭日',
        menu: { '推荐': '铭记', '工具': '史册', '书架': '档案', '音乐': '静默', '电影': '纪录片' },
        html: function (ctx) {
            return '' +
                '<div class="gm">' +
                '<div class="gm-head">' +
                '<div class="gm-meta">' + ctx.meta + '</div>' +
                '<h1 class="gm-name">国家公祭日</h1>' +
                '<p class="gm-line">' + (ctx.line || '静默，然后记住') + '</p>' +
                '</div>' +
                '<div class="gm-candle" aria-hidden="true">' +
                '<span class="flame"></span><span class="glow"></span><span class="body"></span>' +
                '</div>' +
                '<div class="gm-num"><b id="gmNum">300000</b><span>遇难同胞</span></div>' +
                '<button class="gm-flower" type="button" aria-label="献花">' +
                '<span class="stem"></span>' + pts() +
                '</button>' +
                '<div class="gm-row" aria-hidden="true"></div>' +
                '<p class="gm-tip">献一朵白菊</p>' +
                '</div>';
        },
        mount: function (root) {
            var box = H.$('.gm', root);
            var flower = H.$('.gm-flower', root);
            var row = H.$('.gm-row', root);
            var tip = H.$('.gm-tip', root);
            var numEl = H.$('#gmNum', root);
            var shown = 0;
            var timer = null;
            var MAX = 12;

            // 数字慢慢走到 300000
            var target = 300000;
            var step = Math.ceil(target / 90);
            timer = setInterval(function () {
                shown = Math.min(target, shown + step);
                numEl.textContent = shown.toLocaleString('en-US');
                if (shown >= target) clearInterval(timer);
            }, 34);

            var count = 0;
            flower.addEventListener('click', function () {
                if (count >= MAX) {
                    tip.textContent = '花已满，记住就好';
                    return;
                }
                count++;
                var f = document.createElement('i');
                f.className = 'gm-mini';
                f.style.setProperty('--d', (count % 4) * .06 + 's');
                row.appendChild(f);
                box.classList.add('lit');
                H.burst(flower, 6, { cls: 'white', min: 14, max: 46, dmax: 1.1 });
                tip.textContent = count === 1 ? '一朵花，一句记着' : '奉上第 ' + count + ' 朵';
            });

            return function () { clearInterval(timer); };
        }
    });
})();
