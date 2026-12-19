/* 日期 → 主题。加新节日只在这里加一条；加生日见文件末尾示例。
   优先级：自定义/生日 120 > 传统节日 100 > 节气 80 > 洋节 60 > 纪念日/健康日 40 > 季节 10
   同一天撞车时取优先级最高的；一样高则取表里靠前的。 */
(function () {
    'use strict';

    var R = [];

    /* ---------- 传统节日（农历） ---------- */
    R.push({ id: 'chuxi', name: '除夕', priority: 102, theme: 'springfestival', line: '守岁到天明', when: { kind: 'chuxi' } });
    R.push({ id: 'chunjie', name: '春节', priority: 100, theme: 'springfestival', line: '爆竹声中一岁除', when: { kind: 'lunar', m: 1, d: 1 }, span: 5 });
    R.push({ id: 'yuanxiao', name: '元宵', priority: 100, theme: 'lantern', line: '火树银花合，星桥铁锁开', when: { kind: 'lunar', m: 1, d: 15 } });
    R.push({ id: 'longtai', name: '龙抬头', priority: 92, theme: 'spring', line: '二月二，龙抬头', when: { kind: 'lunar', m: 2, d: 2 } });
    R.push({ id: 'duanwu', name: '端午', priority: 100, theme: 'dragonboat', line: '彩线轻缠红玉臂，小符斜挂绿云鬟', when: { kind: 'lunar', m: 5, d: 5 } });
    R.push({ id: 'qixi', name: '七夕', priority: 100, theme: 'qixi', line: '纤云弄巧，飞星传恨', when: { kind: 'lunar', m: 7, d: 7 } });
    R.push({ id: 'zhongyuan', name: '中元', priority: 70, theme: 'solemn', line: '纸灯照夜，慎终追远', when: { kind: 'lunar', m: 7, d: 15 } });
    R.push({ id: 'zhongqiu', name: '中秋', priority: 100, theme: 'midautumn', line: '但愿人长久，千里共婵娟', when: { kind: 'lunar', m: 8, d: 15 } });
    R.push({ id: 'chongyang', name: '重阳', priority: 100, theme: 'chongyang', line: '遥知兄弟登高处，遍插茱萸少一人', when: { kind: 'lunar', m: 9, d: 9 } });
    R.push({ id: 'laba', name: '腊八', priority: 95, theme: 'winter', line: '过了腊八就是年', when: { kind: 'lunar', m: 12, d: 8 } });
    R.push({ id: 'xiaonian', name: '小年', priority: 90, theme: 'springfestival', line: '二十三，糖瓜粘', when: { kind: 'lunar', m: 12, d: 23 } });

    /* ---------- 二十四节气 ---------- */
    var TERMS = [
        ['小寒', 'spring', '雁北乡，鹊始巢'], ['大寒', 'winter', '鸡始乳，征鸟厉疾'],
        ['立春', 'spring', '东风解冻，蛰虫始振'], ['雨水', 'spring', '獭祭鱼，鸿雁来'],
        ['惊蛰', 'spring', '桃始华，仓庚鸣'], ['春分', 'spring', '玄鸟至，雷乃发声'],
        ['清明', 'qingming', '桐始华，虹始见'], ['谷雨', 'spring', '萍始生，鸣鸠拂其羽'],
        ['立夏', 'summer', '蝼蝈鸣，蚯蚓出'], ['小满', 'summer', '苦菜秀，麦秋至'],
        ['芒种', 'summer', '螳螂生，鵙始鸣'], ['夏至', 'summer', '鹿角解，蜩始鸣'],
        ['小暑', 'summer', '温风至，蟋蟀居壁'], ['大暑', 'summer', '腐草为萤，土润溽暑'],
        ['立秋', 'autumn', '凉风至，白露降'], ['处暑', 'autumn', '鹰乃祭鸟，天地始肃'],
        ['白露', 'autumn', '鸿雁来，玄鸟归'], ['秋分', 'autumn', '雷始收声，蛰虫坯户'],
        ['寒露', 'autumn', '鸿雁来宾，菊有黄华'], ['霜降', 'autumn', '豺乃祭兽，草木黄落'],
        ['立冬', 'winter', '水始冰，地始冻'], ['小雪', 'winter', '虹藏不见，天气上升'],
        ['大雪', 'winter', '鹖鴠不鸣，虎始交'], ['冬至', 'dongzhi', '蚯蚓结，麋角解']
    ];
    TERMS.forEach(function (t) {
        var name = t[0], theme = t[1], line = t[2];
        var priority = 80;
        if (name === '清明') { priority = 101; theme = 'qingming'; }
        if (name === '冬至') { priority = 96; theme = 'dongzhi'; }
        R.push({ id: 'term-' + name, name: name, priority: priority, theme: theme, line: line, when: { kind: 'term', name: name } });
    });

    /* ---------- 洋节 / 国际节日 ---------- */
    R.push({ id: 'newyear', name: '元旦', priority: 60, theme: 'newyear', line: '一元复始，万象更新', when: { kind: 'solar', m: 1, d: 1 } });
    R.push({ id: 'valentine', name: '情人节', priority: 60, theme: 'valentine', line: '所谓伊人，在水一方', when: { kind: 'solar', m: 2, d: 14 } });
    R.push({ id: 'halloween', name: '万圣夜', priority: 60, theme: 'halloween', line: 'Trick or treat', when: { kind: 'solar', m: 10, d: 31 } });
    R.push({ id: 'xmas-eve', name: '平安夜', priority: 60, theme: 'christmas', line: 'Jingle bells, jingle bells', when: { kind: 'solar', m: 12, d: 24 } });
    R.push({ id: 'xmas', name: '圣诞', priority: 60, theme: 'christmas', line: 'Silent night, holy night', when: { kind: 'solar', m: 12, d: 25 } });
    R.push({ id: 'nye', name: '跨年夜', priority: 65, theme: 'newyear', line: '今年最后一夜', when: { kind: 'solar', m: 12, d: 31 } });
    R.push({ id: 'thanksgiving', name: '感恩节', priority: 55, theme: 'autumn', line: 'Give thanks', when: { kind: 'nth', m: 11, wd: 4, n: 4 } });
    R.push({ id: 'mothersday', name: '母亲节', priority: 55, theme: 'spring', line: '谁言寸草心，报得三春晖', when: { kind: 'nth', m: 5, wd: 0, n: 2 } });
    R.push({ id: 'fathersday', name: '父亲节', priority: 55, theme: 'summer', line: '所谓父女母子一场', when: { kind: 'nth', m: 6, wd: 0, n: 3 } });
    R.push({ id: 'mayday', name: '劳动节', priority: 55, theme: 'mayday', line: '劳动节，好好歇一天', when: { kind: 'solar', m: 5, d: 1 } });
    R.push({ id: 'nationalday', name: '国庆', priority: 55, theme: 'nationalday', line: '山河远阔，人间烟火', when: { kind: 'solar', m: 10, d: 1 }, span: 3 });

    /* ---------- 纪念日 / 健康日（肃穆向） ---------- */
    R.push({ id: 'womens', name: '妇女节', priority: 45, theme: 'valentine', line: '她力量', when: { kind: 'solar', m: 3, d: 8 } });
    R.push({ id: 'tree', name: '植树节', priority: 45, theme: 'spring', line: '种一棵树最好的时候', when: { kind: 'solar', m: 3, d: 12 } });
    R.push({ id: 'earth', name: '地球日', priority: 42, theme: 'spring', line: 'Only One Earth', when: { kind: 'solar', m: 4, d: 22 } });
    R.push({ id: 'youth', name: '青年节', priority: 45, theme: 'summer', line: '此后如竟没有炬火', when: { kind: 'solar', m: 5, d: 4 } });
    R.push({ id: 'nurse', name: '护士节', priority: 40, theme: 'solemn', line: '提灯的人', when: { kind: 'solar', m: 5, d: 12 } });
    R.push({ id: 'notobacco', name: '世界无烟日', priority: 40, theme: 'solemn', line: '今天，不点这一支', when: { kind: 'solar', m: 5, d: 31 } });
    R.push({ id: 'children', name: '儿童节', priority: 50, theme: 'children', line: '池塘边的榕树上', when: { kind: 'solar', m: 6, d: 1 } });
    R.push({ id: 'environment', name: '世界环境日', priority: 40, theme: 'summer', line: 'Only One Earth', when: { kind: 'solar', m: 6, d: 5 } });
    R.push({ id: 'victory', name: '抗战胜利纪念日', priority: 40, theme: 'solemn', line: '铭记，是为了不再重来', when: { kind: 'solar', m: 9, d: 3 } });
    R.push({ id: 'teachers', name: '教师节', priority: 45, theme: 'autumn', line: '桃李不言，下自成蹊', when: { kind: 'solar', m: 9, d: 10 } });
    R.push({ id: '918', name: '九一八', priority: 45, theme: 'solemn', line: '警钟长鸣', when: { kind: 'solar', m: 9, d: 18 } });
    R.push({ id: 'aids', name: '世界艾滋病日', priority: 40, theme: 'solemn', line: '红丝带，不歧视', when: { kind: 'solar', m: 12, d: 1 } });
    R.push({ id: 'memory', name: '国家公祭日', priority: 45, theme: 'solemn', line: '静默，然后记住', when: { kind: 'solar', m: 12, d: 13 } });

    /* ---------- 补缺：传统节日（农历） ---------- */
    R.push({ id: 'huazhao', name: '花朝节', priority: 100, theme: 'spring', line: '百花的生日', when: { kind: 'lunar', m: 2, d: 12 } });
    R.push({ id: 'shangsi', name: '上巳节', priority: 100, theme: 'spring', line: '曲水流觞', when: { kind: 'lunar', m: 3, d: 3 } });
    R.push({ id: 'hanshi', name: '寒食节', priority: 99, theme: 'spring', line: '这三天不生火', when: { kind: 'termOffset', name: '清明', delta: -1 } });
    R.push({ id: 'hanyi', name: '寒衣节', priority: 100, theme: 'autumn', line: '天凉了，记得添衣', when: { kind: 'lunar', m: 10, d: 1 } });
    R.push({ id: 'xiayuan', name: '下元节', priority: 100, theme: 'autumn', line: '水官解厄', when: { kind: 'lunar', m: 10, d: 15 } });
    R.push({ id: 'renri', name: '人日', priority: 100, theme: 'spring', line: '人的生日', when: { kind: 'lunar', m: 1, d: 7 } });
    // 社日 = 立春后第五个戊日，干支日太绕，这里按春分前 7 天近似
    R.push({ id: 'sheji', name: '社日', priority: 55, theme: 'spring', line: '祭土，也聚一聚', when: { kind: 'termOffset', name: '春分', delta: -7 } });

    /* ---------- 补缺：公历 / 现代 ---------- */
    R.push({ id: 'jianjun', name: '建军节', priority: 62, theme: 'solemn', line: '一声号，就集合', when: { kind: 'solar', m: 8, d: 1 } });
    R.push({ id: 'jingcha', name: '警察节', priority: 62, theme: 'solemn', line: '110，两个数字就是一句话', when: { kind: 'solar', m: 1, d: 10 } });
    R.push({ id: 'jizhe', name: '记者节', priority: 62, theme: 'neutral', line: '把今天写下来', when: { kind: 'solar', m: 11, d: 8 } });
    R.push({ id: 'yishi', name: '医师节', priority: 62, theme: 'spring', line: '听一听，就知道', when: { kind: 'solar', m: 8, d: 19 } });
    // 丰收节 = 秋分；同日让节气优先，想看丰收节用 ?id=fengshou
    R.push({ id: 'fengshou', name: '丰收节', priority: 79, theme: 'autumn', line: '一年的账，今天结', when: { kind: 'term', name: '秋分' } });
    R.push({ id: 'keji', name: '科技工作者日', priority: 62, theme: 'summer', line: '把一个问号算成句号', when: { kind: 'solar', m: 5, d: 30 } });

    /* ---------- 补缺：洋节 ---------- */
    R.push({ id: 'whitevalentine', name: '白色情人节', priority: 60, theme: 'valentine', line: '一个月后，把话还回去', when: { kind: 'solar', m: 3, d: 14 } });
    R.push({ id: 'aprilfool', name: '愚人节', priority: 60, theme: 'halloween', line: '今天说的都别信', when: { kind: 'solar', m: 4, d: 1 } });
    R.push({ id: 'easter', name: '复活节', priority: 60, theme: 'spring', line: '蛋壳里是活的', when: { kind: 'easter' } });
    R.push({ id: 'carnival', name: '狂欢节', priority: 60, theme: 'valentine', line: '先把这一夜过完', when: { kind: 'easterOffset', days: -47 } });
    R.push({ id: 'oktoberfest', name: '啤酒节', priority: 60, theme: 'autumn', line: '一杯举起来', when: { kind: 'nth', m: 9, wd: 6, n: 3 }, span: 2 });

    /* ---------- 补缺：纪念日 ---------- */
    R.push({ id: 'martyrs', name: '烈士纪念日', priority: 64, theme: 'solemn', line: '名字太多，碑上只写了一行', when: { kind: 'solar', m: 9, d: 30 } });
    R.push({ id: 'taiwan', name: '台湾光复', priority: 63, theme: 'solemn', line: '船回来的时候，灯塔先亮', when: { kind: 'solar', m: 10, d: 25 } });
    R.push({ id: 'leifeng', name: '学雷锋日', priority: 62, theme: 'spring', line: '一颗螺丝钉，拧在该在的地方', when: { kind: 'solar', m: 3, d: 5 } });
    R.push({ id: 'hk', name: '香港回归', priority: 63, theme: 'summer', line: '紫荆是这里的花', when: { kind: 'solar', m: 7, d: 1 } });
    R.push({ id: 'macau', name: '澳门回归', priority: 63, theme: 'summer', line: '莲花开在水上', when: { kind: 'solar', m: 12, d: 20 } });
    R.push({ id: 'readingday', name: '世界读书日', priority: 58, theme: 'autumn', line: '读到一半，天就黑了', when: { kind: 'solar', m: 4, d: 23 } });

    /* ---------- 补缺：健康 / 宣传日 ---------- */
    R.push({ id: 'healthday', name: '世界卫生日', priority: 56, theme: 'spring', line: '先洗手，别的再说', when: { kind: 'solar', m: 4, d: 7 } });
    R.push({ id: 'antidrug', name: '国际禁毒日', priority: 56, theme: 'solemn', line: '好看的那个，最要命', when: { kind: 'solar', m: 6, d: 26 } });
    R.push({ id: 'eyes', name: '全国爱眼日', priority: 56, theme: 'summer', line: '看远一点，歇一会儿', when: { kind: 'solar', m: 6, d: 6 } });
    R.push({ id: 'ears', name: '全国爱耳日', priority: 56, theme: 'spring', line: '声音是有方向的', when: { kind: 'solar', m: 3, d: 3 } });
    R.push({ id: 'sleep', name: '世界睡眠日', priority: 56, theme: 'winter', line: '今天早点关灯', when: { kind: 'solar', m: 3, d: 21 } });
    R.push({ id: 'tb', name: '结核病日', priority: 56, theme: 'winter', line: '咳两周，就该去查', when: { kind: 'solar', m: 3, d: 24 } });
    R.push({ id: 'heart', name: '世界心脏日', priority: 56, theme: 'summer', line: '这条线跳得稳就没事', when: { kind: 'solar', m: 9, d: 29 } });
    R.push({ id: 'obesity', name: '世界肥胖日', priority: 56, theme: 'summer', line: '秤不会骗人', when: { kind: 'solar', m: 3, d: 4 } });
    R.push({ id: 'oral', name: '世界口腔健康日', priority: 56, theme: 'spring', line: '一天两次，各两分钟', when: { kind: 'solar', m: 3, d: 20 } });
    R.push({ id: 'autism', name: '世界孤独症日', priority: 56, theme: 'spring', line: '他不是不理你，他在自己的世界里', when: { kind: 'solar', m: 4, d: 2 } });
    R.push({ id: 'hepatitis', name: '世界肝炎日', priority: 56, theme: 'summer', line: '肝不说话，你得替它说', when: { kind: 'solar', m: 7, d: 28 } });
    R.push({ id: 'fitness', name: '全民健身日', priority: 56, theme: 'summer', line: '动一动，比什么都强', when: { kind: 'solar', m: 8, d: 8 } });
    R.push({ id: 'mental', name: '世界精神卫生日', priority: 56, theme: 'autumn', line: '说出来，就轻一点', when: { kind: 'solar', m: 10, d: 10 } });

    /* ---------- 农历 / 复活节辅助 ---------- */

    /* ---------- 生日 / 自定义：照这个格式加 ----------
    R.push({ id: 'birthday-me', name: '生日', priority: 120, theme: 'birthday', line: '今天是你的日子', when: { kind: 'lunar', m: 8, d: 12 } });
    */

    /* ---------- 季节底（没有节日节气时） ---------- */
    function seasonTheme(date) {
        var y = date.getFullYear();
        var terms = window.LifeCalendar.termsOfYear(y);
        var idx = { '立春': 2, '立夏': 8, '立秋': 14, '立冬': 20 };
        function dayOf(i) { return new Date(y, terms[i].month - 1, terms[i].day); }
        var t = new Date(y, date.getMonth(), date.getDate());
        if (t >= dayOf(idx['立冬'])) return { theme: 'winter', name: '冬' };
        if (t >= dayOf(idx['立秋'])) return { theme: 'autumn', name: '秋' };
        if (t >= dayOf(idx['立夏'])) return { theme: 'summer', name: '夏' };
        if (t >= dayOf(idx['立春'])) return { theme: 'spring', name: '春' };
        return { theme: 'winter', name: '冬' };
    }

    function matchRule(rule, date, cal) {
        var w = rule.when || {};
        var span = rule.span || 1;
        for (var back = 0; back < span; back++) {
            var d = new Date(date.getFullYear(), date.getMonth(), date.getDate() - back);
            if (hits(w, d, cal)) return back;
        }
        return -1;
    }

    /* 复活节（Anonymous Gregorian algorithm）；寒食/社日按节气偏移算 */
    function easterOf(y) {
        var a = y % 19, b = Math.floor(y / 100), c = y % 100;
        var dd = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
        var g = Math.floor((b - f + 1) / 3), h = (19 * a + b - dd - g + 15) % 30;
        var i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
        var m = Math.floor((a + 11 * h + 22 * l) / 451);
        var mo = Math.floor((h + l - 7 * m + 114) / 31);
        var da = ((h + l - 7 * m + 114) % 31) + 1;
        return new Date(y, mo - 1, da);
    }

    function termDateOf(cal, y, name) {
        var all = cal.termsOfYear(y);
        for (var i = 0; i < all.length; i++) {
            if (all[i].name === name) return new Date(y, all[i].month - 1, all[i].day);
        }
        return null;
    }

    function sameDay(a, b) {
        return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
    }

    function hits(w, d, cal) {
        if (w.kind === 'solar') {
            return d.getMonth() + 1 === w.m && d.getDate() === w.d;
        }
        if (w.kind === 'lunar') {
            var l = cal.lunarOf(d);
            return !!(l && !l.isLeap && l.month === w.m && l.day === w.d);
        }
        if (w.kind === 'chuxi') {
            return cal.isEveOfLunarNewYear(d);
        }
        if (w.kind === 'term') {
            var t = cal.termOn(d);
            return !!(t && t.name === w.name);
        }
        if (w.kind === 'nth') {
            if (d.getMonth() + 1 !== w.m || d.getDay() !== w.wd) return false;
            return Math.ceil(d.getDate() / 7) === w.n;
        }
        if (w.kind === 'termOffset') {
            var base = termDateOf(cal, d.getFullYear(), w.name);
            if (!base) return false;
            var moved = new Date(base.getFullYear(), base.getMonth(), base.getDate() + (w.delta || 0));
            return sameDay(d, moved);
        }
        if (w.kind === 'easter') {
            return sameDay(d, easterOf(d.getFullYear()));
        }
        if (w.kind === 'easterOffset') {
            var e0 = easterOf(d.getFullYear());
            var shifted = new Date(e0.getFullYear(), e0.getMonth(), e0.getDate() + w.days);
            return sameDay(d, shifted);
        }
        return false;
    }

    // 给定日期，选一个主题：返回 { theme, name, line, priority, rule }
    function pick(date, cal) {
        var best = null;
        for (var i = 0; i < R.length; i++) {
            var r = R[i];
            var back = matchRule(r, date, cal);
            if (back < 0) continue;
            if (!best || r.priority > best.priority) {
                best = { theme: r.theme, name: r.name, line: r.line, priority: r.priority, rule: r, back: back };
            }
        }
        if (best) return best;
        var season = seasonTheme(date);
        return { theme: season.theme, name: season.name, line: '', priority: 10, rule: null, back: 0 };
    }

    window.LifeRules = { list: R, pick: pick, seasonTheme: seasonTheme };
})();
