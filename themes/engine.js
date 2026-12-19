/* 把「今天」换成主题：选主题 → 挂 data-theme → 写横幅 → 撒装饰 → 开机动画
   预览：?d=2026-02-17，或 ?debug=1 打开右下角下拉 */
(function () {
    'use strict';

    var params = new URLSearchParams(location.search);
    var DEBUG = params.has('debug') || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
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

    // 只给「?theme=」预览用：样式 → 横幅上显示的名字
    var LABEL = {
        neutral: '素日', spring: '春', summer: '夏', autumn: '秋', winter: '冬',
        springfestival: '春节', lantern: '元宵', qingming: '清明', dragonboat: '端午',
        qixi: '七夕', midautumn: '中秋', chongyang: '重阳', dongzhi: '冬至',
        christmas: '圣诞', halloween: '万圣', newyear: '元旦', valentine: '情人节',
        nationalday: '国庆', mayday: '劳动节', children: '儿童节', birthday: '生日', solemn: '素日'
    };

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

        // 没有节日节气时，用当前所在的节气当大字（比只写「冬」有味道），配色仍走季节
        if (!picked.rule) {
            var t = cal.termOf(date);
            if (t && t.name) {
                var tr = null;
                for (var i = 0; i < rules.list.length; i++) {
                    if (rules.list[i].id === 'term-' + t.name) { tr = rules.list[i]; break; }
                }
                picked = { theme: picked.theme, name: t.name, line: tr ? tr.line : '', priority: picked.priority, rule: null, back: 0 };
            }
        }

        // ?theme=birthday 之类，强行套某个样式看效果
        var forced = params.get('theme');
        if (forced && SHAPE.hasOwnProperty(forced)) {
            picked = { theme: forced, name: LABEL[forced] || picked.name, line: '样式预览', priority: 0, rule: null, back: 0 };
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
        }

        if (stageId) {
            Fest.render(stageBox, {
                stageId: stageId, theme: picked.theme, name: picked.name, line: picked.line || '',
                date: date, ymd: ymd, meta: metaText, seal: sealText,
                lunarHTML: lunarHTML, lunar: lunar, forced: !!forced
            });
            if (ambient) ambient.innerHTML = '';
        } else {
            if (window.Fest) Fest.clear(stageBox);
            paintFallback();
            if (banner.meta) banner.meta.textContent = metaText;
            if (banner.name) banner.name.textContent = picked.name;
            if (banner.line) banner.line.textContent = picked.line || '';
            if (banner.seal) banner.seal.textContent = sealText;
            if (banner.lunar) banner.lunar.innerHTML = lunarHTML;
            buildAmbient(picked.theme);
        }

        document.title = picked.name ? 'life · ' + picked.name : 'life';
        window.__lifeName = picked.name || '';

        if (picked.theme !== lastTheme) {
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

    /* ---------- 主题下拉（本地预览） ---------- */
    function buildPicker() {
        var box = document.getElementById('theme-picker');
        if (!box) return;
        if (!DEBUG) { box.hidden = true; return; }
        box.hidden = false;

        var sel = document.createElement('select');
        var opt0 = document.createElement('option');
        opt0.value = 'auto';
        opt0.textContent = '今天（自动）';
        sel.appendChild(opt0);

        var y = todayDate().getFullYear();
        var seen = {};
        var lastKey = '';
        for (var i = 0; i < 366; i++) {
            var d = new Date(y, 0, 1 + i);
            if (d.getFullYear() !== y) break;
            var p = rules.pick(d, cal);
            if (p.priority < 40) continue;         // 只列有主题的日子，不列季节底
            var key = p.name + '|' + p.theme;
            if (key === lastKey) continue;         // 连续多天同名（春节、国庆）只留第一天
            lastKey = key;
            if (seen[key]) continue;
            seen[key] = 1;
            var o = document.createElement('option');
            o.value = y + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
            o.textContent = pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + '　' + p.name;
            sel.appendChild(o);
        }

        sel.addEventListener('change', function () {
            var v = sel.value;
            if (v.indexOf('theme:') === 0) {
                var t = v.slice(6);
                location.search = '?debug=1&theme=' + encodeURIComponent(t);
                return;
            }
            var d = v === 'auto' ? todayDate() : parseDate(v);
            if (d) render(d);
        });
        box.appendChild(sel);

        // 末尾附上全部样式，方便单独看某个主题（含还没挂日期的 birthday）
        var themes = ['neutral', 'spring', 'summer', 'autumn', 'winter', 'springfestival', 'lantern',
            'qingming', 'dragonboat', 'qixi', 'midautumn', 'chongyang', 'dongzhi', 'christmas',
            'halloween', 'newyear', 'valentine', 'nationalday', 'mayday', 'children', 'birthday', 'solemn'];
        var group = document.createElement('optgroup');
        group.label = '只看样式';
        themes.forEach(function (t) {
            var o = document.createElement('option');
            o.value = 'theme:' + t;
            o.textContent = (LABEL[t] || t) + ' · ' + t;
            group.appendChild(o);
        });
        sel.appendChild(group);
    }

    var startDate = parseDate(params.get('d')) || todayDate();
    paintFallback();
    render(startDate);
    window.__lifeIntro(window.__lifeName || '', !params.get('d'));
    buildPicker();

    window.LifeTheme = { render: render, today: todayDate };
})();
