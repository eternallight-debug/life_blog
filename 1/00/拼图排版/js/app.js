(function () {
    'use strict';

    const $ = (id) => document.getElementById(id);
    const els = {
        modeSeg: $('modeSeg'), otherBtn: $('otherBtn'), otherPop: $('otherPop'), colsSeg: $('colsSeg'), wInput: $('wInput'), hInput: $('hInput'),
        formatSeg: $('formatSeg'), exportBtn: $('exportBtn'),
        bar: $('bar'), gapRange: $('gapRange'), gapVal: $('gapVal'), radiusRange: $('radiusRange'), radiusVal: $('radiusVal'),
        fillSeg: $('fillSeg'), bgBtn: $('bgBtn'), bgDot: $('bgDot'),
        outInfo: $('outInfo'), clearBtn: $('clearBtn'), addBtn: $('addBtn'),
        toolSeg: $('toolSeg'),
        freeBar: $('freeBar'), densSeg: $('densSeg'), freeClear: $('freeClear'), freeHint: $('freeHint'),
        frameBar: $('frameBar'), frameTools: $('frameTools'), addH: $('addH'), addV: $('addV'), frameDel: $('frameDel'), frameClear: $('frameClear'), frameHint: $('frameHint'),
        stageWrap: $('stageWrap'), stage: $('stage'), empty: $('empty'), emptyPick: $('emptyPick'),
        zoomFloat: $('zoomFloat'), zoomRange: $('zoomRange'), zoomVal: $('zoomVal'),
        stripWrap: $('stripWrap'), strip: $('strip'), dropMask: $('dropMask'), fileInput: $('fileInput'),
        bgMask: $('bgMask'), bgPop: $('bgPop'), bgClose: $('bgClose'), bgCustom: $('bgCustom'), bgCustomDot: $('bgCustomDot'),
        bgPickBtn: $('bgPickBtn'), bgClearImg: $('bgClearImg'), bgImgName: $('bgImgName'), bgFileInput: $('bgFileInput'),
        bgBlurRange: $('bgBlurRange'), bgBlurVal: $('bgBlurVal'),
        veilCustom: $('veilCustom'), veilCustomDot: $('veilCustomDot'), veilRange: $('veilRange'), veilVal: $('veilVal'),
    };

    const state = {
        items: [],          // { name, source, w, h, u, v, zoom }
        mode: 'grid',       // grid | stack | row | feature | fill | frame
        tool: 'edit',       // edit | fill | adjust（填充 / 框架 模式下）
        cols: 2,
        width: 2250,        // 默认按 PS 新建文档默认尺寸 7.5×5.5in @300ppi
        height: 1650,
        gap: 16,
        radius: 16,
        fill: 'cover',      // cover | contain
        format: 'png',
        sel: -1,
        // 背景
        bgColor: '#ffffff',
        bgTransparent: false,
        bgImg: null,        // { source, w, h }
        bgName: '',
        bgBlur: 0,
        veilColor: '#000000',
        veilAlpha: 0,       // 0 ~ 0.9
        // 填充模式：格子 key "c,r" -> { item, zoom, u, v }（相邻同图合并）
        freeCols: 12,
        freeCells: new Map(),
        // 框架模式：框线 + 框线围出的区域里填的图
        frame: { seq: 1, lines: [] },   // line: { id, o:'h'|'v', pos:0~1, breaks:[], removed:[{a,b}] }
        frameFills: [],                 // [{ item, zoom, u, v, ax, ay, rid }]
        adjFree: null,                  // 填充模式·调整工具 选中的 fill
        adjFrame: null,                 // 框架模式·调整工具 选中的 fill
    };

    let layoutCache = null;
    let canvasSizeKey = '';
    let dragIdx = -1;        // 缩略图拖动中的源下标
    let panDrag = null;      // 自动布局：拖动调整
    let freeDrag = null;     // 填充模式·编辑：刷格
    let fillDrag = null;     // 填充/框架模式·调整：拖动图片
    let frameDrag = null;    // 框架模式·编辑：拖线
    let frameSel = null;     // { id, seg: -1 整根 / >=0 某一段 }，一次只选中一根
    let frameHover = -1;     // 框架模式·填图：悬停的区域
    let bgPopOpen = false;
    let otherPopOpen = false;
    const OTHER_LABELS = { grid: '网格', stack: '长图', row: '横排', feature: '主图' };
    const portraitZoomMQ = window.matchMedia('(orientation: portrait) and (max-width: 900px)');

    function clamp01(v) { return Math.min(1, Math.max(0, v)); }
    function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

    // ------------------------------------------------------------------
    // 填充模式：网格与合并
    // ------------------------------------------------------------------
    function freeGrid() {
        const W = state.width, H = state.height;
        const cols = state.freeCols;
        const rows = Math.max(1, Math.round(cols * H / W));
        return { cols, rows, cellW: W / cols, cellH: H / rows };
    }
    function fkey(c, r) { return c + ',' + r; }
    function fparse(k) { const p = k.split(','); return [Number(p[0]), Number(p[1])]; }

    function cmpRC(a, b) {
        const [ca, ra] = fparse(a), [cb, rb] = fparse(b);
        return ra - rb || ca - cb;
    }

    function scaleFreeCells(oldCols, oldRows, newCols, newRows) {
        const out = new Map();
        state.freeCells.forEach((f, k) => {
            const [c, r] = fparse(k);
            const nc = clamp(Math.floor((c + 0.5) * newCols / oldCols), 0, newCols - 1);
            const nr = clamp(Math.floor((r + 0.5) * newRows / oldRows), 0, newRows - 1);
            out.set(fkey(nc, nr), f);
        });
        return out;
    }

    function unifyFreeFill(from, to) {
        if (from === to) return;
        state.freeCells.forEach((v, k) => { if (v === from) state.freeCells.set(k, to); });
    }

    // 把某个格子刷成 item：与相邻同图格子共用同一个 fill（自动合并 + 共用调整参数）
    function paintFree(key, item) {
        const cur = state.freeCells.get(key);
        if (cur && cur.item === item) return false;
        const [c, r] = fparse(key);
        let fill = null;
        [[c - 1, r], [c + 1, r], [c, r - 1], [c, r + 1]].forEach(([nc, nr]) => {
            const nf = state.freeCells.get(fkey(nc, nr));
            if (!nf || nf.item !== item) return;
            if (!fill) fill = nf;
            else if (nf !== fill) unifyFreeFill(nf, fill);
        });
        if (!fill) fill = { item, zoom: 1, u: 0.5, v: 0.5 };
        state.freeCells.set(key, fill);
        return true;
    }

    function freeComponents() {
        // 4 邻接、同一张图的格子合并成一个区块（区块内图片连续铺满）
        const cells = state.freeCells;
        const keys = Array.from(cells.keys()).sort(cmpRC);
        const visited = new Set();
        const comps = [];
        keys.forEach(k => {
            if (visited.has(k)) return;
            const f0 = cells.get(k);
            if (!f0) return;
            const it = f0.item;
            const comp = [];
            const stack = [k];
            visited.add(k);
            while (stack.length) {
                const cur = stack.pop();
                comp.push(cur);
                const [c, r] = fparse(cur);
                [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]].forEach(([nc, nr]) => {
                    const nk = fkey(nc, nr);
                    const nf = cells.get(nk);
                    if (!visited.has(nk) && nf && nf.item === it) { visited.add(nk); stack.push(nk); }
                });
            }
            // 同一区块共用一份 fill 对象（调整参数）
            const fill = cells.get(comp[0]);
            comp.forEach(kk => { if (cells.get(kk) !== fill) cells.set(kk, fill); });
            let minC = 1e9, maxC = -1, minR = 1e9, maxR = -1;
            comp.forEach(kk => {
                const [cc, rr] = fparse(kk);
                if (cc < minC) minC = cc; if (cc > maxC) maxC = cc;
                if (rr < minR) minR = rr; if (rr > maxR) maxR = rr;
            });
            comps.push({ fill, it, comp, minC, maxC, minR, maxR });
        });
        return comps;
    }

    // ------------------------------------------------------------------
    // 框架线：横线 / 竖线（坐标 0~1 归一化，画布尺寸变化自动跟随）
    // ------------------------------------------------------------------
    const FRAME_COLOR = '#2b3038';
    const FRAME_ACCENT = '#2f6fed';
    const FRAME_WARN = '#e8590c';
    function frameLineWidth(W, H) { return Math.max(2, Math.round(Math.min(W, H) * 0.006)); }
    // 一条线的断点/被删线段都记成「对某根交叉线的引用」，而不是固定坐标：
    // 移动交叉线时断点和缺口会自动跟着交点走，不会错位。
    //   line.breaks: [otherLineId, ...]           在这几根交叉线处断开
    //   line.removed: [{ a:{ref|at}, b:{ref|at} }] 删掉的段（两端各是一个边界：引用交叉线，或固定坐标）
    function frameTokenPos(tk) {
        if (tk.ref != null) {
            const o = frameById(tk.ref);
            return o ? o.pos : null;
        }
        return tk.at;
    }
    function frameBoundaries(line) {
        const cuts = [];
        line.breaks.forEach(id => {
            const o = frameById(id);
            if (!o || o.o === line.o) return;
            if (o.pos <= 0.002 || o.pos >= 0.998) return;
            cuts.push({ c: o.pos, ref: id });
        });
        cuts.sort((a, b) => a.c - b.c);
        const out = [{ c: 0, ref: null }];
        cuts.forEach(k => { if (k.c - out[out.length - 1].c > 0.004) out.push(k); });
        out.push({ c: 1, ref: null });
        return out;
    }
    function frameTokenOf(b) { return b.ref != null ? { ref: b.ref } : { at: b.c }; }
    function frameFreezeTokens(line, refId, at) {
        // 断开/删除交叉线前，把引用它的已删线段边界固定到当前交点位置
        line.removed.forEach(rg => {
            if (rg.a.ref === refId) rg.a = { at };
            if (rg.b.ref === refId) rg.b = { at };
        });
    }
    function framePieces(line) {
        const bounds = frameBoundaries(line);
        const removed = [];
        line.removed.forEach(rg => {
            const a = frameTokenPos(rg.a), b = frameTokenPos(rg.b);
            if (a == null || b == null) return;
            removed.push([Math.min(a, b), Math.max(a, b)]);
        });
        const pieces = [];
        for (let i = 0; i < bounds.length - 1; i++) {
            const a = bounds[i].c, b = bounds[i + 1].c;
            let parts = [[a, b]];
            removed.forEach(rg => {
                const ra = rg[0], rb = rg[1];
                const nxt = [];
                parts.forEach(pt => {
                    const pa = pt[0], pb = pt[1];
                    if (rb <= pa + 1e-6 || ra >= pb - 1e-6) { nxt.push([pa, pb]); return; }
                    if (ra > pa + 1e-6) nxt.push([pa, Math.min(pb, ra)]);
                    if (rb < pb - 1e-6) nxt.push([Math.max(pa, rb), pb]);
                });
                parts = nxt;
            });
            parts.forEach(pt => {
                const pa = pt[0], pb = pt[1];
                if (pb - pa > 1e-3) {
                    pieces.push({
                        a: pa, b: pb, seg: i,
                        cutA: bounds[i].ref != null && Math.abs(pa - a) < 1e-6,
                        cutB: bounds[i + 1].ref != null && Math.abs(pb - b) < 1e-6,
                    });
                }
            });
        }
        return pieces;
    }
    function frameNodes(line) {
        const cuts = frameBoundaries(line).slice(1, -1);
        const out = cuts.map(b => ({ c: b.c, cut: true, ref: b.ref }));
        const cutRefs = new Set(cuts.map(b => b.ref));
        state.frame.lines.forEach(o => {
            if (o.o === line.o) return;
            if (o.pos <= 0.01 || o.pos >= 0.99) return;
            if (cutRefs.has(o.id)) return;
            if (cuts.some(k => Math.abs(k.c - o.pos) < 0.006)) return;
            out.push({ c: o.pos, cut: false, ref: o.id });
        });
        out.sort((a, b) => a.c - b.c);
        return out;
    }
    function framePoint(line, c, W, H) {
        return line.o === 'h' ? { x: c * W, y: line.pos * H } : { x: line.pos * W, y: c * H };
    }
    function frameById(id) { return state.frame.lines.find(l => l.id === id) || null; }
    function addFrameLine(o) {
        const same = state.frame.lines.filter(l => l.o === o);
        const cands = [0.5, 0.33, 0.67, 0.25, 0.75, 0.17, 0.83, 0.4, 0.6];
        let pos = cands.find(c => same.every(l => Math.abs(l.pos - c) > 0.045));
        if (pos == null) pos = clamp(0.5 + 0.09 * same.length, 0.05, 0.95);
        const line = { id: state.frame.seq++, o, pos, breaks: [], removed: [] };
        state.frame.lines.push(line);
        frameSel = { id: line.id, seg: -1 };
        render();
    }
    function deleteFrameSelection() {
        if (!frameSel) return;
        const line = frameById(frameSel.id);
        if (!line) { frameSel = null; render(); return; }
        if (frameSel.seg >= 0) {
            const bounds = frameBoundaries(line);
            if (frameSel.seg < bounds.length - 1) {
                line.removed.push({ a: frameTokenOf(bounds[frameSel.seg]), b: frameTokenOf(bounds[frameSel.seg + 1]) });
            }
            frameSel = { id: line.id, seg: -1 };
            render();
        } else {
            // 删整根前：别的线引用它的断点/缺口边界先固定到当前交点，再摘掉引用
            const at = line.pos;
            state.frame.lines.forEach(l => {
                if (l.id === line.id) return;
                frameFreezeTokens(l, line.id, at);
                l.breaks = l.breaks.filter(id => id !== line.id);
            });
            state.frame.lines = state.frame.lines.filter(l => l.id !== line.id);
            frameSel = null;
            render();
        }
    }
    function frameHit(p, W, H, ui) {
        const lines = state.frame.lines;
        if (!lines.length) return null;
        if (frameSel) {
            const sel = frameById(frameSel.id);
            if (sel) {
                const nodes = frameNodes(sel);
                for (let i = nodes.length - 1; i >= 0; i--) {
                    const pt = framePoint(sel, nodes[i].c, W, H);
                    if (Math.hypot(p.x - pt.x, p.y - pt.y) <= 12 * ui) return { type: 'node', line: sel, node: nodes[i] };
                }
            }
        }
        const order = [];
        if (frameSel) { const sel = frameById(frameSel.id); if (sel) order.push(sel); }
        for (let i = lines.length - 1; i >= 0; i--) {
            if (frameSel && lines[i].id === frameSel.id) continue;
            order.push(lines[i]);
        }
        const tol = 8 * ui;
        let best = null;
        order.forEach(line => {
            const horiz = line.o === 'h';
            const d = horiz ? Math.abs(p.y - line.pos * H) : Math.abs(p.x - line.pos * W);
            if (d > tol) return;
            const t = horiz ? p.x / W : p.y / H;
            const pc = framePieces(line).find(q => t >= q.a - 0.003 && t <= q.b + 0.003);
            if (!pc) return;
            if (!best || d < best.d) best = { type: 'line', line, seg: pc.seg, d };
        });
        return best;
    }
    // 命中「被删掉的那一段」（选中时会画成虚线，点一下补回来）
    function frameRemovedHit(p, W, H, ui) {
        const tol = 8 * ui;
        let best = null;
        state.frame.lines.forEach(line => {
            if (!line.removed.length) return;
            const horiz = line.o === 'h';
            const d = horiz ? Math.abs(p.y - line.pos * H) : Math.abs(p.x - line.pos * W);
            if (d > tol) return;
            const t = horiz ? p.x / W : p.y / H;
            line.removed.forEach((rg, idx) => {
                const a = frameTokenPos(rg.a), b = frameTokenPos(rg.b);
                if (a == null || b == null) return;
                const lo = Math.min(a, b), hi = Math.max(a, b);
                if (t < lo - 0.003 || t > hi + 0.003) return;
                if (!best || d < best.d) best = { type: 'ghost', line, idx, d };
            });
        });
        return best;
    }

    // ------------------------------------------------------------------
    // 框架模式：框线围出的区域（直角多边形分区）
    // ------------------------------------------------------------------
    let frameRegCache = { key: '', reg: null };
    function frameGeomKey(W, H) {
        let s = W + 'x' + H + '|';
        state.frame.lines.forEach(l => {
            s += l.id + (l.o === 'h' ? 'h' : 'v') + l.pos.toFixed(5) + '[' + l.breaks.join('.') + ']{';
            l.removed.forEach(rg => {
                s += (rg.a.ref != null ? 'r' + rg.a.ref : 'a' + rg.a.at.toFixed(5)) + ':' +
                     (rg.b.ref != null ? 'r' + rg.b.ref : 'a' + rg.b.at.toFixed(5)) + ',';
            });
            s += '}';
        });
        return s;
    }
    function uniqCoords(arr) {
        arr.sort((a, b) => a - b);
        const out = [];
        arr.forEach(v => { if (!out.length || v - out[out.length - 1] > 0.005) out.push(v); });
        return out;
    }
    function computeFrameRegions(W, H) {
        const key = frameGeomKey(W, H);
        if (frameRegCache.key === key && frameRegCache.reg) return frameRegCache.reg;
        const q2 = (v) => Math.round(v * 100) / 100;
        const vBars = new Map(), hBars = new Map();
        state.frame.lines.forEach(line => {
            const pos = clamp01(line.pos);
            if (pos <= 0.001 || pos >= 0.999) return;
            // 分区的屏障 = 整根减去被删掉的区间（断点只是画法，交叉线本身仍然分隔区域）
            const rem = [];
            line.removed.forEach(rg => {
                const a = frameTokenPos(rg.a), b = frameTokenPos(rg.b);
                if (a == null || b == null) return;
                rem.push([Math.min(a, b), Math.max(a, b)]);
            });
            rem.sort((p, q) => p[0] - q[0]);
            let segs = [[0, 1]];
            rem.forEach(([ra, rb]) => {
                const nxt = [];
                segs.forEach(([pa, pb]) => {
                    if (rb <= pa + 1e-6 || ra >= pb - 1e-6) { nxt.push([pa, pb]); return; }
                    if (ra > pa + 1e-6) nxt.push([pa, Math.min(pb, ra)]);
                    if (rb < pb - 1e-6) nxt.push([Math.max(pa, rb), pb]);
                });
                segs = nxt;
            });
            segs = segs.filter(sg => sg[1] - sg[0] > 1e-3);
            if (!segs.length) return;
            if (line.o === 'v') {
                const X = q2(pos * W);
                const k = Math.round(X * 100);
                let b = vBars.get(k);
                if (!b) { b = { pos: X, segs: [] }; vBars.set(k, b); }
                segs.forEach(([a, c]) => b.segs.push([q2(a * H), q2(c * H)]));
            } else {
                const Y = q2(pos * H);
                const k = Math.round(Y * 100);
                let b = hBars.get(k);
                if (!b) { b = { pos: Y, segs: [] }; hBars.set(k, b); }
                segs.forEach(([a, c]) => b.segs.push([q2(a * W), q2(c * W)]));
            }
        });
        const xsSet = [0, W], ysSet = [0, H];
        vBars.forEach(b => { xsSet.push(b.pos); b.segs.forEach(sg => ysSet.push(sg[0], sg[1])); });
        hBars.forEach(b => { ysSet.push(b.pos); b.segs.forEach(sg => xsSet.push(sg[0], sg[1])); });
        const xs = uniqCoords(xsSet.map(q2)), ys = uniqCoords(ysSet.map(q2));
        const nx = xs.length - 1, ny = ys.length - 1;
        const parent = new Int32Array(nx * ny);
        for (let i = 0; i < parent.length; i++) parent[i] = i;
        function find(a) {
            while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; }
            return a;
        }
        function uni(a, b) { a = find(a); b = find(b); if (a !== b) parent[b] = a; }
        const vAt = (x, y) => {
            const b = vBars.get(Math.round(x * 100));
            if (!b) return false;
            for (let k = 0; k < b.segs.length; k++) {
                if (y > b.segs[k][0] - 1e-6 && y < b.segs[k][1] + 1e-6) return true;
            }
            return false;
        };
        const hAt = (x, y) => {
            const b = hBars.get(Math.round(y * 100));
            if (!b) return false;
            for (let k = 0; k < b.segs.length; k++) {
                if (x > b.segs[k][0] - 1e-6 && x < b.segs[k][1] + 1e-6) return true;
            }
            return false;
        };
        for (let j = 0; j < ny; j++) {
            const my = (ys[j] + ys[j + 1]) / 2;
            for (let i = 0; i < nx; i++) {
                const id = j * nx + i;
                if (i + 1 < nx && !vAt(xs[i + 1], my)) uni(id, id + 1);
                if (j + 1 < ny) {
                    const mx = (xs[i] + xs[i + 1]) / 2;
                    if (!hAt(mx, ys[j + 1])) uni(id, id + nx);
                }
            }
        }
        const rootToId = new Map();
        const regions = [];
        const cellReg = new Int32Array(nx * ny);
        for (let j = 0; j < ny; j++) {
            for (let i = 0; i < nx; i++) {
                const id = j * nx + i;
                const r0 = find(id);
                let rid = rootToId.get(r0);
                if (rid == null) {
                    rid = regions.length;
                    rootToId.set(r0, rid);
                    regions.push({ id: rid, cells: [] });
                }
                regions[rid].cells.push([i, j]);
                cellReg[id] = rid;
            }
        }
        regions.forEach(r => {
            const byRow = new Map();
            r.cells.forEach(([i, j]) => { if (!byRow.has(j)) byRow.set(j, []); byRow.get(j).push(i); });
            const spans = [];
            Array.from(byRow.keys()).sort((a, b) => a - b).forEach(j => {
                const cols = byRow.get(j).sort((a, b) => a - b);
                let s = cols[0], p = cols[0];
                for (let k = 1; k <= cols.length; k++) {
                    if (k < cols.length && cols[k] === p + 1) { p = cols[k]; continue; }
                    spans.push({ x0: xs[s], x1: xs[p + 1], y0: ys[j], y1: ys[j + 1] });
                    if (k < cols.length) { s = cols[k]; p = cols[k]; }
                }
            });
            let bx0 = W, by0 = H, bx1 = 0, by1 = 0, best = spans[0], bestA = -1;
            spans.forEach(sp => {
                if (sp.x0 < bx0) bx0 = sp.x0;
                if (sp.y0 < by0) by0 = sp.y0;
                if (sp.x1 > bx1) bx1 = sp.x1;
                if (sp.y1 > by1) by1 = sp.y1;
                const ar = (sp.x1 - sp.x0) * (sp.y1 - sp.y0);
                if (ar > bestA) { bestA = ar; best = sp; }
            });
            r.spans = spans;
            r.x = bx0; r.y = by0; r.w = bx1 - bx0; r.h = by1 - by0;
            // 锚点取最大一块矩形 span 的中心，保证一定在区域内部
            r.ax = ((best.x0 + best.x1) / 2) / W;
            r.ay = ((best.y0 + best.y1) / 2) / H;
            delete r.cells;
        });
        const reg = {
            W, H, xs, ys, nx, ny, regions, cellReg,
            regionAt(x, y) {
                if (x < 0 || y < 0 || x >= W || y >= H) return -1;
                let lo = 0, hi = xs.length - 2;
                while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (xs[mid] <= x) lo = mid; else hi = mid - 1; }
                const i = lo;
                let lo2 = 0, hi2 = ys.length - 2;
                while (lo2 < hi2) { const mid = (lo2 + hi2 + 1) >> 1; if (ys[mid] <= y) lo2 = mid; else hi2 = mid - 1; }
                const j = lo2;
                return cellReg[j * nx + i];
            },
        };
        frameRegCache = { key, reg };
        return reg;
    }

    // 框线一变，区域会重新划分：用锚点把已填的图带到新区域里（一区一张）
    function reconcileFrameFills(reg) {
        if (!state.frameFills.length) return;
        const W = state.width, H = state.height;
        const used = new Set();
        const kept = [];
        state.frameFills.forEach(f => {
            if (!f.item || state.items.indexOf(f.item) < 0) return;
            const ri = reg.regionAt(f.ax * W, f.ay * H);
            if (ri < 0 || used.has(ri)) return;
            used.add(ri);
            const r = reg.regions[ri];
            f.rid = ri; f.ax = r.ax; f.ay = r.ay;
            kept.push(f);
        });
        state.frameFills = kept;
        if (state.adjFrame && kept.indexOf(state.adjFrame) < 0) state.adjFrame = null;
    }
    function frameFillOfRegion(ri) {
        return state.frameFills.find(f => f.rid === ri) || null;
    }
    function setFrameFill(ri, item) {
        if (!layoutCache || !layoutCache.frame) return null;
        const r = layoutCache.frame.regions[ri];
        if (!r) return null;
        let f = frameFillOfRegion(ri);
        if (f) {
            f.item = item; f.zoom = 1; f.u = 0.5; f.v = 0.5;
        } else {
            f = { item, zoom: 1, u: 0.5, v: 0.5, ax: r.ax, ay: r.ay, rid: ri };
            state.frameFills.push(f);
        }
        return f;
    }

    // ------------------------------------------------------------------
    // 图片在选框/区域里的缩放、平移
    // ------------------------------------------------------------------
    function fitScale(sw, sh, w, h, contain) {
        return contain ? Math.min(w / sw, h / sh) : Math.max(w / sw, h / sh);
    }
        function panExtra(sw, sh, w, h, zoom, contain) {
        const s = fitScale(sw, sh, w, h, contain) * (zoom || 1);
        return { ex: Math.max(0, sw * s - w), ey: Math.max(0, sh * s - h) };
    }
    // 以 (px,py)（相对选框左上角）为不动点缩放
    function zoomFillAt(obj, sw, sh, w, h, px, py, factor, contain) {
        const z0 = obj.zoom || 1;
        const z1 = clamp(z0 * factor, 1, 10);
        if (Math.abs(z1 - z0) < 1e-4) return false;
        const s0 = fitScale(sw, sh, w, h, contain);
        const dw0 = sw * s0 * z0, dh0 = sh * s0 * z0;
        const dw1 = sw * s0 * z1, dh1 = sh * s0 * z1;
        const ox0 = (w - dw0) * obj.u;
        const oy0 = (h - dh0) * obj.v;
        const fx = dw0 > 0.001 ? (px - ox0) / dw0 : 0.5;
        const fy = dh0 > 0.001 ? (py - oy0) / dh0 : 0.5;
        obj.zoom = z1;
        if (Math.abs(w - dw1) > 0.5) obj.u = clamp01((px - fx * dw1) / (w - dw1));
        else obj.u = 0.5;
        if (Math.abs(h - dh1) > 0.5) obj.v = clamp01((py - fy * dh1) / (h - dh1));
        else obj.v = 0.5;
        return true;
    }
    // 平移图片 dx,dy（画布像素）
    function nudgeObj(obj, sw, sh, w, h, dx, dy, contain) {
        const z = obj.zoom || 1;
        const s = fitScale(sw, sh, w, h, contain) * z;
        const dw = sw * s, dh = sh * s;
        if (Math.abs(w - dw) > 0.5) obj.u = clamp01(obj.u + dx / (w - dw));
        if (Math.abs(h - dh) > 0.5) obj.v = clamp01(obj.v + dy / (h - dh));
    }
    function resetFill(obj) { obj.zoom = 1; obj.u = 0.5; obj.v = 0.5; }

    // 调整工具当前选中的图（竖屏手机缩放滑条用）
    function adjustTarget() {
        if (!layoutCache || state.tool !== 'adjust') return null;
        if (state.mode === 'frame') {
            const f = state.adjFrame;
            const r = f && f.rid != null && layoutCache.frame ? layoutCache.frame.regions[f.rid] : null;
            if (!r || frameFillOfRegion(f.rid) !== f) return null;
            return { obj: f, bw: r.w, bh: r.h, contain: state.fill === 'contain' };
        }
        if (state.mode === 'fill') {
            const f = state.adjFree;
            if (!f) return null;
            const cp = freeComponents().find(c => c.fill === f);
            if (!cp) return null;
            const bx = freeCompBox(cp);
            return { obj: f, bw: bx.w, bh: bx.h, contain: state.fill === 'contain' };
        }
        return null;
    }

    function syncZoomFloat() {
        const t = adjustTarget();
        els.zoomFloat.classList.toggle('hidden', !t);
        if (!t) return;
        const z = clamp(t.obj.zoom || 1, 1, 10);
        els.zoomRange.value = String(Math.round(Math.log10(z) * 100));
        els.zoomVal.textContent = Math.round(z * 100) + '%';
    }

    // ------------------------------------------------------------------
    // 排版计算
    // ------------------------------------------------------------------
    function distributeValues(weights, total) {
        const sum = weights.reduce((s, v) => s + v, 0) || 1;
        const raw = weights.map(v => total * v / sum);
        const out = raw.map(v => Math.max(1, Math.floor(v)));
        let diff = total - out.reduce((s, v) => s + v, 0);
        const order = raw.map((v, i) => ({ i, frac: v - Math.floor(v) }));
        order.sort((a, b) => b.frac - a.frac);
        let k = 0;
        while (diff > 0) { out[order[k % order.length].i]++; diff--; k++; }
        k = 0;
        while (diff < 0 && k < out.length * 4 + total) {
            const i = order[order.length - 1 - (k % order.length)].i;
            if (out[i] > 1) { out[i]--; diff++; }
            k++;
        }
        return out;
    }

    function computeLayout() {
        const items = state.items, n = items.length;
        if (!n) return null;
        const W = state.width, H = state.height;
        const gap = state.gap, pad = gap;
        const innerW = Math.max(1, W - pad * 2), innerH = Math.max(1, H - pad * 2);
        const aspects = items.map(it => it.w / it.h);
        const cells = [];

        if (state.mode === 'fill') {
            const g = freeGrid();
            const keys = Array.from(state.freeCells.keys())
                .filter(k => { const [c, r] = fparse(k); return c >= 0 && c < g.cols && r >= 0 && r < g.rows; })
                .sort(cmpRC);
            keys.forEach(k => {
                const [c, r] = fparse(k);
                cells.push({ x: c * g.cellW, y: r * g.cellH, w: g.cellW, h: g.cellH });
            });
            return { width: W, height: H, cells, free: { cols: g.cols, rows: g.rows, cw: g.cellW, ch: g.cellH } };
        }

        if (state.mode === 'frame') {
            const reg = computeFrameRegions(W, H);
            reconcileFrameFills(reg);
            return { width: W, height: H, cells: [], frame: reg };
        }

        if (n === 1) {
            cells.push({ x: pad, y: pad, w: innerW, h: innerH });
            return { width: W, height: H, cells };
        }

        if (state.mode === 'grid') {
            const cols = Math.min(state.cols, n);
            const rows = Math.ceil(n / cols);
            const cellW = Math.max(8, Math.floor((innerW - gap * (cols - 1)) / cols));
            const cellH = Math.max(8, Math.floor((innerH - gap * (rows - 1)) / rows));
            const fullH = rows * cellH + gap * (rows - 1);
            const y0 = Math.round((H - fullH) / 2);
            for (let i = 0; i < n; i++) {
                const r = Math.floor(i / cols), c = i % cols;
                const inRow = Math.min(cols, n - r * cols);
                const rowW = inRow * cellW + gap * (inRow - 1);
                const rx = Math.round((W - rowW) / 2);
                cells.push({ x: rx + c * (cellW + gap), y: y0 + r * (cellH + gap), w: cellW, h: cellH });
            }
        } else if (state.mode === 'stack') {
            const availH = Math.max(n, innerH - gap * (n - 1));
            const hs = distributeValues(aspects.map(a => 1 / a), availH);
            let y = pad;
            hs.forEach(h => {
                cells.push({ x: pad, y, w: innerW, h });
                y += h + gap;
            });
        } else if (state.mode === 'row') {
            const availW = Math.max(n, innerW - gap * (n - 1));
            const ws = distributeValues(aspects, availW);
            let x = pad;
            ws.forEach(w => {
                cells.push({ x, y: pad, w, h: innerH });
                x += w + gap;
            });
        } else if (state.mode === 'feature') {
            let h0 = Math.round(innerW / aspects[0]);
            h0 = clamp(h0, Math.round(innerH * 0.3), Math.round(innerH * 0.72));
            cells.push({ x: pad, y: pad, w: innerW, h: h0 });
            const m = n - 1;
            const restA = aspects.slice(1);
            const availW = Math.max(m, innerW - gap * (m - 1));
            const ws = distributeValues(restA, availW);
            const h1 = Math.max(8, innerH - h0 - gap);
            const y = pad + h0 + gap;
            let x = pad;
            ws.forEach(w => {
                cells.push({ x, y, w, h: h1 });
                x += w + gap;
            });
        }
        return { width: W, height: H, cells };
    }

    // ------------------------------------------------------------------
    // 绘制
    // ------------------------------------------------------------------
    function roundRect(ctx, x, y, w, h, r) {
        r = Math.max(0, Math.min(r, w / 2, h / 2));
        if (r <= 0.01) { ctx.rect(x, y, w, h); return; }
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    }

    function drawFit(ctx, src, x, y, w, h, contain, zoom, u, v) {
        if (!src) return;
        ctx.imageSmoothingEnabled = true;
        try { ctx.imageSmoothingQuality = 'high'; } catch (e) { /* ignore */ }
        const s = fitScale(src.w, src.h, w, h, contain) * (zoom || 1);
        const dw = src.w * s, dh = src.h * s;
        ctx.drawImage(src.source, x + (w - dw) * u, y + (h - dh) * v, dw, dh);
    }

    function drawBackground(ctx, W, H) {
        if (!state.bgTransparent) {
            ctx.fillStyle = state.bgColor;
            ctx.fillRect(0, 0, W, H);
        }
        if (state.bgImg) {
            const img = state.bgImg;
            const blur = state.bgBlur;
            const pad = blur > 0 ? blur * 2 : 0;
            const bw = W + pad * 2, bh = H + pad * 2;
            const s = Math.max(bw / img.w, bh / img.h);
            const dw = img.w * s, dh = img.h * s;
            ctx.save();
            if (blur > 0) {
                try { ctx.filter = 'blur(' + blur + 'px)'; } catch (e) { /* ignore */ }
            }
            ctx.drawImage(img.source, -pad + (bw - dw) / 2, -pad + (bh - dh) / 2, dw, dh);
            ctx.restore();
        }
        if (state.veilAlpha > 0) {
            ctx.save();
            ctx.globalAlpha = state.veilAlpha;
            ctx.fillStyle = state.veilColor;
            ctx.fillRect(0, 0, W, H);
            ctx.restore();
        }
    }

    function subIntervals(a, b, cuts) {
        let segs = [[a, b]];
        cuts.forEach(([c0, c1]) => {
            const nxt = [];
            segs.forEach(([s0, s1]) => {
                if (c1 <= s0 + 0.01 || c0 >= s1 - 0.01) { nxt.push([s0, s1]); return; }
                if (c0 > s0 + 0.01) nxt.push([s0, Math.min(s1, c0)]);
                if (c1 < s1 - 0.01) nxt.push([Math.max(s0, c1), s1]);
            });
            segs = nxt;
        });
        return segs.filter(s => s[1] - s[0] > 0.5);
    }

    function drawSpansOutline(ctx, spans, color, lw) {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = lw;
        ctx.lineJoin = 'miter';
        ctx.beginPath();
        spans.forEach(sp => {
            const cutsT = [], cutsB = [], cutsL = [], cutsR = [];
            spans.forEach(o => {
                if (o === sp) return;
                if (Math.abs(o.y1 - sp.y0) < 0.01) cutsT.push([Math.max(o.x0, sp.x0), Math.min(o.x1, sp.x1)]);
                if (Math.abs(o.y0 - sp.y1) < 0.01) cutsB.push([Math.max(o.x0, sp.x0), Math.min(o.x1, sp.x1)]);
                if (Math.abs(o.x1 - sp.x0) < 0.01) cutsL.push([Math.max(o.y0, sp.y0), Math.min(o.y1, sp.y1)]);
                if (Math.abs(o.x0 - sp.x1) < 0.01) cutsR.push([Math.max(o.y0, sp.y0), Math.min(o.y1, sp.y1)]);
            });
            const drawX = (y, cuts) => subIntervals(sp.x0, sp.x1, cuts.filter(c => c[1] - c[0] > 0.5))
                .forEach(([a, b]) => { ctx.moveTo(a, y); ctx.lineTo(b, y); });
            const drawY = (x, cuts) => subIntervals(sp.y0, sp.y1, cuts.filter(c => c[1] - c[0] > 0.5))
                .forEach(([a, b]) => { ctx.moveTo(x, a); ctx.lineTo(x, b); });
            drawX(sp.y0, cutsT);
            drawX(sp.y1, cutsB);
            drawY(sp.x0, cutsL);
            drawY(sp.x1, cutsR);
        });
        ctx.stroke();
        ctx.restore();
    }

    function drawFree(ctx, layout, opts) {
        const f = layout.free;
        if (!state.freeCells.size) return;
        const contain = state.fill === 'contain';
        freeComponents().forEach(cp => {
            if (!cp.fill || state.items.indexOf(cp.fill.item) < 0) return;
            const bx = cp.minC * f.cw, by = cp.minR * f.ch;
            const bw = (cp.maxC - cp.minC + 1) * f.cw, bh = (cp.maxR - cp.minR + 1) * f.ch;
            ctx.save();
            ctx.beginPath();
            cp.comp.forEach(k => {
                const [c, r] = fparse(k);
                ctx.rect(c * f.cw - 0.5, r * f.ch - 0.5, f.cw + 1, f.ch + 1);
            });
            ctx.clip();
            drawFit(ctx, cp.fill.item, bx, by, bw, bh, contain, cp.fill.zoom || 1, cp.fill.u, cp.fill.v);
            ctx.restore();
            if (opts && opts.selFill && cp.fill === opts.selFill) {
                const lw = Math.max(2, Math.min(layout.width, layout.height) * 0.004);
                const set = new Set(cp.comp);
                ctx.save();
                ctx.strokeStyle = FRAME_ACCENT;
                ctx.lineWidth = lw;
                ctx.beginPath();
                cp.comp.forEach(k => {
                    const [c, r] = fparse(k);
                    const x0 = c * f.cw, y0 = r * f.ch, x1 = x0 + f.cw, y1 = y0 + f.ch;
                    const pad = lw / 2;
                    if (!set.has(fkey(c, r - 1))) { ctx.moveTo(x0, y0 + pad); ctx.lineTo(x1, y0 + pad); }
                    if (!set.has(fkey(c, r + 1))) { ctx.moveTo(x0, y1 - pad); ctx.lineTo(x1, y1 - pad); }
                    if (!set.has(fkey(c - 1, r))) { ctx.moveTo(x0 + pad, y0); ctx.lineTo(x0 + pad, y1); }
                    if (!set.has(fkey(c + 1, r))) { ctx.moveTo(x1 - pad, y0); ctx.lineTo(x1 - pad, y1); }
                });
                ctx.stroke();
                ctx.restore();
            }
        });
    }

    function drawFrameFills(ctx, layout) {
        const reg = layout.frame;
        if (!reg) return;
        const contain = state.fill === 'contain';
        const byRid = new Map();
        state.frameFills.forEach(f => {
            if (f.rid != null && f.item && state.items.indexOf(f.item) >= 0) byRid.set(f.rid, f);
        });
        reg.regions.forEach((r, idx) => {
            const f = byRid.get(idx);
            if (!f) return;
            ctx.save();
            ctx.beginPath();
            r.spans.forEach(sp => ctx.rect(sp.x0, sp.y0, sp.x1 - sp.x0, sp.y1 - sp.y0));
            ctx.clip();
            drawFit(ctx, f.item, r.x, r.y, r.w, r.h, contain, f.zoom || 1, f.u, f.v);
            ctx.restore();
        });
    }

    function drawFrames(ctx, W, H, editing) {
        const lines = state.frame.lines;
        if (!lines.length) return;
        const lw = frameLineWidth(W, H);
        let ui = 1;
        if (editing) {
            const rw = els.stage.getBoundingClientRect().width;
            ui = rw > 0 ? W / rw : 1;   // 1 CSS 像素 = ui 个画布像素
        }
        lines.forEach(line => {
            const horiz = line.o === 'h';
            const ext = horiz ? W : H;
            const sel = editing && frameSel && frameSel.id === line.id;
            const pieces = framePieces(line);
            const gapTrim = lw * 0.9 / ext;
            ctx.save();
            pieces.forEach(pc => {
                const segSel = sel && frameSel.seg === pc.seg;
                ctx.fillStyle = segSel ? FRAME_WARN : (sel ? FRAME_ACCENT : FRAME_COLOR);
                let a = pc.a, b = pc.b;
                if (pc.cutA) a += gapTrim;
                if (pc.cutB) b -= gapTrim;
                if (b - a < gapTrim * 0.5) { a = pc.a; b = pc.b; }
                const lo = a * ext, hi = b * ext;
                if (horiz) ctx.fillRect(lo, line.pos * H - lw / 2, hi - lo, lw);
                else ctx.fillRect(line.pos * W - lw / 2, lo, lw, hi - lo);
            });
            ctx.restore();
        });
        if (!editing || !frameSel) return;
        const sel = frameById(frameSel.id);
        if (!sel) return;
        // 被删掉的段：选中这根线时用虚线显示，点一下补回来
        if (sel.removed.length) {
            const horiz = sel.o === 'h';
            const ext = horiz ? W : H;
            ctx.save();
            ctx.strokeStyle = 'rgba(47,111,237,0.55)';
            ctx.lineWidth = Math.max(2, lw * 0.55);
            ctx.setLineDash([lw * 1.6, lw * 1.4]);
            sel.removed.forEach(rg => {
                const a = frameTokenPos(rg.a), b = frameTokenPos(rg.b);
                if (a == null || b == null) return;
                const lo = Math.min(a, b) * ext, hi = Math.max(a, b) * ext;
                if (hi - lo < 1) return;
                ctx.beginPath();
                if (horiz) { ctx.moveTo(lo, sel.pos * H); ctx.lineTo(hi, sel.pos * H); }
                else { ctx.moveTo(sel.pos * W, lo); ctx.lineTo(sel.pos * W, hi); }
                ctx.stroke();
            });
            ctx.restore();
        }
        const r = Math.max(4, 6 * ui);
        frameNodes(sel).forEach(nd => {
            const pt = framePoint(sel, nd.c, W, H);
            ctx.save();
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
            ctx.fillStyle = nd.cut ? FRAME_ACCENT : '#ffffff';
            ctx.fill();
            ctx.lineWidth = Math.max(1.5, 2 * ui);
            ctx.strokeStyle = FRAME_ACCENT;
            ctx.stroke();
            ctx.restore();
        });
    }

    function drawGuides(ctx, layout) {
        const f = layout.free;
        const lw = Math.max(1.5, layout.width / 900);
        ctx.save();
        ctx.lineWidth = lw;
        ctx.strokeStyle = 'rgba(110,120,130,0.42)';
        ctx.beginPath();
        for (let c = 1; c < f.cols; c++) {
            const x = c * f.cw;
            ctx.moveTo(x, 0); ctx.lineTo(x, layout.height);
        }
        for (let r = 1; r < f.rows; r++) {
            const y = r * f.ch;
            ctx.moveTo(0, y); ctx.lineTo(layout.width, y);
        }
        ctx.stroke();
        ctx.restore();
    }

    function drawCollage(ctx, layout, opts) {
        const W = layout.width, H = layout.height;
        drawBackground(ctx, W, H);
        if (layout.free) {
            drawFree(ctx, layout, opts || {});
            if (opts && opts.guides) drawGuides(ctx, layout);
        } else if (layout.frame) {
            drawFrameFills(ctx, layout);
            const reg = layout.frame;
            if (opts && opts.hoverRegion != null && opts.hoverRegion >= 0 && opts.hoverRegion < reg.regions.length) {
                if (!frameFillOfRegion(opts.hoverRegion)) {
                    const r = reg.regions[opts.hoverRegion];
                    ctx.save();
                    ctx.fillStyle = 'rgba(47,111,237,0.14)';
                    ctx.beginPath();
                    r.spans.forEach(sp => ctx.rect(sp.x0, sp.y0, sp.x1 - sp.x0, sp.y1 - sp.y0));
                    ctx.fill();
                    ctx.restore();
                }
            }
            if (opts && opts.selRegion != null && opts.selRegion >= 0 && opts.selRegion < reg.regions.length) {
                const r = reg.regions[opts.selRegion];
                const lw = Math.max(2, Math.min(W, H) * 0.004);
                drawSpansOutline(ctx, r.spans, FRAME_ACCENT, lw);
            }
            drawFrames(ctx, W, H, !!(opts && opts.frameEdit));
        } else {
            const contain = state.fill === 'contain';
            layout.cells.forEach((c, i) => {
                const it = state.items[i];
                if (!it) return;
                ctx.save();
                ctx.beginPath();
                roundRect(ctx, c.x, c.y, c.w, c.h, state.radius);
                ctx.clip();
                drawFit(ctx, it, c.x, c.y, c.w, c.h, contain, it.zoom || 1, it.u, it.v);
                ctx.restore();
            });
            if (opts && opts.showSel && state.sel >= 0 && layout.cells[state.sel]) {
                const c = layout.cells[state.sel];
                const inset = Math.max(1.5, Math.min(c.w, c.h) * 0.008);
                const lw = Math.max(2, Math.min(c.w, c.h) * 0.012);
                ctx.save();
                ctx.beginPath();
                roundRect(ctx, c.x + inset, c.y + inset, c.w - inset * 2, c.h - inset * 2, Math.max(0, state.radius - inset));
                ctx.lineWidth = lw;
                ctx.strokeStyle = FRAME_ACCENT;
                ctx.stroke();
                ctx.restore();
            }
        }
    }

    function fitPreview() {
        if (!layoutCache) return;
        const aw = Math.max(40, els.stageWrap.clientWidth - 28);
        const ah = Math.max(40, els.stageWrap.clientHeight - 28);
        const s = Math.min(aw / layoutCache.width, ah / layoutCache.height, 1);
        els.stage.style.width = Math.max(1, Math.round(layoutCache.width * s)) + 'px';
        els.stage.style.height = Math.max(1, Math.round(layoutCache.height * s)) + 'px';
    }

    function render() {
        const n = state.items.length;
        if (!n) {
            layoutCache = null;
            canvasSizeKey = '';
            els.stage.classList.add('hidden');
            els.empty.classList.remove('hidden');
            els.outInfo.textContent = '';
            syncUI();
            return;
        }
        layoutCache = computeLayout();
        const W = layoutCache.width, H = layoutCache.height;
        const key = W + 'x' + H;
        if (els.stage.width !== W) els.stage.width = W;
        if (els.stage.height !== H) els.stage.height = H;
        const ctx = els.stage.getContext('2d');
        ctx.clearRect(0, 0, W, H);
        const inFill = state.mode === 'fill';
        const inFrame = state.mode === 'frame';
        const editOp = inFrame && layoutCache.frame;
        let hoverRegion = null, selRegion = null;
        if (editOp) {
            if (frameHover >= layoutCache.frame.regions.length) frameHover = -1;
            if (state.tool === 'fill' && frameHover >= 0) hoverRegion = frameHover;
            if (state.tool === 'adjust' && state.adjFrame && state.adjFrame.rid != null) selRegion = state.adjFrame.rid;
        }
        drawCollage(ctx, layoutCache, {
            showSel: !inFill && !inFrame && state.tool !== 'adjust',
            guides: inFill && state.tool !== 'adjust',
            frameEdit: editOp && state.tool === 'edit',
            selFill: inFill && state.tool === 'adjust' ? state.adjFree : null,
            hoverRegion, selRegion,
        });
        els.stage.classList.remove('hidden');
        els.empty.classList.add('hidden');
        els.outInfo.textContent = `${n} 张 · ${W}×${H}`;
        syncUI();
        if (canvasSizeKey !== key) {
            canvasSizeKey = key;
            fitPreview();
        }
    }

    // ------------------------------------------------------------------
    // 界面同步
    // ------------------------------------------------------------------
    function setOn(seg, attr, value) {
        seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.getAttribute(attr) === String(value)));
    }

    function syncBgPop() {
        els.bgPop.querySelectorAll('.swatch[data-bg]').forEach(b => {
            const v = b.dataset.bg;
            b.classList.toggle('on', v === 'transparent' ? state.bgTransparent : (!state.bgTransparent && state.bgColor.toLowerCase() === v));
        });
        els.bgCustom.value = state.bgColor;
        const presets = ['#ffffff', '#111111', '#f3ede2', '#e7eef5', '#ffe3ea'];
        const bgCustomOn = !state.bgTransparent && presets.indexOf(state.bgColor.toLowerCase()) < 0;
        els.bgCustom.parentElement.classList.toggle('on', bgCustomOn);
        els.bgCustomDot.style.background = bgCustomOn ? state.bgColor : '';
        els.bgImgName.textContent = state.bgImg ? state.bgName : '';
        els.bgBlurRange.value = state.bgBlur;
        els.bgBlurVal.textContent = state.bgBlur;
        els.veilRange.value = Math.round(state.veilAlpha * 100);
        els.veilVal.textContent = Math.round(state.veilAlpha * 100) + '%';
        els.veilCustom.value = state.veilColor;
        const veilPresets = ['#000000', '#ffffff'];
        const veilCustomOn = veilPresets.indexOf(state.veilColor.toLowerCase()) < 0;
        els.veilCustom.parentElement.classList.toggle('on', veilCustomOn);
        els.veilCustomDot.style.background = veilCustomOn ? state.veilColor : '';
        els.bgPop.querySelectorAll('.swatch[data-veil]').forEach(b => {
            b.classList.toggle('on', state.veilColor.toLowerCase() === b.dataset.veil);
        });
    }

    function syncBgDot() {
        let cls = 'bg-dot';
        if (state.bgImg) cls += ' has-img';
        if (state.bgTransparent) cls += ' checker';
        els.bgDot.className = cls;
        els.bgDot.style.background = state.bgTransparent ? '' : state.bgColor;
        if (state.bgTransparent) els.bgDot.style.backgroundColor = '';
    }

    function syncUI() {
        const has = state.items.length > 0;
        const m = state.mode;
        const plain = m === 'fill' || m === 'frame';
        els.bar.classList.toggle('hidden', !has);
        els.stripWrap.classList.toggle('hidden', !has);
        els.toolSeg.classList.toggle('hidden', !(has && plain));
        els.toolSeg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.tool === state.tool));
        els.freeBar.classList.toggle('hidden', !(has && m === 'fill'));
        els.frameBar.classList.toggle('hidden', !(has && m === 'frame'));
        els.frameTools.classList.toggle('hidden', state.tool !== 'edit');
        els.gapRange.closest('.slider').classList.toggle('hidden', plain);
        els.radiusRange.closest('.slider').classList.toggle('hidden', plain);
        els.exportBtn.disabled = !has;
        setOn(els.modeSeg, 'data-mode', state.mode);
        const isOther = !!OTHER_LABELS[state.mode];
        els.otherBtn.classList.toggle('on', isOther);
        els.otherBtn.textContent = isOther ? ('其他 · ' + OTHER_LABELS[state.mode] + ' ▾') : '其他 ▾';
        setOn(els.otherPop, 'data-mode', state.mode);
        els.colsSeg.classList.toggle('hidden', !(state.mode === 'grid' && state.items.length > 1));
        setOn(els.colsSeg, 'data-cols', state.cols);
        setOn(els.formatSeg, 'data-format', state.format);
        setOn(els.fillSeg, 'data-fill', state.fill);
        setOn(els.densSeg, 'data-cols', state.freeCols);
        if (document.activeElement !== els.wInput) els.wInput.value = state.width;
        if (document.activeElement !== els.hInput) els.hInput.value = state.height;
        els.gapVal.textContent = state.gap;
        els.radiusVal.textContent = state.radius;
        const adjHint = portraitZoomMQ.matches
            ? '点格子选图 · 拖动微调 · 下方滑动条缩放 · 双击复位'
            : '点格子选图 · 拖动/方向键微调 · 滚轮缩放 · 双击复位';
        if (m === 'fill') {
            els.freeHint.textContent = state.tool === 'edit'
                ? '选下方图片后点/拖画格，相邻同图自动合并 · 右键擦'
                : (state.tool === 'fill' ? '选下方图片，点格子填进去' : adjHint);
        } else if (m === 'frame') {
            els.frameHint.textContent = state.tool === 'edit'
                ? '拖线移动 · 点交点断点 · 点一段选中删除 · 点虚线补回'
                : (state.tool === 'fill' ? '选下方图片，点空白区域填进去' : adjHint.replace('点格子选图', '点区域选图'));
        }
        els.stage.classList.toggle('painting', has && m === 'fill' && (state.tool === 'edit' || state.tool === 'fill'));
        els.stage.classList.toggle('frame-edit', has && m === 'frame' && state.tool === 'edit');
        els.stage.classList.toggle('tool-fill', has && plain && state.tool === 'fill');
        els.stage.classList.toggle('tool-adjust', has && plain && state.tool === 'adjust');
        if (!(has && plain)) els.stage.style.cursor = '';
        else if (m === 'frame' && state.tool === 'edit') els.stage.style.cursor = '';
        els.frameDel.disabled = !frameSel;
        els.frameDel.textContent = frameSel ? (frameSel.seg >= 0 ? '删掉此段' : '删掉整根') : '删除';
        syncZoomFloat();
        syncBgDot();
        if (bgPopOpen) syncBgPop();
    }

    // ------------------------------------------------------------------
    // 缩略图条
    // ------------------------------------------------------------------
    function drawThumb(cv, it) {
        const ctx = cv.getContext('2d');
        const S = cv.width;
        ctx.clearRect(0, 0, S, S);
        const s = Math.max(S / it.w, S / it.h);
        const dw = it.w * s, dh = it.h * s;
        ctx.imageSmoothingEnabled = true;
        try { ctx.imageSmoothingQuality = 'high'; } catch (e) { /* ignore */ }
        ctx.drawImage(it.source, (S - dw) / 2, (S - dh) / 2, dw, dh);
    }

    function renderStrip() {
        els.strip.innerHTML = '';
        state.items.forEach((it, i) => {
            const d = document.createElement('div');
            d.className = 'thumb' + (i === state.sel ? ' sel' : '');
            d.draggable = true;
            d.dataset.idx = String(i);
            d.title = it.name;
            const cv = document.createElement('canvas');
            cv.width = 120; cv.height = 120;
            drawThumb(cv, it);
            const x = document.createElement('button');
            x.type = 'button';
            x.className = 'x';
            x.textContent = '×';
            x.title = '移除';
            x.addEventListener('click', (ev) => {
                ev.stopPropagation();
                removeItem(i);
            });
            d.addEventListener('click', () => {
                state.sel = i;
                render();
                renderStrip();
            });
            d.addEventListener('dragstart', (ev) => {
                dragIdx = i;
                d.classList.add('dragging');
                ev.dataTransfer.effectAllowed = 'move';
                try { ev.dataTransfer.setData('text/plain', String(i)); } catch (e) { /* ignore */ }
            });
            d.addEventListener('dragend', () => {
                dragIdx = -1;
                d.classList.remove('dragging');
                els.strip.querySelectorAll('.thumb.over').forEach(t => t.classList.remove('over'));
            });
            d.addEventListener('dragover', (ev) => {
                if (dragIdx < 0) return;
                ev.preventDefault();
                ev.dataTransfer.dropEffect = 'move';
                d.classList.add('over');
            });
            d.addEventListener('dragleave', () => d.classList.remove('over'));
            d.addEventListener('drop', (ev) => {
                if (dragIdx < 0) return;
                ev.preventDefault();
                ev.stopPropagation();
                d.classList.remove('over');
                const target = Number(d.dataset.idx);
                const src = dragIdx;
                dragIdx = -1;
                if (src !== target) swapItems(src, target);
            });
            d.append(cv, x);
            els.strip.appendChild(d);
        });
        const add = document.createElement('button');
        add.type = 'button';
        add.className = 'add-tile';
        add.textContent = '+';
        add.title = '添加图片';
        add.addEventListener('click', () => els.fileInput.click());
        els.strip.appendChild(add);
    }

    function swapItems(a, b) {
        if (a === b || a < 0 || b < 0 || a >= state.items.length || b >= state.items.length) return;
        const t = state.items[a];
        state.items[a] = state.items[b];
        state.items[b] = t;
        if (state.sel === a) state.sel = b;
        else if (state.sel === b) state.sel = a;
        render();
        renderStrip();
    }

    function removeItem(i) {
        if (i < 0 || i >= state.items.length) return;
        const removed = state.items[i];
        state.items.splice(i, 1);
        // 填充格 / 框架区域里引用了被删的图，一并清掉
        Array.from(state.freeCells.keys()).forEach(k => {
            const f = state.freeCells.get(k);
            if (f && f.item === removed) state.freeCells.delete(k);
        });
        state.frameFills = state.frameFills.filter(f => f.item !== removed);
        if (state.adjFree && state.adjFree.item === removed) state.adjFree = null;
        if (state.adjFrame && state.adjFrame.item === removed) state.adjFrame = null;
        if (!state.frameFills.length) state.adjFrame = null;
        if (!state.items.length) state.sel = -1;
        else if (state.sel === i) state.sel = Math.min(i, state.items.length - 1);
        else if (state.sel > i) state.sel--;
        render();
        renderStrip();
    }

    // ------------------------------------------------------------------
    // 导入
    // ------------------------------------------------------------------
    async function addFiles(fileList) {
        const files = Array.from(fileList || []).filter(f => {
            try { return window.ImageCodec.isImageFile(f.name, f.type); } catch (e) { return true; }
        });
        if (!files.length) return;
        const results = await Promise.all(files.map(async (f) => {
            try {
                const r = await window.ImageCodec.decodeFile(f);
                return { name: f.name, source: r.source, w: r.width, h: r.height };
            } catch (err) {
                return null;
            }
        }));
        let firstAdded = -1;
        results.forEach(r => {
            if (!r) return;
            if (firstAdded < 0) firstAdded = state.items.length;
            state.items.push({ name: r.name, source: r.source, w: r.w, h: r.h, u: 0.5, v: 0.5, zoom: 1 });
        });
        if (firstAdded >= 0 && state.sel < 0) state.sel = firstAdded;
        render();
        renderStrip();
    }

    // ------------------------------------------------------------------
    // 画布交互
    // ------------------------------------------------------------------
    function canvasPoint(ev) {
        const rect = els.stage.getBoundingClientRect();
        return {
            x: (ev.clientX - rect.left) * (layoutCache.width / rect.width),
            y: (ev.clientY - rect.top) * (layoutCache.height / rect.height),
        };
    }

    function hitCell(p) {
        if (!layoutCache) return -1;
        const cs = layoutCache.cells;
        for (let i = 0; i < cs.length; i++) {
            const c = cs[i];
            if (p.x >= c.x && p.x <= c.x + c.w && p.y >= c.y && p.y <= c.y + c.h) return i;
        }
        return -1;
    }

    function freeCellAt(p) {
        if (!layoutCache || !layoutCache.free) return null;
        const f = layoutCache.free;
        const c = Math.floor(p.x / f.cw), r = Math.floor(p.y / f.ch);
        if (c < 0 || c >= f.cols || r < 0 || r >= f.rows) return null;
        return fkey(c, r);
    }

    function stageUiRatio() {
        const rect = els.stage.getBoundingClientRect();
        if (!rect.width || !layoutCache) return 1;
        return layoutCache.width / rect.width;   // 1 CSS 像素 = 几个画布像素
    }

    function freeCompBox(cp) {
        const f = layoutCache.free;
        return {
            x: cp.minC * f.cw, y: cp.minR * f.ch,
            w: (cp.maxC - cp.minC + 1) * f.cw, h: (cp.maxR - cp.minR + 1) * f.ch,
        };
    }

    function frameEditDown(ev) {
        const p = canvasPoint(ev);
        const W = layoutCache.width, H = layoutCache.height, ui = stageUiRatio();
        const hit = frameHit(p, W, H, ui);
        if (!hit) {
            const gh = frameRemovedHit(p, W, H, ui);
            if (gh) {
                if (!(frameSel && frameSel.id === gh.line.id)) {
                    frameSel = { id: gh.line.id, seg: -1 };
                } else {
                    gh.line.removed.splice(gh.idx, 1);
                }
                render();
                ev.preventDefault();
                return;
            }
            if (frameSel) { frameSel = null; render(); }
            return;
        }
        if (hit.type === 'node') {
            const line = hit.line;
            const refId = hit.node.ref;
            const i = line.breaks.indexOf(refId);
            if (i >= 0) {
                const other = frameById(refId);
                frameFreezeTokens(line, refId, other ? other.pos : 0);
                line.breaks.splice(i, 1);
            } else {
                line.breaks.push(refId);
            }
            frameSel = { id: line.id, seg: -1 };
            render();
            ev.preventDefault();
            return;
        }
        const wasSelected = !!(frameSel && frameSel.id === hit.line.id);
        if (!wasSelected) {
            frameSel = { id: hit.line.id, seg: -1 };
            render();
        }
        frameDrag = {
            line: hit.line, seg: hit.seg, wasSelected,
            startX: ev.clientX, startY: ev.clientY, startPos: hit.line.pos, moved: false,
        };
        try { els.stage.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
        ev.preventDefault();
    }

    function frameFillDown(ev) {
        const p = canvasPoint(ev);
        const reg = layoutCache.frame;
        const ri = reg.regionAt(p.x, p.y);
        if (ri < 0) return;
        if (state.sel < 0 || state.sel >= state.items.length) { state.sel = 0; renderStrip(); }
        const it = state.items[state.sel];
        if (!it) return;
        const old = frameFillOfRegion(ri);
        if (old && old.item === it) {
            state.adjFrame = old;
        } else {
            state.adjFrame = setFrameFill(ri, it);
        }
        render();
        ev.preventDefault();
    }

    function frameAdjustDown(ev) {
        const p = canvasPoint(ev);
        const reg = layoutCache.frame;
        const ri = reg.regionAt(p.x, p.y);
        if (ri < 0) return;
        const f = frameFillOfRegion(ri);
        if (!f) { state.adjFrame = null; render(); return; }
        state.adjFrame = f;
        const idx = state.items.indexOf(f.item);
        if (idx >= 0) state.sel = idx;
        const r = reg.regions[ri];
        fillDrag = {
            fill: f, bx: r.x, by: r.y, bw: r.w, bh: r.h,
            startX: ev.clientX, startY: ev.clientY, u: f.u, v: f.v,
        };
        try { els.stage.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
        render();
        renderStrip();
        ev.preventDefault();
    }

    function fillModeDown(ev) {
        const p = canvasPoint(ev);
        const key = freeCellAt(p);
        if (!key) return;
        if (state.tool === 'adjust') {
            const cp = freeComponents().find(c => c.comp.indexOf(key) >= 0);
            if (!cp || !cp.fill) { state.adjFree = null; render(); return; }
            state.adjFree = cp.fill;
            const idx = state.items.indexOf(cp.fill.item);
            if (idx >= 0) state.sel = idx;
            const bx = freeCompBox(cp);
            fillDrag = {
                fill: cp.fill, bx: bx.x, by: bx.y, bw: bx.w, bh: bx.h,
                startX: ev.clientX, startY: ev.clientY, u: cp.fill.u, v: cp.fill.v,
            };
            try { els.stage.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
            render();
            renderStrip();
            ev.preventDefault();
            return;
        }
        if (state.sel < 0 || state.sel >= state.items.length) { state.sel = 0; renderStrip(); }
        const it = state.items[state.sel];
        if (!it) return;
        paintFree(key, it);
        if (state.tool === 'edit') freeDrag = { item: it, last: key };
        try { els.stage.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
        render();
        ev.preventDefault();
    }

    els.stage.addEventListener('pointerdown', (ev) => {
        if (!layoutCache || ev.button !== 0) return;
        if (state.mode === 'frame') {
            if (state.tool === 'edit') frameEditDown(ev);
            else if (state.tool === 'fill') frameFillDown(ev);
            else frameAdjustDown(ev);
            return;
        }
        if (state.mode === 'fill') {
            fillModeDown(ev);
            return;
        }
        const idx = hitCell(canvasPoint(ev));
        if (idx < 0) {
            state.sel = -1;
            render();
            renderStrip();
            return;
        }
        if (state.sel !== idx) {
            state.sel = idx;
            render();
            renderStrip();
        }
        const c = layoutCache.cells[idx];
        const it = state.items[idx];
        const ex = panExtra(it.w, it.h, c.w, c.h, it.zoom || 1, state.fill === 'contain');
        panDrag = {
            idx,
            startX: ev.clientX, startY: ev.clientY,
            u: it.u, v: it.v,
            ex: ex.ex, ey: ex.ey,
        };
        try { els.stage.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
        ev.preventDefault();
    });

    els.stage.addEventListener('pointermove', (ev) => {
        if (!layoutCache) return;
        if (frameDrag) {
            const dxCss = ev.clientX - frameDrag.startX, dyCss = ev.clientY - frameDrag.startY;
            if (!frameDrag.moved && Math.hypot(dxCss, dyCss) > 3) frameDrag.moved = true;
            if (frameDrag.moved) {
                const rect = els.stage.getBoundingClientRect();
                const line = frameDrag.line;
                if (line.o === 'h' && rect.height > 0) line.pos = clamp01(frameDrag.startPos + dyCss / rect.height);
                else if (line.o === 'v' && rect.width > 0) line.pos = clamp01(frameDrag.startPos + dxCss / rect.width);
                render();
            }
            return;
        }
        if (fillDrag) {
            // 调整工具：拖动微调图片位置（填充块 / 框架区域通用）
            const f = fillDrag.fill, it = f.item, rect = els.stage.getBoundingClientRect();
            const k = layoutCache.width / rect.width;
            const dx = (ev.clientX - fillDrag.startX) * k;
            const dy = (ev.clientY - fillDrag.startY) * k;
            const ex = panExtra(it.w, it.h, fillDrag.bw, fillDrag.bh, f.zoom || 1, state.fill === 'contain');
            if (ex.ex > 0.5) f.u = clamp01(fillDrag.u - dx / ex.ex);
            if (ex.ey > 0.5) f.v = clamp01(fillDrag.v - dy / ex.ey);
            render();
            return;
        }
        if (state.mode === 'frame') {
            const p = canvasPoint(ev);
            const ui = stageUiRatio();
            const W = layoutCache.width, H = layoutCache.height;
            if (state.tool === 'edit') {
                const hit = frameHit(p, W, H, ui);
                if (hit) els.stage.style.cursor = hit.type === 'node' ? 'pointer' : 'move';
                else els.stage.style.cursor = frameRemovedHit(p, W, H, ui) ? 'copy' : 'default';
            } else if (state.tool === 'fill') {
                const ri = layoutCache.frame.regionAt(p.x, p.y);
                if (ri !== frameHover) { frameHover = ri; render(); }
            }
            return;
        }
        if (state.mode === 'fill') {
            if (freeDrag) {
                const key = freeCellAt(canvasPoint(ev));
                if (key && key !== freeDrag.last) {
                    freeDrag.last = key;
                    if (freeDrag.item && paintFree(key, freeDrag.item)) render();
                }
            }
            return;
        }
        if (!panDrag) return;
        const it = state.items[panDrag.idx];
        if (!it) return;
        const rect = els.stage.getBoundingClientRect();
        const k = layoutCache.width / rect.width;
        const dx = (ev.clientX - panDrag.startX) * k;
        const dy = (ev.clientY - panDrag.startY) * k;
        if (panDrag.ex > 0.5) it.u = clamp01(panDrag.u - dx / panDrag.ex);
        if (panDrag.ey > 0.5) it.v = clamp01(panDrag.v - dy / panDrag.ey);
        if (panDrag.ex > 0.5 || panDrag.ey > 0.5) render();
    });

    els.stage.addEventListener('pointerleave', () => {
        if (state.mode === 'frame' && frameHover !== -1) { frameHover = -1; render(); }
    });

    function endPointerDrag() {
        if (frameDrag) {
            const fd = frameDrag;
            frameDrag = null;
            if (!fd.moved && fd.wasSelected) {
                const line = fd.line;
                const segN = frameBoundaries(line).length - 1;
                if (segN >= 2) {
                    if (frameSel && frameSel.id === line.id && frameSel.seg === fd.seg) frameSel = { id: line.id, seg: -1 };
                    else frameSel = { id: line.id, seg: fd.seg };
                }
            }
            render();
        }
        panDrag = null;
        freeDrag = null;
        fillDrag = null;
    }
    els.stage.addEventListener('pointerup', endPointerDrag);
    els.stage.addEventListener('pointercancel', endPointerDrag);

    // 填充模式：右键擦掉格子
    els.stage.addEventListener('contextmenu', (ev) => {
        if (!layoutCache || state.mode !== 'fill' || state.tool === 'adjust') return;
        const key = freeCellAt(canvasPoint(ev));
        if (!key) return;
        ev.preventDefault();
        if (state.freeCells.delete(key)) render();
    });

    els.stage.addEventListener('dblclick', (ev) => {
        if (!layoutCache) return;
        const p = canvasPoint(ev);
        if (state.mode === 'fill' && state.tool === 'adjust') {
            const key = freeCellAt(p);
            if (!key) return;
            const cp = freeComponents().find(c => c.comp.indexOf(key) >= 0);
            if (!cp || !cp.fill) return;
            resetFill(cp.fill);
            state.adjFree = cp.fill;
            render();
            return;
        }
        if (state.mode === 'frame' && state.tool === 'adjust') {
            const ri = layoutCache.frame.regionAt(p.x, p.y);
            if (ri < 0) return;
            const f = frameFillOfRegion(ri);
            if (!f) return;
            resetFill(f);
            state.adjFrame = f;
            render();
            return;
        }
        if (state.mode === 'fill' || state.mode === 'frame') return;
        const idx = hitCell(p);
        if (idx < 0) return;
        const it = state.items[idx];
        resetFill(it);
        state.sel = idx;
        render();
        renderStrip();
    });

    // 滚轮缩放（调整工具 / 自动布局）
    els.stage.addEventListener('wheel', (ev) => {
        if (!layoutCache) return;
        const p = canvasPoint(ev);
        const factor = ev.deltaY < 0 ? 1.12 : 1 / 1.12;
        const contain = state.fill === 'contain';
        if (state.mode === 'frame') {
            if (state.tool !== 'adjust') return;
            const reg = layoutCache.frame;
            const ri = reg.regionAt(p.x, p.y);
            if (ri < 0) return;
            const f = frameFillOfRegion(ri);
            if (!f) return;
            const r = reg.regions[ri];
            if (zoomFillAt(f, f.item.w, f.item.h, r.w, r.h, p.x - r.x, p.y - r.y, factor, contain)) {
                state.adjFrame = f;
                ev.preventDefault();
                render();
            }
            return;
        }
        if (state.mode === 'fill') {
            if (state.tool !== 'adjust') return;
            const key = freeCellAt(p);
            if (!key) return;
            const cp = freeComponents().find(c => c.comp.indexOf(key) >= 0);
            if (!cp || !cp.fill) return;
            const bx = freeCompBox(cp);
            if (zoomFillAt(cp.fill, cp.fill.item.w, cp.fill.item.h, bx.w, bx.h, p.x - bx.x, p.y - bx.y, factor, contain)) {
                state.adjFree = cp.fill;
                ev.preventDefault();
                render();
            }
            return;
        }
        const idx = hitCell(p);
        if (idx < 0) return;
        const it = state.items[idx], c = layoutCache.cells[idx];
        if (!it) return;
        if (zoomFillAt(it, it.w, it.h, c.w, c.h, p.x - c.x, p.y - c.y, factor, contain)) {
            state.sel = idx;
            ev.preventDefault();
            render();
        }
    }, { passive: false });

    // 拖缩略图到画布：自动布局=互换，填充=刷格，框架=填区域
    els.stage.addEventListener('dragover', (ev) => {
        if (dragIdx < 0) return;
        ev.preventDefault();
        ev.dataTransfer.dropEffect = 'copy';
    });
    els.stage.addEventListener('drop', (ev) => {
        if (dragIdx < 0) return;
        ev.preventDefault();
        ev.stopPropagation();
        const src = dragIdx;
        dragIdx = -1;
        const it = state.items[src];
        if (!it || !layoutCache) return;
        if (state.mode === 'fill') {
            const key = freeCellAt(canvasPoint(ev));
            if (key && paintFree(key, it)) render();
            return;
        }
        if (state.mode === 'frame') {
            const p = canvasPoint(ev);
            const ri = layoutCache.frame.regionAt(p.x, p.y);
            if (ri >= 0) {
                state.adjFrame = setFrameFill(ri, it);
                render();
            }
            return;
        }
        const idx = hitCell(canvasPoint(ev));
        if (idx >= 0 && idx !== src) swapItems(src, idx);
    });

    // ------------------------------------------------------------------
    // 窗口级拖入文件
    // ------------------------------------------------------------------
    function hasFiles(ev) {
        const dt = ev.dataTransfer;
        if (!dt || !dt.types) return false;
        return Array.from(dt.types).includes('Files');
    }
    window.addEventListener('dragenter', (ev) => {
        if (dragIdx >= 0 || bgPopOpen || !hasFiles(ev)) return;
        ev.preventDefault();
        els.dropMask.classList.remove('hidden');
    });
    window.addEventListener('dragover', (ev) => {
        if (dragIdx >= 0 || bgPopOpen || !hasFiles(ev)) return;
        ev.preventDefault();
        els.dropMask.classList.remove('hidden');
    });
    window.addEventListener('dragleave', (ev) => {
        if (dragIdx >= 0) return;
        if (!ev.relatedTarget) els.dropMask.classList.add('hidden');
    });
    window.addEventListener('drop', (ev) => {
        els.dropMask.classList.add('hidden');
        if (dragIdx >= 0 || bgPopOpen) return;
        if (!hasFiles(ev)) return;
        ev.preventDefault();
        if (ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files.length) {
            addFiles(ev.dataTransfer.files);
        }
    });

    window.addEventListener('keydown', (ev) => {
        if (ev.key === 'Escape') {
            if (otherPopOpen) { closeOtherPop(); return; }
            if (bgPopOpen) { closeBgPop(); return; }
            if (state.mode === 'frame') {
                if (frameSel) { frameSel = null; render(); }
                else if (state.tool === 'adjust' && state.adjFrame) { state.adjFrame = null; render(); }
                return;
            }
            if (state.mode === 'fill' && state.tool === 'adjust' && state.adjFree) { state.adjFree = null; render(); return; }
            return;
        }
        const tag = ev.target && ev.target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        const isDel = ev.key === 'Delete' || ev.key === 'Backspace';
        if (state.mode === 'frame' && state.tool === 'edit' && isDel) {
            if (frameSel) {
                ev.preventDefault();
                deleteFrameSelection();
            }
            return;
        }
        const dirs = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
        const dir = dirs[ev.key];
        if (!dir || !layoutCache) return;
        const step = ev.shiftKey ? 16 : 3;
        const contain = state.fill === 'contain';
        if (state.mode === 'frame') {
            if (state.tool !== 'adjust' || !state.adjFrame || state.adjFrame.rid == null) return;
            const r = layoutCache.frame.regions[state.adjFrame.rid];
            if (!r) return;
            nudgeObj(state.adjFrame, state.adjFrame.item.w, state.adjFrame.item.h, r.w, r.h, dir[0] * step, dir[1] * step, contain);
            ev.preventDefault();
            render();
            return;
        }
        if (state.mode === 'fill') {
            if (state.tool !== 'adjust' || !state.adjFree) return;
            const cp = freeComponents().find(c => c.fill === state.adjFree);
            if (!cp) return;
            const bx = freeCompBox(cp);
            nudgeObj(state.adjFree, state.adjFree.item.w, state.adjFree.item.h, bx.w, bx.h, dir[0] * step, dir[1] * step, contain);
            ev.preventDefault();
            render();
            return;
        }
        if (state.sel < 0 || state.sel >= state.items.length) return;
        const c = layoutCache.cells[state.sel], it = state.items[state.sel];
        if (!c || !it) return;
        nudgeObj(it, it.w, it.h, c.w, c.h, dir[0] * step, dir[1] * step, contain);
        ev.preventDefault();
        render();
    });

    // ------------------------------------------------------------------
    // 背景弹层
    // ------------------------------------------------------------------
    function openBgPop() {
        bgPopOpen = true;
        els.bgMask.classList.remove('hidden');
        els.bgPop.classList.remove('hidden');
        syncBgPop();
    }
    function closeBgPop() {
        bgPopOpen = false;
        els.bgMask.classList.add('hidden');
        els.bgPop.classList.add('hidden');
    }
    els.bgBtn.addEventListener('click', () => { if (bgPopOpen) closeBgPop(); else openBgPop(); });
    els.bgClose.addEventListener('click', closeBgPop);
    els.bgMask.addEventListener('click', closeBgPop);
    els.bgPop.addEventListener('click', (ev) => {
        const sw = ev.target.closest('.swatch[data-bg]');
        if (sw) {
            const v = sw.dataset.bg;
            if (v === 'transparent') state.bgTransparent = true;
            else { state.bgTransparent = false; state.bgColor = v; }
            render();
            return;
        }
        const veil = ev.target.closest('.swatch[data-veil]');
        if (veil) {
            state.veilColor = veil.dataset.veil;
            if (state.veilAlpha <= 0) state.veilAlpha = 0.35;
            render();
        }
    });
    els.bgCustom.addEventListener('input', () => {
        state.bgColor = els.bgCustom.value;
        state.bgTransparent = false;
        render();
    });
    els.bgPickBtn.addEventListener('click', () => els.bgFileInput.click());
    els.bgFileInput.addEventListener('change', async () => {
        const f = els.bgFileInput.files && els.bgFileInput.files[0];
        els.bgFileInput.value = '';
        if (!f) return;
        try {
            const r = await window.ImageCodec.decodeFile(f);
            state.bgImg = { source: r.source, w: r.width, h: r.height };
            state.bgName = f.name;
            render();
        } catch (e) { /* 无法识别的图片忽略 */ }
    });
    els.bgClearImg.addEventListener('click', () => {
        state.bgImg = null;
        state.bgName = '';
        render();
    });
    els.bgBlurRange.addEventListener('input', () => {
        state.bgBlur = Number(els.bgBlurRange.value);
        els.bgBlurVal.textContent = state.bgBlur;
        render();
    });
    els.veilCustom.addEventListener('input', () => {
        state.veilColor = els.veilCustom.value;
        if (state.veilAlpha <= 0) state.veilAlpha = 0.35;
        render();
    });
    els.veilRange.addEventListener('input', () => {
        state.veilAlpha = Number(els.veilRange.value) / 100;
        els.veilVal.textContent = els.veilRange.value + '%';
        render();
    });

    // ------------------------------------------------------------------
    // 导出
    // ------------------------------------------------------------------
    function stamp() {
        const d = new Date();
        const p = (v) => String(v).padStart(2, '0');
        return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
    }

    function exportImage() {
        if (!layoutCache || !state.items.length) return;
        const W = layoutCache.width, H = layoutCache.height;
        const cv = document.createElement('canvas');
        cv.width = W;
        cv.height = H;
        const ctx = cv.getContext('2d');
        const flatten = (state.format === 'jpg' && state.bgTransparent);
        if (flatten) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, W, H);
            const saved = state.bgTransparent;
            state.bgTransparent = true;
            drawCollage(ctx, layoutCache, { showSel: false, guides: false });
            state.bgTransparent = saved;
        } else {
            drawCollage(ctx, layoutCache, { showSel: false, guides: false });
        }
        const fmt = state.format;
        const mime = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp' }[fmt] || 'image/png';
        const ext = fmt === 'jpg' ? 'jpg' : fmt;
        cv.toBlob((blob) => {
            if (!blob) return;
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `拼图_${stamp()}.${ext}`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 3000);
        }, mime, fmt === 'png' ? undefined : 0.95);
    }

    // ------------------------------------------------------------------
    // 事件绑定
    // ------------------------------------------------------------------
    function closeOtherPop() {
        otherPopOpen = false;
        els.otherPop.classList.add('hidden');
    }
    function setMode(mode) {
        closeOtherPop();
        state.mode = mode;
        frameSel = null; frameDrag = null; freeDrag = null; fillDrag = null; panDrag = null; frameHover = -1;
        state.adjFree = null;
        state.adjFrame = null;
        if (state.mode === 'fill' || state.mode === 'frame') {
            if (state.sel < 0 || state.sel >= state.items.length) state.sel = 0;
        }
        render();
        renderStrip();
    }
    els.modeSeg.addEventListener('click', (ev) => {
        const b = ev.target.closest('button[data-mode]');
        if (!b) return;
        setMode(b.dataset.mode);
    });
    els.otherBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        otherPopOpen = !otherPopOpen;
        els.otherPop.classList.toggle('hidden', !otherPopOpen);
    });
    els.otherPop.addEventListener('click', (ev) => {
        const b = ev.target.closest('button[data-mode]');
        if (!b) return;
        setMode(b.dataset.mode);
    });
    window.addEventListener('pointerdown', (ev) => {
        if (!otherPopOpen) return;
        if (ev.target === els.otherBtn || els.otherBtn.contains(ev.target)) return;
        if (els.otherPop.contains(ev.target)) return;
        closeOtherPop();
    });
    els.toolSeg.addEventListener('click', (ev) => {
        const b = ev.target.closest('button[data-tool]');
        if (!b) return;
        state.tool = b.dataset.tool;
        frameSel = null; frameDrag = null; freeDrag = null; fillDrag = null; panDrag = null; frameHover = -1;
        render();
    });
    els.colsSeg.addEventListener('click', (ev) => {
        const b = ev.target.closest('button[data-cols]');
        if (!b) return;
        state.cols = Number(b.dataset.cols);
        render();
    });
    els.densSeg.addEventListener('click', (ev) => {
        const b = ev.target.closest('button[data-cols]');
        if (!b) return;
        const nc = Number(b.dataset.cols);
        if (nc === state.freeCols) return;
        const old = freeGrid();
        state.freeCols = nc;
        const g = freeGrid();
        state.freeCells = scaleFreeCells(old.cols, old.rows, g.cols, g.rows);
        render();
    });
    els.freeClear.addEventListener('click', () => {
        state.freeCells = new Map();
        state.adjFree = null;
        render();
    });
    els.addH.addEventListener('click', () => addFrameLine('h'));
    els.addV.addEventListener('click', () => addFrameLine('v'));
    els.frameDel.addEventListener('click', deleteFrameSelection);
    els.frameClear.addEventListener('click', () => {
        state.frame.lines = [];
        state.frameFills = [];
        state.adjFrame = null;
        frameSel = null;
        frameDrag = null;
        frameHover = -1;
        render();
    });
    els.formatSeg.addEventListener('click', (ev) => {
        const b = ev.target.closest('button[data-format]');
        if (!b) return;
        state.format = b.dataset.format;
        syncUI();
    });
    els.fillSeg.addEventListener('click', (ev) => {
        const b = ev.target.closest('button[data-fill]');
        if (!b) return;
        state.fill = b.dataset.fill;
        render();
    });
    els.gapRange.addEventListener('input', () => {
        state.gap = Number(els.gapRange.value);
        els.gapVal.textContent = state.gap;
        render();
    });
    // 竖屏手机：滑条缩放当前选中的图（以选框中心为不动点）
    els.zoomRange.addEventListener('input', () => {
        const t = adjustTarget();
        if (!t) return;
        const z0 = t.obj.zoom || 1;
        const z1 = clamp(Math.pow(10, Number(els.zoomRange.value) / 100), 1, 10);
        if (Math.abs(z1 - z0) < 1e-4) return;
        if (zoomFillAt(t.obj, t.obj.item.w, t.obj.item.h, t.bw, t.bh, t.bw / 2, t.bh / 2, z1 / z0, t.contain)) render();
        else syncUI();
    });
    if (portraitZoomMQ.addEventListener) portraitZoomMQ.addEventListener('change', () => syncUI());

    els.radiusRange.addEventListener('input', () => {
        state.radius = Number(els.radiusRange.value);
        els.radiusVal.textContent = state.radius;
        render();
    });

    function applySize(w, h) {
        let W = parseInt(String(w), 10), H = parseInt(String(h), 10);
        let changed = false;
        const oldFree = freeGrid();
        if (isFinite(W) && W >= 16 && W <= 16384) { W = Math.round(W); if (W !== state.width) { state.width = W; changed = true; } }
        if (isFinite(H) && H >= 16 && H <= 16384) { H = Math.round(H); if (H !== state.height) { state.height = H; changed = true; } }
        if (!changed) return;
        const g2 = freeGrid();
        if (state.freeCells.size && (g2.cols !== oldFree.cols || g2.rows !== oldFree.rows)) {
            state.freeCells = scaleFreeCells(oldFree.cols, oldFree.rows, g2.cols, g2.rows);
        }
        render();
    }
    els.wInput.addEventListener('input', () => applySize(els.wInput.value, state.height));
    els.hInput.addEventListener('input', () => applySize(state.width, els.hInput.value));
    els.wInput.addEventListener('blur', () => { els.wInput.value = state.width; });
    els.hInput.addEventListener('blur', () => { els.hInput.value = state.height; });

    els.exportBtn.addEventListener('click', exportImage);
    els.clearBtn.addEventListener('click', () => {
        state.items = [];
        state.sel = -1;
        state.freeCells = new Map();
        state.frame.lines = [];
        state.frameFills = [];
        state.adjFree = null;
        state.adjFrame = null;
        frameSel = null;
        frameDrag = null;
        frameHover = -1;
        panDrag = null;
        freeDrag = null;
        fillDrag = null;
        dragIdx = -1;
        closeBgPop();
        renderStrip();
        render();
    });
    els.addBtn.addEventListener('click', () => els.fileInput.click());
    els.emptyPick.addEventListener('click', () => els.fileInput.click());
    els.fileInput.addEventListener('change', () => {
        const files = Array.from(els.fileInput.files || []);
        els.fileInput.value = '';
        if (files.length) addFiles(files);
    });
    window.addEventListener('resize', () => {
        if (layoutCache) fitPreview();
    });

    syncUI();
    render();
})();