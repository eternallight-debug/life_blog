/* 九一八：警报声波、一颗子弹、一个弹孔 */
(function () {
    'use strict';
    if (!window.Fest) return;
    var H = Fest.helpers;

    Fest.add('918', {
        name: '九一八',
        menu: { '推荐': '警钟', '工具': '旧档', '书架': '史料', '音乐': '警报', '电影': '旧片' },
        html: function (ctx) {
            return '' +
                '<div class="yj">' +
                '<div class="yj-rings" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' +
                '<div class="yj-head">' +
                '<div class="yj-meta">' + ctx.meta + '</div>' +
                '<h1 class="yj-name">九一八</h1>' +
                '<div class="yj-year">1931.9.18</div>' +
                '</div>' +
                '<div class="yj-wail" aria-hidden="true">呜</div>' +
                '<div class="yj-holes" aria-hidden="true"></div>' +
                '<p class="yj-tip">点击任意处</p>' +
                '</div>';
        },
        mount: function (root) {
            var box = H.$('.yj', root);
            var holes = H.$('.yj-holes', root);
            var tip = H.$('.yj-tip', root);
            var shots = 0;
            var MAX = 3;
            var timers = [];
            var done = false;
            function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

            later(function () { box.classList.add('alarm'); }, 700);

            box.addEventListener('click', function (e) {
                if (done || shots >= MAX) return;
                shots++;
                var r = box.getBoundingClientRect();
                var x = e.clientX - r.left;
                var y = e.clientY - r.top;

                var b = document.createElement('i');
                b.className = 'yj-bullet';
                b.style.top = y + 'px';
                box.appendChild(b);
                later(function () { if (b.parentNode) b.remove(); }, 340);

                later(function () {
                    var hole = document.createElement('div');
                    hole.className = 'yj-hole';
                    hole.style.left = x + 'px';
                    hole.style.top = y + 'px';
                    var lines = '';
                    for (var i = 0; i < 9; i++) {
                        var a = i * 40 + Math.random() * 12;
                        var len = 24 + Math.random() * 26;
                        lines += '<line x1="0" y1="0" x2="' + (Math.cos(a * Math.PI / 180) * len).toFixed(1) +
                            '" y2="' + (Math.sin(a * Math.PI / 180) * len).toFixed(1) + '" />';
                    }
                    hole.innerHTML = '<svg viewBox="-60 -60 120 120">' + lines + '</svg>';
                    holes.appendChild(hole);
                    H.shake(box, 'yj-shake', 200);
                    H.burst(hole, 10, { cls: 'glass', min: 12, max: 40, dmax: .7 });
                    if (shots >= MAX) {
                        done = true;
                        tip.textContent = '警钟长鸣';
                    } else {
                        tip.textContent = '再点一下';
                    }
                }, 210);
            });

            return function () { timers.forEach(clearTimeout); };
        }
    });
})();
