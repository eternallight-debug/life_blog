// sound-bank.js — 本地音色采样库（完全离线，无 CDN）
// 采样覆盖 A0~C8，每种音色只保留 每 3 个半音 1 个样本（120 个文件共约 1.5MB）
// 其余音高通过 playbackRate 移调（偏差不超过 ±1.5 个半音）
(function (global) {
    'use strict';

    const NOTE_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
    const KEEP_PCS = [0, 3, 6, 9];   // 精简音色保留的音级：C、Eb、Gb、A
    const FULL_INSTRUMENTS = { piano: true }; // 拥有完整 88 键采样的音色（零移调）
    const MIN_NOTE = 21;
    const MAX_NOTE = 108;
    const MAX_CONCURRENCY = 6;

    class SoundBank {
        constructor(basePath = 'sound_bank/') {
            this.basePath = basePath;
            this.ctx = null;
            this.cache = new Map();     // key -> AudioBuffer | null（加载失败的记为 null）
            this.pending = new Map();   // key -> Promise
            this.failed = 0;
        }

        setAudioContext(ctx) {
            this.ctx = ctx;
        }

        static midiNoteToName(note) {
            return NOTE_NAMES[note % 12] + (Math.floor(note / 12) - 1);
        }

        // 找到最近的可播放样本音高
        // instrument 拥有完整 88 键采样时直接用原音高（rate = 1，无移调失真）
        static resolve(note, instrument) {
            const n = Math.max(MIN_NOTE, Math.min(MAX_NOTE, Math.round(note)));
            if (instrument && FULL_INSTRUMENTS[instrument]) {
                return { sampleNote: n, name: SoundBank.midiNoteToName(n), rate: 1 };
            }
            let best = n, bestDist = 99;
            for (let s = Math.max(MIN_NOTE, n - 2); s <= Math.min(MAX_NOTE, n + 2); s++) {
                if (KEEP_PCS.indexOf(s % 12) !== -1) {
                    const dist = Math.abs(s - n);
                    if (dist < bestDist) { bestDist = dist; best = s; }
                }
            }
            return {
                sampleNote: best,
                name: SoundBank.midiNoteToName(best),
                rate: Math.pow(2, (n - best) / 12)
            };
        }

        static get KEY_RANGE() { return { min: MIN_NOTE, max: MAX_NOTE }; }

        // 同步获取已解码样本：返回 { buffer, rate } 或 null
        get(instrument, noteNumber) {
            const r = SoundBank.resolve(noteNumber, instrument);
            const key = instrument + '/' + r.sampleNote;
            const buffer = this.cache.get(key);
            if (!buffer) return null;
            return { buffer, rate: r.rate };
        }

        _loadOne(instrument, noteNumber) {
            const r = SoundBank.resolve(noteNumber, instrument);
            const key = instrument + '/' + r.sampleNote;
            if (this.cache.has(key)) return Promise.resolve(this.cache.get(key));
            if (this.pending.has(key)) return this.pending.get(key);

            const url = `${this.basePath}${instrument}/${r.name}.mp3`;
            const p = fetch(url)
                .then(resp => {
                    if (!resp.ok) throw new Error('HTTP ' + resp.status);
                    return resp.arrayBuffer();
                })
                .then(ab => {
                    if (!this.ctx) throw new Error('AudioContext 未初始化');
                    return this.ctx.decodeAudioData(ab);
                })
                .then(buffer => {
                    this.cache.set(key, buffer);
                    this.pending.delete(key);
                    return buffer;
                })
                .catch(err => {
                    console.warn('[SoundBank] 采样加载失败:', url, err && err.message);
                    this.cache.set(key, null);
                    this.pending.delete(key);
                    this.failed++;
                    return null;
                });
            this.pending.set(key, p);
            return p;
        }

        // 预加载当前曲目需要的全部采样
        // requests: Map/Set of "instrument:note" 或 [{instrument, note}]
        // onProgress(done, total)
        preload(requests, onProgress) {
            // 去重成样本 key
            const map = new Map(); // sampleKey -> {instrument, noteNumber}
            requests.forEach(req => {
                const [instrument, note] = Array.isArray(req) ? req : [req.instrument, req.note];
                const r = SoundBank.resolve(note, instrument);
                const key = instrument + '/' + r.sampleNote;
                if (!map.has(key)) map.set(key, { instrument, noteNumber: r.sampleNote });
            });
            const jobs = [];
            map.forEach(job => {
                const key = job.instrument + '/' + job.noteNumber;
                if (this.cache.get(key)) return; // 已缓存
                jobs.push(job);
            });
            const total = jobs.length;
            if (total === 0) {
                if (onProgress) onProgress(1, 1);
                return Promise.resolve();
            }
            let done = 0;
            return new Promise(resolve => {
                let next = 0;
                const worker = () => {
                    if (next >= total) {
                        if (done === total) resolve();
                        return;
                    }
                    const job = jobs[next++];
                    this._loadOne(job.instrument, job.noteNumber).then(buf => {
                        done++;
                        if (buf) { /* loaded */ }
                        if (onProgress) onProgress(done, total);
                        if (done === total) resolve();
                        else worker();
                    });
                };
                for (let i = 0; i < Math.min(MAX_CONCURRENCY, total); i++) worker();
            });
        }
    }

    SoundBank.NOTE_NAMES = NOTE_NAMES;
    global.SoundBank = SoundBank;
})(typeof window !== 'undefined' ? window : globalThis);