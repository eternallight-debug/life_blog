/* 把「今天」换成主题：选主题 → 挂 data-theme → 写横幅 → 撒装饰 → 开机动画
   预览：?d=2026-02-17；素日舞台另收 ?t=21:30（看某个时辰的光） */
(function () {
    'use strict';

    var params = new URLSearchParams(location.search);
    var cal = window.LifeCalendar;
    var rules = window.LifeRules;

    var SHAPE = {
        spring: 'petal', summer: 'spark', autumn: 'leaf', winter: 'snow',
        springfestival: 'spark', lantern: 'spark', qingming: 'rain',
        dragonboat: 'leaf', qixi: 'star', midautumn: 'star', chongyang: 'leaf',
        dongzhi: 'snow', christmas: 'snow', halloween: 'spark', newyear: 'star',
        valentine: 'petal', nationalday: 'spark', mayday: 'none',
        children: 'spark', birthday: 'spark', solemn: 'none', neutral: 'none'
    };
    var RISE = { halloween: true, lantern: true, nationalday: true, newyear: true, birthday: true };

    var ambient = document.getElementById('ambient');
    var stageBox = document.getElementById('todayStage');
    var fallbackTpl = document.getElementById('bannerFallback');
    var banner = {};

    function paintFallback() {
        if (!stageBox) return;
        stageBox.innerHTML = '';
        stageBox.classList.remove('has-stage');
        if (fallbackTpl && fallbackTpl.content) {
            stageBox.appendChild(fallbackTpl.content.cloneNode(true));
        }
        banner.meta = document.getElementById('todayMeta');
        banner.name = document.getElementById('todayName');
        banner.line = document.getElementById('todayLine');
        banner.seal = document.getElementById('todaySeal');
        banner.lunar = document.getElementById('todayLunar');
    }

    var GAN = '甲乙丙丁戊己庚辛壬癸', ZHI = '子丑寅卯辰巳午未申酉戌亥';
    function ganZhi(y) { return GAN[(y - 4) % 10] + ZHI[(y - 4) % 12]; }

    function pad(n) { return n < 10 ? '0' + n : '' + n; }

    function todayDate() {
        var d = new Date();
        return new Date(d.getFullYear(), d.getMonth(), d.getDate());
    }

    function parseDate(s) {
        if (!s) return null;
        var m = String(s).match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
        if (!m) return null;
        return new Date(+m[1], +m[2] - 1, +m[3]);
    }

    function buildAmbient(theme) {
        if (!ambient) return;
        ambient.innerHTML = '';
        var shape = SHAPE[theme] || 'none';
        if (shape === 'none') return;
        var count = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--motif-count'), 10) || 0;
        if (!count) return;
        var rise = !!RISE[theme];
        var frag = document.createDocumentFragment();
        for (var i = 0; i < count; i++) {
            var el = document.createElement('i');
            el.dataset.shape = shape;
            el.style.left = (Math.random() * 100).toFixed(2) + 'vw';
            el.style.animationDuration = (rise ? 9 + Math.random() * 8 : 11 + Math.random() * 14).toFixed(1) + 's';
            el.style.animationDelay = (-Math.random() * 18).toFixed(1) + 's';
            el.style.setProperty('--dx', ((Math.random() * 2 - 1) * 14).toFixed(1) + 'vw');
            el.style.opacity = (0.25 + Math.random() * 0.45).toFixed(2);
            if (rise) {
                el.style.top = 'auto';
                el.style.bottom = '-10vh';
                el.style.animationName = 'rise-drift';
            }
            frag.appendChild(el);
        }
        ambient.appendChild(frag);
    }

    function bannerText(date) {
        var ymd = cal.ymd(date);
        var lunar = cal.lunarOf(date);
        var bits = [ymd.y + '.' + pad(ymd.m) + '.' + pad(ymd.d)];
        if (lunar) bits.push(lunar.text);
        return bits.join(' · ');
    }

    function termNote(date) {
        var t = cal.termOf(date);
        var lunar = cal.lunarOf(date);
        var bits = [];
        if (lunar) bits.push(lunar.text);
        if (t.today) bits.push(t.name + ' 交节');
        else {
            if (t.name && t.past > 0) bits.push(t.name + ' 后 ' + t.past + ' 日');
            if (t.next) bits.push('距 ' + t.next.name + ' ' + t.next.days + ' 日');
        }
        return bits.join('<br>');
    }

    var lastTheme = '';

    function render(date) {
        var picked = rules.pick(date, cal);
        var ymd = cal.ymd(date);

        // 什么节也不是的日子：素色横幅，没有节日动画
        var isFest = !!(picked.rule && picked.priority >= 40);
        if (!isFest) {
            picked = { theme: 'neutral', name: '', line: '', priority: 0, rule: null, back: 0 };
        }

        document.documentElement.dataset.theme = picked.theme;

        var lunar = cal.lunarOf(date);
        var sealText = ganZhi(ymd.y);
        var lunarHTML = termNote(date);
        var metaText = bannerText(date);

        // 有专属节日舞台就交给它，整块界面由那个节日的模块自己画
        var stageId = '';
        if (window.Fest) {
            if (picked.rule && Fest.has(picked.rule.id)) stageId = picked.rule.id;
            else if (Fest.has(picked.theme)) stageId = picked.theme;
            else if (!isFest && Fest.has('pingri')) stageId = 'pingri';   // 寻常日子交给「素日」舞台
        }

        if (stageId) {
            Fest.render(stageBox, {
                stageId: stageId, theme: picked.theme, name: picked.name, line: picked.line || '',
                date: date, ymd: ymd, meta: metaText, seal: sealText,
                lunarHTML: lunarHTML, lunar: lunar, forced: false
            });
            if (ambient) ambient.innerHTML = '';
        } else {
            if (window.Fest) Fest.clear(stageBox);
            paintFallback();
            if (banner.meta) banner.meta.textContent = metaText;
            if (banner.name) {
                banner.name.textContent = picked.name;
                banner.name.style.display = picked.name ? '' : 'none';
            }
            if (banner.line) banner.line.textContent = picked.line || '';
            if (banner.seal) banner.seal.textContent = sealText;
            if (banner.lunar) banner.lunar.innerHTML = lunarHTML;
            if (isFest) buildAmbient(picked.theme);
            else if (ambient) ambient.innerHTML = '';
        }

        document.title = picked.name ? 'life · ' + picked.name : 'life';
        window.__lifeName = picked.name || '';

        if (isFest && picked.theme !== lastTheme) {
            lastTheme = picked.theme;
            if (window.__lifeIntro) window.__lifeIntro(picked.name, false);
        }
    }

    /* ---------- 开机动画 ---------- */
    var intro = document.getElementById('intro');
    var introPlayed = false;

    window.__lifeIntro = function (name, force) {
        var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!intro || reduce) {
            document.body.classList.add('ready');
            if (intro) intro.classList.add('done');
            return;
        }
        if (!name) {
            document.body.classList.add('ready');
            if (intro) intro.classList.add('done');
            return;
        }
        if (introPlayed && !force) return;
        introPlayed = true;
        intro.querySelector('.glyph').textContent = name || '今日';
        intro.classList.remove('done');
        document.documentElement.classList.add('intro-on');
        setTimeout(function () {
            intro.classList.add('done');
            document.body.classList.add('ready');
            document.documentElement.classList.remove('intro-on');
            setTimeout(function () { intro.style.display = 'none'; }, 700);
        }, 1150);
    };

    var startDate = parseDate(params.get('d')) || todayDate();
    paintFallback();
    render(startDate);
    window.__lifeIntro(window.__lifeName || '', !params.get('d'));

    window.LifeTheme = { render: render, today: todayDate };
})();
