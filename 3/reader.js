/* 杂谈三栏共用：读清单、取正文。样式各自写，这里只管数据。 */
(function () {
    'use strict';

    function escapeHtml(str) {
        return String(str).replace(/[&<>"']/g, function (ch) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
        });
    }

    function safeDecode(str) {
        try { return decodeURIComponent(str); } catch (e) { return str; }
    }

    function baseName(path) {
        var name = String(path).split('/').pop();
        return name.replace(/\.[^.]+$/, '');
    }

    function enc(path) {
        return String(path).split('/').map(encodeURIComponent).join('/');
    }

    function extOf(path) {
        var m = String(path).match(/\.([^.]+)$/);
        return m ? m[1].toLowerCase() : '';
    }

    function isHtml(ext) { return ext === 'html' || ext === 'htm'; }

    // 一行一篇的旧写法也认：「标题 | 文件名」「[标题](文件名)」，只写文件名时标题取文件名
    function parseEntry(text) {
        var line = String(text).trim();
        if (!line) return null;
        var title = '', file = '';
        var bracket = line.match(/^\[(.*?)\]\(<?([^)>]+?)>?\)\s*$/);
        if (bracket) {
            title = bracket[1].trim();
            file = bracket[2].trim();
        } else {
            var sep = line.search(/[|｜]/);
            if (sep >= 0) {
                title = line.slice(0, sep).trim();
                file = line.slice(sep + 1).trim();
            } else {
                file = line;
            }
        }
        // 去掉行尾的注释式尾巴
        file = file.replace(/\s+/g, '');
        if (!file) return null;
        if (!title) title = baseName(safeDecode(file));
        return { title: title, file: safeDecode(file) };
    }

    // 清单现在是 md：# 一级 / ## 二级 / ### 三级 作分组，列表项是一篇
    function parseTree(text) {
        var root = { depth: 0, title: '', children: [], entries: [] };
        var stack = [root];
        var flat = [];
        String(text).replace(/^\uFEFF/, '').split(/\r?\n/).forEach(function (raw) {
            var line = raw.replace(/\s+$/, '');
            if (!line.trim()) return;
            if (/^\s{0,3}```/.test(line)) return;          // 代码块行跳过
            if (/^\s{0,3}<!--/.test(line)) return;          // html 注释当说明用
            var h = line.match(/^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/);
            if (h) {
                var depth = h[1].length;
                var node = { depth: depth, title: h[2].trim(), children: [], entries: [] };
                while (stack.length > 1 && stack[stack.length - 1].depth >= depth) stack.pop();
                stack[stack.length - 1].children.push(node);
                stack.push(node);
                return;
            }
            var li = line.match(/^\s{0,3}(?:[-*+]|\d+[.)])\s+(.*)$/);
            if (!li) return;
            var e = parseEntry(li[1]);
            if (!e) return;
            e.index = flat.length;
            flat.push(e);
            stack[stack.length - 1].entries.push(e);
        });
        return { root: root, flat: flat };
    }

    function parse(text) {
        return parseTree(text).flat;
    }

    function getText(url) {
        return fetch(url, { cache: 'no-cache' }).then(function (res) {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.text();
        });
    }

    // 清单默认 index.md；没有就退回老的 index.txt
    function loadTree(url) {
        var list = url ? [url] : ['index.md', 'index.txt'];
        return (function next(i) {
            if (i >= list.length) return Promise.reject(new Error('没有清单文件'));
            return getText(list[i]).then(parseTree, function () { return next(i + 1); });
        })(0);
    }

    function loadManifest(url) {
        return loadTree(url).then(function (t) { return t.flat; });
    }

    function candidates(file) {
        if (extOf(file)) return [file];
        return [file + '.md', file + '.txt', file + '.html'];
    }

    // 取一篇：html 给 url；md/txt 给文本
    function loadDoc(file) {
        var list = candidates(file);
        return (function next(i) {
            if (i >= list.length) return Promise.reject(new Error('找不到文件 ' + file));
            var cand = list[i];
            return fetch('./' + enc(cand), { cache: 'no-cache' }).then(function (res) {
                if (!res.ok) return next(i + 1);
                var ext = extOf(cand);
                if (isHtml(ext)) {
                    return { kind: 'html', url: './' + enc(cand), path: cand };
                }
                return res.text().then(function (text) {
                    return { kind: ext === 'md' || ext === 'markdown' ? 'md' : 'txt', text: text, path: cand };
                });
            }, function () { return next(i + 1); });
        })(0);
    }

    // md 优先交给 marked；没有 marked 就退回纯文本
    function toHtml(res) {
        if (res.kind === 'md' && window.marked && typeof window.marked.parse === 'function') {
            return { type: 'html', value: window.marked.parse(res.text) };
        }
        return { type: 'text', value: res.text };
    }


    // 导航：多级标题各自可折叠，点篇目回调
    function renderNav(box, tree, onPick, activeIndex) {
        box.innerHTML = '';
        function build(entries, children) {
            var ul = document.createElement('ul');
            ul.className = 'nav-list';
            entries.forEach(function (e) {
                var li = document.createElement('li');
                li.className = 'nav-row';
                var b = document.createElement('button');
                b.type = 'button';
                b.className = 'nav-item' + (e.index === activeIndex ? ' is-active' : '');
                b.dataset.index = e.index;
                b.innerHTML = '<span class="nav-text">' + escapeHtml(e.title) + '</span>';
                b.addEventListener('click', function () { onPick(e); });
                li.appendChild(b);
                ul.appendChild(li);
            });
            children.forEach(function (node) {
                var li = document.createElement('li');
                li.className = 'nav-group';
                var t = document.createElement('button');
                t.type = 'button';
                t.className = 'nav-toggle';
                t.innerHTML = '<span class="nav-text">' + escapeHtml(node.title) + '</span><span class="caret"></span>';
                var sub = build(node.entries, node.children);
                sub.classList.add('nav-sub');
                t.addEventListener('click', function () { li.classList.toggle('open'); });
                li.appendChild(t);
                li.appendChild(sub);
                ul.appendChild(li);
            });
            return ul;
        }
        // 只有一个大标题时，它就是本篇的「书名」，不必再当一层分组
        var ents = tree.root.entries, kids = tree.root.children;
        if (!ents.length && kids.length === 1) { ents = kids[0].entries; kids = kids[0].children; }
        var rootList = build(ents, kids);
        box.appendChild(rootList);
        // 展开含当前篇目的分组
        var act = box.querySelector('.nav-item.is-active');
        if (act) {
            var p = act.parentElement;
            while (p && p !== box) {
                if (p.classList && p.classList.contains('nav-group')) p.classList.add('open');
                p = p.parentElement;
            }
        }
    }

    // 内嵌的 html 页长得太"别人家"：把底色、按钮、侧边栏改成当前页的纸色
    function skin(frame, palette) {
        if (!frame) return;
        function apply() {
            try {
                var d = frame.contentDocument;
                if (!d || !d.head || d.getElementById('__skin')) return;
                var st = d.createElement('style');
                st.id = '__skin';
                st.textContent =
                    'body{background:' + palette.bg + ' !important;color:' + palette.ink + ' !important;}' +
                    '.hamburger-btn{background:' + palette.chip + ' !important;border:1px solid ' + palette.line + ' !important;' +
                    'box-shadow:none !important;border-radius:5px !important;}' +
                    '.hamburger-btn span{background:' + palette.accent + ' !important;height:2px !important;width:22px !important;}' +
                    '.sidebar{background:' + palette.bg + ' !important;border-right:1px solid ' + palette.line + ' !important;}' +
                    (palette.hideBurger ? '.hamburger-btn{display:none !important;} .overlay{display:none !important;}' : '');
                d.head.appendChild(st);
            } catch (e) { /* 跨域就算了 */ }
        }
        frame.addEventListener('load', apply);
        apply();
    }

    window.Reader = {
        escapeHtml: escapeHtml,
        safeDecode: safeDecode,
        baseName: baseName,
        enc: enc,
        extOf: extOf,
        parse: parse,
        parseTree: parseTree,
        renderNav: renderNav,
        loadTree: loadTree,
        loadManifest: loadManifest,
        loadDoc: loadDoc,
        toHtml: toHtml,
        skin: skin
    };
})();
