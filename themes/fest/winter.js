/* 冬与年：元旦 / 跨年 / 圣诞 / 平安夜
   四套完全不同的场景：晨光日历、城市烟火、点灯圣诞树、烛下苹果 */
(function () {
    'use strict';
    if (!window.Fest) return;
    var H = Fest.helpers;

    /* ———————————— 元旦：撕历与晨光 ———————————— */
    Fest.add('newyear', {
        name: '元旦',
        menu: { '推荐': '新年', '工具': '启程', '书架': '旧历', '音乐': '晨钟', '生活': '心愿' },
        html: function (ctx) {
            var rays = '';
            for (var i = 0; i < 9; i++) rays += '<i style="--i:' + i + '"></i>';
            return '<div class="ny">' +
                '<div class="ny-dawn">' + rays + '</div>' +
                '<div class="ny-birds">' + Array(5).fill(0).map(function (_, i) {
                    return '<i style="--i:' + i + '"></i>';
                }).join('') + '</div>' +
                '<div class="ny-head">' +
                '<div class="ny-meta">' + ctx.meta + ' · 元旦</div>' +
                '<h1 class="ny-name">元 旦</h1>' +
                '<p class="ny-line">' + (ctx.line || '一元复始，万象更新') + '</p>' +
                '</div>' +
                '<button class="ny-cal" type="button" aria-label="撕下一页日历">' +
                '<span class="ny-ring"></span><span class="ny-ring r2"></span>' +
                '<span class="ny-sheet"><b>1</b><i>JAN</i><em>元旦</em></span>' +
                '<span class="ny-under"><b>1</b><i>1</i><em>新的一年</em></span>' +
                '</button>' +
                '<p class="ny-tip">撕下这一页</p>' +
                '<div class="ny-hill"></div>' +
                '</div>';
        },
        mount: function (root) {
            var cal = H.$('.ny-cal', root);
            var tip = H.$('.ny-tip', root);
            cal.addEventListener('click', function () {
                var on = cal.classList.toggle('torn');
                tip.textContent = on ? '旧的一页落了，新的还没写' : '撕下这一页';
                H.burst(cal, 10, { cls: 'paper', min: 30, max: 90, dmax: 1.3 });
            });
        }
    });

    /* ———————————— 跨年：城市、倒计时、烟火 ———————————— */
    Fest.add('nye', {
        name: '跨年',
        menu: { '推荐': '烟火', '工具': '倒数', '书架': '旧年', '音乐': '钟声', '生活': '许愿' },
        html: function (ctx) {
            var sky = '';
            for (var i = 0; i < 60; i++) {
                sky += '<i style="--x:' + (Math.random() * 100).toFixed(1) + '%;--y:' +
                    (Math.random() * 62).toFixed(1) + '%;--d:' + (2 + Math.random() * 4).toFixed(1) + 's"></i>';
            }
            var city = '';
            for (var b = 0; b < 26; b++) {
                city += '<i style="--w:' + (3 + Math.random() * 5).toFixed(1) + '%;--h:' +
                    (18 + Math.random() * 46).toFixed(1) + '%;--o:' + (0.5 + Math.random() * 0.5).toFixed(2) +
                    ';--dl:' + (Math.random() * 3).toFixed(1) + 's"></i>';
            }
            return '<div class="ne">' +
                '<div class="ne-stars">' + sky + '</div>' +
                '<div class="ne-head">' +
                '<div class="ne-meta">' + ctx.meta + ' · 跨年</div>' +
                '<h1 class="ne-name">跨 年</h1>' +
                '</div>' +
                '<div class="ne-clock">' +
                '<span class="ne-count" id="neCount">--:--:--</span>' +
                '<span class="ne-label">距新年</span>' +
                '</div>' +
                '<div class="ne-city">' + city + '</div>' +
                '<p class="ne-tip">点一下天空，放一串烟火</p>' +
                '</div>';
        },
        mount: function (root) {
            var box = H.$('.ne', root);
            var count = H.$('.ne-count', root);
            var tip = H.$('.ne-tip', root);
            var fired = 0;
            function tick() {
                var now = new Date();
                var d = new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0);
                var s = Math.max(0, Math.floor((d - now) / 1000));
                var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
                count.textContent = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0');
                if (h < 1) count.classList.add('soon');
            }
            tick();
            var t = setInterval(tick, 1000);
            box.addEventListener('click', function (e) {
                if (e.target.closest('.ne-clock')) return;
                var r = box.getBoundingClientRect();
                var x = e.clientX - r.left, y = e.clientY - r.top;
                var colors = ['#ffd166', '#ff7a8a', '#8ad2ff', '#b8ff9e', '#f0a8ff'];
                for (var k = 0; k < 3; k++) {
                    setTimeout(function () {
                        H.burst(box, 16, {
                            cls: 'fw', x: x, y: y, min: 40, max: 150, dmax: 1.5
                        });
                    }, k * 180);
                }
                fired++;
                tip.textContent = fired >= 3 ? '新年好' : '再来一串';
            });
            return function () { clearInterval(t); };
        }
    });

    /* ———————————— 圣诞：点灯 ———————————— */
    Fest.add('xmas', {
        name: '圣诞',
        menu: { '推荐': '圣诞', '工具': '礼物', '书架': '颂歌', '音乐': '铃铛', '生活': '姜饼' },
        html: function (ctx) {
            var balls = '';
            var pos = [[26, 26], [70, 30], [46, 44], [20, 52], [78, 56], [36, 62], [62, 66], [48, 78], [28, 76], [72, 80], [40, 86], [60, 88]];
            pos.forEach(function (p, i) {
                balls += '<i class="xm-ball" style="left:' + p[0] + '%;top:' + p[1] + '%;--i:' + i + '"></i>';
            });
            var snow = '';
            for (var i = 0; i < 40; i++) {
                snow += '<i style="--x:' + (Math.random() * 100).toFixed(1) + '%;--d:' + (6 + Math.random() * 6).toFixed(1) +
                    's;--dl:' + (Math.random() * 8).toFixed(1) + 's;--s:' + (2 + Math.random() * 3).toFixed(1) + 'px"></i>';
            }
            return '<div class="xm">' +
                '<div class="xm-snow">' + snow + '</div>' +
                '<div class="xm-head">' +
                '<div class="xm-meta">' + ctx.meta + ' · 圣诞</div>' +
                '<h1 class="xm-name">圣 诞</h1>' +
                '<p class="xm-line">' + (ctx.line || 'Merry Christmas') + '</p>' +
                '<p class="xm-tip">点树，把灯挂上</p>' +
                '</div>' +
                '<button class="xm-tree" type="button" aria-label="点亮圣诞树">' +
                '<span class="xm-star"></span>' +
                '<span class="xm-tier t1"></span><span class="xm-tier t2"></span><span class="xm-tier t3"></span><span class="xm-tier t4"></span>' +
                '<span class="xm-trunk"></span>' + balls +
                '<span class="xm-gifts"><i class="g1"></i><i class="g2"></i><i class="g3"></i></span>' +
                '</button>' +
                '<p class="xm-wish">Merry Christmas</p>' +
                '</div>';
        },
        mount: function (root) {
            var tree = H.$('.xm-tree', root);
            var tip = H.$('.xm-tip', root);
            var wish = H.$('.xm-wish', root);
            tree.addEventListener('click', function () {
                var on = tree.classList.toggle('lit');
                tip.textContent = on ? '灯都亮了' : '点树，把灯挂上';
                wish.classList.toggle('show', on);
                if (on) {
                    H.$$('.xm-ball', tree).forEach(function (b, i) {
                        setTimeout(function () {
                            H.burst(b, 4, { cls: 'xm', min: 8, max: 26, dmax: .8 });
                        }, i * 90);
                    });
                }
            });
        }
    });

    /* ———————————— 平安夜：烛与苹果 ———————————— */
    Fest.add('xmas-eve', {
        name: '平安夜',
        menu: { '推荐': '平安', '工具': '烛光', '书架': '夜祷', '音乐': '颂歌', '生活': '苹果' },
        html: function (ctx) {
            var snow = '';
            for (var i = 0; i < 26; i++) {
                snow += '<i style="--x:' + (Math.random() * 100).toFixed(1) + '%;--d:' + (7 + Math.random() * 6).toFixed(1) +
                    's;--dl:' + (Math.random() * 9).toFixed(1) + 's"></i>';
            }
            return '<div class="xe">' +
                '<div class="xe-window"><i class="bar v"></i><i class="bar h"></i></div>' +
                '<div class="xe-snow">' + snow + '</div>' +
                '<div class="xe-head">' +
                '<div class="xe-meta">' + ctx.meta + ' · 平安夜</div>' +
                '<h1 class="xe-name">平 安 夜</h1>' +
                '<p class="xe-line">' + (ctx.line || '愿夜里的人都平安') + '</p>' +
                '</div>' +
                '<div class="xe-table">' +
                '<button class="xe-candle" type="button" aria-label="点蜡烛">' +
                '<span class="flame"></span><span class="glow"></span><span class="body"></span><span class="dish"></span>' +
                '</button>' +
                '<button class="xe-apple" type="button" aria-label="苹果">' +
                '<span class="fruit"></span><span class="stem"></span><span class="leaf"></span>' +
                '</button>' +
                '<span class="xe-holly"><i></i><i></i><i></i></span>' +
                '</div>' +
                '<p class="xe-tip">点苹果，说一句平安</p>' +
                '</div>';
        },
        mount: function (root) {
            var apple = H.$('.xe-apple', root);
            var candle = H.$('.xe-candle', root);
            var tip = H.$('.xe-tip', root);
            apple.addEventListener('click', function () {
                var on = apple.classList.toggle('bless');
                candle.classList.toggle('bright', on);
                tip.textContent = on ? '平安，就这么简单' : '点苹果，说一句平安';
                if (on) H.burst(apple, 8, { cls: 'warm', min: 16, max: 54, dmax: 1.2 });
            });
            candle.addEventListener('click', function () {
                candle.classList.toggle('out');
                tip.textContent = candle.classList.contains('out') ? '吹灭了，屋里还有窗光' : '点苹果，说一句平安';
            });
        }
    });
})();
