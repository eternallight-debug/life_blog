/* 中秋：云遮月、切月饼、摇桂树 */
(function () {
    'use strict';
    if (!window.Fest) return;
    var H = Fest.helpers;

    Fest.add('zhongqiu', {
        name: '中秋',
        menu: { '推荐': '月下', '工具': '博饼', '书架': '诗集', '音乐': '箫声', '生活': '月饼', '知识': '月令' },
        html: function (ctx) {
            return '' +
                '<div class="zq">' +
                '<button class="zq-moon" type="button" aria-label="月亮"><span class="halo"></span><span class="face"></span></button>' +
                '<div class="zq-clouds" aria-hidden="true"><i></i><i></i></div>' +
                '<div class="zq-head">' +
                '<div class="zq-meta">' + ctx.meta + '</div>' +
                '<h1 class="zq-name">' + ctx.name + '</h1>' +
                '<p class="zq-line">' + (ctx.line || '但愿人长久，千里共婵娟') + '</p>' +
                '</div>' +
                '<button class="zq-tree" type="button" aria-label="桂树">' +
                '<span class="trunk"></span><span class="br b1"></span><span class="br b2"></span><span class="br b3"></span>' +
                '<span class="canopy c1"></span><span class="canopy c2"></span><span class="canopy c3"></span>' +
                '<span class="canopy c4"></span><span class="canopy c5"></span>' +
                '<span class="bloom" style="left:22%;top:32%"></span><span class="bloom" style="left:48%;top:14%"></span>' +
                '<span class="bloom" style="left:70%;top:38%"></span><span class="bloom" style="left:38%;top:52%"></span>' +
                '<span class="bloom" style="left:60%;top:62%"></span><span class="bloom" style="left:14%;top:56%"></span>' +
                '</button>' +
                '<div class="zq-plate">' +
                '<button class="zq-cake" type="button" aria-label="月饼">' +
                '<span class="crust"></span><span class="yolk"></span>' +
                '<span class="cut k1"></span><span class="cut k2"></span><span class="cut k3"></span><span class="cut k4"></span>' +
                '<span class="knife"></span>' +
                '</button>' +
                '</div>' +
                '<p class="zq-tip">点月亮，看云来云去；点月饼，切开它</p>' +
                '</div>';
        },
        mount: function (root) {
            var box = H.$('.zq', root);
            var moon = H.$('.zq-moon', root);
            var cake = H.$('.zq-cake', root);
            var tree = H.$('.zq-tree', root);
            var tip = H.$('.zq-tip', root);
            var cuts = 0;

            moon.addEventListener('click', function () {
                var cloudy = moon.classList.toggle('cloudy');
                box.classList.toggle('cloudy', cloudy);
                tip.textContent = cloudy ? '云遮了月，等一会儿就散了' : '月出来了';
            });

            cake.addEventListener('click', function () {
                if (cuts >= 4) {
                    cake.classList.toggle('open');
                    tip.textContent = cake.classList.contains('open') ? '八块，分给谁呢' : '再切一刀？';
                    return;
                }
                cuts++;
                cake.classList.add('cut' + cuts);
                H.burst(cake, 5, { cls: 'crumb', min: 10, max: 34, dmax: .7 });
                if (cuts === 4) {
                    cake.classList.add('open');
                    box.classList.add('eaten');
                    tip.textContent = '切好了，一桌人一人一块';
                } else {
                    tip.textContent = '第 ' + cuts + ' 刀';
                }
            });

            tree.addEventListener('click', function () {
                H.burst(tree, 18, { cls: 'osmanthus', min: 40, max: 150, lift: 10, dmax: 1.9 });
                tip.textContent = '桂花落了一肩';
            });

            return function () { };
        }
    });
})();
