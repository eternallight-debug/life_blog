/* 重阳：登山九级，到顶开花 */
(function () {
    'use strict';
    if (!window.Fest) return;
    var H = Fest.helpers;

    var POEMS = [
        '一级，脚还轻',
        '二级，风来了',
        '三级，看见半城的屋脊',
        '四级，云在脚下',
        '五级，茱萸插满了袖口',
        '六级，雁字往南',
        '七级，重阳糕还热着',
        '八级，山脊线露出来了',
        '九级，菊花开了'
    ];

    function petals() {
        var out = '';
        for (var i = 0; i < 24; i++) out += '<i class="pt" style="--a:' + (i * 15).toFixed(1) + '"></i>';
        for (var j = 0; j < 12; j++) out += '<i class="pt in" style="--a:' + (j * 30 + 7).toFixed(1) + '"></i>';
        return out;
    }

    Fest.add('chongyang', {
        name: '重阳',
        menu: { '推荐': '登高', '工具': '茱萸', '书架': '陶诗', '音乐': '秋声', '生活': '重阳糕' },
        html: function (ctx) {
            var steps = '';
            for (var i = 0; i < 9; i++) steps += '<i class="cy-step" style="--i:' + i + '"></i>';
            return '' +
                '<div class="cy">' +
                '<div class="cy-head">' +
                '<div class="cy-meta">' + ctx.meta + '</div>' +
                '<h1 class="cy-name">重 阳</h1>' +
                '<p class="cy-line">' + (ctx.line || '遥知兄弟登高处') + '</p>' +
                '</div>' +
                '<div class="cy-mtns"><i></i><i></i><i></i><i></i></div>' +
                '<div class="cy-climb" role="button" tabindex="0" aria-label="登山">' +
                '<div class="cy-stairs">' + steps + '</div>' +
                '<i class="cy-man" style="--i:0"></i>' +
                '</div>' +
                '<button class="cy-ju" type="button" aria-label="菊花"><i class="stem2"></i><i class="lf lf1"></i><i class="lf lf2"></i>' +
                petals() + '<i class="core"></i></button>' +
                '<p class="cy-tip">点石阶，一级一级往上走</p>' +
                '</div>';
        },
        mount: function (root) {
            var box = H.$('.cy', root);
            var climb = H.$('.cy-climb', root);
            var man = H.$('.cy-man', root);
            var steps = H.$$('.cy-step', root);
            var ju = H.$('.cy-ju', root);
            var tip = H.$('.cy-tip', root);
            var cur = 0;

            function arrive() {
                box.classList.add('top');
                tip.textContent = '到了山顶，菊花开';
                H.burst(ju, 14, { cls: 'petal', min: 30, max: 110, dmax: 1.6 });
            }

            function step() {
                if (cur >= 9) {
                    tip.textContent = '已在山顶';
                    return;
                }
                steps[cur].classList.add('on');
                cur++;
                man.style.setProperty('--i', cur);
                if (cur < 9) man.style.setProperty('--i', cur);
                else man.style.setProperty('--i', 8);
                var k = Math.min(cur, 8);
                man.style.bottom = (k * 14 + 14) + 'px';
                man.style.left = 'calc(50% - 104px + ' + (k * 14 + 28) + 'px)';
                if (cur >= 9) {
                    arrive();
                } else {
                    tip.textContent = POEMS[cur - 1];
                }
            }

            climb.addEventListener('click', step);
            climb.addEventListener('keydown', function (e) {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); step(); }
            });
            ju.addEventListener('click', function () {
                ju.classList.toggle('open');
                H.burst(ju, 10, { cls: 'petal', min: 20, max: 90, dmax: 1.3 });
            });

            return function () { };
        }
    });
})();
