/* 元宵：四盏灯笼，四个灯谜，一碗汤圆 */
(function () {
    'use strict';
    if (!window.Fest) return;
    var H = Fest.helpers;

    var RIDDLES = [
        ['白昼不见，夜里才来，', '月亮'],
        ['圆圆一个，肚里有甜，', '汤圆'],
        ['千条线，万条线，', '雨'],
        ['一盏一盏挂门前，', '灯笼']
    ];
    var CHARS = ['元', '宵', '灯', '谜'];

    Fest.add('yuanxiao', {
        name: '元宵',
        menu: { '推荐': '观灯', '工具': '灯谜', '书架': '灯录', '音乐': '锣鼓', '生活': '汤圆' },
        html: function (ctx) {
            var row = RIDDLES.map(function (r, i) {
                return '<button class="yx-lan" type="button" style="--i:' + i + '">' +
                    '<span class="wire"></span>' +
                    '<span class="lamp"><b>' + CHARS[i] + '</b></span>' +
                    '<span class="tassel"></span>' +
                    '<span class="slip"><i class="q">' + r[0] + '</i><i class="a">' + r[1] + '</i></span>' +
                    '</button>';
            }).join('');
            return '' +
                '<div class="yx">' +
                '<div class="yx-head">' +
                '<div class="yx-meta">' + ctx.meta + '</div>' +
                '<h1 class="yx-name">元 宵</h1>' +
                '<p class="yx-line">' + (ctx.line || '火树银花合') + '</p>' +
                '</div>' +
                '<div class="yx-row">' + row + '</div>' +
                '<p class="yx-tip">点灯，看谜</p>' +
                '<button class="yx-bowl" type="button" aria-label="汤圆">' +
                '<span class="bowl"><i class="t t1"></i><i class="t t2"></i><i class="t t3"></i><i class="t t4"></i><i class="t t5"></i><i class="t t6"></i></span>' +
                '<span class="yx-steam"><i></i><i></i><i></i></span>' +
                '</button>' +
                '</div>';
        },
        mount: function (root) {
            var tip = H.$('.yx-tip', root);
            var bowl = H.$('.yx-bowl', root);
            var lans = H.$$('.yx-lan', root);
            var solved = 0;

            lans.forEach(function (l) {
                l.addEventListener('click', function () {
                    if (!l.classList.contains('lit')) {
                        l.classList.add('lit');
                        H.burst(l, 8, { cls: 'gold', min: 12, max: 40, dmax: 1.1 });
                        tip.textContent = '灯亮了，谜面在下面';
                    } else if (!l.classList.contains('solved')) {
                        l.classList.add('solved');
                        solved++;
                        H.burst(l, 6, { cls: 'gold', min: 14, max: 44, dmax: 1 });
                        tip.textContent = solved >= lans.length ? '全猜出来了' : '猜到第 ' + solved + ' 个';
                    } else {
                        l.classList.remove('lit', 'solved');
                        solved = Math.max(0, solved - 1);
                        tip.textContent = '点灯，看谜';
                    }
                });
            });

            bowl.addEventListener('click', function () {
                bowl.classList.toggle('hot');
                if (bowl.classList.contains('hot')) {
                    tip.textContent = '汤圆浮起来了，可以吃了';
                    H.burst(bowl, 6, { cls: 'steamdot', min: 10, max: 30, dmax: 1.4 });
                }
            });

            return function () { };
        }
    });
})();
