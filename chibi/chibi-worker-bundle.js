'use strict';
// chibi-tts worker: chibi-runtime 0.4.0 frontend + wasm-bindgen glue (Apache-2.0, simulacra-inc)
// Japanese front end for the browser: layer 1 of layout ja-l1-1 (from chibi-yomi, or from Haqumei's Numeric
// prosody marks and NJD words) -> what a model reads. A line-for-line port of chibi_tts.text (Python: tokenize,
// nucleus_flags, falls_within_phrases, mark_nuclei, devoice, model_input); keep the two alike. An ES module copy of
// chibi-tts's web/public/frontend.js, with the same functions and behaviour.

const PAD = "<pad>", BOS = "<bos>", EOS = "<eos>", SP = "<sp>", UNK = "<unk>";
const PUNCTUATION = ["_", "?", "!"];
const BOUNDARY_MARKS = { "#": SP, "sp": SP, "_": "_", "pau": "_", "?": "?", "!": "!" };
const IGNORED_MARKS = new Set(["{", "}", "^", "$"]);
const ALLOPHONES = { Nd: "N", Ng: "N", Nm: "N", Npl: "N", Nq: "N", Nr: "N",
                     clk: "cl", clp: "cl", clq: "cl", cls: "cl", clt: "cl", clv: "cl" };
const PITCH = { "0": 1, "1": 2 };
// Of two boundary tokens in a row only the stronger is kept: 「そう、？」 keeps its question.
const RANK = { [SP]: 0, "_": 1, "?": 2, "!": 2 };

// symbols: the model's inventory in id order (the model file's input.symbols).
function tokenizer(symbols) {
  const id = new Map(symbols.map((symbol, index) => [symbol, index]));
  const specials = new Set([PAD, BOS, EOS, SP, UNK, ...PUNCTUATION]);
  const phones = new Set(symbols.filter((symbol) => !specials.has(symbol)));

  return function tokenize(marks) {
    const out = [BOS], stress = [0], unknown = [];
    const boundary = (token) => {
      const last = out[out.length - 1];
      if (last === BOS) return;
      if (last === SP || PUNCTUATION.includes(last)) {
        if (RANK[token] > RANK[last]) out[out.length - 1] = token;
        return;
      }
      out.push(token);
      stress.push(0);
    };
    for (let mark of marks) {
      if (IGNORED_MARKS.has(mark)) continue;
      if (mark in BOUNDARY_MARKS) { boundary(BOUNDARY_MARKS[mark]); continue; }
      const colon = mark.lastIndexOf(":");
      let phone = colon > 0 ? mark.slice(0, colon) : mark;
      const level = colon > 0 ? mark.slice(colon + 1) : "";
      phone = ALLOPHONES[phone] || phone;
      if (!phones.has(phone)) { unknown.push(phone); phone = UNK; }
      out.push(phone);
      stress.push(PITCH[level] || 0);
    }
    while (out[out.length - 1] === SP) { out.pop(); stress.pop(); }
    out.push(EOS);
    stress.push(0);
    if (!out.some((s) => phones.has(s) || s === UNK)) return null;     // nothing to pronounce
    return { symbols: out, ids: out.map((s) => id.get(s)), stress, unknown };
  };
}

// Layer 1 (chibi_tts.text): pitch 3 is a high mora with a fall after it; vowels are devoiced by rule.
const LOW = 1, HIGH = 2, FALL = 3;
const MORA_END = new Set(["a", "i", "u", "e", "o", "A", "I", "U", "E", "O", "N", "cl"]);
const FOLD = { A: "a", I: "i", U: "u", E: "e", O: "o" };
const VOICELESS_ONSETS = new Set(["k", "s", "t", "h", "p", "f", "sh", "ch", "ts", "ky", "hy", "py", "fy", "ty", "kw"]);
const FRICATIVES = new Set(["s", "sh", "h", "f", "hy", "fy"]);
const FINAL = new Set(["_", "?", "!", EOS]);
const PAUSE_READINGS = new Set(["、", "？", "?", "！", "!"]);

// Haqumei's NJD words (Phonemizer.words: reading, pronunciation, accent type, morae and chain flag, one word a
// line) -> whether each mora is the nucleus of its accent phrase. A phrase starts at a word not chained to the one
// before or after a pause; its accent type is its first word's: 0 is flat, k puts the nucleus on its k-th mora.
function nucleusFlags(words) {
  const phrases = [];
  let pause = false;
  for (const line of words.split("\n")) {
    if (!line) continue;
    const [read, pron, accent, morae, chain] = line.split("\t");
    if (Number(morae) === 0) {
      pause = pause || PAUSE_READINGS.has(read) || PAUSE_READINGS.has(pron);
      continue;
    }
    if (phrases.length && Number(chain) === 1 && !pause) phrases[phrases.length - 1][0] += Number(morae);
    else phrases.push([Number(morae), Number(accent)]);
    pause = false;
  }
  return phrases.flatMap(([morae, accent]) => Array.from({ length: morae }, (_, k) => k + 1 === accent));
}

// When the words cannot be matched to the morae: a high mora followed by a low one in its phrase.
function fallsWithinPhrases(phones) {
  const flags = [];
  let phrase = [];
  phones.symbols.forEach((s, i) => {
    if (MORA_END.has(s)) phrase.push(phones.stress[i]);
    else if (s === SP || s === EOS || PUNCTUATION.includes(s)) {
      for (let k = 0; k + 1 < phrase.length; k++) flags.push(phrase[k] === HIGH && phrase[k + 1] === LOW);
      if (phrase.length) flags.push(false);
      phrase = [];
    }
  });
  return flags;
}

// symbols: the model's inventory in id order. read(marks, words, pitchLevels) gives what that model reads of
// Haqumei's output, or null when there is nothing to pronounce; read.layer1(marks, words) gives layer 1 of it, and
// read.fromLayer1(symbols, pitch, pitchLevels) what the model reads of any front end's layer 1 (chibi-yomi's).
function reader(symbols) {
  const tokenize = tokenizer(symbols);
  const id = new Map(symbols.map((symbol, index) => [symbol, index]));
  const specials = new Set([PAD, BOS, EOS, SP, UNK, ...PUNCTUATION]);
  const phones = new Set(symbols.filter((symbol) => !specials.has(symbol)));
  const result = (symbols, stress, unknown) => ({ symbols, ids: symbols.map((s) => id.get(s)), stress, unknown });

  function markNuclei(tokens, flags) {
    const morae = [];
    let onset = [];
    tokens.symbols.forEach((s, i) => {
      if (MORA_END.has(s)) { morae.push([...onset, i]); onset = []; }
      else if (phones.has(s) || s === UNK) onset.push(i);
    });
    if (morae.length !== flags.length) return null;
    const stress = tokens.stress.slice();
    morae.forEach((mora, k) => { if (flags[k]) for (const i of mora) if (stress[i] === HIGH) stress[i] = FALL; });
    return result(tokens.symbols.map((s) => FOLD[s] || s), stress, tokens.unknown);
  }

  // Rule devoice-v2: chibi_tts.text.devoice.
  function devoice(symbols, stress) {
    const morae = [];
    let onset = [];
    symbols.forEach((s, i) => {
      if (s === SP || s === EOS || PUNCTUATION.includes(s)) {
        const last = morae[morae.length - 1];
        if (last && (last.after === "" || last.after === SP)) last.after = s;
        return;
      }
      if (MORA_END.has(s)) { morae.push({ onset, end: i, pitch: stress[i], after: "" }); onset = []; }
      else if (phones.has(s)) onset.push(s);
    });
    const out = symbols.slice();
    const done = morae.map(() => false);
    const candidate = (m) => (out[m.end] === "i" || out[m.end] === "u") && m.onset.length > 0
      && VOICELESS_ONSETS.has(m.onset[m.onset.length - 1]);
    const canGo = (k) => {
      const m = morae[k];
      if (FINAL.has(m.after) || k + 1 === morae.length) return m.onset[m.onset.length - 1] === "s" && out[m.end] === "u";
      const next = morae[k + 1];
      return m.pitch !== FALL && symbols[next.end] !== "cl" && next.onset.length > 0 && VOICELESS_ONSETS.has(next.onset[0]);
    };
    let k = 0;
    while (k < morae.length) {
      if (!candidate(morae[k]) || (k && done[k - 1]) || !canGo(k)) { k += 1; continue; }
      const next = k + 1 < morae.length ? morae[k + 1] : null;
      if (next && !FINAL.has(morae[k].after) && FRICATIVES.has(next.onset[0]) && candidate(next) && canGo(k + 1)) {
        done[k + 1] = true;
        k += 2;
        continue;
      }
      done[k] = true;
      k += 1;
    }
    morae.forEach((m, j) => { if (done[j]) out[m.end] = out[m.end].toUpperCase(); });
    return out;
  }

  // Layer 1 -> what a model with `pitchLevels` pitch values reads: devoiced by rule, a fall read as high by a model
  // with three (chibi_tts.text.model_input).
  function modelInput(layer, pitch, pitchLevels, unknown) {
    const stress = pitchLevels === 4 ? pitch.slice() : pitch.map((s) => (s === FALL ? HIGH : s));
    return result(devoice(layer, pitch), stress, unknown);
  }

  function layer1(marks, words) {
    const tokens = tokenize(marks);
    if (!tokens) return null;
    return markNuclei(tokens, nucleusFlags(words)) || markNuclei(tokens, fallsWithinPhrases(tokens));
  }

  function read(marks, words, pitchLevels) {
    const layer = layer1(marks, words);
    return layer && modelInput(layer.symbols, layer.stress, pitchLevels, layer.unknown);
  }
  read.layer1 = layer1;
  // Symbol names the model does not have become <unk>, as the tokenizer makes them.
  read.fromLayer1 = (layer, pitch, pitchLevels) => {
    const unknown = [];
    const named = layer.map((s) => (id.has(s) ? s : (unknown.push(s), UNK)));
    if (!named.some((s) => phones.has(s) || s === UNK)) return null;     // nothing to pronounce
    return modelInput(named, pitch, pitchLevels, unknown);
  };
  return read;
}

const ENDS = "。．！？!?…";
const OPENING = "「『（(【〈《“‘";
const CLOSING = "」』）)】〉》\"'”’";
const SPACE = /[\s﻿]+/g;

// A full-width ． between two digits (１．５) is a decimal point, not the end of a sentence.
const decimalPoint = (chars, i) => chars[i] === "．" && i > 0 && i < chars.length - 1
  && /\p{Nd}/u.test(chars[i - 1]) && /\p{Nd}/u.test(chars[i + 1]);

// Sentences end after 。！？ (or ． ! ? …) outside brackets, together with the closing
// brackets and marks right after them; line breaks end one too.
// chibi_tts.speak.sentences splits the same way; keep the two alike.
function sentences(text) {
  const parts = [];
  for (const line of text.split(/[\r\n]+/)) {
    const chars = [...line.replace(SPACE, " ").trim()];
    let current = "", depth = 0, ended = false;
    chars.forEach((char, i) => {
      if (ended && (CLOSING.includes(char) || ENDS.includes(char))) {
        parts[parts.length - 1] += char;             // 行こう！」 keeps its bracket, ！？ stays together
        return;
      }
      ended = false;
      current += char;
      if (OPENING.includes(char)) depth += 1;
      else if (CLOSING.includes(char) && depth) depth -= 1;
      else if (ENDS.includes(char) && !depth && !decimalPoint(chars, i)) { parts.push(current); current = ""; ended = true; }
    });
    if (current.trim()) parts.push(current);
  }
  const merged = [];
  for (const part of parts) {
    if (merged.length && !/[\p{L}\p{N}]/u.test(part)) merged[merged.length - 1] += part;
    else merged.push(part);
  }
  return merged.filter((part) => /[\p{L}\p{N}]/u.test(part)).map((part) => part.trim());
}

// 。 is added when the text ends without a final mark. chibi_tts.speak.finished does the same.
function finished(text) {
  const body = text.replace(/[\s﻿]+$/, "");
  if (!body) return text;
  let end = body.length;
  while (end > 0 && CLOSING.includes(body[end - 1])) end -= 1;
  const last = body.slice(end - 1, end);
  return (ENDS + "、，,").includes(last) && last ? text : body + "。";
}

// Smaller pieces: after 、 and the like, else two halves by characters. chibi_tts.speak.shorter does the same.
function shorter(text) {
  const pieces = text.split(/(?<=[、，,；;：:])/).filter((piece) => piece);
  if (pieces.length > 1) return pieces;
  const chars = [...text];
  if (chars.length < 2) return [];
  const half = Math.ceil(chars.length / 2);
  return [chars.slice(0, half).join(""), chars.slice(half).join("")];
}



const ChibiTtsGlue = (() => {
/* @ts-self-types="./chibi_tts.d.ts" */

class Synthesizer {
    static __wrap(ptr) {
        const obj = Object.create(Synthesizer.prototype);
        obj.__wbg_ptr = ptr;
        SynthesizerFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        SynthesizerFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_synthesizer_free(ptr, 0);
    }
    /**
     * The frames of each token in the last call.
     * @returns {Uint32Array}
     */
    durations() {
        const ret = wasm.synthesizer_durations(this.__wbg_ptr);
        var v1 = getArrayU32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * The model in the GGUF file written where `reserve` pointed.
     * @returns {Synthesizer}
     */
    static from_reserved() {
        const ret = wasm.synthesizer_from_reserved();
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return Synthesizer.__wrap(ret[0]);
    }
    /**
     * The most ids an utterance may have, edge tokens included.
     * @returns {number}
     */
    max_tokens() {
        const ret = wasm.synthesizer_max_tokens(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * Values of the pitch mark the model reads.
     * @returns {number}
     */
    pitch_values() {
        const ret = wasm.synthesizer_pitch_values(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * @returns {number}
     */
    sample_rate() {
        const ret = wasm.synthesizer_sample_rate(this.__wbg_ptr);
        return ret >>> 0;
    }
    /**
     * The input symbols in id order, for js/frontend.js's reader.
     * @returns {string[]}
     */
    symbols() {
        const ret = wasm.synthesizer_symbols(this.__wbg_ptr);
        var v1 = getArrayJsValueFromWasm0(ret[0], ret[1]);
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
    /**
     * Audio at the model's sample rate. `noise` and `phase_white`, when not empty, replace the generated noise and the
     * white noise of the phase noise, for comparing with PyTorch.
     * @param {Uint32Array | number[]} ids
     * @param {Uint32Array | number[]} stress
     * @param {number} voice
     * @param {number} speed
     * @param {number} pitch_shift
     * @param {number} pitch_range
     * @param {number} seed
     * @param {Float32Array | number[]} noise
     * @param {Float32Array | number[]} phase_white
     * @returns {Float32Array}
     */
    synthesize(ids, stress, voice, speed, pitch_shift, pitch_range, seed, noise, phase_white) {
        const val5 = +voice;
        const val6 = +speed;
        const val7 = +pitch_shift;
        const val8 = +pitch_range;
        const val9 = +seed;
        let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3;
        try {
            ptr0 = passArray32ToWasm0(ids, wasm.__wbindgen_malloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passArray32ToWasm0(stress, wasm.__wbindgen_malloc);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passArrayF32ToWasm0(noise, wasm.__wbindgen_malloc);
            len2 = WASM_VECTOR_LEN;
            ptr3 = passArrayF32ToWasm0(phase_white, wasm.__wbindgen_malloc);
            len3 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr3) { wasm.__wbindgen_free(ptr3, len3 * 4, 4); }
            if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 4, 4); }
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 4, 4); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 4, 4); }
            throw e;
        }
        const ret = wasm.synthesizer_synthesize(this.__wbg_ptr, ptr0, len0, ptr1, len1, val5, val6, val7, val8, val9, ptr2, len2, ptr3, len3);
        if (ret[3]) {
            throw takeFromExternrefTable0(ret[2]);
        }
        var v10 = getArrayF32FromWasm0(ret[0], ret[1]).slice();
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v10;
    }
    /**
     * The voices' names, by the index `synthesize` takes.
     * @returns {string[]}
     */
    voices() {
        const ret = wasm.synthesizer_voices(this.__wbg_ptr);
        var v1 = getArrayJsValueFromWasm0(ret[0], ret[1]);
        wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
        return v1;
    }
}
if (Symbol.dispose) Synthesizer.prototype[Symbol.dispose] = Synthesizer.prototype.free;

/**
 * @returns {Float64Array}
 */
function heap() {
    const ret = wasm.heap();
    var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
    return v1;
}

/**
 * @param {number} length
 * @returns {number}
 */
function reserve(length) {
    const ret = wasm.reserve(length);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0] >>> 0;
}

function reset_peak() {
    wasm.reset_peak();
}

/**
 * @returns {any}
 */
function wasm_memory() {
    const ret = wasm.wasm_memory();
    return ret;
}
function __wbg_get_imports() {
    const import0 = {
        __proto__: null,
        __wbg_Error_208446807d0d1e30: function(arg0, arg1) {
            const ret = Error(getStringFromWasm0(arg0, arg1));
            return ret;
        },
        __wbg___wbindgen_memory_17a1178bc3328ea3: function() {
            const ret = wasm.memory;
            return ret;
        },
        __wbg___wbindgen_throw_4c88d8bf264fd984: function(arg0, arg1) {
            throw new Error(getStringFromWasm0(arg0, arg1));
        },
        __wbindgen_generic_0000000000000001: function(arg0, arg1) {
            // Cast intrinsic for `Ref(String) -> Externref`.
            const ret = getStringFromWasm0(arg0, arg1);
            return ret;
        },
        __wbindgen_init_externref_table: function() {
            const table = wasm.__wbindgen_externrefs;
            table.set(0, undefined);
            table.set(1024, undefined);
            table.set(1025, null);
            table.set(1026, true);
            table.set(1027, false);
        },
    };
    return {
        __proto__: null,
        "./chibi_tts_bg.js": import0,
    };
}

const SynthesizerFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_synthesizer_free(ptr, 1));

function getArrayF32FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getFloat32ArrayMemory0().subarray(ptr / 4, ptr / 4 + len);
}

function getArrayF64FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getFloat64ArrayMemory0().subarray(ptr / 8, ptr / 8 + len);
}

function getArrayJsValueFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    const mem = getDataViewMemory0();
    const result = [];
    for (let i = ptr; i < ptr + 4 * len; i += 4) {
        result.push(wasm.__wbindgen_externrefs.get(mem.getUint32(i, true)));
    }
    wasm.__externref_drop_slice(ptr, len);
    return result;
}

function getArrayU32FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint32ArrayMemory0().subarray(ptr / 4, ptr / 4 + len);
}

let cachedDataViewMemory0 = null;
function getDataViewMemory0() {
    if (cachedDataViewMemory0 === null || cachedDataViewMemory0.buffer.detached === true || (cachedDataViewMemory0.buffer.detached === undefined && cachedDataViewMemory0.buffer !== wasm.memory.buffer)) {
        cachedDataViewMemory0 = new DataView(wasm.memory.buffer);
    }
    return cachedDataViewMemory0;
}

let cachedFloat32ArrayMemory0 = null;
function getFloat32ArrayMemory0() {
    if (cachedFloat32ArrayMemory0 === null || cachedFloat32ArrayMemory0.byteLength === 0) {
        cachedFloat32ArrayMemory0 = new Float32Array(wasm.memory.buffer);
    }
    return cachedFloat32ArrayMemory0;
}

let cachedFloat64ArrayMemory0 = null;
function getFloat64ArrayMemory0() {
    if (cachedFloat64ArrayMemory0 === null || cachedFloat64ArrayMemory0.byteLength === 0) {
        cachedFloat64ArrayMemory0 = new Float64Array(wasm.memory.buffer);
    }
    return cachedFloat64ArrayMemory0;
}

function getStringFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return decodeText(getUint8ArrayMemory0().subarray(ptr, ptr + len));
}

let cachedUint32ArrayMemory0 = null;
function getUint32ArrayMemory0() {
    if (cachedUint32ArrayMemory0 === null || cachedUint32ArrayMemory0.byteLength === 0) {
        cachedUint32ArrayMemory0 = new Uint32Array(wasm.memory.buffer);
    }
    return cachedUint32ArrayMemory0;
}

let cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
    if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
        cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
    }
    return cachedUint8ArrayMemory0;
}

function passArray32ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 4, 4) >>> 0;
    getUint32ArrayMemory0().set(arg, ptr / 4);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passArrayF32ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 4, 4) >>> 0;
    getFloat32ArrayMemory0().set(arg, ptr / 4);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function takeFromExternrefTable0(idx) {
    const value = wasm.__wbindgen_externrefs.get(idx);
    wasm.__externref_table_dealloc(idx);
    return value;
}

let cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
cachedTextDecoder.decode();
const MAX_SAFARI_DECODE_BYTES = 2146435072;
let numBytesDecoded = 0;
function decodeText(bytes) {
    numBytesDecoded += bytes.length;
    if (numBytesDecoded >= MAX_SAFARI_DECODE_BYTES) {
        cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
        cachedTextDecoder.decode();
        numBytesDecoded = bytes.length;
    }
    return cachedTextDecoder.decode(bytes);
}

let WASM_VECTOR_LEN = 0;

let wasmModule, wasmInstance, wasm;
function __wbg_finalize_init(instance, module) {
    wasmInstance = instance;
    wasm = instance.exports;
    wasmModule = module;
    cachedDataViewMemory0 = null;
    cachedFloat32ArrayMemory0 = null;
    cachedFloat64ArrayMemory0 = null;
    cachedUint32ArrayMemory0 = null;
    cachedUint8ArrayMemory0 = null;
    wasm.__wbindgen_start();
    return wasm;
}

async function __wbg_load(module, imports) {
    if (typeof Response === 'function' && module instanceof Response) {
        if (!module.ok) {
            throw new Error(`failed to fetch Wasm: ${module.status} ${module.statusText} fetching '${module.url}'`);
        }

        if (typeof WebAssembly.instantiateStreaming === 'function') {
            try {
                return await WebAssembly.instantiateStreaming(module, imports);
            } catch (e) {
                const validResponse = expectedResponseType(module.type);

                if (validResponse && module.headers.get('Content-Type') !== 'application/wasm') {
                    console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", e);

                } else { throw e; }
            }
        }

        const bytes = await module.arrayBuffer();
        return await WebAssembly.instantiate(bytes, imports);
    } else {
        const instance = await WebAssembly.instantiate(module, imports);

        if (instance instanceof WebAssembly.Instance) {
            return { instance, module };
        } else {
            return instance;
        }
    }

    function expectedResponseType(type) {
        switch (type) {
            case 'basic': case 'cors': case 'default': return true;
        }
        return false;
    }
}

function initSync(module) {
    if (wasm !== undefined) return wasm;


    if (module !== undefined) {
        if (Object.getPrototypeOf(module) === Object.prototype) {
            ({module} = module)
        } else {
            console.warn('using deprecated parameters for `initSync()`; pass a single object instead')
        }
    }

    const imports = __wbg_get_imports();
    if (!(module instanceof WebAssembly.Module)) {
        module = new WebAssembly.Module(module);
    }
    const instance = new WebAssembly.Instance(module, imports);
    return __wbg_finalize_init(instance, module);
}

let __wbg_init_promise;
async function __wbg_init(module_or_path) {
    if (wasm !== undefined) return wasm;
    if (__wbg_init_promise === undefined) {
        __wbg_init_promise = __wbg_init_once(module_or_path);
        __wbg_init_promise.catch(() => { __wbg_init_promise = undefined; });
    }
    return __wbg_init_promise;
}

async function __wbg_init_once(module_or_path) {

    if (module_or_path !== undefined) {
        if (Object.getPrototypeOf(module_or_path) === Object.prototype) {
            ({module_or_path} = module_or_path)
        } else {
            console.warn('using deprecated parameters for the initialization function; pass a single object instead')
        }
    }

    if (module_or_path === undefined) {
        throw new Error('wasm bytes are required');
    }
    const imports = __wbg_get_imports();

    if (typeof module_or_path === 'string' || (typeof Request === 'function' && module_or_path instanceof Request) || (typeof URL === 'function' && module_or_path instanceof URL)) {
        module_or_path = fetch(module_or_path);
    }

    const { instance, module } = await __wbg_load(await module_or_path, imports);

    return __wbg_finalize_init(instance, module);
}



return { Synthesizer, reserve, wasm_memory, init: __wbg_init };
})();

const ChibiYomiGlue = (() => {
/* @ts-self-types="./chibi_yomi.d.ts" */

class Reader {
    static __wrap(ptr) {
        const obj = Object.create(Reader.prototype);
        obj.__wbg_ptr = ptr;
        ReaderFinalization.register(obj, obj.__wbg_ptr, obj);
        return obj;
    }
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        ReaderFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_reader_free(ptr, 0);
    }
    /**
     * Adds a word of four or more Latin letters, or a phrase of words joined by single spaces, or replaces its
     * reading; the reading is katakana and ー.
     * @param {string} word
     * @param {string} reading
     */
    add_word(word, reading) {
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(word, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = passStringToWasm0(reading, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            throw e;
        }
        const ret = wasm.reader_add_word(this.__wbg_ptr, ptr0, len0, ptr1, len1);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * The model in the GGUF file written where `reserve` pointed.
     * @returns {Reader}
     */
    static from_reserved() {
        const ret = wasm.reader_from_reserved();
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return Reader.__wrap(ret[0]);
    }
    /**
     * A sentence in NFKC -> {"tokens": the readings with their marks, "reading": the kana, "long": whether each mora is
     * long} as JSON. A sentence longer than the model reads gives empty readings and an "error".
     * @param {string} text
     * @returns {string}
     */
    read(text) {
        let deferred2_0;
        let deferred2_1;
        try {
            const ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ret = wasm.reader_read(this.__wbg_ptr, ptr0, len0);
            deferred2_0 = ret[0];
            deferred2_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * A sentence in NFKC -> layer 1 of layout ja-l1-1 as JSON: {"layout": "ja-l1-1", "symbols", "pitch" (0 to 3),
     * "tokens"}. Vowels are not devoiced: the voice model's rule devoice-v2 does that. A sentence that cannot be read
     * gives no symbols and an "error".
     * @param {string} text
     * @returns {string}
     */
    read_layer1(text) {
        let deferred2_0;
        let deferred2_1;
        try {
            const ptr0 = passStringToWasm0(text, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ret = wasm.reader_read_layer1(this.__wbg_ptr, ptr0, len0);
            deferred2_0 = ret[0];
            deferred2_1 = ret[1];
            return getStringFromWasm0(ret[0], ret[1]);
        } finally {
            wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
        }
    }
    /**
     * Replaces the English words with those of a dictionary file (the line chibi-yomi-words 2, then a word or phrase, a
     * tab and its kana a line) and returns how many there are. A file that is not one throws and leaves the words as
     * they were.
     * @param {string} tsv
     * @returns {number}
     */
    set_dictionary(tsv) {
        const ptr0 = passStringToWasm0(tsv, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.reader_set_dictionary(this.__wbg_ptr, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] >>> 0;
    }
}
if (Symbol.dispose) Reader.prototype[Symbol.dispose] = Reader.prototype.free;

/**
 * @returns {Float64Array}
 */
function heap() {
    const ret = wasm.heap();
    var v1 = getArrayF64FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 8, 8);
    return v1;
}

/**
 * @param {number} length
 * @returns {number}
 */
function reserve(length) {
    const ret = wasm.reserve(length);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0] >>> 0;
}

function reset_peak() {
    wasm.reset_peak();
}

/**
 * @returns {any}
 */
function wasm_memory() {
    const ret = wasm.wasm_memory();
    return ret;
}
function __wbg_get_imports() {
    const import0 = {
        __proto__: null,
        __wbg_Error_208446807d0d1e30: function(arg0, arg1) {
            const ret = Error(getStringFromWasm0(arg0, arg1));
            return ret;
        },
        __wbg___wbindgen_memory_17a1178bc3328ea3: function() {
            const ret = wasm.memory;
            return ret;
        },
        __wbg___wbindgen_throw_4c88d8bf264fd984: function(arg0, arg1) {
            throw new Error(getStringFromWasm0(arg0, arg1));
        },
        __wbindgen_init_externref_table: function() {
            const table = wasm.__wbindgen_externrefs;
            table.set(0, undefined);
            table.set(1024, undefined);
            table.set(1025, null);
            table.set(1026, true);
            table.set(1027, false);
        },
    };
    return {
        __proto__: null,
        "./chibi_yomi_bg.js": import0,
    };
}

const ReaderFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_reader_free(ptr, 1));

function getArrayF64FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getFloat64ArrayMemory0().subarray(ptr / 8, ptr / 8 + len);
}

let cachedFloat64ArrayMemory0 = null;
function getFloat64ArrayMemory0() {
    if (cachedFloat64ArrayMemory0 === null || cachedFloat64ArrayMemory0.byteLength === 0) {
        cachedFloat64ArrayMemory0 = new Float64Array(wasm.memory.buffer);
    }
    return cachedFloat64ArrayMemory0;
}

function getStringFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return decodeText(getUint8ArrayMemory0().subarray(ptr, ptr + len));
}

let cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
    if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
        cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
    }
    return cachedUint8ArrayMemory0;
}

function passStringToWasm0(arg, malloc, realloc) {
    if (realloc === undefined) {
        const buf = cachedTextEncoder.encode(arg);
        const ptr = malloc(buf.length, 1) >>> 0;
        getUint8ArrayMemory0().subarray(ptr, ptr + buf.length).set(buf);
        WASM_VECTOR_LEN = buf.length;
        return ptr;
    }

    let len = arg.length;
    let ptr = malloc(len, 1) >>> 0;

    const mem = getUint8ArrayMemory0();

    let offset = 0;

    for (; offset < len; offset++) {
        const code = arg.charCodeAt(offset);
        if (code > 0x7F) break;
        mem[ptr + offset] = code;
    }
    if (offset !== len) {
        if (offset !== 0) {
            arg = arg.slice(offset);
        }
        ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
        const view = getUint8ArrayMemory0().subarray(ptr + offset, ptr + len);
        const ret = cachedTextEncoder.encodeInto(arg, view);

        offset += ret.written;
        ptr = realloc(ptr, len, offset, 1) >>> 0;
    }

    WASM_VECTOR_LEN = offset;
    return ptr;
}

function takeFromExternrefTable0(idx) {
    const value = wasm.__wbindgen_externrefs.get(idx);
    wasm.__externref_table_dealloc(idx);
    return value;
}

let cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
cachedTextDecoder.decode();
const MAX_SAFARI_DECODE_BYTES = 2146435072;
let numBytesDecoded = 0;
function decodeText(bytes) {
    numBytesDecoded += bytes.length;
    if (numBytesDecoded >= MAX_SAFARI_DECODE_BYTES) {
        cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
        cachedTextDecoder.decode();
        numBytesDecoded = bytes.length;
    }
    return cachedTextDecoder.decode(bytes);
}

const cachedTextEncoder = new TextEncoder();

if (!('encodeInto' in cachedTextEncoder)) {
    cachedTextEncoder.encodeInto = function (arg, view) {
        const buf = cachedTextEncoder.encode(arg);
        view.set(buf);
        return {
            read: arg.length,
            written: buf.length
        };
    };
}

let WASM_VECTOR_LEN = 0;

let wasmModule, wasmInstance, wasm;
function __wbg_finalize_init(instance, module) {
    wasmInstance = instance;
    wasm = instance.exports;
    wasmModule = module;
    cachedFloat64ArrayMemory0 = null;
    cachedUint8ArrayMemory0 = null;
    wasm.__wbindgen_start();
    return wasm;
}

async function __wbg_load(module, imports) {
    if (typeof Response === 'function' && module instanceof Response) {
        if (!module.ok) {
            throw new Error(`failed to fetch Wasm: ${module.status} ${module.statusText} fetching '${module.url}'`);
        }

        if (typeof WebAssembly.instantiateStreaming === 'function') {
            try {
                return await WebAssembly.instantiateStreaming(module, imports);
            } catch (e) {
                const validResponse = expectedResponseType(module.type);

                if (validResponse && module.headers.get('Content-Type') !== 'application/wasm') {
                    console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", e);

                } else { throw e; }
            }
        }

        const bytes = await module.arrayBuffer();
        return await WebAssembly.instantiate(bytes, imports);
    } else {
        const instance = await WebAssembly.instantiate(module, imports);

        if (instance instanceof WebAssembly.Instance) {
            return { instance, module };
        } else {
            return instance;
        }
    }

    function expectedResponseType(type) {
        switch (type) {
            case 'basic': case 'cors': case 'default': return true;
        }
        return false;
    }
}

function initSync(module) {
    if (wasm !== undefined) return wasm;


    if (module !== undefined) {
        if (Object.getPrototypeOf(module) === Object.prototype) {
            ({module} = module)
        } else {
            console.warn('using deprecated parameters for `initSync()`; pass a single object instead')
        }
    }

    const imports = __wbg_get_imports();
    if (!(module instanceof WebAssembly.Module)) {
        module = new WebAssembly.Module(module);
    }
    const instance = new WebAssembly.Instance(module, imports);
    return __wbg_finalize_init(instance, module);
}

let __wbg_init_promise;
async function __wbg_init(module_or_path) {
    if (wasm !== undefined) return wasm;
    if (__wbg_init_promise === undefined) {
        __wbg_init_promise = __wbg_init_once(module_or_path);
        __wbg_init_promise.catch(() => { __wbg_init_promise = undefined; });
    }
    return __wbg_init_promise;
}

async function __wbg_init_once(module_or_path) {

    if (module_or_path !== undefined) {
        if (Object.getPrototypeOf(module_or_path) === Object.prototype) {
            ({module_or_path} = module_or_path)
        } else {
            console.warn('using deprecated parameters for the initialization function; pass a single object instead')
        }
    }

    if (module_or_path === undefined) {
        throw new Error('wasm bytes are required');
    }
    const imports = __wbg_get_imports();

    if (typeof module_or_path === 'string' || (typeof Request === 'function' && module_or_path instanceof Request) || (typeof URL === 'function' && module_or_path instanceof URL)) {
        module_or_path = fetch(module_or_path);
    }

    const { instance, module } = await __wbg_load(await module_or_path, imports);

    return __wbg_finalize_init(instance, module);
}



return { Reader, reserve, wasm_memory, init: __wbg_init };
})();

// Speaker logic adapted from chibi-runtime js/tts.mjs (Apache-2.0, simulacra-inc).
const symbolReader = reader;
const PITCH_MARKS = ["", "L", "H", "F"];
function checkedLayer(layer) {
  const symbols = layer.symbols, pitch = layer.pitch;
  if (!Array.isArray(symbols) || !Array.isArray(pitch) || symbols.length !== pitch.length) {
    throw new Error("reader layer1 length mismatch");
  }
  if (symbols[0] !== "<bos>" || symbols[symbols.length - 1] !== "<eos>") {
    throw new Error("reader layer1 must start with <bos> and end with <eos>");
  }
  return layer;
}
class ChibiSpeaker {
  constructor(synthesizer, readerObj) {
    this.synthesizer = synthesizer;
    this.reader = readerObj;
    this.voices = synthesizer.voices();
    this.sampleRate = synthesizer.sample_rate();
    this.maxTokens = synthesizer.max_tokens();
    this.pitchValues = synthesizer.pitch_values();
    this.frontend = symbolReader(synthesizer.symbols());
  }
  utterances(sentence) {
    const read = this.reader.read_layer1(sentence.normalize("NFKC").trim());
    const layer = typeof read === "string" ? JSON.parse(read) : read;
    const result = layer.symbols.length
      ? this.frontend.fromLayer1(checkedLayer(layer).symbols, layer.pitch, this.pitchValues)
      : null;
    if (!result) return [];
    if (result.ids.length <= this.maxTokens - 12) {
      return [{ ids: result.ids, stress: result.stress }];
    }
    return shorter(sentence).flatMap((part) => this.utterances(part));
  }
  synthesize(utterance, voice, speed) {
    const index = this.voices.indexOf(voice);
    if (index < 0) throw new Error("no voice " + voice + "; voices are " + this.voices.join(", "));
    return this.synthesizer.synthesize(
      Uint32Array.from(utterance.ids), Uint32Array.from(utterance.stress),
      index, speed, 0, 1, 0, new Float32Array(0), new Float32Array(0));
  }
  speak(text, voice, speed) {
    const chunks = [];
    for (const sentence of sentences(finished(text))) {
      for (const utterance of this.utterances(sentence)) {
        chunks.push(this.synthesize(utterance, voice, speed));
      }
    }
    if (!chunks.length) throw new Error("読み上げられる日本語がありません");
    const audio = new Float32Array(chunks.reduce((sum, c) => sum + c.length, 0));
    let offset = 0;
    for (const chunk of chunks) { audio.set(chunk, offset); offset += chunk.length; }
    let loudest = 0;
    for (const v of audio) loudest = Math.max(loudest, Math.abs(v));
    if (loudest > 0.99) for (let i = 0; i < audio.length; i++) audio[i] *= 0.99 / loudest;
    return audio;
  }
}

let chibiSpeaker = null;
function placeModel(glue, bytes) {
  const pointer = glue.reserve(bytes.length);
  new Uint8Array(glue.wasm_memory().buffer, pointer, bytes.length).set(bytes);
}
self.onmessage = async (event) => {
  const msg = event.data || {};
  try {
    if (msg.type === "init") {
      await Promise.all([
        ChibiTtsGlue.init({ module_or_path: msg.ttsWasm }),
        ChibiYomiGlue.init({ module_or_path: msg.yomiWasm })
      ]);
      placeModel(ChibiYomiGlue, msg.yomiModel);
      const readerObj = ChibiYomiGlue.Reader.from_reserved();
      if (msg.words) readerObj.set_dictionary(msg.words);
      placeModel(ChibiTtsGlue, msg.ttsModel);
      chibiSpeaker = new ChibiSpeaker(ChibiTtsGlue.Synthesizer.from_reserved(), readerObj);
      self.postMessage({ type: "ready", voices: chibiSpeaker.voices, sampleRate: chibiSpeaker.sampleRate });
    } else if (msg.type === "speak") {
      if (!chibiSpeaker) throw new Error("chibi-ttsがまだ準備できていません");
      const audio = chibiSpeaker.speak(msg.text, msg.voice, msg.speed);
      self.postMessage(
        { type: "audio", id: msg.id, sampleRate: chibiSpeaker.sampleRate, audio: audio.buffer },
        [audio.buffer]);
    }
  } catch (err) {
    self.postMessage({
      type: "error", id: msg.id || 0, init: msg.type === "init",
      message: String((err && err.message) || err)
    });
  }
};
