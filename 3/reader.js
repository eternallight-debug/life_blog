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

    // 清单：一行一篇。支持「标题 | 文件名」「[标题](文件名)」，只写文件名时标题取文件名
    function parse(text) {
        var out = [];
        text.replace(/^\uFEFF/, '').split(/\r?\n/).forEach(function (raw) {
            var line = raw.trim();
            if (!line || line.charAt(0) === '#') return;
            var title = '', file = '';
            var bracket = line.match(/^\[(.*?)\]\(<?([^)>]+)>?\)$/);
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
            file = safeDecode(file);
            if (!file) return;
            if (!title) title = baseName(file);
            out.push({ title: title, file: file });
        });
        return out;
    }

    function loadManifest(url) {
        return fetch(url, { cache: 'no-cache' }).then(function (res) {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.text();
        }).then(parse);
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
                    '.sidebar{background:' + palette.bg + ' !important;border-right:1px solid ' + palette.line + ' !important;}';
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
        loadManifest: loadManifest,
        loadDoc: loadDoc,
        toHtml: toHtml,
        skin: skin
    };
})();
