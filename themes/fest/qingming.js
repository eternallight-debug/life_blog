/* 清明：一场雨，一把纸伞，一岸柳 */
(function () {
    'use strict';
    if (!window.Fest) return;
    var H = Fest.helpers;

    Fest.add('term-清明', {
        name: '清明',
        menu: { '推荐': '烟雨', '工具': '纸伞', '书架': '旧诗', '音乐': '雨声', '生活': '青团' },
        html: function (ctx) {
            var leaves = '';
            for (var i = 0; i < 18; i++) {
                var r = 8 + i * 4.2, t = 22 + (i % 6) * 9, h = 54 + (i % 5) * 16, a = -10 + (i % 7) * 3.4;
                leaves += '<i class="leaf" style="right:' + r.toFixed(0) + 'px;top:' + t + 'px;height:' + h + 'px;transform:rotate(' + a + 'deg)"></i>';
            }
            var drops = '';
            for (var i = 0; i < 46; i++) {
                drops += '<i style="left:' + (Math.random() * 108).toFixed(1) + '%;animation-duration:' +
                    (1.1 + Math.random() * 0.9).toFixed(2) + 's;animation-delay:' + (Math.random() * 1.6).toFixed(2) + 's"></i>';
            }
            var ribs = '';
            for (var r = 0; r < 5; r++) ribs += '<i class="rib"></i>';
            return '' +
                '<div class="qm">' +
                '<div class="qm-hills"><i></i><i></i><i></i></div>' +
                '<div class="qm-rain">' + drops + '</div>' +
                '<div class="qm-head">' +
                '<div class="qm-meta">' + ctx.meta + '</div>' +
                '<h1 class="qm-name"><span>清</span><span>明</span></h1>' +
                '<p class="qm-line">' + (ctx.line || '桐始华，虹始见') + '</p>' +
                '</div>' +
                '<div class="qm-willow"><i class="stem"></i>' + leaves + '</div>' +
                '<button class="qm-umb" type="button" aria-label="撑伞">' +
                '<span class="canopy">' + ribs + '</span><span class="shaft"></span><span class="handle"></span>' +
                '</button>' +
                '<p class="qm-tip">撑一把伞</p>' +
                '</div>';
        },
        mount: function (root) {
            var box = H.$('.qm', root);
            var umb = H.$('.qm-umb', root);
            var tip = H.$('.qm-tip', root);
            var timer = null;

            umb.addEventListener('click', function () {
                var open = umb.classList.toggle('open');
                box.classList.toggle('shield', open);
                tip.textContent = open ? '伞一撑开，雨就绕着走' : '撑一把伞';
                if (open) H.burst(umb, 10, { cls: 'drop', min: 12, max: 40, dmax: .9 });
            });

            timer = setInterval(function () {
                if (H.reduce) return;
                H.burst(root, 2, { cls: 'catkin', min: 6, max: 24, dmax: 2.6, lift: 30 });
            }, 2600);

            return function () { clearInterval(timer); };
        }
    });
})();
