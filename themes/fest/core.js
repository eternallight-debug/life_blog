/* 节日舞台核心：注册 / 渲染 / 换菜单 / 小工具。
   每个节日一个模块：themes/fest/<id>.js 里 Fest.add(id, {...})
   id 取 rules.js 里的规则 id（chunjie / duanwu / 918 ...） */
(function () {
    'use strict';

    var mods = {};
    var cleanup = null;
    var menuMap = null;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function add(id, m) { mods[id] = m; }
    function has(id) { return !!mods[id]; }
    function rand(a, b) { return a + Math.random() * (b - a); }
    function $(sel, root) { return (root || document).querySelector(sel); }
    function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

    function burst(host, n, opt) {
        opt = opt || {};
        if (!host || reduce) return;
        var frag = document.createDocumentFragment();
        for (var i = 0; i < n; i++) {
            var p = document.createElement('i');
            p.className = 'p' + (opt.cls ? ' ' + opt.cls : '');
            var ang = opt.angle == null ? rand(0, Math.PI * 2) : opt.angle + rand(-0.9, 0.9);
            var dist = rand(opt.min || 40, opt.max || 150);
            p.style.setProperty('--tx', (Math.cos(ang) * dist).toFixed(1) + 'px');
            p.style.setProperty('--ty', (Math.sin(ang) * dist - (opt.lift || 0)).toFixed(1) + 'px');
            p.style.setProperty('--r', rand(-240, 240).toFixed(0) + 'deg');
            p.style.setProperty('--d', rand(opt.dmin || 0.55, opt.dmax || 1.15).toFixed(2) + 's');
            p.style.setProperty('--s', rand(0.7, 1.4).toFixed(2));
            if (opt.x != null) { p.style.left = opt.x + 'px'; p.style.top = opt.y + 'px'; }
            else { p.style.left = rand(4, 96).toFixed(1) + '%'; p.style.top = rand(10, 80).toFixed(1) + '%'; }
            frag.appendChild(p);
        }
        host.appendChild(frag);
        setTimeout(function () { $$('.p', host).forEach(function (p) { p.remove(); }); }, 1800);
    }

    function shake(root, cls, ms) {
        if (!root || reduce) return;
        var c = cls || 'shaking';
        root.classList.add(c);
        setTimeout(function () { root.classList.remove(c); }, ms || 360);
    }

    var navBox = null, navObs = null;

    /* 导航标题由用户自己的分类决定，节日舞台不再改写 */
    function applyMenu() { }
    function paintMenu() { }

    /* 窄屏：整张舞台按 1000px 设计稿等比缩放，避免固定坐标互相压住 */
    var DESIGN_W = 1000;
    function designW() { return window.innerWidth < 760 ? 700 : DESIGN_W; }
    var fitStage = null, fitWrap = null;
    function fit() {
        if (!fitStage || !fitWrap || !fitWrap.isConnected) return;
        var host = fitStage;
        if (window.innerWidth >= 760) {
            fitWrap.style.width = '';
            fitWrap.style.transform = '';
            fitWrap.style.zoom = '';
            fitWrap.style.height = '';
            host.style.height = '';
            return;
        }
        var dw = designW();
        // 用 zoom 等比缩放：布局盒子本身就是缩过的宽度，居中和高度都不用再补
        fitWrap.style.width = dw + 'px';
        fitWrap.style.transform = '';
        fitWrap.style.transformOrigin = '';
        fitWrap.style.zoom = Math.min(1, (host.clientWidth || window.innerWidth) / dw);
        host.style.height = '';
    }
    window.addEventListener('resize', function () {
        if (fitStage) { fitWrap.style.height = 'auto'; fit(); }
    });

    // 说明文字落在页面底色上：按底色明暗挑深字或浅字
    function lumOf(rgb) {
        return (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;
    }
    function bgLum(el) {
        // 先看实底色；没有实底就看渐变里所有色标，取平均，别被透明背景骗了
        var node = el;
        while (node && node.nodeType === 1) {
            var cs = getComputedStyle(node);
            var m = /rgba?\(([^)]+)\)/.exec(cs.backgroundColor);
            if (m) {
                var p4 = m[1].split(',').map(function (v) { return parseFloat(v); });
                if (p4.length < 4 || p4[3] > 0.35) {
                    return lumOf(p4);
                }
            }
            if (cs.backgroundImage && cs.backgroundImage !== 'none') {
                var stops = [], re = /rgba?\(([^)]+)\)/g, g;
                while ((g = re.exec(cs.backgroundImage))) {
                    var q = g[1].split(/[,\s\/]+/).map(function (v) { return parseFloat(v); });
                    if (q.length >= 3 && (q.length < 4 || q[3] > 0.35)) stops.push(q);
                }
                if (stops.length) {
                    var sum = [0, 0, 0];
                    stops.forEach(function (q) { sum[0] += q[0]; sum[1] += q[1]; sum[2] += q[2]; });
                    return lumOf([sum[0] / stops.length, sum[1] / stops.length, sum[2] / stops.length]);
                }
            }
            node = node.parentElement;
        }
        return 1;
    }


    // 有些主题的字色/透明度是按深底设计的，底色一换就灰得看不清：按实际底色把不合格的字压到 4:1 以上
    function parseRGB(str) {
        var m = /rgba?\(([^)]+)\)/.exec(str || '');
        if (m) {
            var q = m[1].split(/[,\s\/]+/).map(parseFloat);
            if (q.length >= 3) return [q[0], q[1], q[2], q.length > 3 ? q[3] : 1];
        }
        var h = /^#([0-9a-f]{6})$/i.exec((str || '').trim());
        if (h) return [0, 2, 4].map(function (i) { return parseInt(h[1].substr(i, 2), 16); }).concat([1]);
        return null;
    }
    function contrastOf(a, b) {
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    }
    function hasOwnPaint(el, root) {
        var n = el;
        while (n && n.nodeType === 1) {
            var cs = getComputedStyle(n);
            if (cs.backgroundImage && cs.backgroundImage !== 'none') return true;
            var m = /rgba?\(([^)]+)\)/.exec(cs.backgroundColor);
            if (m) {
                var q = m[1].split(/[,\s\/]+/).map(parseFloat);
                if (q.length >= 3 && (q.length < 4 || q[3] > 0.5)) return true;
            }
            if (n === root) break;
            n = n.parentElement;
        }
        return false;
    }
    function boostText(root, painterLum) {
        if (!root) return;
        var all = root.querySelectorAll('*');
        for (var i = 0; i < all.length; i++) {
            var el = all[i];
            var hasText = false;
            for (var j = 0; j < el.childNodes.length; j++) {
                var n = el.childNodes[j];
                if (n.nodeType === 3 && n.nodeValue.trim()) { hasText = true; break; }
            }
            if (!hasText) continue;
            if (el.classList.contains('stage-note')) continue;
            var cs = getComputedStyle(el);
            if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) continue;
            // 每次都以 CSS 里原本的颜色为基准，别被上一轮算出来的内联色带着跑
            if (!el.dataset.ink0) el.dataset.ink0 = cs.color;
            var c = parseRGB(el.dataset.ink0);
            if (!c) continue;
            var L = (painterLum !== null && painterLum !== undefined && !hasOwnPaint(el, root)) ? painterLum : bgLum(el);
            var alpha = parseFloat(cs.opacity);
            if (isNaN(alpha)) alpha = 1;
            alpha *= (c[3] === undefined ? 1 : c[3]);
            var eff = c.slice(0, 3).map(function (v) { return v * alpha + L * 255 * (1 - alpha); });
            if (c[3] !== undefined && c[3] < 0.18) continue;   // 几乎透明的水印字，不强行提亮
            var fs = parseFloat(cs.fontSize) || 14;
            var need = fs < 15 ? 4.8 : 4.5;
            if (contrastOf(L, lumOf(eff)) >= need) {
                // 原色本来就够清楚：把之前几轮可能写进去的内联色撤掉，免得越改越暗
                if (el.style.color) el.style.color = '';
                continue;
            }
            var goal = L > 0.45 ? [0, 0, 0] : [255, 255, 255];
            var base = c.slice(0, 3);
            var t = 0, mixed = base.slice();
            while (t <= 0.8) {
                mixed = base.map(function (v, k) { return v + (goal[k] - v) * t; });
                if (contrastOf(L, lumOf(mixed)) >= need + 0.2) break;
                t += 0.06;
            }
            el.style.color = 'rgb(' + mixed.map(Math.round).join(',') + ')';
            if (alpha < 0.98) el.style.opacity = '1';
        }
    }

    function lastStop(str) {
        var col = null, re = /rgba?\(([^)]+)\)/g, m;
        while ((m = re.exec(str || ''))) {
            var q = m[1].split(/[,\s\/]+/).map(parseFloat);
            if (q.length >= 3 && (q.length < 4 || q[3] > 0.35)) col = q;
        }
        return col;
    }
    // 说明文字统一做成一枚小纸签：不管下面是渐变、山坡还是照片，字都看得清
    function toneNote(el) {
        el.style.color = '';
        el.style.background = '';
        el.style.padding = '';
    }
    var noteEl = null;

    var api = { add: add, rand: rand, $: $, $$: $$, burst: burst, shake: shake, reduce: reduce };

    function render(stage, ctx) {
        var id = ctx.stageId;
        if (!stage || !mods[id]) return false;
        if (cleanup) { try { cleanup(); } catch (e) { } cleanup = null; }
        stage.innerHTML = '';
        stage.classList.add('has-stage');
        document.documentElement.dataset.stage = id;

        var wrap = document.createElement('div');
        wrap.className = 'stage stage-' + id;
        wrap.innerHTML = mods[id].html(ctx);
        stage.appendChild(wrap);

        if (noteEl && noteEl.parentNode) noteEl.parentNode.removeChild(noteEl);
        noteEl = null;
        var noteText = window.FestNotes && window.FestNotes[id];
        if (noteText && stage.parentNode) {
            noteEl = document.createElement('p');
            noteEl.className = 'stage-note';
            noteEl.textContent = noteText;
            wrap.appendChild(noteEl);
            toneNote(noteEl);
            // 底色可能要等开机动画/主题类挂上才定下来，再过一会儿按真实底色改一次
            (function (el) {
                setTimeout(function () { if (el.parentNode) toneNote(el); }, 300);
                setTimeout(function () { if (el.parentNode) toneNote(el); }, 1600);
            })(noteEl);
        }

        (function (w) {
            var run = function () {
                try { if (noteEl) toneNote(noteEl); } catch (e) { }
                var L0 = null;
                try {
                    var painter = null;
                    if (painter) {
                        var pcs = getComputedStyle(painter);
                        var pc = lastStop(pcs.backgroundImage);
                        if (!pc) {
                            var mm = /rgba?\(([^)]+)\)/.exec(pcs.backgroundColor);
                            if (mm) pc = mm[1].split(/[,\s\/]+/).map(parseFloat);
                        }
                        if (pc) L0 = lumOf(pc);
                    }
                } catch (e) { }
                try { boostText(w, L0); } catch (e) { }
            };
            requestAnimationFrame(run);
            setTimeout(run, 260);
            setTimeout(run, 1400);
        })(wrap);

        if (mods[id].mount) {
            try { cleanup = mods[id].mount(wrap, ctx, api) || null; } catch (e) { cleanup = null; }
        }
        fitStage = stage; fitWrap = wrap;
        stage.style.height = '';
        wrap.style.width = wrap.style.transform = '';
        fit();
        applyMenu(id);
        return true;
    }

    function clear(stage) {
        fitStage = fitWrap = null;
        if (noteEl && noteEl.parentNode) noteEl.parentNode.removeChild(noteEl);
        noteEl = null;
        if (cleanup) { try { cleanup(); } catch (e) { } cleanup = null; }
        if (stage) { stage.innerHTML = ''; stage.classList.remove('has-stage'); }
        document.documentElement.dataset.stage = '';
        menuMap = null;
        paintMenu();
    }

    window.Fest = {
        add: add, has: has, render: render, clear: clear,
        ids: function () { return Object.keys(mods); },
        helpers: api
    };
})();
