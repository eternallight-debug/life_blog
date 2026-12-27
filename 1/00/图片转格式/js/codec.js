/* codec.js — 图片解码 / 变换 / 导出（WebP · PNG · JPG · TIFF · ICO）与 ZIP 打包 */
(function (global) {
    'use strict';

    const OUTPUT_FORMATS = {
        webp: { key: 'webp', label: 'WebP', ext: 'webp', mime: 'image/webp', lossy: true },
        png: { key: 'png', label: 'PNG', ext: 'png', mime: 'image/png', lossy: false },
        jpg: { key: 'jpg', label: 'JPG', ext: 'jpg', mime: 'image/jpeg', lossy: true },
        tiff: { key: 'tiff', label: 'TIFF', ext: 'tiff', mime: 'image/tiff', lossy: false },
        ico: { key: 'ico', label: 'ICO', ext: 'ico', mime: 'image/x-icon', lossy: false },
    };

    const INPUT_EXTS = new Set([
        'jpg', 'jpeg', 'jfif', 'png', 'apng', 'webp', 'gif', 'bmp', 'avif',
        'tif', 'tiff', 'ico',
    ]);

    const ICO_SIZES = [16, 32, 48, 64, 128, 256];
    const MAX_DIM = 16384;
    const MAX_PIXELS = 120000000;

    // ------------------------------------------------------------------
    // 基础工具
    // ------------------------------------------------------------------
    function extOf(name) {
        const m = /\.([^./\\]+)$/.exec(name || '');
        return m ? m[1].toLowerCase() : '';
    }

    function isImageFile(name, type) {
        if (INPUT_EXTS.has(extOf(name))) return true;
        if (type && type.indexOf('image/') === 0 && type.indexOf('svg') === -1) return true;
        return false;
    }

    function canvasToBlob(canvas, mime, quality) {
        return new Promise(function (resolve, reject) {
            try {
                canvas.toBlob(function (blob) {
                    if (!blob) {
                        reject(new Error('图片尺寸过大或编码失败'));
                        return;
                    }
                    resolve(blob);
                }, mime, quality);
            } catch (err) {
                reject(err);
            }
        });
    }

    async function tryCanvasToBlob(canvas, mime, quality) {
        try {
            return await canvasToBlob(canvas, mime, quality);
        } catch (err) {
            return null;
        }
    }

    // 生成小尺寸预览图（TIFF / ICO 浏览器不能直接显示，用这个统一预览）
    async function makePreviewBlob(canvas, maxSide, quality) {
        const max = maxSide || 1200;
        const w = canvas.width;
        const h = canvas.height;
        const scale = Math.min(1, max / w, max / h);
        let target = canvas;
        if (scale < 1) {
            target = document.createElement('canvas');
            target.width = Math.max(1, Math.round(w * scale));
            target.height = Math.max(1, Math.round(h * scale));
            const ctx = target.getContext('2d');
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(canvas, 0, 0, target.width, target.height);
        }
        let blob = await tryCanvasToBlob(target, 'image/webp', quality || 0.86);
        if (!blob || blob.type !== 'image/webp') {
            blob = await tryCanvasToBlob(target, 'image/png');
        }
        if (target !== canvas) {
            target.width = 1;
            target.height = 1;
        }
        return blob;
    }

    // ------------------------------------------------------------------
    // 解码
    // ------------------------------------------------------------------
    async function decodeViaImg(file) {
        const url = URL.createObjectURL(file);
        try {
            const img = new Image();
            img.decoding = 'async';
            await new Promise(function (resolve, reject) {
                img.onload = resolve;
                img.onerror = function () { reject(new Error('无法识别该图片')); };
                img.src = url;
            });
            const w = img.naturalWidth || img.width;
            const h = img.naturalHeight || img.height;
            if (!w || !h) throw new Error('图片尺寸无效');
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, w, h);
            return { source: canvas, width: w, height: h, previewBlob: null, isTiff: false };
        } finally {
            URL.revokeObjectURL(url);
        }
    }

    // EXIF / TIFF Orientation 1–8 方向校正
    function applyOrientation(src, w, h, ori) {
        if (ori <= 1 || ori > 8) return { data: src, width: w, height: h };
        const swap = ori >= 5;
        const dw = swap ? h : w;
        const dh = swap ? w : h;
        const dst = new Uint8Array(dw * dh * 4);
        for (let y = 0; y < dh; y++) {
            for (let x = 0; x < dw; x++) {
                let sx, sy;
                switch (ori) {
                    case 2: sx = w - 1 - x; sy = y; break;
                    case 3: sx = w - 1 - x; sy = h - 1 - y; break;
                    case 4: sx = x; sy = h - 1 - y; break;
                    case 5: sx = y; sy = x; break;
                    case 6: sx = y; sy = h - 1 - x; break;
                    case 7: sx = w - 1 - y; sy = h - 1 - x; break;
                    case 8: sx = w - 1 - y; sy = x; break;
                    default: sx = x; sy = y;
                }
                const si = (sy * w + sx) * 4;
                const di = (y * dw + x) * 4;
                dst[di] = src[si];
                dst[di + 1] = src[si + 1];
                dst[di + 2] = src[si + 2];
                dst[di + 3] = src[si + 3];
            }
        }
        return { data: dst, width: dw, height: dh };
    }

    async function decodeTiff(buffer) {
        const UTIF = global.UTIF;
        if (!UTIF) throw new Error('TIFF 解析组件未加载');
        let ifds;
        try {
            ifds = UTIF.decode(buffer);
        } catch (err) {
            throw new Error('TIFF 解析失败');
        }
        if (!ifds || !ifds.length) throw new Error('TIFF 解析失败');
        const page = ifds.find(function (d) { return d && d.t256 && d.t257; });
        if (!page) throw new Error('TIFF 中没有图像');
        try {
            UTIF.decodeImage(buffer, page, ifds);
        } catch (err) {
            throw new Error('TIFF 解码失败：' + (err && err.message ? err.message : '压缩方式不支持'));
        }
        if (!page.data) throw new Error('TIFF 解码失败');
        const w = page.width;
        const h = page.height;
        if (!w || !h) throw new Error('TIFF 尺寸无效');
        let rgba;
        try {
            rgba = UTIF.toRGBA8(page);
        } catch (err) {
            throw new Error('TIFF 颜色格式不支持');
        }
        if (!rgba || rgba.length < w * h * 4) throw new Error('TIFF 颜色格式不支持');

        const ori = page.t274 ? page.t274[0] : 1;
        const out = applyOrientation(rgba, w, h, ori);
        const canvas = document.createElement('canvas');
        canvas.width = out.width;
        canvas.height = out.height;
        const ctx = canvas.getContext('2d');
        const pixels = new Uint8ClampedArray(out.data.buffer, out.data.byteOffset, out.width * out.height * 4);
        ctx.putImageData(new ImageData(pixels, out.width, out.height), 0, 0);
        const previewBlob = await makePreviewBlob(canvas, 1400);
        return { source: canvas, width: out.width, height: out.height, previewBlob: previewBlob, isTiff: true };
    }

    async function decodeFile(file) {
        // 取前 4 字节判断 TIFF 魔数（II*\0 / MM\0*）
        let head = new Uint8Array(0);
        try {
            head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
        } catch (err) { /* ignore */ }
        const isTiff = (head[0] === 0x49 && head[1] === 0x49 && head[2] === 0x2a && head[3] === 0x00) ||
            (head[0] === 0x4d && head[1] === 0x4d && head[2] === 0x00 && head[3] === 0x2a);
        const isBigTiff = (head[0] === 0x49 && head[1] === 0x49 && head[2] === 0x2b && head[3] === 0x00) ||
            (head[0] === 0x4d && head[1] === 0x4d && head[2] === 0x00 && head[3] === 0x2b);
        if (isBigTiff) throw new Error('暂不支持 BigTIFF');
        if (isTiff) {
            const buffer = await file.arrayBuffer();
            return await decodeTiff(buffer);
        }
        try {
            const bitmap = await createImageBitmap(file);
            if (!bitmap.width || !bitmap.height) throw new Error('图片尺寸无效');
            return { source: bitmap, width: bitmap.width, height: bitmap.height, previewBlob: null, isTiff: false };
        } catch (err) {
            return await decodeViaImg(file);
        }
    }

    // ------------------------------------------------------------------
    // 尺寸计算
    // ------------------------------------------------------------------
    const MAX_CROP_ZOOM = 8;   // 裁剪框最紧可放大到最大裁剪框的 1/8

    function clamp01(v, fallback) {
        const n = Number(v);
        if (!isFinite(n)) return fallback == null ? 0.5 : fallback;
        return Math.min(1, Math.max(0, n));
    }

    // 裁剪框（原图像素坐标）：按目标宽高比 aspect 取最大矩形，再按 zoom 收紧，
    // u/v ∈ [0,1] 表示裁剪框在可移动范围里的位置（0=靠左/靠上，0.5=居中，1=靠右/靠下）
    function cropRect(sw, sh, aspect, u, v, zoom) {
        const r = (isFinite(aspect) && aspect > 0) ? aspect : sw / sh;
        let z = Number(zoom);
        if (!isFinite(z) || z < 1) z = 1;
        let baseW, baseH;
        if (sw / sh > r) {
            baseH = sh;
            baseW = sh * r;
        } else {
            baseW = sw;
            baseH = sw / r;
        }
        let cw = Math.max(1, Math.min(sw, baseW / z));
        let ch = Math.max(1, Math.min(sh, cw / r));
        cw = Math.min(sw, ch * r);
        const freeX = sw - cw;
        const freeY = sh - ch;
        return {
            sx: freeX * clamp01(u),
            sy: freeY * clamp01(v),
            sw: cw,
            sh: ch,
            baseW: baseW,
            baseH: baseH,
        };
    }

    function planOutput(sw, sh, opts) {
        const fmtKey = opts.format;
        const isIco = fmtKey === 'ico';
        // 只有会裁剪的输出才应用自定义裁剪框，其它情况一律按居中、不放大
        const cropMode = !!opts.cropMode;
        const cu = cropMode ? clamp01(opts.cropU) : 0.5;
        const cv = cropMode ? clamp01(opts.cropV) : 0.5;
        let cz = cropMode ? Number(opts.cropZoom) : 1;
        if (!isFinite(cz) || cz < 1) cz = 1;
        cz = Math.min(MAX_CROP_ZOOM, cz);
        let tw, th, fit = 'cover', multiIco = false;

        // 统一方式：'ratio' 按参考图比例 / 'resolution' 按参考图分辨率 / 其它 = 不统一（走手动宽高）
        const unifyType = opts.unify === 'ratio' || opts.unify === 'resolution'
            ? opts.unify
            : (opts.mode === 'unify' ? (opts.targetType === 'resolution' ? 'resolution' : 'ratio') : '');
        if (unifyType) {
            const rw = Number(opts.refW) || 0;
            const rh = Number(opts.refH) || 0;
            if (!rw || !rh) throw new Error('缺少参考图');
            const wantContain = opts.fit === 'contain';
            fit = wantContain ? 'contain' : 'cover';
            if (unifyType === 'resolution') {
                tw = rw;
                th = rh;
            } else {
                const r = rw / rh;
                const imgR = sw / sh;
                if (Math.abs(imgR - r) < 1e-7) {
                    tw = sw;
                    th = sh;
                } else if (fit === 'cover') {
                    // 裁剪填满：取不放大前提下的最大比例矩形
                    if (imgR > r) {
                        th = sh;
                        tw = Math.max(1, Math.round(sh * r));
                    } else {
                        tw = sw;
                        th = Math.max(1, Math.round(sw / r));
                    }
                } else {
                    // 留白完整：整张图放进去，另一边补白/透明
                    if (imgR > r) {
                        tw = sw;
                        th = Math.max(1, Math.round(sw / r));
                    } else {
                        th = sh;
                        tw = Math.max(1, Math.round(sh * r));
                    }
                }
            }
        } else {
            const cw = Number(opts.width) > 0 ? Math.round(Number(opts.width)) : 0;
            const ch = Number(opts.height) > 0 ? Math.round(Number(opts.height)) : 0;
            if (cw && ch) {
                tw = cw;
                th = ch;
            } else if (cw) {
                tw = cw;
                th = Math.max(1, Math.round(sh * cw / sw));
            } else if (ch) {
                th = ch;
                tw = Math.max(1, Math.round(sw * ch / sh));
            } else {
                tw = sw;
                th = sh;
                multiIco = isIco;
            }
        }

        if (isIco) {
            const maxSide = 256;
            if (multiIco) {
                tw = 256;
                th = 256;
            } else if (tw > maxSide || th > maxSide) {
                const s = maxSide / Math.max(tw, th);
                tw = Math.max(1, Math.round(tw * s));
                th = Math.max(1, Math.round(th * s));
            }
        }

        if (!(tw >= 1) || !(th >= 1)) throw new Error('目标尺寸无效');
        if (tw > MAX_DIM || th > MAX_DIM) throw new Error('目标尺寸过大（单边最多 ' + MAX_DIM + 'px）');
        if (tw * th > MAX_PIXELS) throw new Error('目标像素总量过大');
        return { tw: tw, th: th, fit: fit, multiIco: multiIco, cu: cu, cv: cv, cz: cz };
    }

    // 将 source 画到目标画布：fit='cover' 居中裁剪，fit='contain' 完整放入
    function renderCanvas(source, sw, sh, plan, format) {
        const tw = plan.tw;
        const th = plan.th;
        const canvas = document.createElement('canvas');
        canvas.width = tw;
        canvas.height = th;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        if (format === 'jpg') {
            // JPG 无透明通道，透明/留白处统一铺白
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, tw, th);
        }

        if (plan.fit === 'contain') {
            const s = Math.min(tw / sw, th / sh);
            const dw = sw * s;
            const dh = sh * s;
            ctx.drawImage(source, (tw - dw) / 2, (th - dh) / 2, dw, dh);
        } else if (tw === sw && th === sh) {
            ctx.drawImage(source, 0, 0);
        } else {
            // 裁剪填满：按目标宽高比取裁剪框，位置 / 大小由 cu / cv / cz 决定（默认居中、不放大）
            const rect = cropRect(sw, sh, tw / th, plan.cu, plan.cv, plan.cz);
            ctx.drawImage(source, rect.sx, rect.sy, rect.sw, rect.sh, 0, 0, tw, th);
        }
        return canvas;
    }

    // ------------------------------------------------------------------
    // TIFF 编码（8-bit RGB / RGBA，Deflate 压缩，不支持时退回不压缩）
    // ------------------------------------------------------------------
    const TIFF_TYPE_SIZE = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8 };

    function asciiBytes(str) {
        const out = new Uint8Array(str.length);
        for (let i = 0; i < str.length; i++) out[i] = str.charCodeAt(i) & 0xff;
        return out;
    }

    function tiffValueBytes(entry) {
        const total = entry.count * TIFF_TYPE_SIZE[entry.type];
        const bytes = new Uint8Array(total);
        const dv = new DataView(bytes.buffer);
        if (entry.type === 2) {
            bytes.set(entry.bytes);
        } else if (entry.type === 3) {
            for (let i = 0; i < entry.count; i++) dv.setUint16(i * 2, entry.vals[i], true);
        } else if (entry.type === 4) {
            for (let i = 0; i < entry.count; i++) dv.setUint32(i * 4, entry.vals[i] >>> 0, true);
        } else if (entry.type === 5) {
            for (let i = 0; i < entry.count; i++) {
                dv.setUint32(i * 8, entry.vals[i * 2], true);
                dv.setUint32(i * 8 + 4, entry.vals[i * 2 + 1], true);
            }
        }
        return bytes;
    }

    function encodeTiffCanvas(canvas) {
        const w = canvas.width;
        const h = canvas.height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        const img = ctx.getImageData(0, 0, w, h).data;
        const n = w * h;

        let hasAlpha = false;
        for (let i = 3; i < img.length; i += 4) {
            if (img[i] !== 255) { hasAlpha = true; break; }
        }

        let raw;
        if (hasAlpha) {
            raw = new Uint8Array(n * 4);
            for (let i = 0; i < n * 4; i++) raw[i] = img[i];
        } else {
            raw = new Uint8Array(n * 3);
            for (let i = 0, j = 0; i < n; i++, j += 3) {
                const k = i * 4;
                raw[j] = img[k];
                raw[j + 1] = img[k + 1];
                raw[j + 2] = img[k + 2];
            }
        }

        let payload = raw;
        let compression = 1;
        if (global.pako && typeof global.pako.deflate === 'function') {
            try {
                const z = global.pako.deflate(raw, { level: 6 });
                if (z && z.length && z.length < raw.length) {
                    payload = z;
                    compression = 8;
                }
            } catch (err) { /* 退回不压缩 */ }
        }

        const spp = hasAlpha ? 4 : 3;
        const soft = asciiBytes('ImageTool\0');
        const entries = [
            { tag: 256, type: 4, count: 1, vals: [w] },
            { tag: 257, type: 4, count: 1, vals: [h] },
            { tag: 258, type: 3, count: spp, vals: new Array(spp).fill(8) },
            { tag: 259, type: 3, count: 1, vals: [compression] },
            { tag: 262, type: 3, count: 1, vals: [2] },
            { tag: 273, type: 4, count: 1, vals: [0] },
            { tag: 277, type: 3, count: 1, vals: [spp] },
            { tag: 278, type: 4, count: 1, vals: [h] },
            { tag: 279, type: 4, count: 1, vals: [payload.length] },
            { tag: 282, type: 5, count: 1, vals: [72, 1] },
            { tag: 283, type: 5, count: 1, vals: [72, 1] },
            { tag: 284, type: 3, count: 1, vals: [1] },
            { tag: 296, type: 3, count: 1, vals: [2] },
            { tag: 305, type: 2, count: soft.length, bytes: soft },
        ];
        if (hasAlpha) entries.push({ tag: 338, type: 3, count: 1, vals: [2] });

        entries.sort(function (a, b) { return a.tag - b.tag; });

        const ifdOffset = 8;
        const ifdSize = 2 + entries.length * 12 + 4;
        let extraCursor = ifdOffset + ifdSize;
        const prepared = entries.map(function (entry) {
            const bytes = tiffValueBytes(entry);
            let offset = 0;
            if (bytes.length > 4) {
                offset = extraCursor;
                extraCursor += bytes.length;
                if (extraCursor & 1) extraCursor++;
            }
            return { entry: entry, bytes: bytes, offset: offset };
        });

        const dataOffset = (extraCursor + 3) & ~3;
        const strip = prepared.find(function (p) { return p.entry.tag === 273; });
        strip.entry.vals[0] = dataOffset;
        strip.bytes = tiffValueBytes(strip.entry);

        const out = new Uint8Array(dataOffset + payload.length);
        const dv = new DataView(out.buffer);
        out[0] = 0x49; out[1] = 0x49;
        dv.setUint16(2, 42, true);
        dv.setUint32(4, ifdOffset, true);
        dv.setUint16(ifdOffset, prepared.length, true);

        let pos = ifdOffset + 2;
        for (let i = 0; i < prepared.length; i++) {
            const item = prepared[i];
            dv.setUint16(pos, item.entry.tag, true);
            dv.setUint16(pos + 2, item.entry.type, true);
            dv.setUint32(pos + 4, item.entry.count, true);
            if (item.bytes.length <= 4) {
                out.set(item.bytes, pos + 8);
            } else {
                dv.setUint32(pos + 8, item.offset, true);
            }
            pos += 12;
        }
        dv.setUint32(pos, 0, true);

        for (let i = 0; i < prepared.length; i++) {
            const item = prepared[i];
            if (item.bytes.length > 4) out.set(item.bytes, item.offset);
        }
        out.set(payload, dataOffset);
        return new Blob([out], { type: 'image/tiff' });
    }

    // ------------------------------------------------------------------
    // ICO 编码（<256 用 32-bit BMP，256 用 PNG；支持多尺寸）
    // ------------------------------------------------------------------
    function bmpIconEntry(canvas) {
        const w = canvas.width;
        const h = canvas.height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        const px = ctx.getImageData(0, 0, w, h).data;
        const andRow = ((w + 31) >> 5) * 4;
        const xorSize = w * h * 4;
        const andSize = andRow * h;
        const buf = new Uint8Array(40 + xorSize + andSize);
        const dv = new DataView(buf.buffer);

        dv.setUint32(0, 40, true);
        dv.setInt32(4, w, true);
        dv.setInt32(8, h * 2, true);
        dv.setUint16(12, 1, true);
        dv.setUint16(14, 32, true);
        dv.setUint32(16, 0, true);
        dv.setUint32(20, xorSize + andSize, true);
        dv.setInt32(24, 0, true);
        dv.setInt32(28, 0, true);
        dv.setUint32(32, 0, true);
        dv.setUint32(36, 0, true);

        let p = 40;
        for (let y = h - 1; y >= 0; y--) {
            const row = y * w * 4;
            for (let x = 0; x < w; x++) {
                const i = row + x * 4;
                buf[p++] = px[i + 2];
                buf[p++] = px[i + 1];
                buf[p++] = px[i];
                buf[p++] = px[i + 3];
            }
        }
        const maskBase = 40 + xorSize;
        for (let y = h - 1, r = 0; y >= 0; y--, r++) {
            const row = y * w * 4;
            const mb = maskBase + r * andRow;
            for (let x = 0; x < w; x++) {
                if (px[row + x * 4 + 3] < 128) {
                    buf[mb + (x >> 3)] |= (0x80 >> (x & 7));
                }
            }
        }
        return buf;
    }

    async function buildIcoBlob(images) {
        const prepared = [];
        for (let i = 0; i < images.length; i++) {
            const im = images[i];
            let data;
            if (im.w === 256 || im.h === 256) {
                const pngBlob = await canvasToBlob(im.canvas, 'image/png');
                data = new Uint8Array(await pngBlob.arrayBuffer());
            } else {
                data = bmpIconEntry(im.canvas);
            }
            prepared.push({ w: im.w, h: im.h, data: data });
        }

        const n = prepared.length;
        let offset = 6 + n * 16;
        const head = new Uint8Array(offset);
        const hv = new DataView(head.buffer);
        hv.setUint16(0, 0, true);
        hv.setUint16(2, 1, true);
        hv.setUint16(4, n, true);
        for (let i = 0; i < n; i++) {
            const d = prepared[i];
            const p = 6 + i * 16;
            head[p] = d.w === 256 ? 0 : d.w;
            head[p + 1] = d.h === 256 ? 0 : d.h;
            head[p + 2] = 0;
            head[p + 3] = 0;
            hv.setUint16(p + 4, 1, true);
            hv.setUint16(p + 6, 32, true);
            hv.setUint32(p + 8, d.data.length, true);
            hv.setUint32(p + 12, offset, true);
            offset += d.data.length;
        }
        const parts = [head];
        for (let i = 0; i < n; i++) parts.push(prepared[i].data);
        return new Blob(parts, { type: 'image/x-icon' });
    }

    async function encodeIcoSingle(canvas) {
        return await buildIcoBlob([{ w: canvas.width, h: canvas.height, canvas: canvas }]);
    }

    async function encodeIcoMulti(source, sw, sh, sizes, plan) {
        const images = [];
        for (let i = 0; i < sizes.length; i++) {
            const s = sizes[i];
            const c = renderCanvas(source, sw, sh, { tw: s, th: s, fit: 'cover', cu: plan.cu, cv: plan.cv, cz: plan.cz }, 'ico');
            images.push({ w: s, h: s, canvas: c });
        }
        return await buildIcoBlob(images);
    }

    // ------------------------------------------------------------------
    // 主编码入口
    // ------------------------------------------------------------------
    async function processImage(item, opts) {
        const source = item.source;
        const sw = item.width;
        const sh = item.height;
        const fmtKey = opts.format;
        const fmt = OUTPUT_FORMATS[fmtKey];
        if (!source) throw new Error('图片尚未读取');
        if (!fmt) throw new Error('不支持的输出格式');

        const plan = planOutput(sw, sh, opts);
        const q = Math.min(1, Math.max(0.1, (Number(opts.quality) || 90) / 100));

        if (fmtKey === 'ico' && plan.multiIco) {
            const blob = await encodeIcoMulti(source, sw, sh, ICO_SIZES, plan);
            const pvCanvas = renderCanvas(source, sw, sh, { tw: 256, th: 256, fit: 'cover', cu: plan.cu, cv: plan.cv, cz: plan.cz }, 'ico');
            const previewBlob = await makePreviewBlob(pvCanvas, 512);
            pvCanvas.width = 1;
            pvCanvas.height = 1;
            return { blob: blob, previewBlob: previewBlob, width: 256, height: 256, multiIco: true };
        }

        const canvas = renderCanvas(source, sw, sh, plan, fmtKey);
        let blob;
        let previewBlob = null;

        if (fmtKey === 'tiff') {
            blob = encodeTiffCanvas(canvas);
            previewBlob = await makePreviewBlob(canvas, 1200);
        } else if (fmtKey === 'ico') {
            blob = await encodeIcoSingle(canvas);
            previewBlob = await makePreviewBlob(canvas, 512);
        } else {
            blob = await canvasToBlob(canvas, fmt.mime, q);
            if (fmtKey === 'webp' && blob.type !== 'image/webp') throw new Error('当前浏览器不支持导出 WebP');
            if (fmtKey === 'jpg' && blob.type !== 'image/jpeg') throw new Error('导出 JPG 失败');
            if (fmtKey === 'png' && blob.type !== 'image/png') throw new Error('导出 PNG 失败');
        }

        const result = {
            blob: blob,
            previewBlob: previewBlob,
            width: plan.tw,
            height: plan.th,
            multiIco: false,
        };
        canvas.width = 1;
        canvas.height = 1;
        return result;
    }

    // ------------------------------------------------------------------
    // 无依赖 ZIP（STORE 方式，UTF-8 文件名）
    // ------------------------------------------------------------------
    let crcTable = null;
    function crc32(bytes) {
        if (!crcTable) {
            crcTable = new Uint32Array(256);
            for (let n = 0; n < 256; n++) {
                let c = n;
                for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
                crcTable[n] = c >>> 0;
            }
        }
        let c = 0xffffffff;
        for (let i = 0; i < bytes.length; i++) {
            c = crcTable[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
        }
        return (c ^ 0xffffffff) >>> 0;
    }

    async function createZip(files) {
        const enc = new TextEncoder();
        const now = new Date();
        const dosTime = ((now.getHours() & 31) << 11) | ((now.getMinutes() & 63) << 5) | ((now.getSeconds() >> 1) & 31);
        const dosDate = (((Math.max(1980, now.getFullYear()) - 1980) & 127) << 9) |
            (((now.getMonth() + 1) & 15) << 5) | (now.getDate() & 31);

        const bodyChunks = [];
        const centralChunks = [];
        let offset = 0;

        for (let i = 0; i < files.length; i++) {
            const f = files[i];
            const data = new Uint8Array(await f.blob.arrayBuffer());
            const nameBytes = enc.encode(f.name);
            const crc = crc32(data);

            const local = new Uint8Array(30 + nameBytes.length);
            const lv = new DataView(local.buffer);
            lv.setUint32(0, 0x04034b50, true);
            lv.setUint16(4, 20, true);
            lv.setUint16(6, 0x0800, true);
            lv.setUint16(8, 0, true);
            lv.setUint16(10, dosTime, true);
            lv.setUint16(12, dosDate, true);
            lv.setUint32(14, crc, true);
            lv.setUint32(18, data.length, true);
            lv.setUint32(22, data.length, true);
            lv.setUint16(26, nameBytes.length, true);
            lv.setUint16(28, 0, true);
            local.set(nameBytes, 30);

            const central = new Uint8Array(46 + nameBytes.length);
            const cv = new DataView(central.buffer);
            cv.setUint32(0, 0x02014b50, true);
            cv.setUint16(4, 20, true);
            cv.setUint16(6, 20, true);
            cv.setUint16(8, 0x0800, true);
            cv.setUint16(10, 0, true);
            cv.setUint16(12, dosTime, true);
            cv.setUint16(14, dosDate, true);
            cv.setUint32(16, crc, true);
            cv.setUint32(20, data.length, true);
            cv.setUint32(24, data.length, true);
            cv.setUint16(28, nameBytes.length, true);
            cv.setUint16(30, 0, true);
            cv.setUint16(32, 0, true);
            cv.setUint16(34, 0, true);
            cv.setUint16(36, 0, true);
            cv.setUint32(38, 0, true);
            cv.setUint32(42, offset, true);
            central.set(nameBytes, 46);

            bodyChunks.push(local, data);
            centralChunks.push(central);
            offset += local.length + data.length;
        }

        let centralSize = 0;
        for (let i = 0; i < centralChunks.length; i++) centralSize += centralChunks[i].length;

        const eocd = new Uint8Array(22);
        const ev = new DataView(eocd.buffer);
        ev.setUint32(0, 0x06054b50, true);
        ev.setUint16(4, 0, true);
        ev.setUint16(6, 0, true);
        ev.setUint16(8, files.length, true);
        ev.setUint16(10, files.length, true);
        ev.setUint32(12, centralSize, true);
        ev.setUint32(16, offset, true);
        ev.setUint16(20, 0, true);

        return new Blob(bodyChunks.concat(centralChunks, [eocd]), { type: 'application/zip' });
    }

    global.ImageCodec = {
        OUTPUT_FORMATS: OUTPUT_FORMATS,
        ICO_SIZES: ICO_SIZES,
        MAX_CROP_ZOOM: MAX_CROP_ZOOM,
        isImageFile: isImageFile,
        decodeFile: decodeFile,
        cropRect: cropRect,
        planOutput: planOutput,
        processImage: processImage,
        createZip: createZip,
        makePreviewBlob: makePreviewBlob,
    };
})(typeof window !== 'undefined' ? window : this);