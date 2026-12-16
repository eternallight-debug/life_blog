// midi-parser.js — 本地 SMF(MIDI) 解析器（遵循标准，修复旧版 running status 问题）
// 输出：{ format, tracks, division, events, duration, totalTicks, noteCount }
(function (global) {
    'use strict';

    const NOTE_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

    // GM 乐器族 -> 本地音色库中实际拥有的 4 种音色
    function programToTimbre(channel, program) {
        if (channel === 9) return 'tom';                    // GM 打击乐通道
        if (program >= 40 && program <= 51) return 'violin'; // 小提琴/弦乐
        if (program >= 64 && program <= 87) return 'flute';  // 长笛/木管
        return 'piano';                                      // 钢琴类（含古钢琴、吉他等）
    }

    function readU16(d, p) { return (d[p] << 8) | d[p + 1]; }
    function readU32(d, p) { return ((d[p] << 24) >>> 0) + (d[p + 1] << 16) + (d[p + 2] << 8) + d[p + 3]; }

    // 读取变长整数，最多 4 字节
    function readVarLen(d, p, end) {
        let value = 0;
        for (let i = 0; i < 4; i++) {
            if (p >= end) return { value, pos: p, ok: false };
            const b = d[p++];
            value = (value << 7) | (b & 0x7F);
            if (!(b & 0x80)) return { value, pos: p, ok: true };
        }
        return { value, pos: p, ok: true };
    }

    class MidiParser {
        static parse(arrayBuffer) {
            const d = new Uint8Array(arrayBuffer);
            if (d.length < 14 || String.fromCharCode(d[0], d[1], d[2], d[3]) !== 'MThd') {
                throw new Error('不是有效的 MIDI 文件（缺少 MThd 头）');
            }
            const headerLen = readU32(d, 4);
            const format = readU16(d, 8);
            const numTracks = readU16(d, 10);
            const divisionRaw = readU16(d, 12);
            // SMPTE 时间格式极少见，不支持时退回 480 PPQ
            const division = (divisionRaw & 0x8000) || divisionRaw === 0 ? 480 : divisionRaw;

            const rawEvents = [];
            let pos = 8 + headerLen;
            let parsedTracks = 0;

            while (pos + 8 <= d.length && parsedTracks < numTracks) {
                const id = String.fromCharCode(d[pos], d[pos + 1], d[pos + 2], d[pos + 3]);
                const len = readU32(d, pos + 4);
                const start = pos + 8;
                const end = Math.min(d.length, start + len);
                if (id === 'MTrk') {
                    this._parseTrack(d, start, end, rawEvents);
                    parsedTracks++;
                }
                pos = start + len;
                if (len === 0) break; // 防御异常文件死循环
            }

            // --- 按时间排序（同 tick 时：program/控制 → noteOff → noteOn） ---
            const priority = { tempo: 0, program: 1, controller: 2, noteOff: 3, noteOn: 4 };
            rawEvents.sort((a, b) => (a.ticks - b.ticks) || ((priority[a.type] ?? 9) - (priority[b.type] ?? 9)));

            // --- 构建速度（tempo）映射 ---
            const tempoEvents = rawEvents.filter(e => e.type === 'tempo');
            const tempoMap = this._buildTempoMap(tempoEvents, division);

            // --- 为每个 noteOn 绑定当时的音色；补齐缺失的 noteOff；计算总时长 ---
            const programByChannel = new Array(16).fill(0);
            const openNotes = new Map(); // ch:note -> noteOn 事件
            const events = [];
            let noteCount = 0;
            let maxTick = 0;

            for (const ev of rawEvents) {
                if (ev.type === 'tempo') continue;
                if (ev.type === 'program') {
                    programByChannel[ev.channel] = ev.program;
                } else if (ev.type === 'noteOn') {
                    ev.timbre = programToTimbre(ev.channel, programByChannel[ev.channel] || 0);
                    const key = ev.channel + ':' + ev.note;
                    openNotes.set(key, ev); // 同音未结束再次按下：直接覆盖
                    noteCount++;
                    if (ev.ticks > maxTick) maxTick = ev.ticks;
                    events.push(ev);
                    continue;
                } else if (ev.type === 'noteOff') {
                    openNotes.delete(ev.channel + ':' + ev.note);
                    if (ev.ticks > maxTick) maxTick = ev.ticks;
                    events.push(ev);
                    continue;
                } else if (ev.type === 'controller') {
                    // 保留延音踏板(64)、音量(7)、表情(11)、声像(10) 等控制器，供播放器使用
                    events.push(ev);
                    continue;
                } else {
                    continue; // program 等其余事件已在解析阶段消化
                }
            }

            // 没等到 noteOff 的音符：补一个收尾事件（防止长按不松）
            if (openNotes.size > 0) {
                const endTick = Math.max(maxTick, 1);
                openNotes.forEach((onEv, key) => {
                    const [ch, note] = key.split(':').map(Number);
                    events.push({ ticks: endTick, type: 'noteOff', channel: ch, note, velocity: 0 });
                });
                rawEvents.sort((a, b) => (a.ticks - b.ticks) || 0);
            }
            events.sort((a, b) => (a.ticks - b.ticks) || ((priority[a.type] ?? 9) - (priority[b.type] ?? 9)));

            const totalTicks = maxTick;
            const duration = this._tickToSeconds(totalTicks, tempoMap);

            return {
                format,
                tracks: parsedTracks,
                division,
                events,
                tempoMap,
                totalTicks,
                duration,
                noteCount
            };
        }

        static _parseTrack(d, start, end, out) {
            let p = start;
            let tick = 0;
            let runningStatus = 0;

            while (p < end) {
                // 1. delta time
                const delta = readVarLen(d, p, end);
                if (!delta.ok) break;
                p = delta.pos;
                tick += delta.value;
                if (p >= end) break;

                let status = d[p];

                // 2. Meta 事件
                if (status === 0xFF) {
                    p++;
                    if (p >= end) break;
                    const type = d[p++];
                    const len = readVarLen(d, p, end);
                    if (!len.ok) break;
                    p = len.pos;
                    if (type === 0x51 && len.value >= 3 && p + 3 <= end) {
                        const tempo = (d[p] << 16) | (d[p + 1] << 8) | d[p + 2];
                        if (tempo > 0) out.push({ ticks: tick, type: 'tempo', tempo });
                    }
                    if (type === 0x2F) break; // End of Track
                    p += len.value;
                    runningStatus = 0; // 关键：Meta 事件会清除 running status
                    if (p <= start || p > end) break;
                    continue;
                }

                // 3. SysEx
                if (status === 0xF0 || status === 0xF7) {
                    p++;
                    const len = readVarLen(d, p, end);
                    if (!len.ok) break;
                    p = len.pos + len.value;
                    runningStatus = 0;
                    continue;
                }

                // 4. 通道事件
                let cmd, channel;
                if (status & 0x80) {
                    runningStatus = status;
                    p++;
                } else {
                    status = runningStatus;
                    if (!status) {
                        // 没有可用的 running status，数据错乱，结束当前轨道
                        break;
                    }
                }
                cmd = status >> 4;
                channel = status & 0x0F;

                if (cmd === 0x8 || cmd === 0x9 || cmd === 0xA || cmd === 0xB || cmd === 0xE) {
                    if (p + 2 > end) break;
                    const data1 = d[p], data2 = d[p + 1];
                    // 数据字节非法（高位为 1）视为文件损坏，停止解析本轨道
                    if (data1 > 0x7F || data2 > 0x7F) break;
                    p += 2;
                    if (cmd === 0x9 && data2 > 0) {
                        out.push({ ticks: tick, type: 'noteOn', channel, note: data1, velocity: data2 });
                    } else if (cmd === 0x8 || cmd === 0x9) {
                        out.push({ ticks: tick, type: 'noteOff', channel, note: data1, velocity: data2 });
                    } else if (cmd === 0xB) {
                        out.push({ ticks: tick, type: 'controller', channel, controller: data1, value: data2 });
                    }
                } else if (cmd === 0xC) {
                    if (p + 1 > end) break;
                    const program = d[p] & 0x7F; // 个别文件 program 超出 127，温和处理
                    p += 1;
                    out.push({ ticks: tick, type: 'program', channel, program });
                } else if (cmd === 0xD) {
                    if (p + 1 > end) break;
                    p += 1;
                } else {
                    // 未知状态字节，结束本轨道
                    break;
                }
            }
        }

        static _buildTempoMap(tempoEvents, division) {
            const list = tempoEvents.map(e => ({ ticks: e.ticks, tempo: e.tempo }));
            if (list.length === 0 || list[0].ticks > 0) list.unshift({ ticks: 0, tempo: 500000 });
            list.sort((a, b) => a.ticks - b.ticks);

            const starts = [];
            const secPerTick = [];
            const startSec = [];
            let acc = 0;
            for (let i = 0; i < list.length; i++) {
                const cur = list[i];
                const nextTick = i + 1 < list.length ? list[i + 1].ticks : Infinity;
                const spt = (cur.tempo / 1e6) / division;
                if (i > 0) acc += (cur.ticks - list[i - 1].ticks) * secPerTick[i - 1];
                starts.push(cur.ticks);
                secPerTick.push(spt);
                startSec.push(acc);
                if (nextTick === cur.ticks) { /* 同一 tick 多个 tempo，后者生效 */ }
            }
            return { starts, secPerTick, startSec };
        }

        static _tickToSeconds(tick, map) {
            if (tick <= 0) return 0;
            const { starts, secPerTick, startSec } = map;
            // 找到最后一个 starts[i] <= tick
            let lo = 0, hi = starts.length - 1, idx = 0;
            while (lo <= hi) {
                const mid = (lo + hi) >> 1;
                if (starts[mid] <= tick) { idx = mid; lo = mid + 1; } else hi = mid - 1;
            }
            return startSec[idx] + (tick - starts[idx]) * secPerTick[idx];
        }

        // 实例方法：供播放器做 tick <-> 秒 转换
        static tickToSeconds(parsed, tick) {
            return this._tickToSeconds(tick, parsed.tempoMap);
        }

        static secondsToTick(parsed, sec) {
            if (sec <= 0) return 0;
            const { starts, secPerTick, startSec } = parsed.tempoMap;
            let lo = 0, hi = starts.length - 1, idx = 0;
            while (lo <= hi) {
                const mid = (lo + hi) >> 1;
                if (startSec[mid] <= sec) { idx = mid; lo = mid + 1; } else hi = mid - 1;
            }
            return starts[idx] + (sec - startSec[idx]) / secPerTick[idx];
        }
    }

    MidiParser.NOTE_NAMES = NOTE_NAMES;
    MidiParser.programToTimbre = programToTimbre;
    global.MidiParser = MidiParser;
})(typeof window !== 'undefined' ? window : globalThis);