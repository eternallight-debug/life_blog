/* 除夕：一桌年夜饭、一锅饺子、子时 */
(function () {
    'use strict';
    if (!window.Fest) return;
    var H = Fest.helpers;

    var DISHES = [
        ['d-fish', '鱼', '年年有余'],
        ['d-jiao', '饺子', '更岁交子'],
        ['d-gao', '年糕', '步步高'],
        ['d-mian', '长面', '长寿绵长'],
        ['d-tang', '汤圆', '团团圆圆'],
        ['d-ji', '鸡', '大吉大利']
    ];

    Fest.add('chuxi', {
        name: '除夕',
        menu: { '推荐': '守岁', '工具': '年货', '书架': '旧年', '音乐': '锣鼓', '生活': '年饭' },
        html: function (ctx) {
            var dishes = DISHES.map(function (d) {
                return '<button class="cx-dish ' + d[0] + '" type="button"><i></i><b>' + d[1] + '</b><em>' + d[2] + '</em></button>';
            }).join('');
            return '' +
                '<div class="cx">' +
                '<div class="cx-glow"></div>' +
                '<div class="cx-head">' +
                '<div class="cx-meta">' + ctx.meta + '</div>' +
                '<h1 class="cx-name">除 夕</h1>' +
                '<p class="cx-line">' + (ctx.line || '守岁到天明') + '</p>' +
                '</div>' +
                '<div class="cx-clock"><span class="lbl">距 子 时</span><b class="val">--:--:--</b></div>' +
                '<div class="cx-table">' + dishes + '</div>' +
                '<button class="cx-pot" type="button" aria-label="下饺子">' +
                '<span class="cx-pot-body"><span class="dum d1"></span><span class="dum d2"></span><span class="dum d3"></span></span>' +
                '<span class="cx-steam"><i></i><i></i><i></i></span>' +
                '</button>' +
                '<p class="cx-tip">点一道菜，看看这桌的彩头</p>' +
                '</div>';
        },
        mount: function (root, ctx) {
            var tip = H.$('.cx-tip', root);
            var val = H.$('.cx-clock .val', root);
            var pot = H.$('.cx-pot', root);
            var dishes = H.$$('.cx-dish', root);
            var timer = null;

            dishes.forEach(function (d) {
                d.addEventListener('click', function () {
                    dishes.forEach(function (o) { if (o !== d) o.classList.remove('on'); });
                    d.classList.toggle('on');
                    tip.textContent = d.classList.contains('on') ? H.$('em', d).textContent : '点一道菜，看看这桌的彩头';
                });
            });

            pot.addEventListener('click', function () {
                pot.classList.toggle('boiling');
                if (pot.classList.contains('boiling')) {
                    tip.textContent = '水开了，饺子浮起来就算熟了';
                    H.burst(pot, 8, { cls: 'steamdot', min: 10, max: 34, dmax: 1.6 });
                }
            });

            // 子时倒计时（只算到当天 24:00）
            function tick() {
                var now = new Date();
                var end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0);
                var s = Math.max(0, Math.floor((end - now) / 1000));
                var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
                val.textContent = [h, m, ss].map(function (n) { return (n < 10 ? '0' : '') + n; }).join(':');
            }
            tick();
            timer = setInterval(tick, 1000);

            return function () { clearInterval(timer); };
        }
    });
})();
