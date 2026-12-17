// midi-player.js — 本地 Web Audio MIDI 播放器
// 支持：真实暂停/继续（记住播放位置）、拖动跳转、音量、准确结束事件
(function (global) {
    'use strict';

    const TRIM = { piano: 3.0, violin: 2.4, flute: 2.4, tom: 1.8 }; // 针对采样响度做增益补偿
    const LOOP_INSTRUMENTS = { violin: true, flute: true };          // 持续音色：循环采样
    const RELEASE = { piano: 0.22, violin: 0.1, flute: 0.1, tom: 0.08 };
    const PEDAL_RELEASE = 0.35;                                       // 抬起延音踏板后的止音时间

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
            this._active = new Map(); // "ch:note" -> {source, gain, target, timbre}
            this._pedal = new Array(16).fill(false);                 // 各通道延音踏板是否踩下
            this._pedalHeld = Array.from({ length: 16 }, () => new Map()); // 踏板延留中的音

            this._volume = 0.8;
            this._ahead = 0.45;      // 提前调度窗口（秒）
            this._interval = 40;     // 调度器间隔（毫秒）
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
            const prev = this._active.get(key);
            if (prev) {
                this._active.delete(key);
                this._release(prev, when, 0.02);
            }
            // 同音若仍被延音踏板延留着，重新按下时先收掉旧的
            const heldMap = this._pedalHeld[ev.channel];
            const prevHeld = heldMap && heldMap.get(key);
            if (prevHeld) {
                heldMap.delete(key);
                this._release(prevHeld, when, 0.02);
            }

            let source;
            try { source = this.ctx.createBufferSource(); } catch (e) { return; }
            source.buffer = info.buffer;
            source.playbackRate.value = info.rate;

            if (LOOP_INSTRUMENTS[ev.timbre]) {
                const d = info.buffer.duration;
                source.loop = true;
                // 在音量平稳的段落里循环，避开起音和尾部衰减
                source.loopStart = Math.min(0.8, d * 0.3);
                source.loopEnd = Math.max(source.loopStart + 0.2, Math.min(d - 0.2, 2.4));
            }

            const gain = this.ctx.createGain();
            const vel = Math.pow(Math.max(1, Math.min(127, ev.velocity)) / 127, 1.5);
            // 钢琴高音区采样天然偏短偏轻，按音高做一点补偿（最高 +6dB）
            const noteComp = (ev.timbre === 'piano' && ev.note > 60)
                ? Math.min(2.0, Math.pow(2, (ev.note - 60) / 36)) : 1;
            const target = Math.max(0.0005, vel * (TRIM[ev.timbre] || 2.5) * noteComp);
            gain.gain.setValueAtTime(0.0001, when);
            gain.gain.linearRampToValueAtTime(target, when + 0.006);

            source.connect(gain);
            gain.connect(this.trackGain || this.master);
            try { source.start(when); } catch (e) { return; }

            const rec = { source, gain, target, timbre: ev.timbre };
            this._active.set(key, rec);
            source.onended = () => {
                if (this._active.get(key) === rec) this._active.delete(key);
                const hm = this._pedalHeld[ev.channel];
                if (hm && hm.get(key) === rec) hm.delete(key);
                try { gain.disconnect(); } catch (e) {}
            };
        }

        _noteOff(ev, when) {
            const key = ev.channel + ':' + ev.note;
            const rec = this._active.get(key);
            if (!rec) return;
            this._active.delete(key);
            // 钢琴 + 延音踏板踩下：先不松音，等踏板抬起再统一止音
            if (rec.timbre === 'piano' && this._pedal[ev.channel]) {
                this._pedalHeld[ev.channel].set(key, rec);
                return;
            }
            this._release(rec, when, RELEASE[rec.timbre] || 0.2);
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
                held.forEach(rec => this._release(rec, when, PEDAL_RELEASE));
                held.clear();
            }
        }

        _resetPedal() {
            for (let ch = 0; ch < 16; ch++) {
                this._pedal[ch] = false;
                if (this._pedalHeld[ch]) this._pedalHeld[ch].clear();
            }
        }

        _release(rec, when, release) {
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
                g.linearRampToValueAtTime(0.0001, t + release);
            } catch (e) {}
            try { rec.source.stop(t + release + 0.05); } catch (e) {}
        }

        _stopAllActive(fade) {
            if (!this.ctx) {
                this._active.clear();
                this._resetPedal();
                return;
            }
            this._active.forEach(rec => this._release(rec, this.ctx.currentTime, fade));
            this._active.clear();
            for (let ch = 0; ch < 16; ch++) {
                const held = this._pedalHeld[ch];
                if (held && held.size > 0) {
                    held.forEach(rec => this._release(rec, this.ctx.currentTime, fade));
                    held.clear();
                }
                this._pedal[ch] = false;
            }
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