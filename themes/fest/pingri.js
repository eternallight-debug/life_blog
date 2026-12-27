/* 素日：没有节日、也没有节气的那一天。
   一扇窗、一天的光、几件寻常东西。

   - 光跟着真实时辰走：清晨 / 白天 / 黄昏 / 夜里，天黑了整页跟着入夜
     （预览某个时刻：?t=21:30；?d= 不是今天时按正午算）
   - 到处都能点：太阳、月亮、云、飞过的鸟、茶、书、猫、那株草、左上角的日期；
     键盘上敲下 life 会跳到 life.html（白底，一字一字打出《白日梦想家》里 Life 杂志的格言）
   - 那株草按你来的日子长：每个寻常日子来看它一次，多一片叶子；
     云里落下来的雨也能喂它，喂够了会开花 */
(function () {
    'use strict';
    if (!window.Fest) return;
    var H = Fest.helpers;
    var cal = window.LifeCalendar;
    var rules = window.LifeRules;
    var params = new URLSearchParams(location.search);

    var SPROUT_KEY = 'life_pingri_sprout_v1';
    var LEAF_N = 8;        // 最多八片叶
    var BLOOM_AT = 10;     // 天数 + 雨水/2 到 10 就开花

    /* 书摘（一百来条，点一次换一句，一轮不重样） */
    var QUOTES = [
        /* ---- 诗经 ---- */
        ['桃之夭夭，灼灼其华。', '《诗经 · 周南 · 桃夭》'],
        ['蒹葭苍苍，白露为霜。所谓伊人，在水一方。', '《诗经 · 秦风 · 蒹葭》'],
        ['昔我往矣，杨柳依依。今我来思，雨雪霏霏。', '《诗经 · 小雅 · 采薇》'],
        /* ---- 论语 ---- */
        ['学而时习之，不亦说乎？有朋自远方来，不亦乐乎？', '《论语 · 学而》'],
        ['饭疏食饮水，曲肱而枕之，乐亦在其中矣。', '《论语 · 述而》'],
        ['三人行，必有我师焉。', '《论语 · 述而》'],
        ['岁寒，然后知松柏之后凋也。', '《论语 · 子罕》'],
        ['逝者如斯夫！不舍昼夜。', '《论语 · 子罕》'],
        /* ---- 老子 ---- */
        ['上善若水。水善利万物而不争。', '《老子 · 第八章》'],
        ['千里之行，始于足下。', '《老子 · 第六十四章》'],
        ['合抱之木，生于毫末；九层之台，起于累土。', '《老子 · 第六十四章》'],
        ['知人者智，自知者明。胜人者有力，自胜者强。', '《老子 · 第三十三章》'],
        /* ---- 庄子 ---- */
        ['天地有大美而不言。', '《庄子 · 知北游》'],
        ['人生天地之间，若白驹之过隙，忽然而已。', '《庄子 · 知北游》'],
        /* ---- 易 · 孟 · 礼 ---- */
        ['天行健，君子以自强不息。', '《周易 · 乾卦》'],
        ['穷则变，变则通，通则久。', '《周易 · 系辞下》'],
        ['富贵不能淫，贫贱不能移，威武不能屈。', '《孟子 · 滕文公下》'],
        ['穷则独善其身，达则兼善天下。', '《孟子 · 尽心上》'],
        ['苟日新，日日新，又日新。', '《礼记 · 大学》'],
        /* ---- 陶渊明 ---- */
        ['采菊东篱下，悠然见南山。', '陶渊明《饮酒 · 其五》'],
        ['此中有真意，欲辨已忘言。', '陶渊明《饮酒 · 其五》'],
        ['悟已往之不谏，知来者之可追。', '陶渊明《归去来兮辞》'],
        ['云无心以出岫，鸟倦飞而知还。', '陶渊明《归去来兮辞》'],
        ['好读书，不求甚解；每有会意，便欣然忘食。', '陶渊明《五柳先生传》'],
        /* ---- 王维 ---- */
        ['行到水穷处，坐看云起时。', '王维《终南别业》'],
        ['明月松间照，清泉石上流。', '王维《山居秋暝》'],
        ['人闲桂花落，夜静春山空。', '王维《鸟鸣涧》'],
        ['空山不见人，但闻人语响。返景入深林，复照青苔上。', '王维《鹿柴》'],
        ['独坐幽篁里，弹琴复长啸。深林人不知，明月来相照。', '王维《竹里馆》'],
        ['劝君更尽一杯酒，西出阳关无故人。', '王维《送元二使安西》'],
        /* ---- 李白 ---- */
        ['举杯邀明月，对影成三人。', '李白《月下独酌 · 其一》'],
        ['众鸟高飞尽，孤云独去闲。', '李白《独坐敬亭山》'],
        ['朝辞白帝彩云间，千里江陵一日还。两岸猿声啼不住，轻舟已过万重山。', '李白《早发白帝城》'],
        ['桃花潭水深千尺，不及汪伦送我情。', '李白《赠汪伦》'],
        ['长风破浪会有时，直挂云帆济沧海。', '李白《行路难 · 其一》'],
        ['天生我材必有用，千金散尽还复来。', '李白《将进酒》'],
        ['两人对酌山花开，一杯一杯复一杯。我醉欲眠卿且去，明朝有意抱琴来。', '李白《山中与幽人对酌》'],
        ['树深时见鹿，溪午不闻钟。', '李白《访戴天山道士不遇》'],
        /* ---- 杜甫 ---- */
        ['好雨知时节，当春乃发生。随风潜入夜，润物细无声。', '杜甫《春夜喜雨》'],
        ['两个黄鹂鸣翠柳，一行白鹭上青天。窗含西岭千秋雪，门泊东吴万里船。', '杜甫《绝句》'],
        ['留连戏蝶时时舞，自在娇莺恰恰啼。', '杜甫《江畔独步寻花 · 其六》'],
        /* ---- 晚唐 ---- */
        ['停车坐爱枫林晚，霜叶红于二月花。', '杜牧《山行》'],
        ['银烛秋光冷画屏，轻罗小扇扑流萤。天阶夜色凉如水，卧看牵牛织女星。', '杜牧《秋夕》'],
        ['何当共剪西窗烛，却话巴山夜雨时。', '李商隐《夜雨寄北》'],
        ['秋阴不散霜飞晚，留得枯荷听雨声。', '李商隐《宿骆氏亭寄怀崔雍崔衮》'],
        ['月落乌啼霜满天，江枫渔火对愁眠。姑苏城外寒山寺，夜半钟声到客船。', '张继《枫桥夜泊》'],
        ['独怜幽草涧边生，上有黄鹂深树鸣。春潮带雨晚来急，野渡无人舟自横。', '韦应物《滁州西涧》'],
        ['千山鸟飞绝，万径人踪灭。孤舟蓑笠翁，独钓寒江雪。', '柳宗元《江雪》'],
        ['西塞山前白鹭飞，桃花流水鳜鱼肥。青箬笠，绿蓑衣，斜风细雨不须归。', '张志和《渔歌子》'],
        /* ---- 孟浩然 · 张九龄 ---- */
        ['春眠不觉晓，处处闻啼鸟。夜来风雨声，花落知多少。', '孟浩然《春晓》'],
        ['绿树村边合，青山郭外斜。开轩面场圃，把酒话桑麻。', '孟浩然《过故人庄》'],
        ['海上生明月，天涯共此时。', '张九龄《望月怀远》'],
        /* ---- 苏轼 ---- */
        ['人间有味是清欢。', '苏轼《浣溪沙 · 细雨斜风作晓寒》'],
        ['此心安处是吾乡。', '苏轼《定风波 · 南海归赠王定国侍人寓娘》'],
        ['莫听穿林打叶声，何妨吟啸且徐行。竹杖芒鞋轻胜马，谁怕？一蓑烟雨任平生。', '苏轼《定风波》'],
        ['回首向来萧瑟处，归去，也无风雨也无晴。', '苏轼《定风波》'],
        ['休对故人思故国，且将新火试新茶。诗酒趁年华。', '苏轼《望江南 · 超然台作》'],
        ['竹外桃花三两枝，春江水暖鸭先知。', '苏轼《惠崇春江晚景》'],
        ['欲把西湖比西子，淡妆浓抹总相宜。', '苏轼《饮湖上初晴后雨》'],
        ['不识庐山真面目，只缘身在此山中。', '苏轼《题西林壁》'],
        ['但愿人长久，千里共婵娟。', '苏轼《水调歌头 · 明月几时有》'],
        ['何夜无月？何处无竹柏？但少闲人如吾两人者耳。', '苏轼《记承天寺夜游》'],
        ['庭下如积水空明，水中藻、荇交横，盖竹柏影也。', '苏轼《记承天寺夜游》'],
        ['惟江上之清风，与山间之明月，耳得之而为声，目遇之而成色。', '苏轼《赤壁赋》'],
        ['待他自熟莫催他，火候足时他自美。', '苏轼《猪肉颂》'],
        /* ---- 宋元明清 ---- */
        ['半亩方塘一鉴开，天光云影共徘徊。问渠那得清如许？为有源头活水来。', '朱熹《观书有感》'],
        ['小荷才露尖尖角，早有蜻蜓立上头。', '杨万里《小池》'],
        ['接天莲叶无穷碧，映日荷花别样红。', '杨万里《晓出净慈寺送林子方》'],
        ['稻花香里说丰年，听取蛙声一片。', '辛弃疾《西江月 · 夜行黄沙道中》'],
        ['小楼一夜听春雨，深巷明朝卖杏花。', '陆游《临安春雨初霁》'],
        ['山重水复疑无路，柳暗花明又一村。', '陆游《游山西村》'],
        ['常记溪亭日暮，沉醉不知归路。兴尽晚回舟，误入藕花深处。争渡，争渡，惊起一滩鸥鹭。', '李清照《如梦令 · 常记溪亭日暮》'],
        ['知否，知否？应是绿肥红瘦。', '李清照《如梦令 · 昨夜雨疏风骤》'],
        ['一壶浊酒喜相逢。古今多少事，都付笑谈中。', '杨慎《临江仙 · 滚滚长江东逝水》'],
        ['枯藤老树昏鸦，小桥流水人家。', '马致远《天净沙 · 秋思》'],
        ['陌上花开，可缓缓归矣。', '吴越王钱镠'],
        ['春水碧于天，画船听雨眠。', '韦庄《菩萨蛮 · 人人尽说江南好》'],
        ['落霞与孤鹜齐飞，秋水共长天一色。', '王勃《滕王阁序》'],
        ['春江潮水连海平，海上明月共潮生。', '张若虚《春江花月夜》'],
        ['江畔何人初见月？江月何年初照人？', '张若虚《春江花月夜》'],
        ['山中何事？松花酿酒，春水煎茶。', '张可久《人月圆 · 山中书事》'],
        ['因过竹院逢僧话，偷得浮生半日闲。', '李涉《题鹤林寺僧舍》'],
        ['若无闲事挂心头，便是人间好时节。', '宋 · 无门慧开'],
        ['春有百花秋有月，夏有凉风冬有雪。', '宋 · 无门慧开'],
        ['万物静观皆自得，四时佳兴与人同。', '程颢《秋日偶成》'],
        ['绿蚁新醅酒，红泥小火炉。晚来天欲雪，能饮一杯无？', '白居易《问刘十九》'],
        ['日出而作，日入而息。', '《击壤歌》'],
        /* ---- 今人 ---- */
        ['日子是过以后，不是过以前。', '刘震云《一句顶一万句》'],
        ['人是为了活着本身而活着，而不是为了活着之外的任何事物而活着。', '余华《活着》'],
        ['从明天起，关心粮食和蔬菜。', '海子《面朝大海，春暖花开》'],
        ['给每一条河每一座山取一个温暖的名字。', '海子《面朝大海，春暖花开》'],
        ['生活是很好玩的。', '汪曾祺'],
        ['家人闲坐，灯火可亲。', '汪曾祺'],
        ['草在结它的种子，风在摇它的叶子。我们站着，不说话，就十分美好。', '顾城《门前》'],
        ['我对自己的要求很低：我活在世上，无非想要明白些道理，遇见些有趣的事。', '王小波《黄金时代》'],
        ['死是一件不必急于求成的事，死是一个必然会降临的节日。', '史铁生《我与地坛》'],
        ['从前的日色变得慢，车，马，邮件都慢，一生只够爱一个人。', '木心《从前慢》'],
        ['盼望着，盼望着，东风来了，春天的脚步近了。', '朱自清《春》'],
        /* ---- 远方 ---- */
        ['一个人可以被毁灭，但不能被打败。', '海明威《老人与海》'],
        ['我步入丛林，因为我希望生活得有意义。', '梭罗《瓦尔登湖》'],
        ['生如夏花之绚烂，死如秋叶之静美。', '泰戈尔《飞鸟集》'],
        ['天空没有翅膀的痕迹，而我已飞过。', '泰戈尔《飞鸟集》'],
        ['世界上只有一种真正的英雄主义，那就是认清生活的真相后依然热爱生活。', '罗曼 · 罗兰《米开朗基罗传》'],
        ['在隆冬，我终于知道，我身上有一个不可战胜的夏天。', '加缪《重返蒂巴萨》'],
        ['真正重要的东西，用眼睛是看不见的。', '圣埃克苏佩里《小王子》'],
        ['凌晨四点钟，看见海棠花未眠。', '川端康成《花未眠》']
    ];

    var LINES = {
        sun: ['太阳照常升起。', '今天的太阳，只走这一趟。', '晒一晒，什么都会松一点。'],
        moon: ['今人不见古时月，今月曾经照古人。', '何夜无月？何处无竹柏？但少闲人如吾两人者耳。', '月亮不赶路，它也到了。'],
        cup: ['茶还温着。', '喝一口，再忙。', '茶叶慢慢沉下去了。'],
        cat: ['呼噜呼噜。', '它翻了个身，又睡了。', '猫的一天：睡，吃，睡。'],
        bird: ['一只鸟飞过去了。', '山气日夕佳，飞鸟相与还。', '它要去哪儿？'],
        rain: ['下雨了。', '云里藏着一点水。', '好雨知时节。'],
        rainDone: ['它喝到水了。', '土湿了，它记得。'],
        sprout: ['它在慢慢长。', '别急，它比你有耐心。', '一片叶子，也是长进。'],
        sproutBloom: ['花不大，是它全部的力气。', '它开花了。'],
        birdFirst: '云无心以出岫，鸟倦飞而知还。',
        star: ['有一颗星星，刚刚走完它的一生。', '抬头的时候，正好赶上一颗流星。'],
        starFirst: '何夜无月？何处无竹柏？但少闲人如吾两人者耳。',
        bloom: '它开花了。平常的日子，也会开花。'
    };

    var BIRD_SVG = '<svg viewBox="0 0 30 14" aria-hidden="true"><path d="M2 11 Q 8 2 15 8 Q 22 2 28 11"/></svg>';
    var FEATHER_SVG = '<svg viewBox="0 0 20 34" aria-hidden="true"><path class="pr-f" d="M10 1 C 17 10 17 23 11 32 C 10 33.5 9 33.5 8 32 C 2 23 2 10 10 1 Z"/><path class="pr-fq" d="M10 5 L10 30"/></svg>';
    var CAT_SVG = '<svg viewBox="0 0 200 120" aria-hidden="true">' +
        '<ellipse class="pr-cat-shadow" cx="100" cy="113" rx="80" ry="5"/>' +
        '<path class="pr-cat-body" d="M34 106 C 16 98 18 62 44 46 C 66 34 116 32 142 44 C 168 56 176 88 164 101 C 152 111 54 113 34 106 Z"/>' +
        '<circle class="pr-cat-head" cx="60" cy="62" r="27"/>' +
        '<path class="pr-ear e1" d="M37 46 L31 18 L59 34 Z"/>' +
        '<path class="pr-ear e2" d="M65 31 L86 14 L89 44 Z"/>' +
        '<path class="pr-tail" d="M160 92 C 148 110 92 112 46 104"/>' +
        '<path class="pr-eye" d="M46 62 q 6 6 12 0"/>' +
        '<path class="pr-eye" d="M68 60 q 6 6 12 0"/>' +
        '<path class="pr-nose" d="M57 70 l 5 0 l -2.5 3.6 z"/>' +
        '</svg>';

    function pad(n) { return n < 10 ? '0' + n : '' + n; }
    function ymdStr(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }

    function isRealToday(d) {
        var n = new Date();
        return !!d && n.getFullYear() === d.getFullYear() && n.getMonth() === d.getMonth() && n.getDate() === d.getDate();
    }

    function clockMinutes(ctx) {
        var t = params.get('t');
        if (t) {
            var mm = String(t).match(/^(\d{1,2})[:：](\d{1,2})$/);
            if (mm) return Math.min(1439, Math.max(0, (+mm[1]) * 60 + (+mm[2])));
        }
        if (!isRealToday(ctx.date)) return 12 * 60;
        var n = new Date();
        return n.getHours() * 60 + n.getMinutes() + n.getSeconds() / 60;
    }

    function momentOf(m) {
        if (m < 300 || m >= 1140) return 'night';
        if (m < 420) return 'dawn';
        if (m < 1020) return 'day';
        return 'dusk';
    }

    /* ---------- 那株草 ---------- */
    function loadSprout() {
        var s = null;
        try { s = JSON.parse(localStorage.getItem(SPROUT_KEY) || 'null'); } catch (e) { s = null; }
        if (!s || typeof s !== 'object') s = {};
        if (!Array.isArray(s.days)) s.days = [];
        if (typeof s.waters !== 'number' || !isFinite(s.waters) || s.waters < 0) s.waters = 0;
        return s;
    }
    function saveSprout(s) { try { localStorage.setItem(SPROUT_KEY, JSON.stringify(s)); } catch (e) { } }
    function ptsOf(s) { return s.days.length + Math.floor(s.waters / 2); }
    function leavesOf(s) { return Math.max(2, Math.min(LEAF_N, ptsOf(s) + 1)); }

    function leafPath(y, side, len) {
        var bx = 70, ex = bx + side * len, ey = y - len * 0.85;
        return 'M' + bx + ' ' + y +
            ' C ' + (bx + side * len * 0.2).toFixed(1) + ' ' + (y - len * 0.55).toFixed(1) +
            ', ' + (bx + side * len * 0.62).toFixed(1) + ' ' + (y - len * 0.8).toFixed(1) +
            ', ' + ex.toFixed(1) + ' ' + ey.toFixed(1) +
            ' C ' + (bx + side * len * 0.84).toFixed(1) + ' ' + (y - len * 0.35).toFixed(1) +
            ', ' + (bx + side * len * 0.5).toFixed(1) + ' ' + (y - len * 0.12).toFixed(1) +
            ', ' + bx + ' ' + y + ' Z';
    }

    function plantSvg() {
        var leaves = '';
        for (var i = 0; i < LEAF_N; i++) {
            var y = 102 - i * 8.2;
            var side = i % 2 === 0 ? -1 : 1;
            var len = 30 - i * 1.5;
            leaves += '<path class="pr-leaf' + (i % 3 === 1 ? ' lt' : '') + '" d="' + leafPath(y, side, len) +
                '" style="transform-origin:70px ' + y.toFixed(1) + 'px"/>';
        }
        var petals = '';
        for (var k = 0; k < 5; k++) {
            petals += '<ellipse cx="70" cy="33.5" rx="5.2" ry="8.6" transform="rotate(' + (k * 72) + ' 70 43)"/>';
        }
        return '<svg class="pr-plant" viewBox="0 0 140 176" aria-hidden="true">' +
            '<ellipse class="pr-pot-shade" cx="70" cy="167" rx="38" ry="4.6"/>' +
            '<path class="pr-pot" d="M42 124 L98 124 L90 166 L50 166 Z"/>' +
            '<rect class="pr-pot-rim" x="36" y="113" width="68" height="12" rx="4"/>' +
            '<ellipse class="pr-soil" cx="70" cy="114.5" rx="27" ry="4.2"/>' +
            '<path class="pr-stem" d="M70 114 C 67 96 73 74 70 46"/>' +
            leaves +
            '<g class="pr-bloom" style="transform-origin:70px 43px">' + petals + '<circle class="pr-bloom-eye" cx="70" cy="43" r="4"/></g>' +
            '</svg>';
    }

    /* ---------- 日期那一小块：今年第几天、下一个日子 ---------- */
    function calRows(d) {
        var y = d.getFullYear();
        var dayOfYear = Math.round((new Date(y, d.getMonth(), d.getDate()) - new Date(y, 0, 1)) / 86400000) + 1;
        var leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
        var daysInYear = leap ? 366 : 365;
        var rows = [];
        rows.push('今年第 ' + dayOfYear + ' 天 · 还剩 ' + (daysInYear - dayOfYear) + ' 天');
        var t = cal.termOf(d);
        if (t.next) rows.push('距 ' + t.next.name + ' 还有 ' + t.next.days + ' 天');
        if (rules && rules.pick) {
            for (var i = 1; i <= 400; i++) {
                var probe = new Date(y, d.getMonth(), d.getDate() + i);
                var p = rules.pick(probe, cal);
                if (p.rule && p.priority >= 40 && p.name) {
                    rows.push('下一个日子：' + p.name + ' · ' + i + ' 天后');
                    break;
                }
            }
        }
        var yi = ['宜发呆', '宜早点睡', '宜喝口热水', '宜晒晒太阳', '宜慢慢来', '宜想一个人'];
        var ji = ['忌着急', '忌熬夜', '忌叹气', '忌空着肚子', '忌皱眉', '忌翻旧账'];
        rows.push('今日无事 · ' + yi[dayOfYear % yi.length] + '，' + ji[(dayOfYear * 3) % ji.length]);
        return rows;
    }

    function shuffle(arr) {
        for (var i = arr.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
        }
        return arr;
    }

    Fest.add('pingri', {
        name: '素日',
        html: function (ctx) {
            var m = momentOf(clockMinutes(ctx));
            return '' +
                '<div class="pr m-' + m + '">' +
                '<div class="pr-sky">' +
                '<div class="pr-stars" aria-hidden="true"></div>' +
                '<button class="pr-sun" type="button" aria-label="太阳"></button>' +
                '<button class="pr-moon" type="button" aria-label="月亮"><i class="pr-moon-shade"></i></button>' +
                '<div class="pr-clouds">' +
                '<button class="pr-cloud c0" type="button" aria-label="一朵云"></button>' +
                '<button class="pr-cloud c1" type="button" aria-label="一朵云"></button>' +
                '<button class="pr-cloud c2" type="button" aria-label="一朵云"></button>' +
                '</div>' +
                '<div class="pr-hills" aria-hidden="true">' +
                '<svg viewBox="0 0 1440 300" preserveAspectRatio="none">' +
                '<path class="h1" d="M0 196 C 160 138 320 160 480 182 C 650 206 770 140 940 142 C 1110 144 1250 190 1440 158 L1440 300 L0 300 Z"/>' +
                '<path class="h2" d="M0 238 C 180 200 330 208 520 230 C 700 252 860 196 1040 200 C 1200 204 1320 236 1440 220 L1440 300 L0 300 Z"/>' +
                '<path class="h3" d="M0 270 C 200 248 400 256 620 268 C 840 280 1060 250 1260 256 C 1340 258 1400 264 1440 268 L1440 300 L0 300 Z"/>' +
                '</svg>' +
                '</div>' +
                '</div>' +
                '<div class="pr-motes" aria-hidden="true"></div>' +
                '<div class="pr-birds"></div>' +
                '<div class="pr-drops" aria-hidden="true"></div>' +
                '<div class="pr-head">' +
                '<div class="pr-crumbs">' +
                '<button class="pr-date" type="button" aria-expanded="false">' + ctx.meta + '</button>' +
                '</div>' +
                '<div class="pr-cal" hidden></div>' +
                '<h1 class="pr-name">今日无事<i class="pr-seal" aria-hidden="true">素日</i></h1>' +
                '<p class="pr-line">没有节日，也没有节气 —— 平常的一天，也是生活本身。</p>' +
                '</div>' +
                '<div class="pr-whisper" aria-live="polite"></div>' +
                '<div class="pr-bookcard"><span class="pr-q"></span><span class="pr-src"></span></div>' +
                '<div class="pr-sill">' +
                '<button class="pr-obj pr-book" type="button" aria-label="翻一本书"><span class="pr-book-p"></span><span class="pr-book-c"></span><i class="pr-ribbon"></i></button>' +
                '<button class="pr-obj pr-cup" type="button" aria-label="一杯茶"><span class="pr-steam"><i></i><i></i><i></i></span><span class="pr-saucer"></span><span class="pr-cup-b"><i class="pr-tea"></i><i class="pr-handle"></i></span></button>' +
                '<button class="pr-obj pr-sprout" type="button" aria-label="一株草"></button>' +
                '<button class="pr-obj pr-cat" type="button" aria-label="一只猫">' + CAT_SVG + '</button>' +
                '</div>' +
                '<div class="pr-feathers" aria-hidden="true"></div>' +
                '</div>';
        },
        mount: function (root, ctx) {
            var pr = H.$('.pr', root);
            var html = document.documentElement;
            var reduce = H.reduce;
            if (!pr) return null;

            var el = {
                sun: H.$('.pr-sun', root), moon: H.$('.pr-moon', root), shade: H.$('.pr-moon-shade', root),
                stars: H.$('.pr-stars', root), clouds: H.$$('.pr-cloud', root),
                birds: H.$('.pr-birds', root), drops: H.$('.pr-drops', root), motes: H.$('.pr-motes', root),
                date: H.$('.pr-date', root), cal: H.$('.pr-cal', root),
                whisper: H.$('.pr-whisper', root), bookcard: H.$('.pr-bookcard', root),
                q: H.$('.pr-q', root), src: H.$('.pr-src', root),
                book: H.$('.pr-book', root), cup: H.$('.pr-cup', root),
                sprout: H.$('.pr-sprout', root), cat: H.$('.pr-cat', root),
                feathers: H.$('.pr-feathers', root)
            };

            var alive = true;
            var timers = [], intervals = [];
            function later(fn, ms) {
                var id = setTimeout(function () { if (alive) fn(); }, ms);
                timers.push(id);
                return id;
            }

            /* ---------- 时刻 ---------- */
            var moment = 'day';
            var lastMoment = null;
            function place(node, lx, ty) {
                node.style.left = lx + '%';
                node.style.top = ty + '%';
            }
            // 页面开着跨过时辰交界（比如 18:59 → 19:00）：main 里抄到 html 上的内联底色要撤掉，让 CSS 按新时辰接管
            function releasePageBg() {
                ['backgroundColor', 'backgroundImage', 'backgroundAttachment', 'backgroundSize', 'backgroundPosition', 'backgroundRepeat']
                    .forEach(function (k) { html.style[k] = ''; });
                if (document.body) document.body.style.background = '';
            }
            function applyMoment() {
                var f = clockMinutes(ctx), m = momentOf(f);
                moment = m;
                pr.className = 'pr m-' + m;
                html.classList.toggle('pr-night', m === 'night');
                html.classList.toggle('pr-dawn', m === 'dawn');
                html.classList.toggle('pr-dusk', m === 'dusk');
                if (lastMoment && lastMoment !== m) releasePageBg();
                lastMoment = m;
                if (m === 'night') {
                    var nt = (f >= 1140 ? f - 1140 : f + 300) / 720;
                    place(el.moon, 30 + 58 * nt, 64 - 46 * Math.sin(Math.PI * nt));
                } else {
                    var bt = Math.max(0, Math.min(1, (f - 360) / 720));
                    place(el.sun, 30 + 58 * bt, 64 - 46 * Math.sin(Math.PI * bt));
                }
            }
            applyMoment();
            intervals.push(setInterval(applyMoment, 30000));

            /* ---------- 星星 ---------- */
            (function () {
                var frag = document.createDocumentFragment();
                for (var i = 0; i < 46; i++) {
                    var s = document.createElement('i');
                    s.className = 'pr-star';
                    s.style.left = (Math.random() * 100).toFixed(2) + '%';
                    s.style.top = (Math.random() * 52).toFixed(2) + '%';
                    var sz = (1 + Math.random() * 1.8).toFixed(1);
                    s.style.width = sz + 'px';
                    s.style.height = sz + 'px';
                    s.style.setProperty('--t', (2.2 + Math.random() * 3.2).toFixed(1) + 's');
                    s.style.setProperty('--dl', (-Math.random() * 4).toFixed(1) + 's');
                    s.style.setProperty('--o', (0.45 + Math.random() * 0.5).toFixed(2));
                    frag.appendChild(s);
                }
                el.stars.appendChild(frag);
            })();

            /* ---------- 浮尘 / 夜里的萤火 ---------- */
            (function () {
                for (var i = 0; i < 9; i++) {
                    var m = document.createElement('i');
                    m.className = 'pr-mote';
                    var sz = (3 + Math.random() * 2).toFixed(1);
                    m.style.width = sz + 'px';
                    m.style.height = sz + 'px';
                    m.style.left = (6 + Math.random() * 88).toFixed(1) + '%';
                    m.style.bottom = (16 + Math.random() * 34).toFixed(1) + '%';
                    m.style.setProperty('--mx', ((Math.random() * 2 - 1) * 46).toFixed(0) + 'px');
                    m.style.setProperty('--my', ((Math.random() * 2 - 1) * 30).toFixed(0) + 'px');
                    m.style.setProperty('--d', (7 + Math.random() * 8).toFixed(1) + 's');
                    m.style.setProperty('--dl', (-Math.random() * 9).toFixed(1) + 's');
                    m.style.opacity = (0.35 + Math.random() * 0.35).toFixed(2);
                    el.motes.appendChild(m);
                }
            })();

            /* ---------- 月相：按农历日数算亮面 ---------- */
            (function () {
                if (!el.shade) return;
                var d = ctx.lunar && ctx.lunar.day ? ctx.lunar.day : 0;
                if (!d) { el.shade.style.display = 'none'; return; }
                var f = Math.max(0.03, Math.min(1, 1 - Math.abs(d - 15) / 15));
                if (f >= 0.99) { el.shade.style.display = 'none'; return; }
                var s = 62 * f;
                el.shade.style.transform = 'translateX(' + (d <= 15 ? -s : s).toFixed(1) + 'px)';
            })();

            /* ---------- 耳语 ---------- */
            var whisperShow = null, whisperHide = null, said = {};
            function say(text, ms) {
                clearTimeout(whisperShow);
                clearTimeout(whisperHide);
                el.whisper.classList.remove('on');
                whisperShow = later(function () {
                    el.whisper.textContent = text;
                    el.whisper.classList.add('on');
                    whisperHide = later(function () { el.whisper.classList.remove('on'); }, ms || 3800);
                }, 170);
            }
            function sayFrom(key) {
                var arr = LINES[key];
                if (!arr || !arr.length) return;
                var idx = 0;
                if (arr.length > 1) {
                    do { idx = Math.floor(Math.random() * arr.length); } while (idx === said[key]);
                }
                said[key] = idx;
                say(arr[idx]);
            }

            /* ---------- 太阳 / 月亮 ---------- */
            el.sun.addEventListener('click', function (e) {
                e.stopPropagation();
                el.sun.classList.remove('pulse');
                void el.sun.offsetWidth;
                el.sun.classList.add('pulse');
                H.burst(el.sun, 8, { cls: 'pr-p-sun', min: 18, max: 64, dmax: 1.1 });
                sayFrom('sun');
            });
            el.moon.addEventListener('click', function (e) {
                e.stopPropagation();
                el.moon.classList.remove('pulse');
                void el.moon.offsetWidth;
                el.moon.classList.add('pulse');
                H.burst(el.moon, 7, { cls: 'pr-p-moon', min: 16, max: 54, dmax: 1.2 });
                sayFrom('moon');
            });

            /* ---------- 茶 ---------- */
            el.cup.addEventListener('click', function (e) {
                e.stopPropagation();
                el.cup.classList.remove('sip');
                void el.cup.offsetWidth;
                el.cup.classList.add('sip');
                H.burst(el.cup, 5, { cls: 'pr-p-steam', min: 8, max: 26, lift: 14, dmax: 1.4 });
                sayFrom('cup');
            });

            /* ---------- 猫 ---------- */
            el.cat.addEventListener('click', function (e) {
                e.stopPropagation();
                el.cat.classList.remove('wake');
                void el.cat.offsetWidth;
                el.cat.classList.add('wake');
                for (var i = 0; i < 3; i++) {
                    (function (i) {
                        var z = document.createElement('i');
                        z.className = 'pr-z';
                        z.textContent = 'z';
                        z.style.left = (20 + i * 7) + '%';
                        z.style.bottom = '86%';
                        z.style.setProperty('--d', (i * 0.28).toFixed(2) + 's');
                        el.cat.appendChild(z);
                        later(function () { z.remove(); }, 2300 + i * 280);
                    })(i);
                }
                sayFrom('cat');
            });

            /* ---------- 那株草 ---------- */
            var sproutState = loadSprout();
            var curLeaves = 0, curBloom = false;
            el.sprout.innerHTML = plantSvg();

            function growTo(target, animated) {
                var leaves = H.$$('.pr-leaf', el.sprout);
                for (var i = 0; i < leaves.length; i++) {
                    var lv = leaves[i];
                    if (i < target && !lv.classList.contains('on')) {
                        if (animated) {
                            lv.style.transitionDelay = (Math.max(0, i - curLeaves) * 0.18).toFixed(2) + 's';
                            (function (node) { later(function () { node.style.transitionDelay = ''; }, 1200); })(lv);
                        }
                        lv.classList.add('on');
                    } else if (i >= target) {
                        lv.classList.remove('on');
                    }
                }
                curLeaves = target;
            }

            function sparkBloom() {
                H.burst(el.sprout, 12, { cls: 'pr-p-bloom', min: 24, max: 84, dmax: 1.5 });
            }

            function water(n) {
                var wasLeaves = curLeaves, wasBloom = curBloom;
                sproutState.waters += n;
                saveSprout(sproutState);
                var nl = leavesOf(sproutState);
                var nb = ptsOf(sproutState) >= BLOOM_AT;
                if (nl > wasLeaves) growTo(nl, true);
                if (nb && !wasBloom) {
                    curBloom = true;
                    later(function () { el.sprout.classList.add('bloom'); sparkBloom(); }, 560);
                    later(function () { say(LINES.bloom, 4800); }, 720);
                } else if (nl > wasLeaves) {
                    later(function () { sayFrom('rainDone'); }, 650);
                }
            }

            (function () {
                var fresh = sproutState.days.length === 0 && sproutState.waters === 0;
                var prev = leavesOf(sproutState);
                if (isRealToday(ctx.date)) {
                    var ts = ymdStr(ctx.date);
                    if (sproutState.days.indexOf(ts) < 0) {
                        sproutState.days.push(ts);
                        saveSprout(sproutState);
                    }
                }
                var nl = leavesOf(sproutState);
                var nb = ptsOf(sproutState) >= BLOOM_AT;
                growTo(Math.min(prev, nl), false);
                if (nl > prev) {
                    later(function () {
                        growTo(nl, true);
                        say('第 ' + sproutState.days.length + ' 天。它又多长了一片叶子。', 4400);
                    }, 900);
                }
                if (nb) {
                    curBloom = true;
                    later(function () { el.sprout.classList.add('bloom'); }, nl > prev ? 1700 : 700);
                }
                if (fresh) later(function () { say('平常的一天。四处点点看。', 4600); }, 1400);
            })();

            el.sprout.addEventListener('click', function (e) {
                e.stopPropagation();
                el.sprout.classList.remove('sway');
                void el.sprout.offsetWidth;
                el.sprout.classList.add('sway');
                sayFrom(curBloom ? 'sproutBloom' : 'sprout');
            });

            /* ---------- 云：点一下，落一场小雨 ---------- */
            function rainFrom(cloud) {
                if (cloud._raining) return;
                cloud._raining = true;
                cloud.classList.add('puff');
                later(function () { cloud.classList.remove('puff'); cloud._raining = false; }, 700);
                var prR = pr.getBoundingClientRect(), cr = cloud.getBoundingClientRect();
                var cx = cr.left - prR.left + cr.width / 2;
                var cy = cr.top - prR.top + cr.height * 0.72;
                var sillTop = pr.clientHeight - 132;
                var n = 12;
                for (var i = 0; i < n; i++) {
                    (function (i) {
                        var dp = document.createElement('i');
                        dp.className = 'pr-drop';
                        dp.style.left = (cx + (Math.random() - 0.5) * cr.width * 0.75).toFixed(0) + 'px';
                        dp.style.top = cy.toFixed(0) + 'px';
                        dp.style.setProperty('--dx', ((Math.random() - 0.5) * 14).toFixed(0) + 'px');
                        dp.style.setProperty('--fall', Math.max(40, sillTop - cy + 44).toFixed(0) + 'px');
                        dp.style.animationDuration = (0.75 + Math.random() * 0.5).toFixed(2) + 's';
                        dp.style.animationDelay = (i * 0.05).toFixed(2) + 's';
                        el.drops.appendChild(dp);
                        later(function () { dp.remove(); }, 2000);
                    })(i);
                }
                later(function () { water(1); }, 900 + n * 50);
                sayFrom('rain');
            }
            el.clouds.forEach(function (c) {
                c.addEventListener('click', function (e) {
                    e.stopPropagation();
                    rainFrom(c);
                });
            });

            /* ---------- 羽毛 ---------- */
            function dropFeather(x, y) {
                var f = document.createElement('span');
                f.className = 'pr-feather';
                f.innerHTML = FEATHER_SVG;
                f.style.left = x.toFixed(0) + 'px';
                f.style.top = y.toFixed(0) + 'px';
                el.feathers.appendChild(f);
                var all = H.$$('.pr-feather', el.feathers);
                if (all.length > 9) all[0].remove();
                var landY = pr.clientHeight - 132 - 3;
                var drift = (Math.random() * 2 - 1) * 110;
                var dur = 1900 + Math.random() * 1200;
                if (!reduce && f.animate) {
                    f.animate([
                        { transform: 'translate(-50%,-50%) rotate(0deg)' },
                        { transform: 'translate(calc(-50% + ' + (drift * 0.55).toFixed(0) + 'px), ' + ((landY - y) * 0.55).toFixed(0) + 'px) rotate(' + (drift * 1.1).toFixed(0) + 'deg)' },
                        { transform: 'translate(calc(-50% + ' + drift.toFixed(0) + 'px), ' + (landY - y).toFixed(0) + 'px) rotate(' + (drift * 2.1).toFixed(0) + 'deg)' }
                    ], { duration: dur, easing: 'cubic-bezier(.35,.1,.7,1)', fill: 'forwards' });
                } else {
                    f.style.transform = 'translate(-50%,-50%)';
                }
            }

            /* ---------- 鸟 ---------- */
            var birdSeen = false;
            function spawnBird(opts) {
                opts = opts || {};
                var w = pr.clientWidth, h = pr.clientHeight;
                var b = document.createElement('button');
                b.type = 'button';
                b.className = 'pr-bird';
                b.setAttribute('aria-label', '一只飞鸟');
                b.innerHTML = BIRD_SVG;
                var sx, sy, dx, dur;
                if (opts.x != null) {
                    sx = opts.x;
                    sy = Math.max(70, Math.min(h - 250, opts.y));
                    dx = w + 70 - sx;
                    dur = Math.max(5200, (dx / 175) * 1000);
                } else {
                    sx = -40;
                    sy = h * (0.14 + Math.random() * 0.3);
                    dx = w + 90;
                    dur = (dx / (120 + Math.random() * 60)) * 1000;
                }
                b.style.left = sx.toFixed(0) + 'px';
                b.style.top = sy.toFixed(0) + 'px';
                el.birds.appendChild(b);
                var lift = 12 + Math.random() * 20;
                if (!reduce && b.animate) {
                    var a = b.animate([
                        { transform: 'translate(0px, 0px)' },
                        { transform: 'translate(' + (dx * 0.45).toFixed(0) + 'px, ' + (-lift).toFixed(0) + 'px)' },
                        { transform: 'translate(' + dx.toFixed(0) + 'px, ' + (lift * 0.4).toFixed(0) + 'px)' }
                    ], { duration: dur, easing: 'linear' });
                    a.onfinish = function () { if (b.parentNode) b.remove(); };
                    b._anim = a;
                } else {
                    later(function () { if (b.parentNode) b.remove(); }, dur);
                }
                b.addEventListener('click', function (e) {
                    e.stopPropagation();
                    var br = b.getBoundingClientRect(), prr = pr.getBoundingClientRect();
                    dropFeather(br.left - prr.left + 15, br.top - prr.top + 6);
                    if (b._anim) { try { b._anim.cancel(); } catch (err) { } }
                    b.remove();
                });
            }

            /* ---------- 流星 ---------- */
            function shootStar(x, y) {
                if (reduce) return;
                var w = pr.clientWidth, h = pr.clientHeight;
                var s = document.createElement('i');
                s.className = 'pr-shoot';
                var sx = x == null ? w * (0.52 + Math.random() * 0.3) : Math.max(w * 0.3, x);
                var sy = y == null ? h * (0.06 + Math.random() * 0.2) : Math.max(40, Math.min(h * 0.5, y));
                var dx = 150 + Math.random() * 150;
                s.style.left = sx.toFixed(0) + 'px';
                s.style.top = sy.toFixed(0) + 'px';
                s.style.setProperty('--sx', ('-' + dx.toFixed(0)) + 'px');
                s.style.setProperty('--sy', (dx * 0.62).toFixed(0) + 'px');
                el.stars.appendChild(s);
                later(function () { s.remove(); }, 1300);
            }

            /* ---------- 点空白处：白天放一只鸟，夜里划一颗流星 ---------- */
            var starSeen = false;
            pr.addEventListener('click', function (e) {
                var t = e.target;
                if (t && t.closest && t.closest('button')) return;
                if (t && t.closest && t.closest('.pr-cal')) return;
                if (el.bookcard.classList.contains('on')) { el.bookcard.classList.remove('on'); return; }
                if (el.cal && !el.cal.hidden) { closeCal(); return; }
                var rect = pr.getBoundingClientRect();
                var x = e.clientX - rect.left, y = e.clientY - rect.top;
                if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;
                if (moment === 'night') {
                    shootStar(x, y);
                    if (!starSeen) { starSeen = true; say(LINES.starFirst, 4600); }
                    else sayFrom('star');
                } else {
                    spawnBird({ x: x, y: y });
                    if (!birdSeen) { birdSeen = true; say(LINES.birdFirst, 4600); }
                    else sayFrom('bird');
                }
            });

            /* ---------- 书 ---------- */
            var qOrder = shuffle(QUOTES.map(function (_, i) { return i; }));
            var qi = 0, bookHide = null;
            el.book.addEventListener('click', function (e) {
                e.stopPropagation();
                var q = QUOTES[qOrder[qi % qOrder.length]];
                qi++;
                el.q.textContent = '「' + q[0] + '」';
                el.src.textContent = '—— ' + q[1];
                el.bookcard.classList.add('on');
                clearTimeout(bookHide);
                bookHide = later(function () { el.bookcard.classList.remove('on'); }, 11000);
                H.burst(el.book, 4, { cls: 'pr-p-paper', min: 8, max: 26 });
            });

            /* ---------- 左上角的日期：点开看今天在一年里的位置 ---------- */
            var calOpen = false;
            function closeCal() {
                calOpen = false;
                el.cal.hidden = true;
                el.date.setAttribute('aria-expanded', 'false');
                el.date.classList.remove('open');
            }
            el.cal.innerHTML = calRows(ctx.date).map(function (r) {
                return '<span class="pr-cal-row">' + r + '</span>';
            }).join('');
            el.date.addEventListener('click', function (e) {
                e.stopPropagation();
                if (calOpen) { closeCal(); return; }
                calOpen = true;
                el.cal.hidden = false;
                el.date.setAttribute('aria-expanded', 'true');
                el.date.classList.add('open');
                if (!said.cal) { said.cal = 1; say('今天什么节也不是，所以怎么过都行。', 4200); }
            });

            /* ---------- 键盘：敲下 life，去另一页 ---------- */
            function goLife() {
                location.href = 'life.html';
            }
            var buf = '';
            function onKey(e) {
                if (e.ctrlKey || e.metaKey || e.altKey) return;
                var t = e.target;
                if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
                if (!e.key || e.key.length !== 1) return;
                buf = (buf + e.key.toLowerCase()).slice(-8);
                if (buf.length >= 4 && buf.slice(-4) === 'life') {
                    buf = '';
                    goLife();
                }
            }
            document.addEventListener('keydown', onKey);

            /* ---------- 自己去逛的鸟和流星 ---------- */
            var ambientTimer = null;
            function ambientTick() {
                if (!alive) return;
                if (!reduce) {
                    if (moment === 'night') {
                        if (Math.random() < 0.55) shootStar();
                    } else {
                        spawnBird({});
                    }
                }
                ambientTimer = setTimeout(ambientTick, 17000 + Math.random() * 18000);
            }
            ambientTimer = setTimeout(ambientTick, 9000 + Math.random() * 9000);

            return function () {
                alive = false;
                clearTimeout(ambientTimer);
                timers.forEach(clearTimeout);
                intervals.forEach(clearInterval);
                document.removeEventListener('keydown', onKey);
                html.classList.remove('pr-night', 'pr-dawn', 'pr-dusk');
            };
        }
    });
})();