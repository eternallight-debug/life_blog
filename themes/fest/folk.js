/* 民俗五篇：万圣 / 腊八 / 小年 / 龙抬头 / 中元 */
(function () {
    'use strict';
    if (!window.Fest) return;
    var H = Fest.helpers;

    /* ———————————— 万圣：南瓜灯与蝙蝠 ———————————— */
    Fest.add('halloween', {
        name: '万圣夜',
        menu: { '推荐': '万圣', '工具': '南瓜', '书架': '怪谈', '音乐': '风声', '生活': '糖果' },
        html: function (ctx) {
            var bats = '';
            for (var i = 0; i < 7; i++) {
                bats += '<i style="--i:' + i + ';--x:' + (6 + Math.random() * 84).toFixed(1) + '%;--y:' +
                    (8 + Math.random() * 40).toFixed(1) + '%;--d:' + (6 + Math.random() * 6).toFixed(1) + 's"></i>';
            }
            var fog = '';
            for (var j = 0; j < 5; j++) fog += '<i style="--i:' + j + '"></i>';
            return '<div class="hw">' +
                '<div class="hw-moon"></div>' +
                '<div class="hw-bats">' + bats + '</div>' +
                '<div class="hw-fog">' + fog + '</div>' +
                '<div class="hw-head">' +
                '<div class="hw-meta">' + ctx.meta + ' · 万圣夜</div>' +
                '<h1 class="hw-name">万 圣 夜</h1>' +
                '<p class="hw-line">' + (ctx.line || 'Trick or Treat') + '</p>' +
                '</div>' +
                '<button class="hw-pump" type="button" aria-label="南瓜灯">' +
                '<span class="hw-stem"></span>' +
                '<span class="hw-body"><i class="eye l"></i><i class="eye r"></i><i class="mouth"></i></span>' +
                '<span class="hw-glow"></span>' +
                '</button>' +
                '<p class="hw-tip">点南瓜，把灯点亮</p>' +
                '<div class="hw-ground"></div>' +
                '</div>';
        },
        mount: function (root) {
            var p = H.$('.hw-pump', root);
            var tip = H.$('.hw-tip', root);
            p.addEventListener('click', function () {
                var on = p.classList.toggle('on');
                tip.textContent = on ? '屋里有人应门了' : '点南瓜，把灯点亮';
                if (on) H.burst(p, 12, { cls: 'ember', min: 20, max: 80, dmax: 1.3 });
            });
        }
    });

    /* ———————————— 腊八：一锅粥、一罐蒜 ———————————— */
    Fest.add('laba', {
        name: '腊八',
        menu: { '推荐': '腊八', '工具': '粥料', '书架': '年关', '音乐': '灶火', '生活': '腊八蒜' },
        html: function (ctx) {
            var bits = ['枣', '豆', '米', '桂', '莲', '花', '栗', '果'];
            var dots = bits.map(function (t, i) {
                return '<i style="--i:' + i + '">' + t + '</i>';
            }).join('');
            return '<div class="lb">' +
                '<div class="lb-head">' +
                '<div class="lb-meta">' + ctx.meta + ' · 腊八</div>' +
                '<h1 class="lb-name">腊 八</h1>' +
                '<p class="lb-line">' + (ctx.line || '过了腊八就是年') + '</p>' +
                '</div>' +
                '<div class="lb-scene">' +
                '<button class="lb-bowl" type="button" aria-label="腊八粥">' +
                '<span class="porridge">' + dots + '</span>' +
                '<span class="bowl"></span>' +
                '<span class="steam"><i></i><i></i><i></i></span>' +
                '</button>' +
                '<button class="lb-jar" type="button" aria-label="腊八蒜">' +
                '<span class="lid"></span><span class="glass"><i class="g1"></i><i class="g2"></i><i class="g3"></i><i class="g4"></i></span>' +
                '</button>' +
                '<span class="lb-table"></span>' +
                '</div>' +
                '<p class="lb-tip">点粥碗，看它冒热气</p>' +
                '</div>';
        },
        mount: function (root) {
            var bowl = H.$('.lb-bowl', root);
            var jar = H.$('.lb-jar', root);
            var tip = H.$('.lb-tip', root);
            bowl.addEventListener('click', function () {
                var on = bowl.classList.toggle('hot');
                tip.textContent = on ? '八样都熬进一碗里' : '点粥碗，看它冒热气';
                if (on) H.burst(bowl, 8, { cls: 'warm', min: 16, max: 60, dmax: 1.2 });
            });
            jar.addEventListener('click', function () {
                var on = jar.classList.toggle('green');
                tip.textContent = on ? '蒜绿了，醋也香了' : '点蒜罐，等它变绿';
            });
        }
    });

    /* ———————————— 小年：糖瓜与灶王 ———————————— */
    Fest.add('xiaonian', {
        name: '小年',
        menu: { '推荐': '小年', '工具': '糖瓜', '书架': '灶王', '音乐': '扫尘', '生活': '祭灶' },
        html: function (ctx) {
            return '<div class="xn">' +
                '<div class="xn-head">' +
                '<div class="xn-meta">' + ctx.meta + ' · 小年</div>' +
                '<h1 class="xn-name">小 年</h1>' +
                '<p class="xn-line">' + (ctx.line || '上天言好事，回宫降吉祥') + '</p>' +
                '</div>' +
                '<div class="xn-altar">' +
                '<div class="xn-shrine"><span class="xn-couplet l">上天言好事</span><span class="xn-face">灶</span><span class="xn-couplet r">回宫降吉祥</span></div>' +
                '<button class="xn-candy" type="button" aria-label="糖瓜">' +
                '<span class="melon"></span><span class="melon m2"></span><span class="pull"></span>' +
                '</button>' +
                '<span class="xn-plate"></span>' +
                '<span class="xn-incense"><i></i><i></i></span>' +
                '</div>' +
                '<p class="xn-tip">点糖瓜，拉一段糖丝</p>' +
                '</div>';
        },
        mount: function (root) {
            var c = H.$('.xn-candy', root);
            var tip = H.$('.xn-tip', root);
            c.addEventListener('click', function () {
                var on = c.classList.toggle('pull-on');
                tip.textContent = on ? '嘴甜了，话就好说了' : '点糖瓜，拉一段糖丝';
                if (on) H.burst(c, 6, { cls: 'sugar', min: 10, max: 40, dmax: .9 });
            });
        }
    });

    /* ———————————— 龙抬头：云里探出龙首 ———————————— */
    Fest.add('longtai', {
        name: '龙抬头',
        menu: { '推荐': '龙抬头', '工具': '春耕', '书架': '农谚', '音乐': '雷声', '生活': '剃头' },
        html: function (ctx) {
            var rain = '';
            for (var i = 0; i < 30; i++) {
                rain += '<i style="--x:' + (Math.random() * 100).toFixed(1) + '%;--d:' + (2 + Math.random() * 2).toFixed(1) +
                    's;--dl:' + (Math.random() * 3).toFixed(1) + 's"></i>';
            }
            return '<div class="lt">' +
                '<div class="lt-rain">' + rain + '</div>' +
                '<div class="lt-head">' +
                '<div class="lt-meta">' + ctx.meta + ' · 龙抬头</div>' +
                '<h1 class="lt-name">龙 抬 头</h1>' +
                '<p class="lt-line">' + (ctx.line || '二月二，龙抬头') + '</p>' +
                '</div>' +
                '<button class="lt-dragon" type="button" aria-label="龙抬头">' +
                '<span class="lt-cloud c1"></span><span class="lt-cloud c2"></span><span class="lt-cloud c3"></span>' +
                '<span class="lt-shadow"></span>' +
                '<span class="lt-word">龍</span>' +
                '<span class="lt-bolt"></span>' +
                '</button>' +
                '<p class="lt-tip">点这个字，让它抬起来</p>' +
                '<div class="lt-field"><i></i><i></i><i></i></div>' +
                '</div>';
        },
        mount: function (root) {
            var d = H.$('.lt-dragon', root);
            var tip = H.$('.lt-tip', root);
            d.addEventListener('click', function () {
                var on = d.classList.toggle('up');
                tip.textContent = on ? '龙一抬头，雨就跟着来了' : '点这个字，让它抬起来';
                if (on) H.burst(d, 12, { cls: 'rain', min: 30, max: 120, dmax: 1.4 });
            });
        }
    });

    /* ———————————— 中元：河灯 ———————————— */
    Fest.add('zhongyuan', {
        name: '中元',
        menu: { '推荐': '中元', '工具': '河灯', '书架': '旧事', '音乐': '水声', '生活': '追思' },
        html: function (ctx) {
            var lamps = '';
            for (var i = 0; i < 5; i++) {
                var petals = '';
                for (var q = 0; q < 6; q++) petals += '<i style="--p:' + q + '"></i>';
                lamps += '<button class="zy-lamp" type="button" style="--i:' + i + '" aria-label="放河灯">' +
                    '<span class="lily">' + petals + '</span>' +
                    '<span class="flame"></span>' +
                    '<span class="reflect"></span>' +
                    '</button>';
            }
            var star = '';
            for (var j = 0; j < 30; j++) {
                star += '<i style="--x:' + (Math.random() * 100).toFixed(1) + '%;--y:' + (Math.random() * 34).toFixed(1) + '%;--d:' + (2 + Math.random() * 3).toFixed(1) + 's"></i>';
            }
            return '<div class="zy">' +
                '<div class="zy-sky">' + star + '<span class="zy-moon"></span></div>' +
                '<div class="zy-head">' +
                '<div class="zy-meta">' + ctx.meta + ' · 中元</div>' +
                '<h1 class="zy-name">中 元</h1>' +
                '<p class="zy-line">' + (ctx.line || '河上放一盏灯') + '</p>' +
                '</div>' +
                '<div class="zy-river">' + lamps + '</div>' +
                '<p class="zy-tip">点一盏河灯，让它漂走</p>' +
                '</div>';
        },
        mount: function (root) {
            var lamps = H.$$('.zy-lamp', root);
            var tip = H.$('.zy-tip', root);
            var n = 0;
            lamps.forEach(function (l) {
                l.addEventListener('click', function () {
                    if (l.classList.contains('gone')) return;
                    l.classList.add('gone');
                    n++;
                    H.burst(l, 6, { cls: 'warm', min: 10, max: 36, dmax: 1 });
                    tip.textContent = n >= lamps.length ? '灯都走远了' : '又走了一盏';
                });
            });
        }
    });
})();
