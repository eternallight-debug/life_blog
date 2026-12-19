/* 纪念日与洋节：一枚徽记、一种底纹、一个可做的动作。
   内容各自成立：国庆升旗、儿童节放风筝、情人节的心、劳动节的齿轮、
   教师节的黑板、护士节的灯、艾滋病日的红丝带…… */
(function () {
    'use strict';
    if (!window.Fest) return;
    var H = Fest.helpers;

    var E = {
        nationalday: {
            name: '国庆', meta: '10.01', line: '生日快乐',
            w1: '#6d1511', w2: '#9e2118', pat: 'rays', ink: '#fdf3dd',
            act: '点旗杆，把旗升起来', done: '旗到顶，风正好',
            emblem: 'flag', menu: { '推荐': '国庆', '工具': '升旗', '书架': '家国', '音乐': '礼炮', '生活': '假期' }
        },
        children: {
            name: '儿童节', meta: '06.01', line: '今天可以玩一整天',
            w1: '#cfe6f2', w2: '#f6d9c0', pat: 'dots', ink: '#33404a',
            act: '点风筝，放它上天', done: '线放到头了，还想要更长',
            emblem: 'kite', menu: { '推荐': '儿童节', '工具': '风筝', '书架': '童话', '音乐': '儿歌', '生活': '糖' }
        },
        valentine: {
            name: '情人节', meta: '02.14', line: '把话写在花里',
            w1: '#f7d9dd', w2: '#e8a9b4', pat: 'none', ink: '#5c2630',
            act: '点心，让它亮一亮', done: '心跳了一下，你听见了',
            emblem: 'heart', menu: { '推荐': '情人节', '工具': '花', '书架': '情诗', '音乐': '慢歌', '生活': '巧克力' }
        },
        mayday: {
            name: '劳动节', meta: '05.01', line: '手上有活，心里不慌',
            w1: '#3a4a56', w2: '#5d7280', pat: 'grid', ink: '#eef2f5',
            act: '点齿轮，让它转起来', done: '齿轮一咬合，活就顺了',
            emblem: 'gear', menu: { '推荐': '劳动节', '工具': '工具', '书架': '工事', '音乐': '号子', '生活': '歇一天' }
        },
        thanksgiving: {
            name: '感恩节', meta: '11.26', line: '把好的那部分记下来',
            w1: '#6b4a2c', w2: '#a8794a', pat: 'none', ink: '#fbf0dc',
            act: '点麦穗，看它低了头', done: '越饱满的，头越低',
            emblem: 'wheat', menu: { '推荐': '感恩节', '工具': '麦穗', '书架': '旧账', '音乐': '合奏', '生活': '火鸡' }
        },
        mothersday: {
            name: '母亲节', meta: '05.10', line: '她总说不用买',
            w1: '#f3e2e6', w2: '#dfb9c4', pat: 'none', ink: '#5a2f39',
            act: '点花，让它开一层', done: '开一层，又开一层',
            emblem: 'carnation', menu: { '推荐': '母亲节', '工具': '花', '书架': '家常', '音乐': '摇篮曲', '生活': '做饭' }
        },
        fathersday: {
            name: '父亲节', meta: '06.21', line: '他不说，但一直在',
            w1: '#2f3a42', w2: '#4e5f6a', pat: 'lines', ink: '#edf1f4',
            act: '点表，让它重新走', done: '表又走了，跟他一样准时',
            emblem: 'watch', menu: { '推荐': '父亲节', '工具': '旧表', '书架': '手记', '音乐': '老歌', '生活': '修理' }
        },
        womens: {
            name: '妇女节', meta: '03.08', line: '她自己的日子',
            w1: '#f6e6ef', w2: '#d9b8d0', pat: 'none', ink: '#4d2b45',
            act: '点花，换一种颜色', done: '这一朵是她的',
            emblem: 'bloom', menu: { '推荐': '妇女节', '工具': '花', '书架': '她写', '音乐': '她唱', '生活': '自己' }
        },
        youth: {
            name: '青年节', meta: '05.04', line: '火种是要传下去的',
            w1: '#2a2b33', w2: '#4a3f3a', pat: 'rays', ink: '#f6e9d6',
            act: '点火炬，让它烧起来', done: '火在手里，也在别人手里',
            emblem: 'torch', menu: { '推荐': '青年节', '工具': '火炬', '书架': '旧刊', '音乐': '进行曲', '生活': '讨论' }
        },
        nurse: {
            name: '护士节', meta: '05.12', line: '夜里也有人守着',
            w1: '#e8f0f3', w2: '#c3d6de', pat: 'none', ink: '#2b4048',
            act: '点灯，把夜班点亮', done: '灯亮着，走廊就不黑',
            emblem: 'lamp', menu: { '推荐': '护士节', '工具': '灯', '书架': '值班', '音乐': '安静', '生活': '夜宵' }
        },
        tree: {
            name: '植树节', meta: '03.12', line: '种下去就不管它了',
            w1: '#e7f0e0', w2: '#bcd3ac', pat: 'none', ink: '#2c3d28',
            act: '点树苗，让它抽一根枝', done: '它自己会往上走',
            emblem: 'sapling', menu: { '推荐': '植树节', '工具': '树苗', '书架': '草木', '音乐': '鸟声', '生活': '养花' }
        },
        earth: {
            name: '地球日', meta: '04.22', line: '就这一个球',
            w1: '#0f2540', w2: '#1d4a6b', pat: 'dots', ink: '#e6f2fb',
            act: '点地球，让它转一圈', done: '转一圈，还是同一个球',
            emblem: 'globe', menu: { '推荐': '地球日', '工具': '地图', '书架': '地理', '音乐': '风', '生活': '少开一天车' }
        },
        environment: {
            name: '环境日', meta: '06.05', line: '叶子先知道',
            w1: '#e4f0e6', w2: '#b7d2bb', pat: 'none', ink: '#26402b',
            act: '点叶子，看它落下来', done: '落下来，也化得回去',
            emblem: 'leaf', menu: { '推荐': '环境日', '工具': '叶', '书架': '田野', '音乐': '水声', '生活': '少用' }
        },
        notobacco: {
            name: '无烟日', meta: '05.31', line: '不抽也没什么',
            w1: '#31343a', w2: '#4f545c', pat: 'lines', ink: '#eef0f3',
            act: '点烟，把它掐了', done: '掐了就散了',
            emblem: 'cig', menu: { '推荐': '无烟日', '工具': '打火机', '书架': '习惯', '音乐': '清风', '生活': '戒烟' }
        },
        victory: {
            name: '胜利日', meta: '09.03', line: '记住这一天的分量',
            w1: '#4b4638', w2: '#77705a', pat: 'rays', ink: '#f6f0de',
            act: '点勋章，让它亮起来', done: '亮了，就记住这一天',
            emblem: 'medal', menu: { '推荐': '胜利日', '工具': '号角', '书架': '战史', '音乐': '进行曲', '生活': '和平' }
        },
        teachers: {
            name: '教师节', meta: '09.10', line: '粉笔灰落在袖口上',
            w1: '#2f4038', w2: '#465b4f', pat: 'grid', ink: '#eef3ee',
            act: '点黑板，写一个字', done: '写完了还要擦掉',
            emblem: 'board', menu: { '推荐': '教师节', '工具': '粉笔', '书架': '讲义', '音乐': '下课铃', '生活': '老同学' }
        },
        aids: {
            name: '艾滋病日', meta: '12.01', line: '红丝带不是标签',
            w1: '#f4eeee', w2: '#d8cccc', pat: 'none', ink: '#3a2226',
            act: '点丝带，把它系上', done: '系上，就是站在一起',
            emblem: 'ribbon', menu: { '推荐': '艾滋病日', '工具': '丝带', '书架': '常识', '音乐': '安静', '生活': '检测' }
        }
    };

    function emblem(kind) {
        switch (kind) {
            case 'flag':
                return '<span class="em-pole"></span><span class="em-flag"><i class="star"></i><i class="mini"><b>★</b><b>★</b><b>★</b><b>★</b></i></span>';
            case 'kite':
                return '<span class="em-string"></span><span class="em-kite"><i></i><i></i></span><span class="em-tail"></span>';
            case 'heart':
                return '<span class="em-heart"></span>';
            case 'gear':
                return '<span class="em-gear g1"><i class="em-gear-body"></i></span>' +
                    '<span class="em-gear g2"><i class="em-gear-body"></i></span>' +
                    '<span class="em-gear g3"><i class="em-gear-body"></i></span>';
            case 'wheat':
                return '<span class="em-stalk2"></span><span class="em-rachis"></span>' +
                    Array(10).fill(0).map(function (_, i) {
                        return '<span class="em-grain ' + (i % 2 ? 'r' : 'l') + '" style="--i:' + i + '"></span>';
                    }).join('') +
                    '<span class="em-wleaf l"></span><span class="em-wleaf r"></span>';
            case 'carnation':
                return '<span class="em-stem"></span><span class="em-wleaf2 l"></span><span class="em-wleaf2 r"></span>' +
                    '<span class="em-calyx"></span><span class="em-carn">' + Array(14).fill(0).map(function (_, i) {
                        return '<i style="--i:' + i + '"></i>';
                    }).join('') + '</span>';
            case 'watch':
                return '<span class="em-case"></span><span class="em-dial"></span><span class="em-hand h"></span><span class="em-hand m"></span><span class="em-crown"></span>';
            case 'bloom':
                return '<span class="em-stem"></span><span class="em-flower">' + Array(6).fill(0).map(function (_, i) {
                    return '<i style="--i:' + i + '"></i>';
                }).join('') + '</span>';
            case 'torch':
                return '<span class="em-torchglow"></span><span class="em-torchstick"></span><span class="em-torchcup"></span>' +
                    '<span class="em-torchflame"><i></i><i></i><i></i></span>';
            case 'lamp':
                return '<span class="em-lamphalo"></span><span class="em-lamphandle"></span><span class="em-lampcap"></span>' +
                    '<span class="em-lampglass"><i class="em-lampfire"></i></span><span class="em-lampbase"></span>';
            case 'sapling':
                return '<span class="em-soil"></span><span class="em-twig"></span>' +
                    '<span class="em-tleaf l"></span><span class="em-tleaf r"></span><span class="em-tleaf c"></span>';
            case 'globe':
                return '<span class="em-globe"><i class="land a"></i><i class="land b"></i><i class="land c"></i></span><span class="em-ring"></span>';
            case 'leaf':
                return '<span class="em-bigleaf"></span><span class="em-leafstem"></span>';
            case 'cig':
                return '<span class="em-cig"><i class="filter"></i><i class="ember"></i></span><span class="em-smoke"><i></i><i></i><i></i></span><span class="em-ban"></span>';
            case 'medal':
                return '<span class="em-strap l"></span><span class="em-strap r"></span>' +
                    '<span class="em-disc"><i class="em-star"></i></span>';
            case 'olive':
                return '<span class="em-olive">' + '<svg viewBox=\'0 0 190 180\' aria-hidden=\'true\'><path class=\'stem\' d=\'M26 166C46 122 86 78 150 34\'/><ellipse cx=\'44.0\' cy=\'159.0\' rx=\'15\' ry=\'5.6\' transform=\'rotate(-9 44.0 159.0)\' fill=\'#b3c68f\'/><ellipse cx=\'28.6\' cy=\'134.0\' rx=\'15\' ry=\'5.6\' transform=\'rotate(-110 28.6 134.0)\' fill=\'#93a878\'/><ellipse cx=\'58.2\' cy=\'136.6\' rx=\'15\' ry=\'5.6\' transform=\'rotate(-2 58.2 136.6)\' fill=\'#b3c68f\'/><ellipse cx=\'46.5\' cy=\'109.0\' rx=\'15\' ry=\'5.6\' transform=\'rotate(-103 46.5 109.0)\' fill=\'#93a878\'/><ellipse cx=\'76.4\' cy=\'113.9\' rx=\'15\' ry=\'5.6\' transform=\'rotate(4 76.4 113.9)\' fill=\'#b3c68f\'/><ellipse cx=\'68.5\' cy=\'84.3\' rx=\'15\' ry=\'5.6\' transform=\'rotate(-98 68.5 84.3)\' fill=\'#93a878\'/><ellipse cx=\'98.9\' cy=\'91.0\' rx=\'15\' ry=\'5.6\' transform=\'rotate(9 98.9 91.0)\' fill=\'#b3c68f\'/><ellipse cx=\'94.9\' cy=\'59.8\' rx=\'15\' ry=\'5.6\' transform=\'rotate(-93 94.9 59.8)\' fill=\'#93a878\'/><ellipse cx=\'125.8\' cy=\'67.9\' rx=\'15\' ry=\'5.6\' transform=\'rotate(14 125.8 67.9)\' fill=\'#b3c68f\'/><ellipse cx=\'123.8\' cy=\'36.8\' rx=\'15\' ry=\'5.6\' transform=\'rotate(-89 123.8 36.8)\' fill=\'#93a878\'/><circle cx=\'108\' cy=\'86\' r=\'7.4\' fill=\'#6d7d4c\'/><circle cx=\'120\' cy=\'99\' r=\'6.4\' fill=\'#5f6f42\'/></svg>' + '</span>';
            case 'board':
                return '<span class="em-board"><i class="line l1"></i><i class="line l2"></i><span class="chalk">人</span></span>' +
                    '<span class="em-tray"><i class="chalkpiece"></i><i class="chalkpiece b"></i><i class="chalkpiece c"></i><i class="brush"></i></span>';
            case 'ribbon':
                return '<span class="em-ribbon"><svg viewBox="0 0 100 120" aria-hidden="true">' +
                    '<path d="M50 16C34 16 22 27 22 41c0 16 20 30 40 50 5 5 8 12 10 21" stroke-width="10"/>' +
                    '<path d="M50 16c16 0 28 11 28 25 0 16-20 30-40 50-5 5-8 12-10 21" stroke-width="10"/>' +
                    '</svg></span>';
            default:
                return '';
        }
    }

    Object.keys(E).forEach(function (id) {
        var cfg = E[id];
        Fest.add(id, {
            name: cfg.name,
            menu: cfg.menu,
            html: function (ctx) {
                return '<div class="cv pat-' + cfg.pat + '" style="--w1:' + cfg.w1 + ';--w2:' + cfg.w2 + ';--cink:' + cfg.ink + '">' +
                    '<div class="cv-head">' +
                    '<div class="cv-meta">' + (ctx.meta || cfg.meta) + ' · ' + cfg.name + '</div>' +
                    '<h1 class="cv-name">' + cfg.name + '</h1>' +
                    '<p class="cv-line">' + (ctx.line || cfg.line) + '</p>' +
                    '</div>' +
                    '<button class="cv-em em-' + cfg.emblem + '" type="button" aria-label="' + cfg.act + '">' + emblem(cfg.emblem) + '</button>' +
                    '<p class="cv-tip">' + cfg.act + '</p>' +
                    '</div>';
            },
            mount: function (root) {
                var em = H.$('.cv-em', root);
                var tip = H.$('.cv-tip', root);
                if (!em) return;
                em.addEventListener('click', function () {
                    var on = em.classList.toggle('on');
                    tip.textContent = on ? cfg.done : cfg.act;
                    if (on) H.burst(em, 10, { cls: 'spark', min: 24, max: 90, dmax: 1.3 });
                });
            }
        });
    });
})();
