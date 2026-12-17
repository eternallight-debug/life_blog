// midi-player.js — 本地 Web Audio MIDI 播放器
// 支持：真实暂停/继续（记住播放位置）、拖动跳转、音量、准确结束事件
(function (global) {
    'use strict';

    const TRIM = { piano: 3.0, violin: 2.4, flute: 2.4, tom: 1.8 }; // 针对采样响度做增益补偿
    const LOOP_INSTRUMENTS = { violin: true, flute: true };          // 持续音色：循环采样
    const RELEASE = { piano: 0.26, violin: 0.16, flute: 0.16, tom: 0.09 };
    const PEDAL_RELEASE = 0.38;                                       // 抬起延音踏板后的止音时间
    const LEGATO_GAP = 0.12;                                          // 同通道连奏判定间隔（秒）

    class MidiPlayer {
        constructor(soundBank) {
            this.soundBank = soundBank;
            this.ctx = null;
            this.master = null;
            this.compressor = null;
            this.trackGain = null;   // 每首曲子的响度校准增益
            this._trackGain = 1;

            this.state = 'stopped'; // stopped | playing | paused
            this.parsed = null;
            this.duration = 0;
            this.events = [];

            this._pos = 0;           // 暂停/停止时记住的歌曲时间（秒）
            this._anchorCtx = 0;     // 播放锚点：AudioContext 时间
            this._anchorSong = 0;    // 播放锚点：对应的歌曲时间
            this._idx = 0;           // 下一个待调度事件索引
            this._timer = null;
            this._active = new Map(); // "ch:note" -> rec[]（FIFO，处理同音重叠）
            this._pedal = new Array(16).fill(false);                 // 各通道延音踏板是否踩下
            this._pedalHeld = Array.from({ length: 16 }, () => new Map()); // 踏板延留中的音：key -> rec[]
            this._lastEnded = new Array(16).fill(null);              // 各通道上一个结束的音，用于连奏判定
            this._loopCache = new WeakMap();                         // 采样 -> 循环点缓存

            this._volume = 0.8;
            this._ahead = 0.8;       // 提前调度窗口（秒），留足余量避免主线程卡顿造成断音
            this._interval = 35;     // 调度器间隔（毫秒）
            this._tail = 0.4;        // 结尾余音

            this.onStateChange = null; // (state) => void
            this.onEnded = null;       // () => void
        }

        // 必须在用户手势里调用（或之后），否则浏览器会阻止发声
        ensureContext() {
            if (this.ctx) return this.ctx;
            const AC = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AC();
            this.master = this.ctx.createGain();
            this.master.gain.value = this._volume;
            this.trackGain = this.ctx.createGain();
            this.trackGain.gain.value = this._trackGain;
            this.trackGain.connect(this.master);

            this.compressor = this.ctx.createDynamicsCompressor();
            this.compressor.threshold.value = -12;
            this.compressor.knee.value = 20;
            this.compressor.ratio.value = 3;
            this.compressor.attack.value = 0.005;
            this.compressor.release.value = 0.25;

            this.master.connect(this.compressor);
            this.compressor.connect(this.ctx.destination);
            this.soundBank.setAudioContext(this.ctx);
            return this.ctx;
        }

        loadSong(parsed) {
            this.stop();
            this.parsed = parsed;
            this.events = parsed.events;
            this.duration = parsed.duration;
            this._pos = 0;
            this._idx = 0;
        }

        // 渐进加载：先只取开头一小段用到的采样（尽快出声），其余采样在后台继续预取
        prepare(onProgress, { maxInitial = 20, initialSeconds = 15, minInitial = 8 } = {}) {
            if (!this.parsed) return Promise.resolve();
            const allRequests = [];
            const initialRequests = [];
            const seen = new Set();
            for (const ev of this.events) {
                if (ev.type !== 'noteOn') continue;
                allRequests.push([ev.timbre, ev.note]);
                if (initialRequests.length >= maxInitial) continue;
                const sec = MidiParser.tickToSeconds(this.parsed, ev.ticks);
                const r = SoundBank.resolve(ev.note, ev.timbre);
                const key = ev.timbre + '/' + r.sampleNote;
                if (!seen.has(key) && (sec <= initialSeconds || seen.size < minInitial)) {
                    seen.add(key);
                    initialRequests.push([ev.timbre, ev.note]);
                }
            }
            const first = initialRequests.length ? initialRequests : allRequests;
            const p = this.soundBank.preload(first, onProgress);
            p.then(() => {
                // 后台补齐剩余采样，不阻塞播放
                if (allRequests.length > first.length) {
                    this.soundBank.preload(allRequests, null);
                }
            });
            return p;
        }

        // ---------- 播放控制 ----------
        play() {
            if (!this.parsed || this.events.length === 0) return;
            if (this.state === 'playing') return;
            const ctx = this.ensureContext();
            if (ctx.state === 'suspended') ctx.resume();

            if (this._pos >= this.duration - 0.01) this._pos = 0;

            this.state = 'playing';
            this._anchorCtx = ctx.currentTime + 0.05;
            this._anchorSong = this._pos;
            this._idx = this._findIndexAt(this._pos);
            this._resetPedal();
            if (this._timer) clearTimeout(this._timer);
            this._emitState();
            this._schedule();
        }

        pause() {
            if (this.state !== 'playing') return;
            this._pos = this.currentTime();
            this.state = 'paused';
            if (this._timer) { clearTimeout(this._timer); this._timer = null; }
            this._stopAllActive(0.05);
            this._emitState();
        }

        resume() {
            if (this.state !== 'paused') return;
            this.play();
        }

        stop() {
            if (this._timer) { clearTimeout(this._timer); this._timer = null; }
            this._stopAllActive(0.03);
            this._pos = 0;
            this._idx = 0;
            const changed = this.state !== 'stopped';
            this.state = 'stopped';
            if (changed) this._emitState();
        }

        // 跳到指定秒数
        seek(seconds) {
            if (!this.parsed) return;
            const t = Math.max(0, Math.min(this.duration, seconds));
            if (this.state === 'playing') {
                this._stopAllActive(0.03);
                this._pos = t;
                this._anchorCtx = this.ctx.currentTime + 0.03;
                this._anchorSong = t;
                this._idx = this._findIndexAt(t);
                if (this._timer) clearTimeout(this._timer);
                this._schedule();
            } else {
                this._pos = t;
                this._idx = this._findIndexAt(t);
            }
        }

        currentTime() {
            return Math.max(0, Math.min(this.duration, this._rawTime()));
        }

        // 未截断的播放位置（用于判断歌曲是否真正播完）
        _rawTime() {
            if (this.state === 'playing' && this.ctx) {
                return this._anchorSong + (this.ctx.currentTime - this._anchorCtx);
            }
            return this._pos;
        }

        setVolume(v) {
            this._volume = Math.max(0, Math.min(1, v));
            if (this.master && this.ctx) {
                this.master.gain.setTargetAtTime(this._volume, this.ctx.currentTime, 0.02);
            }
        }

        // 每首曲目的响度校准增益（来自 index.txt 第 5 列）
        setTrackGain(g) {
            const v = Number.isFinite(g) && g > 0 ? Math.max(0.05, Math.min(6, g)) : 1;
            this._trackGain = v;
            if (this.trackGain && this.ctx) {
                this.trackGain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02);
            }
        }

        getVolume() { return this._volume; }

        // ---------- 内部：调度 ----------
        _emitState() {
            if (this.onStateChange) this.onStateChange(this.state);
        }

        _findIndexAt(sec) {
            const tick = MidiParser.secondsToTick(this.parsed, Math.max(0, sec));
            const events = this.events;
            let lo = 0, hi = events.length;
            while (lo < hi) {
                const mid = (lo + hi) >> 1;
                if (events[mid].ticks < tick) lo = mid + 1; else hi = mid;
            }
            return lo;
        }

        _schedule() {
            if (this.state !== 'playing') return;
            const ctx = this.ctx;
            const now = ctx.currentTime;
            const horizon = now + this._ahead;
            const events = this.events;
            const len = events.length;
            let i = this._idx;

            while (i < len) {
                const ev = events[i];
                const songTime = MidiParser.tickToSeconds(this.parsed, ev.ticks);
                const evTime = this._anchorCtx + (songTime - this._anchorSong);
                if (evTime > horizon) break;
                const when = Math.max(evTime, now);
                if (ev.type === 'noteOn') this._noteOn(ev, when);
                else if (ev.type === 'noteOff') this._noteOff(ev, when);
                else if (ev.type === 'controller' && ev.controller === 64) {
                    this._sustain(ev.channel, ev.value >= 64, when);
                }
                i++;
            }
            this._idx = i;

            if (i >= len && this._rawTime() >= this.duration + this._tail) {
                this._handleEnded();
                return;
            }
            this._timer = setTimeout(() => this._schedule(), this._interval);
        }

        _noteOn(ev, when) {
            const sb = this.soundBank;
            const info = sb.get(ev.timbre, ev.note);
            if (!info || !info.buffer) return; // 采样缺失：静默跳过，不崩溃

            const key = ev.channel + ':' + ev.note;
            let queue = this._active.get(key);
            if (!queue) {
                queue = [];
                this._active.set(key, queue);
            }
            // 同音重新触发：旧音快速淡出，但保留它的队列位置等待对应 noteOff，
            // 避免旧音的 noteOff 把新音提前掐断（同音重叠时会出现不自然的气口）
            for (const old of queue) {
                if (!old.released) this._release(old, when, 0.025);
            }
            // 同音若仍被延音踏板延留着，重新按下时先收掉旧的
            const heldMap = this._pedalHeld[ev.channel];
            const heldQueue = heldMap && heldMap.get(key);
            if (heldQueue && heldQueue.length) {
                for (const old of heldQueue) {
                    if (!old.released) this._release(old, when, 0.025);
                }
                heldMap.delete(key);
            }

            // 弦乐/长笛：紧接上一音时从稳定段进入，避免每个音都重新起音造成“换气”断层
            const isSustained = ev.timbre === 'violin' || ev.timbre === 'flute';
            let legato = false;
            if (isSustained) {
                const last = this._lastEnded[ev.channel];
                if (last && last.timbre === ev.timbre && when - last.endAt >= -0.03 && when - last.endAt <= LEGATO_GAP) {
                    legato = true;
                }
                if (!legato) {
                    outer: for (const [k, q] of this._active) {
                        if (k === key) continue;
                        for (const rec of q) {
                            if (rec.channel === ev.channel && rec.timbre === ev.timbre && !rec.released) {
                                legato = true;
                                break outer;
                            }
                        }
                    }
                }
            }

            let source;
            try { source = this.ctx.createBufferSource(); } catch (e) { return; }
            source.buffer = info.buffer;
            source.playbackRate.value = info.rate;

            let loopPoints = null;
            if (LOOP_INSTRUMENTS[ev.timbre]) {
                loopPoints = this._getLoopPoints(info.buffer);
                source.loop = true;
                source.loopStart = loopPoints.start;
                source.loopEnd = loopPoints.end;
            }

            const gain = this.ctx.createGain();
            const vel = Math.pow(Math.max(1, Math.min(127, ev.velocity)) / 127, 1.5);
            // 钢琴高音区采样天然偏短偏轻，按音高做一点补偿（最高 +6dB）
            const noteComp = (ev.timbre === 'piano' && ev.note > 60)
                ? Math.min(2.0, Math.pow(2, (ev.note - 60) / 36)) : 1;
            const target = Math.max(0.0005, vel * (TRIM[ev.timbre] || 2.5) * noteComp);
            const attack = legato ? 0.02 : 0.006;
            gain.gain.setValueAtTime(0.0001, when);
            gain.gain.linearRampToValueAtTime(target, when + attack);

            source.connect(gain);
            gain.connect(this.trackGain || this.master);
            const startOffset = legato && loopPoints ? loopPoints.start : 0;
            try { source.start(when, startOffset); } catch (e) { return; }

            const rec = {
                source, gain, target,
                timbre: ev.timbre, channel: ev.channel, note: ev.note,
                endAt: Infinity, released: false
            };
            queue.push(rec);
            source.onended = () => {
                try { gain.disconnect(); } catch (e) {}
            };
        }

        _noteOff(ev, when) {
            const key = ev.channel + ':' + ev.note;
            const queue = this._active.get(key);
            if (!queue || queue.length === 0) return;
            const rec = queue.shift();
            if (queue.length === 0) this._active.delete(key);
            this._lastEnded[ev.channel] = { endAt: when, timbre: rec.timbre };
            // 钢琴 + 延音踏板踩下：先不松音，等踏板抬起再统一止音
            if (rec.timbre === 'piano' && this._pedal[ev.channel] && !rec.released) {
                let heldMap = this._pedalHeld[ev.channel];
                let heldQueue = heldMap.get(key);
                if (!heldQueue) {
                    heldQueue = [];
                    heldMap.set(key, heldQueue);
                }
                heldQueue.push(rec);
                return;
            }
            if (!rec.released) this._release(rec, when, RELEASE[rec.timbre] || 0.2);
        }

        // 延音踏板 CC64
        _sustain(channel, down, when) {
            if (down) {
                this._pedal[channel] = true;
                return;
            }
            this._pedal[channel] = false;
            const held = this._pedalHeld[channel];
            if (held && held.size > 0) {
                held.forEach(queue => {
                    for (const rec of queue) {
                        if (!rec.released) this._release(rec, when, PEDAL_RELEASE);
                    }
                });
                held.clear();
            }
        }

        _resetPedal() {
            for (let ch = 0; ch < 16; ch++) {
                this._pedal[ch] = false;
                if (this._pedalHeld[ch]) this._pedalHeld[ch].clear();
                this._lastEnded[ch] = null;
            }
        }

        _getLoopPoints(buffer) {
            const cached = this._loopCache.get(buffer);
            if (cached) return cached;
            const sr = buffer.sampleRate;
            const dur = buffer.duration;
            const data = buffer.getChannelData(0);
            const targetStart = Math.min(0.7, dur * 0.22);
            let targetEnd = Math.max(targetStart + 0.6, Math.min(dur - 0.15, 2.85));
            if (targetEnd > dur - 0.05) targetEnd = dur - 0.05;
            const findUpZero = (time) => {
                const center = Math.max(1, Math.min(data.length - 2, Math.round(time * sr)));
                const span = Math.max(64, Math.round(sr * 0.05));
                for (let off = 0; off < span; off++) {
                    for (const idx of [center + off, center - off]) {
                        if (idx > 0 && idx < data.length - 1 && data[idx] <= 0 && data[idx + 1] > 0) {
                            return idx / sr;
                        }
                    }
                }
                return time;
            };
            let start = findUpZero(targetStart);
            let end = findUpZero(targetEnd);
            if (end <= start + 0.3) {
                start = targetStart;
                end = targetEnd;
            }
            const result = { start, end };
            this._loopCache.set(buffer, result);
            return result;
        }

        _release(rec, when, release) {
            if (rec.released) return;
            rec.released = true;
            const ctx = this.ctx;
            const t = Math.max(when, ctx.currentTime);
            const g = rec.gain.gain;
            try {
                if (g.cancelAndHoldAtTime) {
                    g.cancelAndHoldAtTime(t);
                } else {
                    g.cancelScheduledValues(t);
                    g.setValueAtTime(rec.target, t);
                }
                g.exponentialRampToValueAtTime(0.0001, t + release);
            } catch (e) {
                try { g.linearRampToValueAtTime(0.0001, t + release); } catch (e2) {}
            }
            try { rec.source.stop(t + release + 0.05); } catch (e) {}
        }

        _stopAllActive(fade) {
            if (!this.ctx) {
                this._active.clear();
                this._resetPedal();
                return;
            }
            const now = this.ctx.currentTime;
            this._active.forEach(queue => {
                for (const rec of queue) {
                    if (!rec.released) this._release(rec, now, fade);
                }
            });
            this._active.clear();
            for (let ch = 0; ch < 16; ch++) {
                const held = this._pedalHeld[ch];
                if (held && held.size > 0) {
                    held.forEach(queue => {
                        for (const rec of queue) {
                            if (!rec.released) this._release(rec, now, fade);
                        }
                    });
                    held.clear();
                }
                this._pedal[ch] = false;
            }
            this._lastEnded.fill(null);
        }

        _handleEnded() {
            if (this._timer) { clearTimeout(this._timer); this._timer = null; }
            this._stopAllActive(0.05);
            this.state = 'stopped';
            this._pos = 0;
            this._idx = 0;
            this._emitState();
            if (this.onEnded) this.onEnded();
        }
    }

    global.MidiPlayer = MidiPlayer;
})(typeof window !== 'undefined' ? window : globalThis);