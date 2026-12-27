/* app.js — 界面与交互：图片格式互转 + 全局设置（参考图统一比例/分辨率、保存格式）+ 单张裁剪微调 */
(function () {
    'use strict';

    const C = window.ImageCodec;
    const $ = function (id) { return document.getElementById(id); };

    const els = {
        app: $('app'),
        dropZone: $('dropZone'),
        workspace: $('workspace'),
        fileList: $('fileList'),
        clearBtn: $('clearBtn'),
        gsToggle: $('gsToggle'),
        gsSummary: $('gsSummary'),
        gsModal: $('gsModal'),
        gsClose: $('gsClose'),
        gsDone: $('gsDone'),
        refPickBtn: $('refPickBtn'),
        refModal: $('refModal'),
        refClose: $('refClose'),
        refDrop: $('refDrop'),
        refPickFile: $('refPickFile'),
        refInput: $('refInput'),
        targetSeg: $('targetSeg'),
        fitSeg: $('fitSeg'),
        fitField: $('fitField'),
        formatSeg: $('formatSeg'),
        qualityField: $('qualityField'),
        qualityRange: $('qualityRange'),
        qualityVal: $('qualityVal'),
        sizeField: $('sizeField'),
        cwInput: $('cwInput'),
        chInput: $('chInput'),
        gwInput: $('gwInput'),
        ghInput: $('ghInput'),
        sizeHint: $('sizeHint'),
        origImg: $('origImg'),
        origBody: $('origBody'),
        origMeta: $('origMeta'),
        origEmpty: $('origEmpty'),
        cropLayer: $('cropLayer'),
        cropBox: $('cropBox'),
        cropReset: $('cropReset'),
        resImg: $('resImg'),
        resMeta: $('resMeta'),
        resEmpty: $('resEmpty'),
        resTitle: $('resTitle'),
        statusText: $('statusText'),
        downloadOne: $('downloadOne'),
        downloadAll: $('downloadAll'),
        fileInput: $('fileInput'),
        dirInput: $('dirInput'),
        dragMask: $('dragMask'),
    };

    const DEFAULT_CROP = { u: 0.5, v: 0.5, zoom: 1 };

    const state = {
        format: 'webp',
        quality: 90,
        width: '',               // 全局宽高：比例模式取它的比例，分辨率模式取它的数值；随时可改
        height: '',
        unify: 'none',            // none 不统一（各张用自己的宽高）| ratio 比例（各张按自己分辨率算出各自的宽高）| resolution 分辨率（各张 = 全局宽高）
        fit: 'cover',             // cover 裁剪填满 | contain 留白完整（仅比例/分辨率模式）
        gsOpen: false,            // 全局设置卡片是否打开（点「全局设置」按钮弹出，关闭后逐张微调）
        refOpen: false,           // 选择参考弹层是否打开（只用来把某张图的宽高填进全局设置）
        items: [],
        selectedId: null,
        seq: 0,
        runToken: 0,
        timer: null,
        decodeRunning: false,
        busy: false,
        zipping: false,
        progressText: '',
    };

    let flashTimer = null;
    const collator = new Intl.Collator('zh-CN', { numeric: true, sensitivity: 'base' });

    // ------------------------------------------------------------------
    // 小工具
    // ------------------------------------------------------------------
    function getSelectedItem() {
        return state.items.find(function (it) { return it.id === state.selectedId; }) || null;
    }

    function globalSize() {
        return { w: parseInt(state.width, 10) || 0, h: parseInt(state.height, 10) || 0 };
    }

    // 这张卡自己的裁剪框（每张图独立，微调优先于全局设置）
    function cropOf(it) {
        if (!it.crop) it.crop = { u: DEFAULT_CROP.u, v: DEFAULT_CROP.v, zoom: DEFAULT_CROP.zoom };
        return it.crop;
    }

    // 这张卡自己的宽高（it.ow / it.oh）；it.manual = 用户手动改过、不再跟全局模式自动变
    function ownSize(it) {
        if (!it) return { w: '', h: '' };
        return { w: it.ow || '', h: it.oh || '' };
    }

    // 比例模式：按原图自己的分辨率 + 全局宽高比，算出这张图对应的宽高（不放大）
    function ratioDims(sw, sh, r, contain) {
        const imgR = sw / sh;
        if (Math.abs(imgR - r) < 1e-7) return { w: sw, h: sh };
        if (contain) {
            if (imgR > r) return { w: sw, h: Math.max(1, Math.round(sw / r)) };
            return { w: Math.max(1, Math.round(sh * r)), h: sh };
        }
        if (imgR > r) return { w: Math.max(1, Math.round(sh * r)), h: sh };
        return { w: sw, h: Math.max(1, Math.round(sw / r)) };
    }

    // 全局模式给某张图算出的初始宽高（不统一 / 没填全局宽高 / 没解码 → 空）
    function autoSizeFor(it) {
        if (state.unify === 'none' || !it || !it.width || !it.height) return { w: '', h: '' };
        const g = globalSize();
        if (!(g.w > 0 && g.h > 0)) return { w: '', h: '' };
        if (state.unify === 'resolution') return { w: String(g.w), h: String(g.h) };
        const d = ratioDims(it.width, it.height, g.w / g.h, state.fit === 'contain');
        return { w: String(d.w), h: String(d.h) };
    }

    // 把全局模式（比例 / 分辨率）套到所有图片上：每张图各自编辑区的宽高重新算一遍
    function applySizeModeToAll() {
        state.items.forEach(function (it) {
            it.manual = false;
            const d = autoSizeFor(it);
            it.ow = d.w;
            it.oh = d.h;
        });
    }

    // 全局宽高 / 填充变了：没手动改过的图跟着重算，手动改过的保持自己的
    function refreshAutoSizes() {
        if (state.unify === 'none') return;
        state.items.forEach(function (it) {
            if (it.manual) return;
            const d = autoSizeFor(it);
            it.ow = d.w;
            it.oh = d.h;
        });
    }

    // 这张图当前走哪种尺寸来源：manual（自己的宽高）| ratio | resolution
    function sizeModeFor(it) {
        if (state.unify === 'none') return 'manual';
        if (it && it.manual) return 'manual';
        const g = globalSize();
        if (!(g.w > 0 && g.h > 0)) return 'manual';
        return state.unify;
    }

    // 当前设置下这张图的输出宽高比（0 = 不做比例裁剪）
    function cropAspectFor(it) {
        const mode = sizeModeFor(it);
        const g = globalSize();
        if (mode === 'ratio' || mode === 'resolution') {
            if (state.fit === 'contain') return 0;
            return g.w / g.h;
        }
        const own = ownSize(it);
        const w = parseInt(own.w, 10) || 0;
        const h = parseInt(own.h, 10) || 0;
        if (w > 0 && h > 0) return w / h;
        if (state.format === 'ico' && !w && !h) return 1;
        return 0;
    }

    function cropActiveFor(it) {
        return !!it && cropAspectFor(it) > 0;
    }

    // 每张图生成自己的处理参数：自己的宽高 / 全局比例 / 全局分辨率 + 这张图的裁剪微调
    function optsFor(it) {
        const mode = sizeModeFor(it);
        const cm = cropAspectFor(it) > 0;
        const c = cm ? cropOf(it) : DEFAULT_CROP;
        const base = {
            format: state.format,
            quality: state.quality,
            cropMode: cm,
            cropU: c.u,
            cropV: c.v,
            cropZoom: c.zoom,
        };
        if (mode === 'ratio' || mode === 'resolution') {
            const g = globalSize();
            base.width = 0;
            base.height = 0;
            base.unify = mode;
            base.fit = state.fit;
            base.refW = g.w;
            base.refH = g.h;
            return base;
        }
        base.width = parseInt(it.ow, 10) || 0;
        base.height = parseInt(it.oh, 10) || 0;
        base.unify = 'none';
        base.fit = 'cover';
        base.refW = 0;
        base.refH = 0;
        return base;
    }

    function sigFor(it) {
        return JSON.stringify(optsFor(it));
    }

    function cropAdjusted(it) {
        if (!it || !it.crop) return false;
        const c = it.crop;
        return c.zoom > 1.0001 || Math.abs(c.u - 0.5) > 0.002 || Math.abs(c.v - 0.5) > 0.002;
    }

    function formatBytes(bytes) {
        if (bytes == null) return '—';
        if (bytes < 1024) return bytes + ' B';
        const units = ['KB', 'MB', 'GB'];
        let value = bytes / 1024;
        let i = 0;
        while (value >= 1024 && i < units.length - 1) {
            value /= 1024;
            i++;
        }
        return (value >= 100 ? value.toFixed(0) : value.toFixed(1)) + ' ' + units[i];
    }

    function gcd(a, b) {
        while (b) {
            const t = b;
            b = a % b;
            a = t;
        }
        return a || 1;
    }

    function ratioText(w, h) {
        const g = gcd(w, h);
        const rw = Math.round(w / g);
        const rh = Math.round(h / g);
        if (rw <= 64 && rh <= 64) return rw + ':' + rh;
        return (w / h).toFixed(2) + ':1';
    }

    function dimLabel(result) {
        if (result.multiIco) return '多尺寸 16–256';
        return result.width + '×' + result.height;
    }

    function escapeHtml(str) {
        return String(str).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    function pad2(n) {
        return n < 10 ? '0' + n : String(n);
    }

    // ------------------------------------------------------------------
    // 列表与预览
    // ------------------------------------------------------------------
    function rowMeta(it) {
        if (it.status === 'decoding') return '读取中…';
        if (it.status === 'error') return it.error || '无法读取';
        const inDim = it.width + '×' + it.height;
        const fresh = it.result && it.result.sig === sigFor(it);
        if (fresh) {
            if (it.busy) return inDim + ' · 处理中…';
            const same = !it.result.multiIco && it.result.width === it.width && it.result.height === it.height;
            if (same) return inDim + ' · ' + formatBytes(it.result.size);
            return inDim + ' → ' + dimLabel(it.result) + ' · ' + formatBytes(it.result.size);
        }
        if (it.error) return it.error;
        if (it.busy) return inDim + ' · 处理中…';
        if (state.busy) return inDim + ' · 等待处理…';
        return inDim + ' · ' + formatBytes(it.size);
    }

    function rowFresh(it) {
        return !!(it.result && it.result.sig === sigFor(it));
    }

    function refreshRow(it) {
        const row = els.fileList.querySelector('.item[data-id="' + it.id + '"]');
        if (!row) return;
        row.classList.toggle('active', it.id === state.selectedId);
        row.classList.toggle('error', !!it.error && !it.busy);

        const meta = row.querySelector('.item-meta');
        if (meta) {
            meta.textContent = rowMeta(it);
            meta.title = meta.textContent;
        }
    }

    function refreshAllRows() {
        const items = state.items;
        for (let i = 0; i < items.length; i++) refreshRow(items[i]);
    }

    function renderList() {
        els.fileList.innerHTML = '';
        state.items.forEach(function (it) {
            const row = document.createElement('div');
            row.className = 'item';
            row.dataset.id = it.id;
            row.innerHTML =
                '<img class="thumb" alt="" draggable="false">' +
                '<div class="item-main">' +
                '  <div class="item-name"></div>' +
                '  <div class="item-meta"></div>' +
                '</div>' +
                '<div class="item-ops">' +
                '  <button type="button" class="icon-btn del" data-act="del" title="移除">×</button>' +
                '</div>';
            const img = row.querySelector('.thumb');
            if (it.srcUrl) {
                img.src = it.srcUrl;
            } else {
                img.style.visibility = 'hidden';
            }
            const nameEl = row.querySelector('.item-name');
            nameEl.textContent = it.name;
            nameEl.title = it.relPath || it.name;
            els.fileList.appendChild(row);
            refreshRow(it);
        });
    }

    function updatePreview() {
        const it = getSelectedItem();
        const fmt = C.OUTPUT_FORMATS[state.format];

        if (!it) {
            els.origImg.classList.add('hidden');
            els.origImg.removeAttribute('src');
            els.origEmpty.classList.remove('hidden');
            els.origEmpty.textContent = state.items.length ? '请选择一张图片' : '导入图片开始';
            els.origMeta.textContent = '';
            els.resTitle.textContent = '结果 · ' + fmt.label;
            els.resImg.classList.add('hidden');
            els.resImg.removeAttribute('src');
            els.resEmpty.classList.remove('hidden');
            els.resEmpty.textContent = '';
            els.resMeta.textContent = '';
            layoutCropOverlay();
            return;
        }

        // 原图
        if (it.srcUrl) {
            if (els.origImg.getAttribute('src') !== it.srcUrl) els.origImg.src = it.srcUrl;
            els.origImg.classList.remove('hidden');
            els.origEmpty.classList.add('hidden');
            els.origMeta.textContent = it.width + '×' + it.height + ' · ' + formatBytes(it.size);
        } else {
            els.origImg.classList.add('hidden');
            els.origImg.removeAttribute('src');
            els.origEmpty.classList.remove('hidden');
            els.origEmpty.textContent = it.status === 'decoding' ? '读取中…' : (it.error || '无法预览');
            els.origMeta.textContent = '';
        }

        // 结果
        els.resTitle.textContent = '结果 · ' + fmt.label;
        const fresh = it.result && it.result.sig === sigFor(it);
        if (fresh) {
            if (els.resImg.getAttribute('src') !== it.result.previewUrl) els.resImg.src = it.result.previewUrl;
            els.resImg.classList.remove('hidden');
            els.resEmpty.classList.add('hidden');
            els.resMeta.textContent = dimLabel(it.result) + ' · ' + formatBytes(it.result.size);
        } else {
            els.resImg.classList.add('hidden');
            els.resImg.removeAttribute('src');
            els.resEmpty.classList.remove('hidden');
            let msg = '等待处理';
            if (it.status === 'decoding') msg = '读取中…';
            else if (it.status === 'error') msg = it.error || '无法读取';
            else if (it.error) msg = it.error;
            else if (it.busy) msg = '处理中…';
            else if (state.busy) msg = '等待处理…';
            els.resEmpty.textContent = msg;
            els.resEmpty.classList.toggle('error-text', !!(it.error || it.status === 'error'));
            els.resMeta.textContent = '';
        }
        layoutCropOverlay();
    }

    // ------------------------------------------------------------------
    // 原图上的自由裁剪框（类似 PS 裁剪：拖动移动、拖四角或滚轮缩放、方向键微调）
    // ------------------------------------------------------------------
    const cropUI = { drag: null, timer: null };

    function clampUnit(v) {
        return Math.min(1, Math.max(0, v));
    }

    // 选中图片当前的裁剪几何（不处于裁剪状态时返回 null）
    function currentCropGeom() {
        const it = getSelectedItem();
        if (!it || !it.source || !it.width || !it.height) return null;
        const aspect = cropAspectFor(it);
        if (!(aspect > 0)) return null;
        const c = cropOf(it);
        const rect = C.cropRect(it.width, it.height, aspect, c.u, c.v, c.zoom);
        return { it: it, aspect: aspect, rect: rect, crop: c };
    }

    // 选中这张图的提示：比例 / 分辨率模式由全局算，手动改过或选不统一就按自己的宽高算
    function hintTextNow() {
        const it = getSelectedItem();
        const mode = sizeModeFor(it);
        const g = globalSize();
        if (mode === 'ratio') {
            return '比例 ' + ratioText(g.w, g.h) + (state.fit === 'contain' ? ' · 留白' : ' · 裁剪');
        }
        if (mode === 'resolution') {
            return '分辨率 ' + g.w + '×' + g.h + (state.fit === 'contain' ? ' · 留白' : ' · 裁剪');
        }
        if (it && !it.manual && state.unify !== 'none') return '先填全局宽高';
        const w = parseInt(it && it.ow, 10) || 0;
        const h = parseInt(it && it.oh, 10) || 0;
        if (state.format === 'ico' && !w && !h) return '留空 = 多尺寸 16–256';
        if (w && h) return cropAdjusted(it) ? '自由裁剪' : '居中裁剪';
        if (w) return '按宽等比';
        if (h) return '按高等比';
        return '留空 = 原图';
    }

    // 主行尺寸框 = 当前这张图自己的宽高（比例/分辨率模式下是全局算出来的初始值）
    function syncSizeInputs() {
        const it = getSelectedItem();
        const own = ownSize(it);
        if (document.activeElement !== els.cwInput) els.cwInput.value = own.w;
        if (document.activeElement !== els.chInput) els.chInput.value = own.h;
        els.cwInput.placeholder = '宽';
        els.chInput.placeholder = '高';
    }

    function renderSizeHint() {
        els.sizeHint.textContent = hintTextNow();
        els.gsSummary.textContent = gsSummaryText();
        layoutCropOverlay();
    }

    // 把裁剪层对齐到原图实际显示区域
    function layoutCropOverlay() {
        const it = getSelectedItem();
        const active = !!it && it.status === 'ready' && !!it.srcUrl && cropActiveFor(it);
        const img = els.origImg;
        if (!active) {
            els.cropLayer.classList.add('hidden');
            els.cropReset.classList.add('hidden');
            return;
        }
        if (img.classList.contains('hidden') || !img.complete || !img.naturalWidth) {
            els.cropLayer.classList.add('hidden');
            els.cropReset.classList.add('hidden');
            return;
        }
        const bodyRect = els.origBody.getBoundingClientRect();
        const r = img.getBoundingClientRect();
        if (!r.width || !r.height) {
            els.cropLayer.classList.add('hidden');
            return;
        }
        els.cropLayer.classList.remove('hidden');
        els.cropLayer.style.left = (r.left - bodyRect.left) + 'px';
        els.cropLayer.style.top = (r.top - bodyRect.top) + 'px';
        els.cropLayer.style.width = r.width + 'px';
        els.cropLayer.style.height = r.height + 'px';
        els.cropReset.classList.toggle('hidden', !cropAdjusted(it));
        updateCropBox();
    }

    // 根据这张图的裁剪框（crop.u / v / zoom）重画裁剪框与原图标题上的读数
    function updateCropBox() {
        const g = currentCropGeom();
        if (!g) return;
        const it = g.it;
        const rect = g.rect;
        const lw = els.cropLayer.clientWidth;
        const lh = els.cropLayer.clientHeight;
        if (!lw || !lh) return;
        const sx = lw / it.width;
        const sy = lh / it.height;
        els.cropBox.style.left = (rect.sx * sx) + 'px';
        els.cropBox.style.top = (rect.sy * sy) + 'px';
        els.cropBox.style.width = Math.max(10, rect.sw * sx) + 'px';
        els.cropBox.style.height = Math.max(10, rect.sh * sy) + 'px';
        let text = it.width + '×' + it.height + ' · 裁剪框 ' + Math.round(rect.sw) + '×' + Math.round(rect.sh);
        if (g.crop.zoom > 1.0001) text += ' · ' + (Math.round(g.crop.zoom * 100) / 100).toFixed(2) + '×';
        els.origMeta.textContent = text;
        els.origMeta.title = cropAdjusted(it) ? '本张已手动调整裁剪（双击裁剪框或点 ↺ 复位）' : '本张为居中裁剪（拖动框微调本张）';
    }

    function queueCropProcess() {
        clearTimeout(cropUI.timer);
        cropUI.timer = setTimeout(function () {
            cropUI.timer = null;
            scheduleProcess(0);
        }, 150);
    }

    function cropChangedLive() {
        const it = getSelectedItem();
        els.cropReset.classList.toggle('hidden', !cropAdjusted(it));
        els.sizeHint.textContent = hintTextNow();
        updateCropBox();
        queueCropProcess();
    }

    // 只复位当前选中这张图的裁剪框，其它图不受影响
    function resetCrop() {
        clearTimeout(cropUI.timer);
        cropUI.timer = null;
        const it = getSelectedItem();
        if (!cropAdjusted(it)) {
            els.cropReset.classList.add('hidden');
            return;
        }
        it.crop = { u: 0.5, v: 0.5, zoom: 1 };
        layoutCropOverlay();
        els.sizeHint.textContent = hintTextNow();
        scheduleProcess(0);
    }

    // 以裁剪框中心为轴缩放（滚轮 / +/- 键），只改当前这张图
    function zoomCropAroundCenter(newZoom) {
        const it = getSelectedItem();
        if (!it || !it.source) return;
        const aspect = cropAspectFor(it);
        if (!(aspect > 0)) return;
        const c = cropOf(it);
        const cur = C.cropRect(it.width, it.height, aspect, c.u, c.v, c.zoom);
        const base = C.cropRect(it.width, it.height, aspect, 0.5, 0.5, 1);
        const cx = cur.sx + cur.sw / 2;
        const cy = cur.sy + cur.sh / 2;
        const z = Math.min(C.MAX_CROP_ZOOM, Math.max(1, newZoom));
        const nw = base.sw / z;
        const nh = base.sh / z;
        const fx = it.width - nw;
        const fy = it.height - nh;
        let left = cx - nw / 2;
        let top = cy - nh / 2;
        left = Math.min(Math.max(0, left), Math.max(0, fx));
        top = Math.min(Math.max(0, top), Math.max(0, fy));
        c.zoom = z;
        c.u = fx > 0.0001 ? left / fx : 0.5;
        c.v = fy > 0.0001 ? top / fy : 0.5;
    }

    function bindCropBoxEvents() {
        const box = els.cropBox;

        box.addEventListener('pointerdown', function (e) {
            if (e.button !== 0) return;
            const g = currentCropGeom();
            if (!g) return;
            const handle = e.target.closest ? e.target.closest('.crop-handle') : null;
            box.classList.add('dragging');
            cropUI.drag = {
                id: g.it.id,
                pointerId: e.pointerId,
                mode: handle ? 'resize' : 'move',
                dir: handle ? handle.dataset.dir : '',
                startX: e.clientX,
                startY: e.clientY,
                lw: els.cropLayer.clientWidth,
                lh: els.cropLayer.clientHeight,
                sw: g.it.width,
                sh: g.it.height,
                aspect: g.aspect,
                rect: { sx: g.rect.sx, sy: g.rect.sy, sw: g.rect.sw, sh: g.rect.sh },
                baseW: g.rect.baseW,
                startU: g.crop.u,
                startV: g.crop.v,
                startZoom: g.crop.zoom,
                moved: false,
            };
            try { box.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
            e.preventDefault();
            e.stopPropagation();
            try { box.focus({ preventScroll: true }); } catch (err2) { /* ignore */ }
        });

        box.addEventListener('pointermove', function (e) {
            const d = cropUI.drag;
            if (!d || d.pointerId !== e.pointerId) return;
            const dxs = (e.clientX - d.startX) * (d.sw / d.lw);
            const dys = (e.clientY - d.startY) * (d.sh / d.lh);
            if (Math.abs(e.clientX - d.startX) + Math.abs(e.clientY - d.startY) > 1) d.moved = true;
            // 只动开始拖动时选中的那一张图
            const target = state.items.find(function (x) { return x.id === d.id; });
            if (!target || target.id !== state.selectedId) {
                cropUI.drag = null;
                box.classList.remove('dragging');
                return;
            }
            const tc = cropOf(target);

            if (d.mode === 'move') {
                const cur = C.cropRect(d.sw, d.sh, d.aspect, d.startU, d.startV, d.startZoom);
                const fx = d.sw - cur.sw;
                const fy = d.sh - cur.sh;
                tc.u = fx > 0.0001 ? clampUnit(d.startU + dxs / fx) : 0.5;
                tc.v = fy > 0.0001 ? clampUnit(d.startV + dys / fy) : 0.5;
            } else {
                // 拖角缩放：对角固定不动，裁剪框保持目标宽高比
                const signX = d.dir.indexOf('e') >= 0 ? 1 : -1;
                const signY = d.dir.indexOf('s') >= 0 ? 1 : -1;
                const ax = signX > 0 ? d.rect.sx : d.rect.sx + d.rect.sw;
                const ay = signY > 0 ? d.rect.sy : d.rect.sy + d.rect.sh;
                // 指针当前落在原图上的坐标（从被拖的那个角算起）
                const curX = (signX > 0 ? d.rect.sx + d.rect.sw : d.rect.sx) + dxs;
                const curY = (signY > 0 ? d.rect.sy + d.rect.sh : d.rect.sy) + dys;
                const limX = signX > 0 ? d.sw - ax : ax;
                const limY = signY > 0 ? d.sh - ay : ay;
                const maxW = Math.max(1, Math.min(limX, limY * d.aspect));
                const minW = Math.min(maxW, Math.max(6, d.baseW / C.MAX_CROP_ZOOM));
                const wantW = Math.max(signX > 0 ? curX - ax : ax - curX, (signY > 0 ? curY - ay : ay - curY) * d.aspect);
                const newW = Math.min(maxW, Math.max(minW, wantW));
                const newH = newW / d.aspect;
                const left = signX > 0 ? ax : ax - newW;
                const top = signY > 0 ? ay : ay - newH;
                const fx = d.sw - newW;
                const fy = d.sh - newH;
                tc.zoom = Math.min(C.MAX_CROP_ZOOM, Math.max(1, d.baseW / newW));
                tc.u = fx > 0.0001 ? clampUnit(left / fx) : 0.5;
                tc.v = fy > 0.0001 ? clampUnit(top / fy) : 0.5;
            }
            cropChangedLive();
        });

        const endDrag = function (e) {
            const d = cropUI.drag;
            if (!d) return;
            if (e && e.pointerId !== undefined && e.pointerId !== d.pointerId) return;
            cropUI.drag = null;
            box.classList.remove('dragging');
            try { box.releasePointerCapture(d.pointerId); } catch (err) { /* ignore */ }
            if (d.moved) {
                clearTimeout(cropUI.timer);
                cropUI.timer = null;
                const made = state.items.find(function (x) { return x.id === d.id; });
                els.cropReset.classList.toggle('hidden', !cropAdjusted(made));
                els.sizeHint.textContent = hintTextNow();
                scheduleProcess(0);
            }
        };
        box.addEventListener('pointerup', endDrag);
        box.addEventListener('pointercancel', endDrag);

        box.addEventListener('dblclick', function (e) {
            e.preventDefault();
            resetCrop();
        });

        // 滚轮缩放（以裁剪框中心为轴），只改当前这张图
        els.cropLayer.addEventListener('wheel', function (e) {
            const g = currentCropGeom();
            if (!g) return;
            e.preventDefault();
            const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
            zoomCropAroundCenter(g.crop.zoom * factor);
            cropChangedLive();
        }, { passive: false });

        // 方向键微调位置（按住 Shift 一次 10 像素），+ / - 缩放，只改当前这张图
        box.addEventListener('keydown', function (e) {
            const it = getSelectedItem();
            if (!it || !it.source || !cropActiveFor(it)) return;
            const step = e.shiftKey ? 10 : 1;
            let dx = 0, dy = 0, zoom = 0;
            if (e.key === 'ArrowLeft') dx = -step;
            else if (e.key === 'ArrowRight') dx = step;
            else if (e.key === 'ArrowUp') dy = -step;
            else if (e.key === 'ArrowDown') dy = step;
            else if (e.key === '+' || e.key === '=') zoom = 1;
            else if (e.key === '-' || e.key === '_') zoom = -1;
            else return;
            e.preventDefault();
            const c = cropOf(it);
            if (zoom) {
                zoomCropAroundCenter(c.zoom * (zoom > 0 ? 1.1 : 1 / 1.1));
            } else {
                const g = currentCropGeom();
                if (!g) return;
                const fx = it.width - g.rect.sw;
                const fy = it.height - g.rect.sh;
                if (fx > 0.0001 && dx) c.u = clampUnit(c.u + dx / fx);
                if (fy > 0.0001 && dy) c.v = clampUnit(c.v + dy / fy);
            }
            cropChangedLive();
        });

        els.cropReset.addEventListener('click', function (e) {
            e.stopPropagation();
            resetCrop();
        });
    }

    function gsSummaryText() {
        const fmtLabel = C.OUTPUT_FORMATS[state.format].label;
        if (state.unify !== 'none') {
            const g = globalSize();
            const tail = state.fit === 'contain' ? ' · 留白' : '';
            if (!(g.w > 0 && g.h > 0)) return fmtLabel + ' · ' + (state.unify === 'resolution' ? '分辨率' : '比例') + ' · 待填宽高';
            const head = state.unify === 'resolution'
                ? g.w + '×' + g.h
                : ratioText(g.w, g.h);
            return fmtLabel + ' · ' + head + tail;
        }
        return fmtLabel;
    }

    // 全局设置卡片：按钮弹出，关闭后再逐张调整
    function openGs() {
        if (!state.items.length) return;
        state.gsOpen = true;
        syncSettingsUI();
        try { els.gsClose.focus({ preventScroll: true }); } catch (e) {}
    }

    function closeGs() {
        if (!state.gsOpen) return;
        state.gsOpen = false;
        syncSettingsUI();
        try { els.gsToggle.focus({ preventScroll: true }); } catch (e) {}
    }

    // 选择参考弹层：拖入/选一张外部图片，只把宽高填进全局设置
    function openRefPick() {
        state.refOpen = true;
        els.refModal.classList.remove('hidden');
        els.refDrop.classList.remove('over');
        try { els.refClose.focus({ preventScroll: true }); } catch (e) {}
    }

    function closeRefPick() {
        if (!state.refOpen) return;
        state.refOpen = false;
        els.refModal.classList.add('hidden');
        els.refDrop.classList.remove('over');
        try { els.refPickBtn.focus({ preventScroll: true }); } catch (e) {}
    }

    // 读取参考图片的宽高 → 填进全局设置 → 结束（不保存参考图，不参与其它设定）
    function applyRefFile(file) {
        if (!file) return;
        const done = function (w, h) {
            if (!(w > 0 && h > 0)) {
                flashStatus('无法读取参考图片');
                return;
            }
            state.width = String(w);
            state.height = String(h);
            state.refOpen = false;
            els.refModal.classList.add('hidden');
            refreshAutoSizes();
            syncSettingsUI();
            updatePreview();
            updateActions();
            scheduleProcess(0);
            flashStatus('已填入 ' + w + '×' + h);
        };
        const fail = function () { flashStatus('无法读取参考图片'); };
        if (typeof createImageBitmap === 'function') {
            createImageBitmap(file).then(function (bmp) {
                const w = bmp.width;
                const h = bmp.height;
                try { bmp.close(); } catch (e) { /* ignore */ }
                done(w, h);
            }, fail);
        } else {
            const url = URL.createObjectURL(file);
            const img = new Image();
            img.onload = function () {
                done(img.naturalWidth, img.naturalHeight);
                URL.revokeObjectURL(url);
            };
            img.onerror = function () {
                fail();
                URL.revokeObjectURL(url);
            };
            img.src = url;
        }
    }

    // 统一刷新设置区（卡片开关、高亮、尺寸框、提示）
    function syncSettingsUI() {
        els.gsModal.classList.toggle('hidden', !state.gsOpen);
        els.gsToggle.classList.toggle('open', state.gsOpen);
        els.gsSummary.textContent = gsSummaryText();

        Array.prototype.forEach.call(els.targetSeg.querySelectorAll('button[data-target]'), function (btn) {
            btn.classList.toggle('active', btn.dataset.target === state.unify);
        });
        els.fitField.classList.toggle('hidden', state.unify === 'none');
        Array.prototype.forEach.call(els.fitSeg.querySelectorAll('button[data-fit]'), function (btn) {
            btn.classList.toggle('active', btn.dataset.fit === state.fit);
        });
        Array.prototype.forEach.call(els.formatSeg.querySelectorAll('button[data-format]'), function (btn) {
            btn.classList.toggle('active', btn.dataset.format === state.format);
        });
        els.qualityField.classList.toggle('hidden', !C.OUTPUT_FORMATS[state.format].lossy);

        // 全局宽高始终可改；参考图只负责一次性填入这里的数值
        if (document.activeElement !== els.gwInput) els.gwInput.value = state.width;
        if (document.activeElement !== els.ghInput) els.ghInput.value = state.height;
        // 主行尺寸框 = 当前这张图各自的宽高
        els.cwInput.disabled = false;
        els.chInput.disabled = false;
        syncSizeInputs();
        renderSizeHint();
    }

    function updateStatus() {
        const total = state.items.length;
        if (!total) {
            els.statusText.textContent = '就绪';
            return;
        }
        const decoding = state.items.filter(function (it) { return it.status === 'decoding'; }).length;
        if (decoding) {
            els.statusText.textContent = '读取中… ' + (total - decoding) + '/' + total;
            return;
        }
        if (state.busy) {
            els.statusText.textContent = state.progressText || '处理中…';
            return;
        }
        const ready = state.items.filter(function (it) { return !!it.source; });
        if (!ready.length) {
            els.statusText.textContent = '没有可用图片';
            return;
        }
        const results = ready.filter(rowFresh).length;
        const failed = state.items.filter(function (it) { return !!it.error; }).length;
        els.statusText.textContent = '已生成 ' + results + ' / ' + ready.length + ' 张' +
            (failed ? ' · ' + failed + ' 张失败' : '');
    }

    function updateActions() {
        const sel = getSelectedItem();
        const selFresh = !!(sel && rowFresh(sel));
        els.downloadOne.disabled = !selFresh || state.busy || state.zipping;
        els.downloadOne.textContent = '下载 ' + C.OUTPUT_FORMATS[state.format].label;

        const freshCount = state.items.filter(rowFresh).length;
        els.downloadAll.classList.toggle('hidden', state.items.length <= 1);
        els.downloadAll.disabled = freshCount === 0 || state.busy || state.zipping;
        els.downloadAll.textContent = state.zipping ? '打包中…' : '下载全部 ZIP (' + freshCount + ')';
    }

    function renderAll() {
        const has = state.items.length > 0;
        els.dropZone.classList.toggle('hidden', has);
        els.workspace.classList.toggle('hidden', !has);
        syncSettingsUI();
        renderList();
        updatePreview();
        updateStatus();
        updateActions();
    }

    // ------------------------------------------------------------------
    // 图片导入
    // ------------------------------------------------------------------
    function itemKey(file, relPath) {
        return (relPath || file.name) + '|' + file.size + '|' + file.lastModified;
    }

    function addFileRecords(records) {
        const existing = new Set(state.items.map(function (it) { return itemKey(it.file, it.relPath); }));
        const seen = new Set();
        const accepted = [];
        for (let i = 0; i < records.length; i++) {
            const rec = records[i];
            const file = rec.file;
            if (!file) continue;
            if (!C.isImageFile(file.name, file.type)) continue;
            const relPath = rec.relPath || file.webkitRelativePath || file.name;
            const key = itemKey(file, relPath);
            if (existing.has(key) || seen.has(key)) continue;
            seen.add(key);
            accepted.push({ file: file, relPath: relPath });
        }
        if (!accepted.length) {
            flashStatus('没有新的图片');
            return;
        }
        accepted.sort(function (a, b) { return collator.compare(a.relPath, b.relPath); });

        const wasEmpty = state.items.length === 0;
        accepted.forEach(function (rec) {
            state.items.push({
                id: 'i' + (++state.seq),
                file: rec.file,
                name: rec.file.name,
                relPath: rec.relPath,
                size: rec.file.size,
                status: 'decoding',
                error: '',
                source: null,
                width: 0,
                height: 0,
                srcUrl: '',
                result: null,
                busy: false,
                _started: false,
                crop: { u: DEFAULT_CROP.u, v: DEFAULT_CROP.v, zoom: DEFAULT_CROP.zoom },
                ow: '',   // 这张图自己的宽高（不统一时默认留空 = 原图；比例/分辨率模式由全局算出初始值）
                oh: '',
                manual: state.unify === 'none', // true = 自己的宽高，不跟全局模式自动变
            });
        });
        if (wasEmpty) {
            state.selectedId = state.items[0].id;
        } else if (!getSelectedItem()) {
            state.selectedId = state.items[0].id;
        }
        renderAll();
        decodePending();
    }

    async function decodePending() {
        if (state.decodeRunning) return;
        state.decodeRunning = true;
        try {
            while (true) {
                const pending = state.items.filter(function (it) { return it.status === 'decoding' && !it._started; });
                if (!pending.length) break;
                let idx = 0;
                const worker = async function () {
                    while (idx < pending.length) {
                        const it = pending[idx++];
                        it._started = true;
                        let decoded = null;
                        try {
                            decoded = await C.decodeFile(it.file);
                            if (state.items.indexOf(it) === -1) {
                                if (decoded.source && typeof decoded.source.close === 'function') {
                                    try { decoded.source.close(); } catch (e) { /* ignore */ }
                                }
                                continue;
                            }
                            it.source = decoded.source;
                            it.width = decoded.width;
                            it.height = decoded.height;
                            it.srcUrl = decoded.previewBlob ? URL.createObjectURL(decoded.previewBlob) : URL.createObjectURL(it.file);
                            it.status = 'ready';
                            it.error = '';
                            // 全局比例/分辨率模式下，按这张图自己的分辨率算初始宽高
                            if (!it.manual) {
                                const d = autoSizeFor(it);
                                it.ow = d.w;
                                it.oh = d.h;
                            }
                        } catch (err) {
                            if (state.items.indexOf(it) === -1) continue;
                            it.status = 'error';
                            it.error = (err && err.message) ? err.message : '无法读取';
                        }
                        refreshRow(it);
                        if (it.id === state.selectedId) updatePreview();
                        updateStatus();
                        updateActions();
                    }
                };
                await Promise.all([worker(), worker(), worker(), worker()]);
                if (state.items.some(function (it) { return it.status === 'decoding' && !it._started; })) continue;
                break;
            }
        } finally {
            state.decodeRunning = false;
        }
        if (!state.items.length) return;
        refreshAllRows();
        syncSettingsUI();
        updatePreview();
        updateStatus();
        updateActions();
        scheduleProcess(0);
    }

    function releaseItem(it) {
        if (it.srcUrl) {
            try { URL.revokeObjectURL(it.srcUrl); } catch (e) { /* ignore */ }
            it.srcUrl = '';
        }
        if (it.result && it.result.previewUrl) {
            try { URL.revokeObjectURL(it.result.previewUrl); } catch (e) { /* ignore */ }
        }
        it.result = null;
        if (it.source && typeof it.source.close === 'function') {
            try { it.source.close(); } catch (e) { /* ignore */ }
        }
        it.source = null;
    }

    function resetWorkspace() {
        clearTimeout(cropUI.timer);
        cropUI.timer = null;
        cropUI.drag = null;
        state.runToken++;
        clearTimeout(state.timer);
        state.timer = null;
        state.busy = false;
        state.zipping = false;
        state.progressText = '';
        state.items = [];
        state.selectedId = null;
        state.gsOpen = false;
        els.gsModal.classList.add('hidden');
        state.refOpen = false;
        els.refModal.classList.add('hidden');
        els.fileList.innerHTML = '';
        els.workspace.classList.add('hidden');
        els.dropZone.classList.remove('hidden');
        els.dragMask.classList.add('hidden');
        els.statusText.textContent = '就绪';
    }

    function removeItem(id) {
        const idx = state.items.findIndex(function (it) { return it.id === id; });
        if (idx === -1) return;
        const it = state.items[idx];
        state.items.splice(idx, 1);
        releaseItem(it);
        if (state.selectedId === id) {
            const next = state.items[idx] || state.items[idx - 1] || null;
            state.selectedId = next ? next.id : null;
        }
        if (!state.items.length) {
            resetWorkspace();
            return;
        }
        renderAll();
        scheduleProcess(0);
    }

    function clearAll() {
        state.items.forEach(releaseItem);
        resetWorkspace();
    }

    // ------------------------------------------------------------------
    // 批量处理（每张图按自己的全局设置 + 自己的裁剪框分别调度）
    // ------------------------------------------------------------------
    function hasPendingWork() {
        return state.items.some(function (it) {
            return it.status === 'ready' && it.source && !(it.result && it.result.sig === sigFor(it));
        });
    }

    function scheduleProcess(delay) {
        const hasReady = state.items.some(function (it) { return it.status === 'ready' && it.source; });
        // 避免输入框失焦触发的 change 把按钮短暂禁用、吞掉紧随其后的点击
        if (hasReady && state.timer === null && !state.busy && !hasPendingWork()) return;
        const token = ++state.runToken;
        clearTimeout(state.timer);
        state.busy = true;
        state.progressText = '处理中…';
        updatePreview();
        updateStatus();
        updateActions();
        refreshAllRows();
        state.timer = setTimeout(function () {
            state.timer = null;
            runProcess(token);
        }, typeof delay === 'number' ? delay : 180);
    }

    async function runProcess(token) {
        if (token !== state.runToken) return;
        const ready = state.items.filter(function (it) { return it.status === 'ready' && it.source; });
        if (!ready.length) {
            state.busy = false;
            state.progressText = '';
            updateStatus();
            updateActions();
            return;
        }

        // 当前选中的图片优先处理，预览更快刷新
        const ordered = ready.slice().sort(function (a, b) {
            return (a.id === state.selectedId ? -1 : 0) - (b.id === state.selectedId ? -1 : 0);
        });
        const need = ordered.filter(function (it) { return !(it.result && it.result.sig === sigFor(it)); });
        if (!need.length) {
            state.busy = false;
            state.progressText = '';
            refreshAllRows();
            updatePreview();
            updateStatus();
            updateActions();
            return;
        }

        state.busy = true;
        const total = ordered.length;
        let done = total - need.length;
        state.progressText = '处理中 ' + done + '/' + total + '…';
        els.statusText.textContent = state.progressText;
        refreshAllRows();
        updatePreview();
        updateActions();

        for (let i = 0; i < ordered.length; i++) {
            const it = ordered[i];
            if (token !== state.runToken) return;
            const sig = sigFor(it);
            if (it.result && it.result.sig === sig) {
                it.busy = false;
                continue;
            }
            it.busy = true;
            it.error = '';
            refreshRow(it);
            if (it.id === state.selectedId) updatePreview();

            try {
                const out = await C.processImage(it, optsFor(it));
                if (token !== state.runToken) return;
                // 处理期间参数又变了（例如又拖了这张图的裁剪框 / 换了格式）：这次结果作废，等下一轮
                if (sigFor(it) !== sig) {
                    it.busy = false;
                    refreshRow(it);
                    if (it.id === state.selectedId) updatePreview();
                    continue;
                }
                if (it.result && it.result.previewUrl) {
                    try { URL.revokeObjectURL(it.result.previewUrl); } catch (e) { /* ignore */ }
                }
                it.result = {
                    sig: sig,
                    blob: out.blob,
                    previewUrl: URL.createObjectURL(out.previewBlob || out.blob),
                    width: out.width,
                    height: out.height,
                    multiIco: out.multiIco,
                    size: out.blob.size,
                    format: state.format,
                };
                it.busy = false;
                it.error = '';
            } catch (err) {
                if (token !== state.runToken) return;
                if (it.result && it.result.previewUrl) {
                    try { URL.revokeObjectURL(it.result.previewUrl); } catch (e) { /* ignore */ }
                }
                it.result = null;
                it.busy = false;
                it.error = (err && err.message) ? err.message : '处理失败';
            }

            done++;
            state.progressText = '处理中 ' + done + '/' + total + '…';
            els.statusText.textContent = state.progressText;
            refreshRow(it);
            if (it.id === state.selectedId) updatePreview();
            updateActions();

            // 让出主线程，连续处理大图时界面仍可响应
            await new Promise(function (resolve) { setTimeout(resolve, 0); });
            if (token !== state.runToken) return;
        }

        if (token !== state.runToken) return;
        state.busy = false;
        state.progressText = '';
        refreshAllRows();
        updatePreview();
        updateStatus();
        updateActions();
    }

    // ------------------------------------------------------------------
    // 下载
    // ------------------------------------------------------------------
    function outputFileName(it, fmtKey, used) {
        const fmt = C.OUTPUT_FORMATS[fmtKey] || C.OUTPUT_FORMATS[state.format];
        let base = (it.name || 'image').replace(/\.[^.]+$/, '') || 'image';
        base = base.replace(/[\\/:*?"<>|]/g, '_');
        let name = base + '.' + fmt.ext;
        if (used) {
            let n = 2;
            while (used.has(name)) {
                name = base + ' (' + n + ').' + fmt.ext;
                n++;
            }
            used.add(name);
        }
        return name;
    }

    function triggerDownload(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
    }

    function downloadOneItem(id) {
        if (state.busy || state.zipping) return;
        const it = state.items.find(function (x) { return x.id === id; });
        if (!it || !rowFresh(it)) return;
        const name = outputFileName(it, it.result.format);
        triggerDownload(it.result.blob, name);
        flashStatus('已下载 ' + name);
    }

    async function downloadAllZip() {
        if (state.busy || state.zipping) return;
        const items = state.items.filter(rowFresh);
        if (!items.length) return;
        state.zipping = true;
        updateActions();
        try {
            const used = new Set();
            const files = items.map(function (it) {
                return { name: outputFileName(it, it.result.format, used), blob: it.result.blob };
            });
            const zip = await C.createZip(files);
            const d = new Date();
            const stamp = '' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) +
                '-' + pad2(d.getHours()) + pad2(d.getMinutes());
            const zipName = '图片转换_' + state.format + '_' + stamp + '.zip';
            triggerDownload(zip, zipName);
            flashStatus('已下载 ZIP（' + files.length + ' 张）');
        } catch (err) {
            flashStatus('打包失败：' + ((err && err.message) || '未知错误'));
        } finally {
            state.zipping = false;
            updateActions();
        }
    }

    function flashStatus(text) {
        els.statusText.textContent = text;
        clearTimeout(flashTimer);
        flashTimer = setTimeout(function () {
            flashTimer = null;
            updateStatus();
        }, 2200);
    }

    // ------------------------------------------------------------------
    // 交互事件
    // ------------------------------------------------------------------
    function selectItem(id) {
        if (state.selectedId === id) return;
        state.selectedId = id;
        const rows = els.fileList.querySelectorAll('.item');
        Array.prototype.forEach.call(rows, function (row) {
            row.classList.toggle('active', row.dataset.id === id);
        });
        updatePreview();
        syncSizeInputs();
        renderSizeHint();
        updateActions();
    }

    // 主行尺寸框：只改当前这张选中的图（it.ow / it.oh），手动改过就不再跟全局模式变
    function bindItemSizeInput(el, key) {
        el.addEventListener('input', function () {
            const it = getSelectedItem();
            if (!it) return;
            it.manual = true;
            it[key] = el.value.trim();
            renderSizeHint();
            scheduleProcess(320);
        });
        el.addEventListener('change', function () {
            const it = getSelectedItem();
            if (!it) return;
            it.manual = true;
            if (el.value.trim() !== '') {
                let v = parseInt(el.value, 10);
                if (!(v >= 1)) v = 1;
                if (v > 16384) v = 16384;
                el.value = String(v);
                it[key] = el.value;
            } else {
                it[key] = '';
            }
            syncSizeInputs();
            renderSizeHint();
            scheduleProcess(0);
        });
        el.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
                el.blur();
                scheduleProcess(0);
            }
        });
    }

    // 全局宽高：比例/分辨率模式的依据，随时可改；改了之后没手动改过的图会重新算
    function bindNumberInput(el, key) {
        el.addEventListener('input', function () {
            state[key] = el.value.trim();
            refreshAutoSizes();
            syncSizeInputs();
            renderSizeHint();
            scheduleProcess(320);
        });
        el.addEventListener('change', function () {
            if (el.value.trim() !== '') {
                let v = parseInt(el.value, 10);
                if (!(v >= 1)) v = 1;
                if (v > 16384) v = 16384;
                el.value = String(v);
                state[key] = el.value;
            } else {
                state[key] = '';
            }
            refreshAutoSizes();
            syncSizeInputs();
            renderSizeHint();
            scheduleProcess(0);
        });
        el.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
                el.blur();
                scheduleProcess(0);
            }
        });
    }

    function openPicker(input) {
        input.value = '';
        input.click();
    }

    function bindEvents() {
        // 选择按钮
        Array.prototype.forEach.call(document.querySelectorAll('[data-pick]'), function (btn) {
            btn.addEventListener('click', function (e) {
                e.stopPropagation();
                openPicker(btn.dataset.pick === 'dir' ? els.dirInput : els.fileInput);
            });
        });

        els.dropZone.addEventListener('click', function (e) {
            if (e.target.closest('button')) return;
            openPicker(els.fileInput);
        });

        els.fileInput.addEventListener('change', function () {
            const files = Array.from(els.fileInput.files || []);
            if (files.length) {
                addFileRecords(files.map(function (f) {
                    return { file: f, relPath: f.webkitRelativePath || f.name };
                }));
            }
            els.fileInput.value = '';
        });

        els.dirInput.addEventListener('change', function () {
            const files = Array.from(els.dirInput.files || []);
            if (files.length) {
                addFileRecords(files.map(function (f) {
                    return { file: f, relPath: f.webkitRelativePath || f.name };
                }));
            }
            els.dirInput.value = '';
        });

        els.clearBtn.addEventListener('click', clearAll);

        // 列表操作
        els.fileList.addEventListener('click', function (e) {
            const row = e.target.closest('.item');
            if (!row) return;
            const id = row.dataset.id;
            const actBtn = e.target.closest('[data-act]');
            if (actBtn) {
                e.stopPropagation();
                const act = actBtn.dataset.act;
                if (act === 'del') removeItem(id);
                return;
            }
            selectItem(id);
        });

        // 全局设置：点按钮弹出卡片，关闭后回到画布逐张微调
        els.gsToggle.addEventListener('click', openGs);
        els.gsClose.addEventListener('click', closeGs);
        els.gsDone.addEventListener('click', closeGs);
        els.gsModal.addEventListener('click', function (e) {
            if (e.target === els.gsModal) closeGs();
        });

        // 选择参考：点按钮弹出拖放页，只把宽高填进全局设置，填完即结束
        els.refPickBtn.addEventListener('click', openRefPick);
        els.refClose.addEventListener('click', closeRefPick);
        els.refModal.addEventListener('click', function (e) {
            if (e.target === els.refModal) closeRefPick();
        });
        els.refPickFile.addEventListener('click', function (e) {
            e.stopPropagation();
            openPicker(els.refInput);
        });
        els.refInput.addEventListener('change', function () {
            const f = (els.refInput.files || [])[0];
            els.refInput.value = '';
            if (f) applyRefFile(f);
        });
        ['dragenter', 'dragover'].forEach(function (type) {
            els.refDrop.addEventListener(type, function (e) {
                e.preventDefault();
                e.stopPropagation();
                if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
                els.refDrop.classList.add('over');
            });
        });
        els.refDrop.addEventListener('dragleave', function (e) {
            e.stopPropagation();
            els.refDrop.classList.remove('over');
        });
        els.refDrop.addEventListener('drop', function (e) {
            e.preventDefault();
            e.stopPropagation();
            els.refDrop.classList.remove('over');
            const f = e.dataTransfer && e.dataTransfer.files ? e.dataTransfer.files[0] : null;
            if (f) applyRefFile(f);
        });

        document.addEventListener('keydown', function (e) {
            if (e.key !== 'Escape') return;
            if (state.refOpen) {
                e.preventDefault();
                e.stopPropagation();
                closeRefPick();
            } else if (state.gsOpen) {
                e.preventDefault();
                e.stopPropagation();
                closeGs();
            }
        }, true);

        // 保存格式
        els.formatSeg.addEventListener('click', function (e) {
            const btn = e.target.closest('button[data-format]');
            if (!btn) return;
            if (state.format === btn.dataset.format) return;
            state.format = btn.dataset.format;
            syncSettingsUI();
            updatePreview();
            updateActions();
            scheduleProcess(0);
        });

        // 质量
        els.qualityRange.addEventListener('input', function () {
            state.quality = parseInt(els.qualityRange.value, 10) || 90;
            els.qualityVal.textContent = String(state.quality);
            syncSettingsUI();
            scheduleProcess(260);
        });
        els.qualityRange.addEventListener('change', function () {
            scheduleProcess(0);
        });

        // 主行尺寸：只改当前这张图
        bindItemSizeInput(els.cwInput, 'ow');
        bindItemSizeInput(els.chInput, 'oh');
        // 全局设置卡片里的基础宽高：作用于所有没单独改过的图
        bindNumberInput(els.gwInput, 'width');
        bindNumberInput(els.ghInput, 'height');

        // 全局设置：统一（不统一 / 比例 / 分辨率）
        els.targetSeg.addEventListener('click', function (e) {
            const btn = e.target.closest('button[data-target]');
            if (!btn) return;
            const next = btn.dataset.target;
            if (state.unify === next && next === 'none') return;
            state.unify = next;
            if (next === 'none') {
                // 不统一：每张图各自独立，保留当前宽高
                state.items.forEach(function (it) { it.manual = true; });
            } else {
                // 比例 / 分辨率：所有图片各自编辑区的宽高按全局重新算一遍（再点一次也会重算）
                applySizeModeToAll();
            }
            syncSettingsUI();
            updatePreview();
            updateActions();
            scheduleProcess(0);
        });

        // 全局设置：填充（裁剪 / 留白）
        els.fitSeg.addEventListener('click', function (e) {
            const btn = e.target.closest('button[data-fit]');
            if (!btn || state.fit === btn.dataset.fit) return;
            state.fit = btn.dataset.fit;
            refreshAutoSizes();
            syncSettingsUI();
            updatePreview();
            scheduleProcess(0);
        });

        // 下载
        els.downloadOne.addEventListener('click', function () {
            const sel = getSelectedItem();
            if (sel) downloadOneItem(sel.id);
        });
        els.downloadAll.addEventListener('click', downloadAllZip);

        // 原图裁剪框：拖动 / 缩放 / 键盘微调 / 复位
        bindCropBoxEvents();
        els.origImg.addEventListener('load', layoutCropOverlay);
        window.addEventListener('resize', layoutCropOverlay);
        if (typeof ResizeObserver !== 'undefined') {
            new ResizeObserver(function () { layoutCropOverlay(); }).observe(els.origBody);
        }

        // 全窗口拖入
        let dragDepth = 0;
        window.addEventListener('dragenter', function (e) {
            if (state.refOpen) return;
            if (!dragHasPayload(e)) return;
            e.preventDefault();
            dragDepth++;
            els.dragMask.classList.remove('hidden');
        });
        window.addEventListener('dragover', function (e) {
            if (state.refOpen) {
                e.preventDefault();
                return;
            }
            if (!dragHasPayload(e)) return;
            e.preventDefault();
            if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
        });
        window.addEventListener('dragleave', function (e) {
            if (state.refOpen) return;
            if (!dragHasPayload(e)) return;
            dragDepth = Math.max(0, dragDepth - 1);
            if (dragDepth === 0) els.dragMask.classList.add('hidden');
        });
        window.addEventListener('drop', function (e) {
            // 选择参考弹层开着时，拖到别处也只拦下，不当成导入
            if (state.refOpen) {
                e.preventDefault();
                return;
            }
            if (!e.dataTransfer) return;
            // 拖到页面任何位置都拦下，避免浏览器直接打开/下载被拖入的文件
            e.preventDefault();
            dragDepth = 0;
            els.dragMask.classList.add('hidden');
            handleDrop(e.dataTransfer);
        });
    }

    // 拖入的内容里是否有文件，或来自网页/其他程序的图片链接
    function dragHasPayload(e) {
        const dt = e.dataTransfer;
        if (!dt || !dt.types) return false;
        for (let i = 0; i < dt.types.length; i++) {
            const t = dt.types[i];
            if (t === 'Files' || t === 'text/uri-list') return true;
        }
        return false;
    }

    // 注意：dataTransfer 里的大部分内容只在 drop 事件的同步阶段可读，
    // 所以这里先把文件和条目全部取出来，再慢慢异步读目录。
    async function handleDrop(dt) {
        const plainFiles = dt.files ? Array.from(dt.files) : [];
        const entries = [];
        if (dt.items) {
            for (let i = 0; i < dt.items.length; i++) {
                const item = dt.items[i];
                if (item.kind !== 'file') continue;
                let entry = null;
                try {
                    entry = typeof item.webkitGetAsEntry === 'function' ? item.webkitGetAsEntry() : null;
                } catch (err) {
                    entry = null;
                }
                if (entry) entries.push(entry);
            }
        }
        const uri = readDroppedUri(dt);

        const records = [];
        const seen = new Set();
        const pushRec = function (file, relPath) {
            if (!file) return;
            if (!C.isImageFile(file.name, file.type)) return;
            const rp = relPath || file.webkitRelativePath || file.name;
            const key = rp + '|' + file.size + '|' + file.lastModified;
            if (seen.has(key)) return;
            seen.add(key);
            records.push({ file: file, relPath: rp });
        };

        // 1) dt.files：文件管理器 / 桌面 / 聊天软件拖出来的普通文件都在这里，最可靠
        plainFiles.forEach(function (f) { pushRec(f, f.webkitRelativePath || f.name); });

        // 2) 目录条目递归读取（拖入文件夹时 dt.files 里只有文件夹本身，图片在条目里）
        for (let i = 0; i < entries.length; i++) {
            const walked = [];
            try {
                await walkEntry(entries[i], walked, '');
            } catch (err) { /* 单个条目读取失败不影响其它 */ }
            walked.forEach(function (rec) { pushRec(rec.file, rec.relPath); });
        }

        if (records.length) {
            addFileRecords(records);
            return;
        }

        // 3) 从网页或其他程序直接拖来的图片链接
        if (uri) {
            const file = await fetchDroppedImage(uri);
            if (file) {
                addFileRecords([{ file: file, relPath: file.name }]);
            } else {
                flashStatus('无法读取拖入的图片链接，请先保存到本地');
            }
            return;
        }
        flashStatus('没有找到图片');
    }

    function readDroppedUri(dt) {
        let list = '';
        try { list = dt.getData('text/uri-list') || ''; } catch (e) { list = ''; }
        const lines = list.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(function (s) {
            return s && s.charAt(0) !== '#';
        });
        if (lines.length) return lines[0];
        let html = '';
        try { html = dt.getData('text/html') || ''; } catch (e) { html = ''; }
        if (html) {
            const m = /<img[^>]+src\s*=\s*["']?([^"'\s>]+)/i.exec(html);
            if (m) return m[1];
        }
        return '';
    }

    async function fetchDroppedImage(uri) {
        try {
            const resp = await fetch(uri, { mode: 'cors', credentials: 'omit' });
            if (!resp.ok) return null;
            const blob = await resp.blob();
            if (!blob || !blob.size) return null;
            const type = blob.type || '';
            let name = '';
            // data: 链接没有文件名，直接用默认名
            if (!/^data:/i.test(uri)) {
                try {
                    const u = new URL(uri, location.href);
                    const seg = decodeURIComponent((u.pathname.split('/').pop() || ''));
                    if (seg) name = seg;
                } catch (e) { /* 用默认名 */ }
            }
            if (!name) name = '拖入的图片';
            if (!C.isImageFile(name, '')) {
                if (type.indexOf('image/') !== 0) return null;
                const extMap = {
                    'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif',
                    'image/bmp': '.bmp', 'image/avif': '.avif', 'image/tiff': '.tiff', 'image/x-icon': '.ico',
                    'image/vnd.microsoft.icon': '.ico',
                };
                name = (name.replace(/\.[^.]*$/, '') || '拖入的图片') + (extMap[type] || '.png');
            }
            return new File([blob], name, { type: type || 'application/octet-stream' });
        } catch (err) {
            return null;
        }
    }

    function walkEntry(entry, out, prefix) {
        return new Promise(function (resolve) {
            if (!entry) return resolve();
            if (entry.isFile) {
                let done = false;
                const finish = function () { if (!done) { done = true; resolve(); } };
                try {
                    entry.file(function (file) {
                        if (C.isImageFile(file.name, file.type)) {
                            out.push({ file: file, relPath: prefix + file.name });
                        }
                        finish();
                    }, finish);
                } catch (err) {
                    finish();
                }
            } else if (entry.isDirectory) {
                const reader = entry.createReader();
                const next = function () {
                    reader.readEntries(async function (batch) {
                        if (!batch || !batch.length) return resolve();
                        for (let i = 0; i < batch.length; i++) {
                            const sub = [];
                            try {
                                await walkEntry(batch[i], sub, prefix + entry.name + '/');
                            } catch (err) { /* 忽略单个条目 */ }
                            for (let j = 0; j < sub.length; j++) out.push(sub[j]);
                        }
                        next();
                    }, function () { resolve(); });
                };
                next();
            } else {
                resolve();
            }
        });
    }

    // ------------------------------------------------------------------
    // 初始化
    // ------------------------------------------------------------------
    function init() {
        els.qualityVal.textContent = String(state.quality);
        state.width = els.gwInput.value.trim();
        state.height = els.ghInput.value.trim();
        bindEvents();
        syncSettingsUI();
        updatePreview();
        updateStatus();
        updateActions();
    }

    init();
})();