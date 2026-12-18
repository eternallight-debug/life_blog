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
