/* 二十四节气（除清明、冬至单独成篇）：同一套「观天」框架，
   每个节气自带天色、地色、太阳高度、主物候、粒子与一句可点的动作。
   目标：22 个节气不是 22 张换色图，而是 22 个不同的天光与主角。 */
(function () {
    'use strict';
    if (!window.Fest) return;
    var H = Fest.helpers;

    /* motif: 主物候造型；part: 天上落什么；act: 一句话动作；tip/mid 文案 */
    var T = {
        '立春': {
            meta: '2.04 · 东风解冻', line: '东风解冻，蛰虫始振',
            sky: ['#e8efd8', '#cfe0b8', '#9fb884'], ink: '#33402c', ink2: '#5d6c4a',
            sun: ['#fffbe0', '#f0dfa0'], sunSize: 96, sunPos: [72, 16],
            hills: ['#b7c79c', '#93a87a', '#6f8459'],
            motif: 'sprout', part: 'petal', act: '点芽，看它顶开土',
            done: '土松了，芽就自己往上长'
        },
        '雨水': {
            meta: '2.19 · 獭祭鱼', line: '獭祭鱼，候雁北',
            sky: ['#dfe8ea', '#c3d4d8', '#8fa7ad'], ink: '#28383c', ink2: '#4c646a',
            sun: ['#f6fbfc', '#dbe8ea'], sunSize: 80, sunPos: [30, 14],
            hills: ['#a9bfc3', '#87a0a6', '#6a848a'],
            motif: 'pool', part: 'rain', act: '点水，看涟漪一圈圈',
            done: '雨落在水上，一层一层地散开'
        },
        '惊蛰': {
            meta: '3.05 · 桃始华', line: '桃始华，仓庚鸣',
            sky: ['#f3e6df', '#e0c7be', '#b49a92'], ink: '#402b28', ink2: '#6d4c45',
            sun: ['#fff1d8', '#f2c98e'], sunSize: 104, sunPos: [66, 18],
            hills: ['#c9a8a0', '#a9867e', '#82625c'],
            motif: 'peach', part: 'petal', act: '点花，看它一下子全开',
            done: '一声雷过，满枝都开了'
        },
        '春分': {
            meta: '3.20 · 玄鸟至', line: '玄鸟至，雷乃发声',
            sky: ['#eaf2f4', '#cfe2e6', '#9dbfc6'], ink: '#23383d', ink2: '#4a6268',
            sun: ['#fffdf0', '#e7d9a8'], sunSize: 92, sunPos: [77, 20],
            hills: ['#bcd3cd', '#96b3ac', '#729089'],
            motif: 'swallow', part: 'petal', act: '点燕子，看它飞过屋檐',
            done: '燕子回来，昼夜就平分了'
        },
        '谷雨': {
            meta: '4.20 · 萍始生', line: '萍始生，鸣鸠拂其羽',
            sky: ['#e6efe1', '#c9ddc2', '#94b08c'], ink: '#2b3a28', ink2: '#516348',
            sun: ['#fdfbe4', '#e3d79f'], sunSize: 74, sunPos: [24, 18],
            hills: ['#b2c9a4', '#8ea981', '#6d8762'],
            motif: 'duckweed', part: 'rain', act: '点水面，让浮萍聚起来',
            done: '雨生百谷，浮萍先知道'
        },
        '立夏': {
            meta: '5.05 · 蝼蝈鸣', line: '蝼蝈鸣，蚯蚓出',
            sky: ['#eef3de', '#d6e4bb', '#a7bf87'], ink: '#2c3a22', ink2: '#54653f',
            sun: ['#fffde8', '#f4e2a4'], sunSize: 108, sunPos: [70, 14],
            hills: ['#bccf9c', '#98b17a', '#75905d'],
            motif: 'lotus', part: 'pollen', act: '点荷叶，看它铺满水面',
            done: '夏天是从水面开始绿的'
        },
        '小满': {
            meta: '5.21 · 苦菜秀', line: '苦菜秀，靡草死',
            sky: ['#f2f0d8', '#e2dcb4', '#bfb583'], ink: '#3b3a22', ink2: '#66633c',
            sun: ['#fffbe2', '#f0dd9a'], sunSize: 100, sunPos: [79, 19],
            hills: ['#cfc896', '#aea677', '#8c855c'],
            motif: 'wheat', part: 'pollen', act: '点麦穗，看它一天天鼓起来',
            done: '小满不满，麦粒正往里长'
        },
        '芒种': {
            meta: '6.05 · 螳螂生', line: '螳螂生，鵙始鸣',
            sky: ['#f6eede', '#e6d6b8', '#bfa87f'], ink: '#3d3320', ink2: '#6b5c3a',
            sun: ['#fffbe6', '#f5dfa0'], sunSize: 116, sunPos: [76, 12],
            hills: ['#d6c391', '#b4a273', '#8f7f56'],
            motif: 'wheat', part: 'chaff', act: '点麦浪，看它一垄推过一垄',
            done: '有芒的麦子要收，有芒的稻子要种'
        },
        '夏至': {
            meta: '6.21 · 鹿角解', line: '鹿角解，蝉始鸣',
            sky: ['#f4ecd8', '#e8d3a8', '#c1a273'], ink: '#3a2c1c', ink2: '#6a5537',
            sun: ['#fffbe0', '#f6d381'], sunSize: 124, sunPos: [78, 22],
            hills: ['#cbb083', '#a98d63', '#846c49'],
            motif: 'cicada', part: 'heat', act: '点蝉，听它把日头叫长',
            done: '这一天白昼最长，往后就短了'
        },
        '小暑': {
            meta: '7.07 · 温风至', line: '温风至，蟋蟀居壁',
            sky: ['#f6ecd4', '#ebd3ad', '#c4a47a'], ink: '#3d2e1c', ink2: '#6d5738',
            sun: ['#fff7d0', '#f5cb74'], sunSize: 112, sunPos: [22, 24],
            hills: ['#cdb183', '#ab8e63', '#86704a'],
            motif: 'lotus', part: 'heat', act: '点荷叶，扇出一点风',
            done: '风是热的，荷叶底下还凉'
        },
        '大暑': {
            meta: '7.23 · 腐草为萤', line: '腐草为萤，土润溽暑',
            sky: ['#2a2a33', '#3a3742', '#4a4453'], ink: '#eae2cf', ink2: '#b8ad96',
            sun: ['#f7e6b8', '#c9a86a'], sunSize: 72, sunPos: [76, 14],
            hills: ['#4a4653', '#3a3641', '#2b2831'],
            motif: 'firefly', part: 'firefly', act: '点萤火，把它们放出去',
            done: '草腐了，光却起来了'
        },
        '立秋': {
            meta: '8.07 · 凉风至', line: '凉风至，白露降',
            sky: ['#e9e6d6', '#d9d2b8', '#ae9f7c'], ink: '#37301f', ink2: '#61573c',
            sun: ['#fff5d6', '#eed49a'], sunSize: 96, sunPos: [80, 19],
            hills: ['#c3b691', '#a29570', '#7f7453'],
            motif: 'leaf', part: 'leaf', act: '点叶子，看它落下来',
            done: '一叶落，天下知秋'
        },
        '处暑': {
            meta: '8.23 · 鹰乃祭鸟', line: '鹰乃祭鸟，天地始肃',
            sky: ['#e4e9ea', '#cad6d8', '#93a5a9'], ink: '#2a373a', ink2: '#4f6165',
            sun: ['#fdf8e6', '#e6d3a0'], sunSize: 88, sunPos: [34, 14],
            hills: ['#b3c2c2', '#8fa1a2', '#6f8184'],
            motif: 'hawk', part: 'cloud', act: '点云，看它散开露出秋天',
            done: '暑气到此为止，天开始高了'
        },
        '白露': {
            meta: '9.07 · 鸿雁来', line: '鸿雁来，玄鸟归',
            sky: ['#e6edee', '#c9d8da', '#93a8ac'], ink: '#26363a', ink2: '#4a5e62',
            sun: ['#fbfcf4', '#dfe2c4'], sunSize: 80, sunPos: [24, 16],
            hills: ['#adc1c1', '#89a0a1', '#697e81'],
            motif: 'goose', part: 'dew', act: '点雁阵，让它们排成人字',
            done: '露水一夜就白了，雁往南走'
        },
        '秋分': {
            meta: '9.23 · 雷始收声', line: '雷始收声，蛰虫坯户',
            sky: ['#f3ecd8', '#e7d9b4', '#bfa97f'], ink: '#3a3020', ink2: '#66583a',
            sun: ['#fffbe4', '#f0d99b'], sunSize: 100, sunPos: [76, 20],
            hills: ['#cbb886', '#a89668', '#867750'],
            motif: 'rice', part: 'chaff', act: '点稻穗，看它弯下腰',
            done: '昼夜又平分一次，稻子熟了'
        },
        '寒露': {
            meta: '10.08 · 鸿雁来宾', line: '鸿雁来宾，菊有黄华',
            sky: ['#e9e4d6', '#d8cfb9', '#a99a80'], ink: '#373027', ink2: '#61564a',
            sun: ['#fdf4dc', '#e8cf9f'], sunSize: 84, sunPos: [22, 16],
            hills: ['#bcae90', '#9a8c70', '#786c55'],
            motif: 'chrys', part: 'dew', act: '点菊，看它开在寒气里',
            done: '露要结霜了，只有菊还在开'
        },
        '霜降': {
            meta: '10.23 · 豺乃祭兽', line: '豺乃祭兽，草木黄落',
            sky: ['#e4e6e8', '#ccd2d6', '#9aa3a8'], ink: '#2b3136', ink2: '#505a60',
            sun: ['#fdfbef', '#e0dcc6'], sunSize: 76, sunPos: [70, 15],
            hills: ['#b0b4b2', '#8d918f', '#6c7170'],
            motif: 'persimmon', part: 'frost', act: '点柿子，看霜爬上枝头',
            done: '霜一下，柿子才甜'
        },
        '立冬': {
            meta: '11.07 · 水始冰', line: '水始冰，地始冻',
            sky: ['#dfe3e6', '#c2c9cf', '#8b959d'], ink: '#28303a', ink2: '#4c5661',
            sun: ['#fbfaf2', '#d8d8cc'], sunSize: 66, sunPos: [30, 18],
            hills: ['#a8b0b6', '#868e95', '#666e75'],
            motif: 'ice', part: 'frost', act: '点水面，看冰一点点合拢',
            done: '水开始结，冬天正式来了'
        },
        '小雪': {
            meta: '11.22 · 虹藏不见', line: '虹藏不见，天气上升',
            sky: ['#e8eaec', '#cdd3d7', '#9aa2a8'], ink: '#2a3238', ink2: '#4e585f',
            sun: ['#fdfcf6', '#e2e0d2'], sunSize: 62, sunPos: [64, 16],
            hills: ['#b4b9bc', '#92989c', '#70777b'],
            motif: 'pine', part: 'snow', act: '点松枝，看雪压上去',
            done: '雪还小，天已经静了'
        },
        '大雪': {
            meta: '12.07 · 鹖鴠不鸣', line: '鹖鴠不鸣，虎始交',
            sky: ['#dfe4ea', '#c0c8d0', '#8a949e'], ink: '#262e38', ink2: '#495259',
            sun: ['#fdfcf8', '#dfe1d8'], sunSize: 58, sunPos: [24, 16],
            hills: ['#aeb5bb', '#8b939a', '#69717a'],
            motif: 'pine', part: 'snow', act: '点雪，让它整片落下来',
            done: '雪大得连鸟都不叫了'
        },
        '小寒': {
            meta: '1.05 · 雁北乡', line: '雁北乡，鹊始巢',
            sky: ['#e6e8ea', '#c9ced3', '#939aa1'], ink: '#272e36', ink2: '#4b545c',
            sun: ['#fbfaf4', '#dcdcd2'], sunSize: 60, sunPos: [70, 17],
            hills: ['#adb3b8', '#8b9197', '#697077'],
            motif: 'plum', part: 'snow', act: '点梅，看它在冷里开一朵',
            done: '最冷的时候，梅花先开'
        },
        '大寒': {
            meta: '1.20 · 鸡始乳', line: '鸡始乳，征鸟厉疾',
            sky: ['#e2e6ea', '#c3c9cf', '#8c949c'], ink: '#252c34', ink2: '#495159',
            sun: ['#fcfbf5', '#dedcd0'], sunSize: 54, sunPos: [36, 18],
            hills: ['#aab1b7', '#888f96', '#666d75'],
            motif: 'ice', part: 'snow', act: '点冰，看它裂开一条缝',
            done: '冷到极点，河就开始解了'
        }
    };

    function hills(list) {
        var shapes = [
            'polygon(0 78%, 12% 52%, 24% 66%, 40% 38%, 56% 62%, 72% 44%, 86% 64%, 100% 50%, 100% 100%, 0 100%)',
            'polygon(0 88%, 14% 62%, 30% 80%, 46% 52%, 62% 74%, 78% 58%, 92% 76%, 100% 66%, 100% 100%, 0 100%)',
            'polygon(0 96%, 18% 76%, 36% 92%, 54% 70%, 70% 90%, 86% 74%, 100% 88%, 100% 100%, 0 100%)'
        ];
        return list.map(function (c, i) {
            return '<i style="background:' + c + ';clip-path:' + shapes[i] + ';opacity:' + (0.92 - i * 0.06) + ';height:' + (44 - i * 9) + '%"></i>';
        }).join('');
    }

    function motif(kind) {
        switch (kind) {
            case 'sprout':
                return '<span class="m-stem"></span><span class="m-lf l"></span><span class="m-lf r"></span>';
            case 'pool':
                return '<span class="m-pool"></span><span class="m-ring a"></span><span class="m-ring b"></span>';
            case 'peach':
                return '<span class="m-branch"></span>' + Array(5).fill(0).map(function (_, f) {
                    return '<span class="m-blossom" style="--f:' + f + '">' +
                        Array(5).fill(0).map(function (_, q) {
                            return '<i style="--q:' + q + '"></i>';
                        }).join('') + '</span>';
                }).join('');
            case 'swallow':
                return '<svg class="m-svg" viewBox="0 0 60 34"><path d="M3 27C13 12 21 14 30 24c9-10 17-12 27 3" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
            case 'duckweed':
                return Array(9).fill(0).map(function (_, i) {
                    return '<span class="m-spot" style="--i:' + i + '"></span>';
                }).join('');
            case 'lotus':
                return Array(8).fill(0).map(function (_, i) {
                    return '<span class="m-pad" style="--i:' + i + '"></span>';
                }).join('');
            case 'wheat':
                return '<span class="m-stalk"></span>' + Array(6).fill(0).map(function (_, i) {
                    return '<span class="m-grain" style="--i:' + i + '"></span>';
                }).join('');
            case 'cicada':
                return '<span class="m-wing l"></span><span class="m-wing r"></span><span class="m-body"></span>';
            case 'firefly':
                return Array(9).fill(0).map(function (_, i) {
                    var x = 4 + Math.random() * 88, y = 6 + Math.random() * 78;
                    return '<span class="m-fly" style="--i:' + i + ';left:' + x.toFixed(1) + '%;top:' + y.toFixed(1) + '%"></span>';
                }).join('');
            case 'leaf':
                return '<span class="m-maple"></span>';
            case 'hawk':
                return '<svg class="m-svg" viewBox="0 0 80 40"><path d="M4 30C16 14 26 16 40 27c14-11 24-13 36 3" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/></svg>';
            case 'goose':
                return '<svg class="m-svg" viewBox="0 0 90 50"><path d="M2 34C10 22 16 23 23 31c7-8 13-7 21 3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M46 20C54 8 60 9 67 17c7-8 13-7 21 3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
            case 'rice':
                return '<span class="m-stalk"></span>' + Array(9).fill(0).map(function (_, i) {
                    return '<span class="m-grain r" style="--i:' + i + '"></span>';
                }).join('');
            case 'chrys':
                return Array(14).fill(0).map(function (_, i) {
                    return '<span class="m-cpet" style="--i:' + i + '"></span>';
                }).join('') + '<span class="m-core"></span>';
            case 'persimmon':
                return '<span class="m-branch"></span><span class="m-fruit"></span><span class="m-cap"></span>' +
                    '<span class="m-fruit s"></span><span class="m-cap s"></span>' +
                    Array(6).fill(0).map(function (_, i) {
                        return '<span class="m-rime" style="--i:' + i + '"></span>';
                    }).join('');
            case 'pine':
                return '<span class="m-trunk"></span>' +
                    Array(4).fill(0).map(function (_, i) {
                        return '<span class="m-tier t' + (i + 1) + '"></span>';
                    }).join('') +
                    '<span class="m-pine s1"></span><span class="m-pine s2"></span>';
            case 'plum':
                return '<span class="m-branch"></span>' + Array(3).fill(0).map(function (_, f) {
                    return '<span class="m-blossom plum-f" style="--f:' + f + '">' +
                        Array(5).fill(0).map(function (_, q) {
                            return '<i style="--q:' + q + '"></i>';
                        }).join('') + '</span>';
                }).join('');
            case 'ice':
                return '<span class="m-ice"></span>';
            default:
                return '';
        }
    }

    var PARTS = {
        petal: 16, rain: 26, dew: 18, snow: 30, leaf: 10, frost: 22,
        firefly: 10, chaff: 14, pollen: 18, heat: 8, cloud: 0
    };

    Object.keys(T).forEach(function (name) {
        var cfg = T[name];
        var id = 'term-' + name;
        var n = PARTS[cfg.part] || 12;
        var parts = '';
        for (var i = 0; i < n; i++) {
            parts += '<i style="--i:' + i + ';--x:' + (Math.random() * 100).toFixed(1) + '%;--d:' + (4 + Math.random() * 7).toFixed(1) + 's;--dl:' + (Math.random() * 8).toFixed(1) + 's"></i>';
        }
        Fest.add(id, {
            name: name,
            menu: { '推荐': name, '工具': '物候', '书架': '农事', '音乐': '风物', '生活': name === '大暑' ? '纳凉' : '时令' },
            html: function (ctx) {
                var sp = cfg.sunPos;
                return '<div class="tm" style="--sky1:' + cfg.sky[0] + ';--sky2:' + cfg.sky[1] + ';--gr:' + cfg.sky[2] +
                    ';--ink:' + cfg.ink + ';--ink2:' + cfg.ink2 + ';--sun1:' + cfg.sun[0] + ';--sun2:' + cfg.sun[1] + '">' +
                    '<div class="tm-sun" style="left:' + sp[0] + '%;top:' + sp[1] + '%;width:' + cfg.sunSize + 'px;height:' + cfg.sunSize + 'px"></div>' +
                    '<div class="tm-parts p-' + cfg.part + '">' + parts + '</div>' +
                    '<div class="tm-head">' +
                    '<div class="tm-meta">' + ctx.meta + ' · ' + name + '</div>' +
                    '<h1 class="tm-name">' + name + '</h1>' +
                    '<p class="tm-line">' + ctx.line + '</p>' +
                    '</div>' +
                    '<div class="tm-hills">' + hills(cfg.hills) + '</div>' +
                    '<button class="tm-motif mo-' + cfg.motif + '" type="button" aria-label="' + cfg.act + '">' + motif(cfg.motif) + '</button>' +
                    '<p class="tm-tip">' + cfg.act + '</p>' +
                    '</div>';
            },
            mount: function (root) {
                var mo = H.$('.tm-motif', root);
                var tip = H.$('.tm-tip', root);
                if (!mo) return;
                mo.addEventListener('click', function () {
                    var on = mo.classList.toggle('on');
                    tip.textContent = on ? cfg.done : cfg.act;
                    H.burst(mo, 8, { cls: 'spark', min: 18, max: 70, dmax: 1.2 });
                });
            }
        });
    });
})();
