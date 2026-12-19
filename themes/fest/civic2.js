/* 补缺：37 个还没做的节日与纪念日。
   与 civic.js 同一套舞台（.cv），但每一条都有自己的器物与动作。 */
(function () {
    'use strict';
    if (!window.Fest) return;
    var H = Fest.helpers;

    var E = {
        /* ——— 传统 ——— */
        huazhao: {
            name: '花朝节', meta: '02.12', line: '百花的生日',
            w1: '#fbe6ea', w2: '#e9b8c6', pat: 'none', ink: '#5b2b38',
            act: '点枝条，给它系上彩绸', done: '系上了，这一枝就算认下了',
            emblem: 'spray', menu: { '推荐': '花朝节', '工具': '剪子', '书架': '花谱', '音乐': '春声', '生活': '赏红' }
        },
        shangsi: {
            name: '上巳节', meta: '03.03', line: '曲水流觞',
            w1: '#e6efe4', w2: '#c2d6c0', pat: 'none', ink: '#2f4630',
            act: '点酒杯，让它顺水漂走', done: '漂到谁跟前，谁就作一句',
            emblem: 'cup', menu: { '推荐': '上巳节', '工具': '酒杯', '书架': '兰亭', '音乐': '流水', '生活': '踏青' }
        },
        hanshi: {
            name: '寒食节', meta: '04.04', line: '这三天不生火',
            w1: '#e9e4da', w2: '#c9c1b2', pat: 'lines', ink: '#3c342a',
            act: '点灶火，把它熄了', done: '火熄了，就吃冷的',
            emblem: 'stove', menu: { '推荐': '寒食节', '工具': '冷食', '书架': '介子推', '音乐': '静', '生活': '青团' }
        },
        hanyi: {
            name: '寒衣节', meta: '10.01', line: '天凉了，记得添衣',
            w1: '#dfe3e8', w2: '#b9c2cc', pat: 'none', ink: '#2b3540',
            act: '点衣裳，把它展开', done: '叠好了，就不会冷',
            emblem: 'coat', menu: { '推荐': '寒衣节', '工具': '针线', '书架': '旧衣', '音乐': '秋风', '生活': '添衣' }
        },
        xiayuan: {
            name: '下元节', meta: '10.15', line: '水官解厄',
            w1: '#e8e6f2', w2: '#c3bfd8', pat: 'dots', ink: '#332f4a',
            act: '点碗，撒一层粉', done: '麻糍裹上粉，就不粘手了',
            emblem: 'mochi', menu: { '推荐': '下元节', '工具': '糍粑', '书架': '水官', '音乐': '夜', '生活': '吃甜' }
        },
        renri: {
            name: '人日', meta: '01.07', line: '人的生日',
            w1: '#f7e2dc', w2: '#e0a99e', pat: 'none', ink: '#5a2a22',
            act: '点纸人，把它贴上窗', done: '贴上窗，这一年就有人样',
            emblem: 'papercut', menu: { '推荐': '人日', '工具': '剪子', '书架': '人日', '音乐': '剪纸声', '生活': '七菜羹' }
        },
        sheji: {
            name: '社日', meta: '春分前后', line: '祭土，也聚一聚',
            w1: '#e6ddc6', w2: '#c3b28c', pat: 'lines', ink: '#3e3323',
            act: '点酒坛，把封口揭开', done: '酒一开，人就到齐了',
            emblem: 'winejar', menu: { '推荐': '社日', '工具': '酒坛', '书架': '社稷', '音乐': '鼓', '生活': '聚饮' }
        },

        /* ——— 公历 / 现代 ——— */
        jianjun: {
            name: '建军节', meta: '08.01', line: '一声号，就集合',
            w1: '#2a3a2c', w2: '#4a5f42', pat: 'rays', ink: '#f1efe0',
            act: '点军号，吹一声', done: '号声一响，全都起来',
            emblem: 'bugle', menu: { '推荐': '建军节', '工具': '军号', '书架': '军史', '音乐': '进行曲', '生活': '拉练' }
        },
        jingcha: {
            name: '警察节', meta: '01.10', line: '110，两个数字就是一句话',
            w1: '#1d2b44', w2: '#33507a', pat: 'grid', ink: '#e8f0fb',
            act: '点警徽，让它亮起来', done: '亮了，就是在岗',
            emblem: 'badge', menu: { '推荐': '警察节', '工具': '警徽', '书架': '案卷', '音乐': '警笛', '生活': '值班' }
        },
        jizhe: {
            name: '记者节', meta: '11.08', line: '把今天写下来',
            w1: '#2f3238', w2: '#4d525b', pat: 'lines', ink: '#eef0f3',
            act: '点钢笔，写一行', done: '写完这一行，才算今天',
            emblem: 'pen', menu: { '推荐': '记者节', '工具': '钢笔', '书架': '剪报', '音乐': '打字机', '生活': '跑现场' }
        },
        yishi: {
            name: '医师节', meta: '08.19', line: '听一听，就知道',
            w1: '#e4eef0', w2: '#bdd3d8', pat: 'none', ink: '#22404a',
            act: '点听诊器，听一下', done: '这一声，稳的',
            emblem: 'stetho', menu: { '推荐': '医师节', '工具': '听诊器', '书架': '病历', '音乐': '值班夜', '生活': '白大褂' }
        },
        fengshou: {
            name: '丰收节', meta: '秋分', line: '一年的账，今天结',
            w1: '#efe0b4', w2: '#d2a94e', pat: 'rays', ink: '#443008',
            act: '点镰刀，割一把', done: '割下来，才叫收成',
            emblem: 'sickle', menu: { '推荐': '丰收节', '工具': '镰刀', '书架': '农事', '音乐': '锣鼓', '生活': '晒谷' }
        },
        keji: {
            name: '科技工作者日', meta: '05.30', line: '把一个问号算成句号',
            w1: '#16222b', w2: '#26414f', pat: 'grid', ink: '#dff2f4',
            act: '点芯片，通一次电', done: '通了，灯就自己会亮',
            emblem: 'chip', menu: { '推荐': '科技日', '工具': '芯片', '书架': '论文', '音乐': '机房', '生活': '实验' }
        },

        /* ——— 洋节 ——— */
        whitevalentine: {
            name: '白色情人节', meta: '03.14', line: '一个月后，把话还回去',
            w1: '#fbfbfa', w2: '#e3e0da', pat: 'none', ink: '#4a4640',
            act: '点糖盒，开一条缝', done: '糖是白的，话也是',
            emblem: 'candybox', menu: { '推荐': '白色情人节', '工具': '糖盒', '书架': '回信', '音乐': '慢歌', '生活': '白巧' }
        },
        aprilfool: {
            name: '愚人节', meta: '04.01', line: '今天说的都别信',
            w1: '#2c2a33', w2: '#4a3f52', pat: 'dots', ink: '#f2e9f4',
            act: '点盒子，看它弹出来', done: '弹出来了，你别当真',
            emblem: 'jackbox', menu: { '推荐': '愚人节', '工具': '盒子', '书架': '玩笑', '音乐': '弹簧', '生活': '整人' }
        },
        easter: {
            name: '复活节', meta: '春分后首个月圆', line: '蛋壳里是活的',
            w1: '#eaf3e2', w2: '#c0d9ae', pat: 'none', ink: '#2c4327',
            act: '点彩蛋，让它滚一圈', done: '滚到头，就出来了',
            emblem: 'egg', menu: { '推荐': '复活节', '工具': '彩蛋', '书架': '春', '音乐': '钟声', '生活': '找蛋' }
        },
        carnival: {
            name: '狂欢节', meta: '封斋前', line: '先把这一夜过完',
            w1: '#2a1d33', w2: '#5b2a4e', pat: 'dots', ink: '#fbe8f4',
            act: '点面具，戴上它', done: '戴上了，谁也不知道是谁',
            emblem: 'mask', menu: { '推荐': '狂欢节', '工具': '面具', '书架': '假面', '音乐': '鼓点', '生活': '游行' }
        },
        oktoberfest: {
            name: '啤酒节', meta: '09.20', line: '一杯举起来',
            w1: '#f0e3c6', w2: '#cfa969', pat: 'none', ink: '#4a3512',
            act: '点杯子，泡沫涌上来', done: '满了，别晃',
            emblem: 'beer', menu: { '推荐': '啤酒节', '工具': '杯子', '书架': '酒谱', '音乐': '铜管', '生活': '干杯' }
        },

        /* ——— 纪念日 ——— */
        martyrs: {
            name: '烈士纪念日', meta: '09.30', line: '名字太多，碑上只写了一行',
            w1: '#3a3c36', w2: '#616558', pat: 'rays', ink: '#f2efe2',
            act: '点碑前的花篮，献一次', done: '花放下，人站一会儿',
            emblem: 'monument', menu: { '推荐': '烈士纪念日', '工具': '花篮', '书架': '名录', '音乐': '默哀', '生活': '记住' }
        },
        taiwan: {
            name: '台湾光复', meta: '10.25', line: '船回来的时候，灯塔先亮',
            w1: '#1e2f3e', w2: '#2f4f66', pat: 'dots', ink: '#e6f2fa',
            act: '点灯塔，让它转一圈', done: '光扫过去，船就找得到岸',
            emblem: 'lighthouse', menu: { '推荐': '台湾光复', '工具': '灯塔', '书架': '归航', '音乐': '海', '生活': '等船' }
        },
        leifeng: {
            name: '学雷锋日', meta: '03.05', line: '一颗螺丝钉，拧在该在的地方',
            w1: '#e8ecef', w2: '#c0c9d1', pat: 'lines', ink: '#2b3540',
            act: '点螺丝，把它拧紧', done: '拧紧了，就不松',
            emblem: 'screw', menu: { '推荐': '学雷锋', '工具': '螺丝', '书架': '日记', '音乐': '老歌', '生活': '搭把手' }
        },
        hk: {
            name: '香港回归', meta: '07.01', line: '紫荆是这里的花',
            w1: '#f4e6ee', w2: '#d4a9c2', pat: 'none', ink: '#4a2440',
            act: '点花，让它开一层', done: '五瓣，全开了',
            emblem: 'bauhinia', menu: { '推荐': '香港回归', '工具': '紫荆', '书架': '旧报', '音乐': '海港', '生活': '维港' }
        },
        macau: {
            name: '澳门回归', meta: '12.20', line: '莲花开在水上',
            w1: '#e7f0ea', w2: '#b9cfc2', pat: 'none', ink: '#254438',
            act: '点莲花，开一层', done: '开了，水面就静了',
            emblem: 'lotusflower', menu: { '推荐': '澳门回归', '工具': '莲花', '书架': '旧码头', '音乐': '南音', '生活': '老城' }
        },
        readingday: {
            name: '世界读书日', meta: '04.23', line: '读到一半，天就黑了',
            w1: '#f3ead9', w2: '#d8c5a3', pat: 'none', ink: '#42341f',
            act: '点书页，翻一页', done: '翻过去，还有下一页',
            emblem: 'book', menu: { '推荐': '读书日', '工具': '书签', '书架': '在读', '音乐': '静', '生活': '台灯' }
        },

        /* ——— 健康 / 宣传日 ——— */
        healthday: {
            name: '世界卫生日', meta: '04.07', line: '先洗手，别的再说',
            w1: '#e6f2f4', w2: '#bcd8de', pat: 'none', ink: '#20414a',
            act: '点龙头，接一捧水', done: '洗干净，就不带回去',
            emblem: 'tap', menu: { '推荐': '世界卫生日', '工具': '肥皂', '书架': '常识', '音乐': '水声', '生活': '洗手' }
        },
        antidrug: {
            name: '国际禁毒日', meta: '06.26', line: '好看的那个，最要命',
            w1: '#2b2b2f', w2: '#4a4a50', pat: 'lines', ink: '#f2f2ee',
            act: '点花，把它划掉', done: '划掉了，就别碰',
            emblem: 'poppy', menu: { '推荐': '禁毒日', '工具': '识别', '书架': '案例', '音乐': '警钟', '生活': '拒绝' }
        },
        eyes: {
            name: '全国爱眼日', meta: '06.06', line: '看远一点，歇一会儿',
            w1: '#eef4f8', w2: '#c6dae8', pat: 'none', ink: '#22394a',
            act: '点眼睛，眨一下', done: '眨过了，看得清一点',
            emblem: 'eye', menu: { '推荐': '爱眼日', '工具': '眼保健操', '书架': '视力表', '音乐': '远眺', '生活': '少看屏' }
        },
        ears: {
            name: '全国爱耳日', meta: '03.03', line: '声音是有方向的',
            w1: '#f5eee4', w2: '#ddc9ae', pat: 'none', ink: '#4a3822',
            act: '点耳朵，听一声', done: '听见了，就往那边看',
            emblem: 'ear', menu: { '推荐': '爱耳日', '工具': '耳塞', '书架': '声', '音乐': '安静', '生活': '少戴耳机' }
        },
        sleep: {
            name: '世界睡眠日', meta: '03.21', line: '今天早点关灯',
            w1: '#1c1f2e', w2: '#333a55', pat: 'dots', ink: '#e6eaf8',
            act: '点灯，把灯关了', done: '关了，就该睡了',
            emblem: 'pillow', menu: { '推荐': '睡眠日', '工具': '枕头', '书架': '夜读', '音乐': '白噪音', '生活': '早睡' }
        },
        tb: {
            name: '结核病日', meta: '03.24', line: '咳两周，就该去查',
            w1: '#e9eef2', w2: '#c3cdd6', pat: 'none', ink: '#2a3a46',
            act: '点肺，深呼吸一次', done: '吸满了，再慢慢吐',
            emblem: 'lungs', menu: { '推荐': '结核病日', '工具': '口罩', '书架': '防治', '音乐': '呼吸', '生活': '通风' }
        },
        heart: {
            name: '世界心脏日', meta: '09.29', line: '这条线跳得稳就没事',
            w1: '#f6ecec', w2: '#d8b8b8', pat: 'none', ink: '#4a2426',
            act: '点图纸，让它跳一段', done: '规律了，就放心',
            emblem: 'ecg', menu: { '推荐': '心脏日', '工具': '心电', '书架': '体检', '音乐': '慢跑', '生活': '少盐' }
        },
        obesity: {
            name: '世界肥胖日', meta: '03.04', line: '秤不会骗人',
            w1: '#eef0ea', w2: '#cdd3c4', pat: 'none', ink: '#333a2c',
            act: '点秤盘，称一次', done: '数字是数字，人是人',
            emblem: 'scale', menu: { '推荐': '肥胖日', '工具': '体重秤', '书架': '食谱', '音乐': '走路', '生活': '少糖' }
        },
        oral: {
            name: '世界口腔健康日', meta: '03.20', line: '一天两次，各两分钟',
            w1: '#eef6f8', w2: '#c8e0e6', pat: 'none', ink: '#20404a',
            act: '点牙，让它亮一下', done: '亮了，就干净了',
            emblem: 'tooth', menu: { '推荐': '口腔健康日', '工具': '牙刷', '书架': '牙医', '音乐': '漱口', '生活': '少糖' }
        },
        autism: {
            name: '世界孤独症日', meta: '04.02', line: '他不是不理你，他在自己的世界里',
            w1: '#e8f1fb', w2: '#bcd4ee', pat: 'none', ink: '#1f3a5c',
            act: '点拼图，把它补上', done: '补上了，就完整了',
            emblem: 'puzzle', menu: { '推荐': '孤独症日', '工具': '拼图', '书架': '理解', '音乐': '安静', '生活': '多一点耐心' }
        },
        hepatitis: {
            name: '世界肝炎日', meta: '07.28', line: '肝不说话，你得替它说',
            w1: '#f4efe6', w2: '#d8c8ac', pat: 'none', ink: '#41331c',
            act: '点肝，让它缓一下', done: '缓过来，就别再熬',
            emblem: 'liver', menu: { '推荐': '肝炎日', '工具': '化验单', '书架': '防治', '音乐': '早睡', '生活': '少酒' }
        },
        fitness: {
            name: '全民健身日', meta: '08.08', line: '动一动，比什么都强',
            w1: '#eaf0f4', w2: '#c2d2de', pat: 'grid', ink: '#22323e',
            act: '点哑铃，举一次', done: '举起来，放下去，再来',
            emblem: 'dumbbell', menu: { '推荐': '健身日', '工具': '哑铃', '书架': '训练', '音乐': '节奏', '生活': '跑步' }
        },
        mental: {
            name: '世界精神卫生日', meta: '10.10', line: '说出来，就轻一点',
            w1: '#e9f2ea', w2: '#c2d8c6', pat: 'none', ink: '#24402a',
            act: '点丝带，系上它', done: '系上了，就算站在一起',
            emblem: 'greenribbon', menu: { '推荐': '精神卫生日', '工具': '绿丝带', '书架': '倾听', '音乐': '慢呼吸', '生活': '睡好' }
        }
    };


    /* ——— 第二轮：改用 SVG 重画，形状由路径决定，不再靠叠圆 ——— */
    var FL = '<defs><g id="fl"><ellipse cy="-10.6" rx="7.4" ry="9.2" fill="#fde7ee"/>' +
        '<ellipse cy="-10.6" rx="7.4" ry="9.2" fill="#fbd8e3" transform="rotate(72)"/>' +
        '<ellipse cy="-10.6" rx="7.4" ry="9.2" fill="#fde7ee" transform="rotate(144)"/>' +
        '<ellipse cy="-10.6" rx="7.4" ry="9.2" fill="#fbd8e3" transform="rotate(216)"/>' +
        '<ellipse cy="-10.6" rx="7.4" ry="9.2" fill="#fde7ee" transform="rotate(288)"/>' +
        '<circle r="4.1" fill="#c9455f"/><circle r="1.5" fill="#f8cbd6"/></g></defs>';
    var CUP = '<path d="M-15 -12 H15 L9 7 H-9 Z" fill="#eadfc3" stroke="#b7a179" stroke-width="1"/>' +
        '<path d="M-12 -9 H12 L11 -4.5 H-11 Z" fill="#8a4b2a" opacity=".5"/>' +
        '<path d="M-6 7 h12 l3 6 h-18 z" fill="#c9b48c"/>';
    var EM2 = {
        spray: '<svg class="s" viewBox="0 0 240 200">' + FL +
            '<path d="M18 174 C54 158 92 130 126 104 C154 83 180 62 210 40" stroke="#6f4b2f" stroke-width="5.2" fill="none" stroke-linecap="round"/>' +
            '<path d="M98 126 C112 130 122 140 130 152" stroke="#6f4b2f" stroke-width="3.2" fill="none" stroke-linecap="round"/>' +
            '<path d="M150 88 C160 100 164 114 162 128" stroke="#6f4b2f" stroke-width="2.8" fill="none" stroke-linecap="round"/>' +
            '<path d="M62 158 C44 150 30 158 28 174 C44 176 58 170 62 158Z" fill="#7c9c74"/>' +
            '<use href="#fl" transform="translate(70,140) scale(1.28)"/>' +
            '<use href="#fl" transform="translate(108,106) scale(1.1)"/>' +
            '<use href="#fl" transform="translate(148,74) scale(1.34)"/>' +
            '<use href="#fl" transform="translate(186,44) scale(.96)"/>' +
            '<ellipse cx="130" cy="152" rx="4.6" ry="6.6" fill="#e5869f" transform="rotate(28 130 152)"/>' +
            '<ellipse cx="162" cy="128" rx="4.2" ry="6" fill="#e5869f" transform="rotate(-18 162 128)"/>' +
            '<g class="s-rw"><path d="M128 104 C142 92 158 96 152 110 C148 118 136 116 130 108" fill="none" stroke="#c9353f" stroke-width="5" stroke-linecap="round"/>' +
            '<path d="M128 108 C140 116 150 128 146 138" fill="none" stroke="#c9353f" stroke-width="4.4" stroke-linecap="round"/>' +
            '<path d="M126 108 C118 122 106 130 96 132" fill="none" stroke="#b52c36" stroke-width="4.4" stroke-linecap="round"/></g></svg>',
        cup: '<svg class="s" viewBox="0 0 240 200">' +
            '<path d="M6 122 C44 102 82 140 120 116 C158 92 196 128 234 106" stroke="#8fb0a8" stroke-width="1.8" fill="none" opacity=".65"/>' +
            '<path d="M6 138 C46 118 84 156 122 132 C160 108 196 144 234 122" stroke="#5f8d85" stroke-width="2.6" fill="none"/>' +
            '<path d="M6 156 C46 138 84 174 122 150 C160 126 196 160 234 140" stroke="#8fb0a8" stroke-width="1.6" fill="none" opacity=".5"/>' +
            '<g class="s-cup" transform="translate(96,126) scale(1.5)">' + CUP + '</g>' +
            '<g transform="translate(196,116) scale(1.12)">' + CUP + '</g>' +
            '<g transform="translate(28,112) scale(1.0)">' + CUP + '</g>' +
            '<path d="M96 146 C112 154 130 154 146 146" stroke="rgba(90,130,120,.35)" stroke-width="2" fill="none"/></svg>',
        stove: '<svg class="s" viewBox="0 0 240 200">' +
            '<defs><linearGradient id="stg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8bca5"/><stop offset="1" stop-color="#a1937b"/></linearGradient></defs>' +
            '<path d="M52 96 H188 V150 C188 158 52 158 52 150 Z" fill="url(#stg)"/>' +
            '<rect x="52" y="94" width="136" height="9" rx="4" fill="#d5cab4"/>' +
            '<rect x="94" y="118" width="52" height="36" rx="6" fill="#2f2822"/>' +
            '<g class="s-fire"><path d="M120 152 C108 144 112 134 120 126 C121 138 132 138 130 148 Z" fill="#ffb04a"/>' +
            '<path d="M120 149 C114 144 116 138 120 134 C121 141 126 141 125 147 Z" fill="#ffe6a8"/></g>' +
            '<g class="s-pot"><ellipse cx="120" cy="90" rx="48" ry="12" fill="#cfc8ba"/>' +
            '<path d="M72 90 H168 V104 C168 116 144 124 120 124 C96 124 72 116 72 104 Z" fill="#a49c8d"/>' +
            '<ellipse cx="120" cy="89" rx="40" ry="8.4" fill="#7f776a"/>' +
            '<path d="M96 78 C104 74 136 74 144 78" stroke="#e2dccd" stroke-width="3" fill="none" stroke-linecap="round"/></g>' +
            '<g class="s-plate"><ellipse cx="120" cy="176" rx="30" ry="7" fill="#e6e0d2" stroke="#c9c1b0"/>' +
            '<circle cx="110" cy="171" r="7" fill="#8aa86a"/><circle cx="124" cy="169" r="7.4" fill="#93b273"/><circle cx="134" cy="174" r="6.4" fill="#87a566"/></g></svg>',
        coat: '<svg class="s" viewBox="0 0 240 200">' +
            '<path class="s-sl l" d="M80 54 L44 92 L58 168 L76 164 Z" fill="#dde3ea" stroke="#b6c0cb"/>' +
            '<path class="s-sl r" d="M160 54 L196 92 L182 168 L164 164 Z" fill="#dde3ea" stroke="#b6c0cb"/>' +
            '<path d="M80 52 C80 44 96 38 120 38 C144 38 160 44 160 52 L166 158 C166 168 74 168 74 158 Z" fill="#eaedf2" stroke="#bcc6d1"/>' +
            '<path d="M104 40 L120 68 L136 40" fill="none" stroke="#c3cbd6" stroke-width="2.4"/>' +
            '<path d="M120 68 V156" stroke="rgba(120,132,146,.35)" stroke-width="1.6"/>' +
            '<circle cx="112" cy="90" r="2.6" fill="#a8b3c0"/><circle cx="128" cy="90" r="2.6" fill="#a8b3c0"/>' +
            '<circle cx="112" cy="112" r="2.6" fill="#a8b3c0"/><circle cx="128" cy="112" r="2.6" fill="#a8b3c0"/>' +
            '<path d="M74 146 h92" stroke="rgba(120,132,146,.25)" stroke-width="2"/></svg>',
        mochi: '<svg class="s" viewBox="0 0 240 200">' +
            '<defs><radialGradient id="mg2" cx=".38" cy=".3"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e6dfcd"/></radialGradient></defs>' +
            '<ellipse cx="120" cy="176" rx="64" ry="9" fill="rgba(90,80,60,.12)"/>' +
            '<ellipse cx="120" cy="120" rx="82" ry="14" fill="#f7f2e7"/>' +
            '<path d="M38 120 H202 C196 158 166 176 120 176 C74 176 44 158 38 120 Z" fill="#efe9db" stroke="#cfc6b3"/>' +
            '<path d="M46 132 C70 152 170 152 194 132" stroke="rgba(255,255,255,.7)" stroke-width="4" fill="none"/>' +
            '<ellipse cx="92" cy="108" rx="22" ry="17" fill="url(#mg2)"/>' +
            '<ellipse cx="124" cy="100" rx="24" ry="19" fill="url(#mg2)"/>' +
            '<ellipse cx="156" cy="110" rx="21" ry="16" fill="url(#mg2)"/>' +
            '<g class="s-dust"><circle cx="104" cy="70" r="2.4" fill="#fff8e6"/><circle cx="128" cy="64" r="2" fill="#fff8e6"/><circle cx="150" cy="74" r="2.6" fill="#fff8e6"/></g></svg>',
        sickle: '<svg class="s" viewBox="0 0 240 200">' +
            '<defs><linearGradient id="bl" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#eef2f5"/><stop offset="1" stop-color="#9ea9b2"/></linearGradient>' +
            '<linearGradient id="gd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f9e8b4"/><stop offset="1" stop-color="#c9a24c"/></linearGradient></defs>' +
            '<path d="M52 176 L84 92" stroke="#8a6136" stroke-width="12" stroke-linecap="round"/>' +
            '<path d="M84 98 C108 66 148 48 192 52 C158 74 126 96 96 114 Z" fill="url(#bl)" stroke="#67737e" stroke-width="1.8" stroke-linejoin="round"/>' +
            '<path d="M96 106 C122 92 154 76 182 64" stroke="rgba(255,255,255,.7)" stroke-width="2" fill="none"/>' +
            '<g class="s-sheaf">' +
            '<g transform="translate(158,190)">' +
            '<g><path d="M-24 0 C-28 -20 -32 -38 -36 -52" stroke="#c9a24c" stroke-width="3.4" fill="none"/><ellipse cx="-38" cy="-62" rx="7" ry="13" fill="url(#gd)" stroke="#a9822c" transform="rotate(-14 -38 -62)"/></g>' +
            '<g><path d="M-12 0 C-14 -20 -15 -40 -17 -54" stroke="#d3ad58" stroke-width="3.4" fill="none"/><ellipse cx="-18" cy="-64" rx="7.2" ry="13.4" fill="url(#gd)" stroke="#a9822c" transform="rotate(-7 -18 -64)"/></g>' +
            '<g><path d="M0 0 V-56" stroke="#c9a24c" stroke-width="3.4"/><ellipse cy="-67" rx="7.4" ry="13.8" fill="url(#gd)" stroke="#a9822c"/></g>' +
            '<g><path d="M12 0 C14 -20 15 -40 17 -54" stroke="#d3ad58" stroke-width="3.4" fill="none"/><ellipse cx="18" cy="-64" rx="7.2" ry="13.4" fill="url(#gd)" stroke="#a9822c" transform="rotate(7 18 -64)"/></g>' +
            '<g><path d="M24 0 C28 -20 32 -38 36 -52" stroke="#c9a24c" stroke-width="3.4" fill="none"/><ellipse cx="38" cy="-62" rx="7" ry="13" fill="url(#gd)" stroke="#a9822c" transform="rotate(14 38 -62)"/></g>' +
            '<path d="M-30 -30 h60" stroke="#b0342c" stroke-width="7" stroke-linecap="round"/>' +
            '</g></g></svg>',
        mask: '<svg class="s" viewBox="0 0 240 200">' +
            '<defs><linearGradient id="mgk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0c86c"/><stop offset=".48" stop-color="#a75cb4"/><stop offset="1" stop-color="#43205f"/></linearGradient>' +
            '<linearGradient id="pl" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#c08f36"/><stop offset="1" stop-color="#fbeed6"/></linearGradient></defs>' +
            '<path d="M78 74 C66 46 70 24 86 8" stroke="url(#pl)" stroke-width="8" fill="none" stroke-linecap="round"/>' +
            '<path d="M104 70 C100 40 108 18 124 6" stroke="url(#pl)" stroke-width="8" fill="none" stroke-linecap="round"/>' +
            '<path d="M128 74 C136 46 150 30 166 20" stroke="url(#pl)" stroke-width="7" fill="none" stroke-linecap="round"/>' +
            '<path d="M152 78 C164 54 178 42 194 36" stroke="url(#pl)" stroke-width="6" fill="none" stroke-linecap="round"/>' +
            '<path d="M14 92 C34 74 76 62 120 62 C164 62 206 74 226 92 C206 118 168 142 120 142 C72 142 34 118 14 92 Z" fill="url(#mgk)" stroke="#f7e2ac" stroke-width="2"/>' +
            '<path d="M54 94 C70 82 96 80 108 90 C96 102 70 104 54 94 Z" fill="#150b1d"/>' +
            '<path d="M186 94 C170 82 144 80 132 90 C144 102 170 104 186 94 Z" fill="#150b1d"/>' +
            '<path d="M54 94 C70 82 96 80 108 90" fill="none" stroke="#f7e2ac" stroke-width="1.6" opacity=".7"/>' +
            '<path d="M186 94 C170 82 144 80 132 90" fill="none" stroke="#f7e2ac" stroke-width="1.6" opacity=".7"/>' +
            '<circle cx="84" cy="89" r="3" fill="#fff" opacity=".85"/><circle cx="156" cy="89" r="3" fill="#fff" opacity=".85"/>' +
            '<path d="M120 96 L126 116 H114 Z" fill="#2a1633" opacity=".38"/>' +
            '<g fill="#f9e7bb" opacity=".9"><circle cx="62" cy="112" r="2.2"/><circle cx="82" cy="126" r="2.2"/><circle cx="104" cy="134" r="2.2"/>' +
            '<circle cx="136" cy="134" r="2.2"/><circle cx="158" cy="126" r="2.2"/><circle cx="178" cy="112" r="2.2"/></g></svg>',
        beer: '<svg class="s" viewBox="0 0 240 200">' +
            '<defs><linearGradient id="br" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0c65c"/><stop offset="1" stop-color="#b8791c"/></linearGradient></defs>' +
            '<path d="M162 94 a24 24 0 0 1 0 46" stroke="rgba(255,255,255,.5)" stroke-width="9" fill="none"/>' +
            '<path d="M74 56 h86 v100 a12 12 0 0 1 -12 12 h-62 a12 12 0 0 1 -12 -12 z" fill="rgba(255,255,255,.14)" stroke="rgba(255,255,255,.55)" stroke-width="2"/>' +
            '<path d="M76 98 h82 v60 a10 10 0 0 1 -10 10 h-62 a10 10 0 0 1 -10 -10 z" fill="url(#br)"/>' +
            '<g class="s-foam"><ellipse cx="86" cy="100" rx="14" ry="11" fill="#fffaf0"/><ellipse cx="110" cy="96" rx="16" ry="12" fill="#fffdf7"/>' +
            '<ellipse cx="134" cy="100" rx="15" ry="11" fill="#fffaf0"/><ellipse cx="152" cy="104" rx="11" ry="9" fill="#fff8ec"/>' +
            '<ellipse cx="120" cy="90" rx="30" ry="10" fill="#fffdf7" opacity=".8"/></g>' +
            '<path d="M80 66 v86" stroke="rgba(255,255,255,.55)" stroke-width="4" stroke-linecap="round"/></svg>',
        screw: '<svg class="s" viewBox="0 0 240 200">' +
            '<defs><linearGradient id="sc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef2f4"/><stop offset="1" stop-color="#8f9aa2"/></linearGradient></defs>' +
            '<polygon points="120,34 174,54 174,86 120,106 66,86 66,54" fill="url(#sc)" stroke="#7b868e" stroke-width="1.6"/>' +
            '<polygon points="120,42 166,58 166,82 120,98 74,82 74,58" fill="none" stroke="rgba(255,255,255,.6)"/>' +
            '<rect x="82" y="64" width="76" height="6" rx="3" fill="#4a545c" transform="rotate(-8 120 67)"/>' +
            '<path d="M104 104 h32 l-4 34 h-24 z" fill="#c3ccd2" stroke="#8a959d" stroke-width="1.4"/>' +
            '<path d="M104 132 h32 l-4 34 h-24 z" fill="#b3bdc4" stroke="#8a959d" stroke-width="1.4"/>' +
            '<path d="M108 176 h24" stroke="#7b868e" stroke-width="3" stroke-linecap="round"/>' +
            '<g stroke="#7b868e" stroke-width="2" opacity=".8">' +
            '<path d="M104 112 L136 120"/><path d="M104 122 L136 130"/><path d="M104 140 L136 148"/><path d="M104 150 L136 158"/></g></svg>',
        lotusflower: '<svg class="s" viewBox="0 0 240 200">' +
            '<defs><linearGradient id="lt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e7c6d6"/></linearGradient></defs>' +
            '<ellipse cx="120" cy="158" rx="84" ry="12" fill="rgba(110,160,140,.3)"/>' +
            '<path class="s-p c" d="M120 28 C96 60 94 98 120 124 C146 98 144 60 120 28 Z" fill="url(#lt)" stroke="#dcbccb" stroke-width="1"/>' +
            '<path class="s-p l" d="M78 50 C56 82 60 116 86 132 C102 110 98 74 78 50 Z" fill="#f8eef3" stroke="#e0c8d3" stroke-width="1"/>' +
            '<path class="s-p r" d="M162 50 C184 82 180 116 154 132 C138 110 142 74 162 50 Z" fill="#f8eef3" stroke="#e0c8d3" stroke-width="1"/>' +
            '<path d="M120 122 v42" stroke="#9fbfa6" stroke-width="3"/>' +
            '<ellipse cx="120" cy="158" rx="60" ry="6" fill="rgba(255,255,255,.45)"/></svg>',
        tap: '<svg class="s" viewBox="0 0 240 200">' +
            '<rect x="30" y="36" width="16" height="58" rx="6" fill="#c2d0d7" stroke="#a3b2b9"/>' +
            '<path d="M42 64 H138 V104" stroke="#dbe7ec" stroke-width="22" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
            '<path d="M42 64 H138 V104" stroke="#f6fbfc" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>' +
            '<rect x="124" y="100" width="30" height="10" rx="4" fill="#afbfc6" stroke="#93a3aa"/>' +
            '<ellipse cx="139" cy="111" rx="12" ry="4.4" fill="#8ea0a8"/>' +
            '<path d="M96 54 V40" stroke="#b7c6cd" stroke-width="7" stroke-linecap="round"/>' +
            '<path d="M80 40 H112" stroke="#e2edf1" stroke-width="9" stroke-linecap="round"/>' +
            '<circle cx="96" cy="40" r="5" fill="#9fb0b8"/>' +
            '<g class="s-drop"><ellipse cx="139" cy="126" rx="4.4" ry="6.4" fill="#8fc6de"/>' +
            '<ellipse cx="139" cy="146" rx="4.4" ry="6.4" fill="#8fc6de"/><ellipse cx="139" cy="166" rx="4.2" ry="5.6" fill="#8fc6de"/></g>' +
            '<ellipse cx="139" cy="184" rx="40" ry="8" fill="rgba(110,170,200,.32)"/>' +
            '<ellipse cx="139" cy="183" rx="26" ry="4.6" fill="rgba(255,255,255,.5)"/></svg>',
        lungs: '<svg class="s" viewBox="0 0 240 200">' +
            '<defs><linearGradient id="lg2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f9e4e4"/><stop offset="1" stop-color="#c98d8d"/></linearGradient></defs>' +
            '<path d="M120 34 V74" stroke="#c99a9a" stroke-width="10" stroke-linecap="round"/>' +
            '<path d="M114 78 C104 86 96 94 88 104" stroke="#c99a9a" stroke-width="4.6" fill="none" stroke-linecap="round"/>' +
            '<path d="M126 78 C136 86 144 94 152 104" stroke="#c99a9a" stroke-width="4.6" fill="none" stroke-linecap="round"/>' +
            '<path class="s-lb l" d="M112 74 C94 72 78 82 68 100 C56 120 58 144 74 152 C90 160 106 152 110 134 C113 120 112 96 112 74 Z" fill="url(#lg2)" stroke="#b57d7d" stroke-width="1.4"/>' +
            '<path class="s-lb r" d="M128 74 C146 72 162 82 172 100 C184 120 182 144 166 152 C150 160 134 152 130 134 C127 120 128 96 128 74 Z" fill="url(#lg2)" stroke="#b57d7d" stroke-width="1.4"/>' +
            '<path d="M84 100 C80 116 82 132 90 144" stroke="rgba(255,255,255,.55)" stroke-width="2" fill="none"/>' +
            '<path d="M156 100 C160 116 158 132 150 144" stroke="rgba(255,255,255,.55)" stroke-width="2" fill="none"/>' +
            '<path d="M95 96 C100 88 104 84 108 82" stroke="rgba(120,70,70,.35)" stroke-width="2" fill="none"/>' +
            '<path d="M145 96 C140 88 136 84 132 82" stroke="rgba(120,70,70,.35)" stroke-width="2" fill="none"/></svg>',
        ecg: '<svg class="s" viewBox="0 0 240 200">' +
            '<rect x="20" y="58" width="200" height="104" fill="rgba(255,255,255,.35)" stroke="rgba(200,120,120,.35)"/>' +
            '<g stroke="rgba(200,120,120,.25)">' +
            '<path d="M20 84 H220"/><path d="M20 110 H220"/><path d="M20 136 H220"/>' +
            '<path d="M70 58 V162"/><path d="M120 58 V162"/><path d="M170 58 V162"/></g>' +
            '<path class="s-wv" d="M22 110 H58 L66 110 L74 76 L84 148 L94 96 L102 110 H124 L132 110 L140 88 L148 132 L156 110 H196 L204 110 H220" fill="none" stroke="#c8323a" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>' +
            '<circle class="s-dot" cx="220" cy="110" r="4" fill="#e0454c"/></svg>',
        scale: '<svg class="s" viewBox="0 0 240 200">' +
            '<defs><radialGradient id="scl" cx=".38" cy=".3"><stop offset="0" stop-color="#fdfdf8"/><stop offset="1" stop-color="#d3d6ca"/></radialGradient></defs>' +
            '<circle cx="120" cy="100" r="66" fill="url(#scl)" stroke="#a9ada0" stroke-width="2"/>' +
            '<circle cx="120" cy="100" r="58" fill="none" stroke="rgba(120,126,110,.35)"/>' +
            '<g stroke="#757b6c" stroke-width="2.6" stroke-linecap="round">' +
            '<path d="M120 42 V54"/><path d="M156 52 L150 62"/><path d="M180 78 L170 84"/>' +
            '<path d="M84 52 L90 62"/><path d="M60 78 L70 84"/><path d="M48 104 L60 104"/>' +
            '<path d="M192 104 L180 104"/><path d="M60 130 L70 124"/><path d="M180 130 L170 124"/></g>' +
            '<text x="120" y="84" text-anchor="middle" font-size="13" fill="#838876" letter-spacing="1">kg</text>' +
            '<path class="s-nd" d="M120 100 L120 56" stroke="#c0392b" stroke-width="3.6" stroke-linecap="round"/>' +
            '<circle cx="120" cy="100" r="7.5" fill="#8c9184"/><circle cx="120" cy="100" r="3" fill="#dfe2d8"/>' +
            '<rect x="26" y="158" width="188" height="16" rx="7" fill="#c6cabc" stroke="#9ea393"/>' +
            '<path d="M62 174 v12 M178 174 v12" stroke="#8d9285" stroke-width="6" stroke-linecap="round"/></svg>',
        tooth: '<svg class="s" viewBox="0 0 240 200">' +
            '<defs><linearGradient id="th" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#dde1d5"/></linearGradient></defs>' +
            '<path d="M120 42 C104 42 92 46 84 56 C76 66 76 80 78 92 C80 104 84 112 86 124 L92 164 C94 174 106 176 108 166 L116 130 L124 166 C126 176 138 174 140 164 L146 124 C148 112 152 104 154 92 C156 78 156 64 148 56 C138 46 130 42 120 42 Z" fill="url(#th)" stroke="#c9cfc0" stroke-width="1.8"/>' +
            '<path d="M120 46 C112 46 108 54 112 62 C116 70 124 70 128 62 C132 54 128 46 120 46 Z" fill="rgba(255,255,255,.9)"/>' +
            '<path d="M92 70 C86 84 88 100 92 112" stroke="rgba(255,255,255,.85)" stroke-width="4" fill="none" stroke-linecap="round"/>' +
            '<g class="s-sh"><path d="M148 80 C142 96 142 112 146 126" stroke="rgba(255,255,255,.9)" stroke-width="5" fill="none" stroke-linecap="round"/></g></svg>',
        liver: '<svg class="s" viewBox="0 0 240 200">' +
            '<defs><linearGradient id="lv2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b9705a"/><stop offset="1" stop-color="#6b3128"/></linearGradient>' +
            '<linearGradient id="lv3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a05a46"/><stop offset="1" stop-color="#5d2a22"/></linearGradient></defs>' +
            '<path d="M50 94 C56 66 88 50 120 54 C150 58 182 76 188 104 C192 126 168 140 132 138 C100 137 72 130 58 118 C51 111 48 102 50 94 Z" fill="url(#lv2)" stroke="#5c2a22" stroke-width="1.6"/>' +
            '<path d="M124 106 C132 90 150 80 168 82 C182 84 188 96 186 110 C184 124 166 134 146 134 C130 134 122 122 124 106 Z" fill="url(#lv3)" opacity=".92"/>' +
            '<path d="M124 54 C120 80 118 108 118 138" stroke="rgba(48,16,12,.4)" stroke-width="2.6" fill="none"/>' +
            '<path d="M70 76 C82 86 92 98 96 112" stroke="rgba(255,222,210,.28)" stroke-width="4" fill="none"/>' +
            '<ellipse cx="150" cy="120" rx="8" ry="6" fill="#6f8a4a" opacity=".7"/></svg>',
        martyrs: '<svg class="s" viewBox="0 0 240 200">' +
            '<defs><linearGradient id="mn" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#dedbd2"/><stop offset=".5" stop-color="#c2bfb4"/><stop offset="1" stop-color="#96948a"/></linearGradient></defs>' +
            '<path d="M104 30 H136 L146 148 H94 Z" fill="url(#mn)" stroke="#8b897f" stroke-width="1.4"/>' +
            '<path d="M104 30 H120 V148 H94 Z" fill="rgba(255,255,255,.18)"/>' +
            '<path d="M120 56 h22 M120 76 h22 M120 96 h22" stroke="rgba(70,68,60,.25)" stroke-width="2"/>' +
            '<rect x="78" y="148" width="84" height="12" rx="3" fill="#b0ada2"/>' +
            '<rect x="62" y="160" width="116" height="14" rx="4" fill="#9a978c"/>' +
            '<g class="s-wr"><ellipse cx="120" cy="172" rx="52" ry="9" fill="none" stroke="#5f7a52" stroke-width="6"/>' +
            '<circle cx="120" cy="164" r="4" fill="#c8c0a6"/><circle cx="146" cy="168" r="4" fill="#c8c0a6"/><circle cx="94" cy="168" r="4" fill="#c8c0a6"/></g>' +
            '<path d="M120 164 v16" stroke="#c0392b" stroke-width="4"/></svg>',
        bugle: '<svg class="s" viewBox="0 0 240 200">' +
            '<defs><linearGradient id="bg2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7dd93"/><stop offset=".6" stop-color="#c99a37"/><stop offset="1" stop-color="#8d6420"/></linearGradient></defs>' +
            '<path d="M56 132 L128 112" stroke="url(#bg2)" stroke-width="11" stroke-linecap="round"/>' +
            '<path d="M126 98 L176 78 L182 134 L126 128 Z" fill="url(#bg2)" stroke="#8d6420" stroke-width="1.4"/>' +
            '<ellipse cx="179" cy="106" rx="6" ry="27" fill="#a87c2b" opacity=".8"/>' +
            '<g transform="rotate(-14 90 126)">' +
            '<rect x="82" y="104" width="9" height="26" rx="4" fill="#f3dc9c" stroke="#a87c2b"/>' +
            '<rect x="96" y="102" width="9" height="26" rx="4" fill="#f3dc9c" stroke="#a87c2b"/>' +
            '<rect x="110" y="100" width="9" height="26" rx="4" fill="#f3dc9c" stroke="#a87c2b"/></g>' +
            '<circle cx="54" cy="133" r="7" fill="#8d6420"/>' +
            '<path d="M62 142 C86 160 116 158 134 146" stroke="#f3dc9c" stroke-width="3" fill="none" opacity=".7"/>' +
            '<g class="s-snd" stroke="rgba(255,246,214,.85)" stroke-width="2.6" fill="none" stroke-linecap="round">' +
            '<path d="M188 84 C196 96 196 116 188 128"/><path d="M200 76 C212 94 212 118 200 136"/></g></svg>'
    };

    function emblem(kind) {
        if (EM2[kind]) return EM2[kind];
        switch (kind) {
            case 'spray':
                return '<span class="em-spray"><i class="tw"></i>' +
                    Array(5).fill(0).map(function (_, i) { return '<i class="bl" style="--i:' + i + '"></i>'; }).join('') +
                    '</span><span class="em-silk"></span>';
            case 'cup':
                return '<span class="em-river"></span><span class="em-cup"><i class="wine"></i><i class="foot"></i></span>';
            case 'stove':
                return '<span class="em-stove"><i class="pot"></i><i class="fire"></i><i class="leg l"></i><i class="leg r"></i></span>';
            case 'coat':
                return '<span class="em-coat"><i class="body"></i><i class="sl l"></i><i class="sl r"></i><i class="collar"></i><i class="fold"></i></span>';
            case 'mochi':
                return '<span class="em-bowl"></span>' + Array(3).fill(0).map(function (_, i) { return '<span class="em-mo" style="--i:' + i + '"></span>'; }).join('') +
                    '<span class="em-dust"><i></i><i></i><i></i></span>';
            case 'papercut':
                return '<span class="em-window"></span><span class="em-man"><i class="hd"></i><i class="bd"></i><i class="arm l"></i><i class="arm r"></i><i class="lg l"></i><i class="lg r"></i></span>';
            case 'winejar':
                return '<span class="em-jar"><i class="neck"></i><i class="cloth"></i><i class="body"></i></span><span class="em-aroma"><i></i><i></i><i></i></span>';
            case 'bugle':
                return '<span class="em-bugle"><i class="tube"></i><i class="bell"></i><i class="valve"></i></span><span class="em-sound"><i></i><i></i><i></i></span>';
            case 'badge':
                return '<span class="em-badge"><i class="shield"></i><i class="star"></i><i class="wing l"></i><i class="wing r"></i></span>';
            case 'pen':
                return '<span class="em-paper"><i class="rule"></i><i class="ink"></i></span><span class="em-pen"><i class="nib"></i><i class="shaft"></i></span>';
            case 'stetho':
                return '<span class="em-stetho"><i class="ear l"></i><i class="ear r"></i><i class="tube"></i><i class="chest"></i></span>';
            case 'sickle':
                return '<span class="em-sickle"><i class="blade"></i><i class="handle"></i></span><span class="em-sheaf"><i></i><i></i><i></i></span>';
            case 'chip':
                return '<span class="em-chip"><i class="core"></i>' +
                    Array(8).fill(0).map(function (_, i) { return '<i class="pin p' + i + '"></i>'; }).join('') + '</span>';
            case 'candybox':
                return '<span class="em-cbox"><i class="lid"></i><i class="base"></i><i class="ribbon"></i></span>';
            case 'jackbox':
                return '<span class="em-jbox"><i class="lid"></i><i class="box"></i><i class="spring"></i><i class="head"></i></span>';
            case 'egg':
                return '<span class="em-egg"><i class="sta s1"></i><i class="sta s2"></i><i class="sta s3"></i></span><span class="em-shadow"></span>';
            case 'mask':
                return '<span class="em-mask"><i class="face"></i><i class="eye l"></i><i class="eye r"></i><i class="fea f1"></i><i class="fea f2"></i></span>';
            case 'beer':
                return '<span class="em-beer"><i class="glass"></i><i class="liquid"></i><i class="foam"></i><i class="handle"></i></span>';
            case 'monument':
                return '<span class="em-mon"><i class="top"></i><i class="body"></i><i class="base"></i></span><span class="em-wreath"><i></i><i></i><i></i></span>';
            case 'lighthouse':
                return '<span class="em-lh"><i class="tower"></i><i class="lamp"></i><i class="roof"></i><i class="beam"></i><i class="rock"></i></span>';
            case 'screw':
                return '<span class="em-screw"><i class="head"></i><i class="slot"></i><i class="thread"></i></span>';
            case 'bauhinia':
                return '<span class="em-bau"><i class="pet p1"></i><i class="pet p2"></i><i class="pet p3"></i><i class="pet p4"></i><i class="pet p5"></i><i class="core"></i></span>';
            case 'lotusflower':
                return '<span class="em-lotusf"><i class="pet c"></i><i class="pet l"></i><i class="pet r"></i><i class="water"></i></span>';
            case 'book':
                return '<span class="em-book"><i class="pg l"></i><i class="pg r"></i><i class="line l1"></i><i class="line l2"></i><i class="line l3"></i></span>';
            case 'tap':
                return '<span class="em-tap"><i class="pipe"></i><i class="spout"></i><i class="knob"></i></span><span class="em-drop"><i></i><i></i><i></i></span>';
            case 'poppy':
                return '<span class="em-poppy"><i class="pet p1"></i><i class="pet p2"></i><i class="pet p3"></i><i class="pet p4"></i><i class="core"></i><i class="stem"></i></span><span class="em-slash"></span>';
            case 'eye':
                return '<span class="em-eye"><i class="white"></i><i class="iris"></i><i class="pupil"></i><i class="lid"></i></span>';
            case 'ear':
                return '<span class="em-ear"><i class="shell"></i><i class="inner"></i></span><span class="em-wave"><i></i><i></i><i></i></span>';
            case 'pillow':
                return '<span class="em-pillow"><i class="body"></i><i class="fold"></i></span><span class="em-moon"></span><span class="em-zz"><i>Z</i><i>Z</i><i>Z</i></span>';
            case 'lungs':
                return '<span class="em-lungs"><i class="trachea"></i><i class="lb l"></i><i class="lb r"></i></span>';
            case 'ecg':
                return '<span class="em-ecg"><i class="grid"></i><i class="wave"></i><i class="dot"></i></span>';
            case 'scale':
                return '<span class="em-scale"><i class="dial"></i><i class="needle"></i><i class="plate"></i></span>';
            case 'tooth':
                return '<span class="em-tooth"><i class="crown"></i><i class="root l"></i><i class="root r"></i><i class="shine"></i></span>';
            case 'puzzle':
                return '<span class="em-puzzle"><i class="a"></i><i class="b"></i><i class="c"></i><i class="hole"></i></span>';
            case 'liver':
                return '<span class="em-liver"><i class="shape"></i><i class="lobe"></i></span>';
            case 'dumbbell':
                return '<span class="em-dumbbell"><i class="bar"></i><i class="w l"></i><i class="w r"></i><i class="w l2"></i><i class="w r2"></i></span>';
            case 'greenribbon':
                return '<span class="em-gribbon"><svg viewBox="0 0 100 120" aria-hidden="true">' +
                    '<path d="M50 14C33 14 21 26 21 41c0 15 19 27 29 39 3 4 3 10 3 16" stroke-width="9"/>' +
                    '<path d="M50 14c17 0 29 12 29 27 0 15-19 27-29 39-3 4-3 10-3 16" stroke-width="9"/>' +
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
                    '<button class="cv-em" data-em="' + cfg.emblem + '" type="button" aria-label="' + cfg.act + '">' + emblem(cfg.emblem) + '</button>' +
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
