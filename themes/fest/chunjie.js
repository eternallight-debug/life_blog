/* 春节：中堂 + 春联 + 倒贴福 + 一挂炮仗（点着就炸） */
(function () {
    'use strict';
    if (!window.Fest) return;
    var H = Fest.helpers;

    Fest.add('chunjie', {
        name: '春节',
        menu: { '推荐': '年味', '工具': '年货', '书架': '书斋', '音乐': '锣鼓', '游戏': '爆竹', '电影': '戏台', '生活': '年饭', '杂谈': '闲话', '知识': '掌故' },

        html: function (ctx) {
            var ck = '';
            for (var i = 0; i < 12; i++) ck += '<i class="ck"></i>';
            return '' +
                '<div class="cj">' +
                '<div class="cj-vignette"></div>' +
                '<div class="cj-couplet cj-left">天增岁月人增寿</div>' +
                '<div class="cj-couplet cj-right">春满乾坤福满门</div>' +
                '<div class="cj-head">' +
                '<div class="cj-meta">' + ctx.meta + '</div>' +
                '<h1 class="cj-name">' + ctx.name + '</h1>' +
                '<p class="cj-line">' + (ctx.line || '爆竹声中一岁除') + '</p>' +
                '</div>' +
                '<div class="cj-lantern" aria-hidden="true"><span class="cap"></span><span class="body"><b>春</b></span><span class="tail"></span></div>' +
                '<button class="cj-fu" type="button" aria-label="福字"><span>福</span><em>福到了</em></button>' +
                '<div class="cj-street">' +
                '<div class="cj-string"></div>' +
                '<button class="cj-fire" type="button" aria-label="点燃鞭炮">' + ck + '</button>' +
                '<p class="cj-tip">点一下这挂炮仗</p>' +
                '</div>' +
                '<div class="cj-floor" aria-hidden="true"></div>' +
                '</div>';
        },

        mount: function (root) {
            var box = H.$('.cj', root);
            var fire = H.$('.cj-fire', root);
            var cks = H.$$('.ck', root);
            var street = H.$('.cj-street', root);
            var tip = H.$('.cj-tip', root);
            var fu = H.$('.cj-fu', root);
            var busy = false;
            var timers = [];
            function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

            function light() {
                if (busy) return;
                busy = true;
                box.classList.add('igniting');
                tip.textContent = '呲——';
                var i = 0;
                (function step() {
                    if (i >= cks.length) { done(); return; }
                    var c = cks[i];
                    var r = c.getBoundingClientRect();
                    var sr = street.getBoundingClientRect();
                    c.classList.add('lit');
                    later(function () {
                        c.classList.add('boom');
                        H.burst(street, 9, {
                            cls: 'paper',
                            x: r.left - sr.left + r.width / 2, y: r.top - sr.top + r.height / 2,
                            min: 24, max: 104, lift: 34, dmax: 1.0
                        });
                        if (i % 3 === 0) H.shake(box, 'cj-shake', 240);
                        i++;
                        later(step, 86);
                    }, 105);
                })();
            }

            function done() {
                box.classList.add('cj-done');
                tip.textContent = '满地红——再点一下，再放一挂';
                later(function () {
                    busy = false;
                    box.classList.remove('igniting', 'cj-done');
                    cks.forEach(function (c) { c.classList.remove('lit', 'boom'); });
                    tip.textContent = '点一下这挂炮仗';
                }, 2800);
            }

            fire.addEventListener('click', light);

            fu.addEventListener('click', function () {
                var up = fu.classList.toggle('up');
                if (up) H.burst(fu, 10, { cls: 'gold', min: 20, max: 58, dmax: .9 });
                tip.textContent = up ? '福倒了，福到了' : '点一下这挂炮仗';
            });

            later(function () { if (!busy) fire.classList.add('breathe'); }, 3000);
            return function () { timers.forEach(clearTimeout); };
        }
    });
})();
