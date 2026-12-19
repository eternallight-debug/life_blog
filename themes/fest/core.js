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

    function applyMenu(id) {
        var m = mods[id];
        menuMap = m && m.menu ? m.menu : null;
        if (!navBox) navBox = document.getElementById('level1TabBox');
        if (!navBox) return;
        if (!navObs) {
            navObs = new MutationObserver(function () { paintMenu(); });
            navObs.observe(navBox, { childList: true });
        }
        paintMenu();
    }

    function paintMenu() {
        if (!navBox) return;
        $$('.tab-item', navBox).forEach(function (el) {
            var key = el.dataset.orig || el.textContent.trim();
            el.dataset.orig = key;
            el.textContent = menuMap && menuMap[key] ? menuMap[key] : key;
        });
    }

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
            host.style.height = '';
            return;
        }
        var dw = designW();
        fitWrap.style.width = dw + 'px';
        var s = Math.min(1, host.clientWidth / dw);
        fitWrap.style.transformOrigin = 'top left';
        fitWrap.style.transform = 'scale(' + s + ')';
        host.style.height = Math.ceil(fitWrap.offsetHeight * s) + 'px';
    }
    window.addEventListener('resize', function () {
        if (fitStage) { fitWrap.style.height = 'auto'; fit(); }
    });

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
