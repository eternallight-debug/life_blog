/* 今日：农历 + 节气。农历靠浏览器内置的中国历（Intl），节气靠 themes/terms.js 的表 */
(function () {
    'use strict';

    var CN_NUM = ['正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '冬', '腊'];
    var DAY_NUM = ['初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
        '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
        '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十'];

    var lunarFmt = null;
    try {
        lunarFmt = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', { month: 'long', day: 'numeric' });
    } catch (e) {
        lunarFmt = null;
    }

    // Intl 给的是「正月 / 十一月 / 十二月」，也可能是数字月，统一到 1-12
    var MONTH_MAP = {
        '正': 1, '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6,
        '七': 7, '八': 8, '九': 9, '十': 10, '十一': 11, '十二': 12,
        '冬': 11, '腊': 12
    };

    function monthToNum(s, isLeap) {
        if (!s) return 0;
        var t = s.replace(/月/g, '');
        if (isLeap) t = t.replace(/闰/g, '');
        if (MONTH_MAP[t]) return MONTH_MAP[t];
        var i = CN_NUM.indexOf(t);
        if (i >= 0) return i + 1;
        var n = parseInt(t, 10);
        return isNaN(n) ? 0 : n;
    }

    var lunarCache = {};

    function lunarOf(date) {
        if (!lunarFmt) return null;
        var ck = date.getFullYear() + '/' + date.getMonth() + '/' + date.getDate();
        if (ck in lunarCache) return lunarCache[ck];
        var parts = lunarFmt.formatToParts(date);
        var monthName = '', month = 0, day = 0;
        for (var i = 0; i < parts.length; i++) {
            var p = parts[i];
            if (p.type === 'month') { monthName = p.value; }
            else if (p.type === 'day') { day = parseInt(p.value, 10) || 0; }
        }
        var isLeap = /闰/.test(monthName);
        month = monthToNum(monthName, isLeap);
        if (!month || !day) return null;
        var res = {
            month: month,
            day: day,
            isLeap: isLeap,
            monthName: (isLeap ? '闰' : '') + CN_NUM[month - 1] + '月',
            dayName: DAY_NUM[day - 1] || (day + '日'),
            text: (isLeap ? '闰' : '') + CN_NUM[month - 1] + '月' + (DAY_NUM[day - 1] || day + '日')
        };
        lunarCache[ck] = res;
        return res;
    }

    // 某年的 24 节气日期：返回 [{index,name,month,day}]
    function termsOfYear(year) {
        var table = window.TERM_TABLE || {};
        var names = window.TERM_NAMES || [];
        var row = table[year] || table[String(year)];
        if (!row) return [];
        var days = String(row).split(',');
        var out = [];
        for (var i = 0; i < 24; i++) {
            out.push({ index: i, name: names[i], month: Math.floor(i / 2) + 1, day: parseInt(days[i], 10) });
        }
        return out;
    }

    function ymd(date) {
        return { y: date.getFullYear(), m: date.getMonth() + 1, d: date.getDate() };
    }

    // 今天是不是某个节气；不是的话，返回刚过去几天 / 还有几天到下一个
    function termOf(date) {
        var cur = ymd(date);
        var all = termsOfYear(cur.y).concat(termsOfYear(cur.y + 1).map(function (t) {
            return { index: t.index, name: t.name, month: t.month, day: t.day, nextYear: true };
        }));
        for (var i = 0; i < all.length; i++) {
            var t = all[i];
            if (t.month === cur.m && t.day === cur.d) {
                return { name: t.name, index: t.index, today: true, past: 0, next: null };
            }
        }
        var pastTerm = null, pastDiff = -1, nextTerm = null, nextDiff = 999;
        for (var j = 0; j < all.length; j++) {
            var ty = all[j].nextYear ? cur.y + 1 : cur.y;
            var td = new Date(ty, all[j].month - 1, all[j].day);
            var diff = Math.round((new Date(cur.y, cur.m - 1, cur.d) - td) / 86400000);
            if (diff >= 0 && diff < 400 && (pastTerm === null || diff < pastDiff)) {
                pastTerm = all[j]; pastDiff = diff;
            }
            if (diff < 0 && -diff < nextDiff) {
                nextTerm = all[j]; nextDiff = -diff;
            }
        }
        return {
            today: false,
            name: pastTerm ? pastTerm.name : '',
            index: pastTerm ? pastTerm.index : -1,
            past: pastDiff,
            next: nextTerm ? { name: nextTerm.name, days: nextDiff } : null
        };
    }

    // 某个日期是不是节气（精确）
    function termOn(date) {
        var cur = ymd(date);
        var list = termsOfYear(cur.y);
        for (var i = 0; i < list.length; i++) {
            if (list[i].month === cur.m && list[i].day === cur.d) return list[i];
        }
        return null;
    }

    function isEveOfLunarNewYear(date) {
        var t = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
        var l = lunarOf(t);
        return !!(l && l.month === 1 && l.day === 1);
    }

    window.LifeCalendar = {
        lunarOf: lunarOf,
        termOn: termOn,
        termOf: termOf,
        termsOfYear: termsOfYear,
        isEveOfLunarNewYear: isEveOfLunarNewYear,
        ymd: ymd
    };
})();
