'use strict';
const fs = require('node:fs'); const path = require('node:path');
/**
 * Settings that persist (server-side, data/settings.json).
 *   language            – Conversation Relay STT/TTS language (env RELAY_LANGUAGE wins)
 *   strictness          – lenient | standard | strict | custom (preset sets thresholds)
 *   scamThreshold       – score >= this is a "scam" verdict (default 60)
 *   suspiciousThreshold – score >= this is "suspicious" (default 35)
 *   maxTurns            – interrogation turns before the crew must verdict (default 5)
 *   llmEnabled          – allow the optional advisory LLM note (default true; verdict never depends on it)
 * Defaults reproduce the original behaviour exactly, so the scripted eval
 * and existing tests are unaffected unless Ace changes a setting.
 */
const DEFAULTS = Object.freeze({
  language: 'en-US', strictness: 'standard',
  scamThreshold: 60, suspiciousThreshold: 35, maxTurns: 5, llmEnabled: true,
});
const PRESETS = Object.freeze({
  lenient: { scamThreshold: 70, suspiciousThreshold: 45 },
  standard: { scamThreshold: 60, suspiciousThreshold: 35 },
  strict: { scamThreshold: 50, suspiciousThreshold: 30 },
});
function dataDir() {
  return process.env.VOICE_SHIELD_DATA_DIR || path.join(__dirname, '..', 'data');
}
function settingsPath() { return path.join(dataDir(), 'settings.json'); }
/** Validate a partial settings object; returns {ok, settings, errors}. */
function validate(patch) {
  const errors = [];
  if (patch === null || typeof patch !== 'object' || Array.isArray(patch)) return { ok: false, settings: null, errors: ['settings must be an object'] };
  const out = {};
  if (patch.language !== undefined) {
    if (typeof patch.language !== 'string' || !/^[a-z]{2}(-[A-Z]{2})?$/.test(patch.language)) errors.push('language must look like en-US');
    else out.language = patch.language;
  }
  if (patch.strictness !== undefined) {
    if (!Object.keys(PRESETS).includes(patch.strictness) && patch.strictness !== 'custom') errors.push('strictness must be lenient, standard, strict or custom');
    else out.strictness = patch.strictness;
  }
  for (const k of ['scamThreshold', 'suspiciousThreshold']) {
    if (patch[k] !== undefined) {
      if (!Number.isInteger(patch[k]) || patch[k] < 0 || patch[k] > 100) errors.push(`${k} must be an integer 0-100`);
      else out[k] = patch[k];
    }
  }
  if (patch.maxTurns !== undefined) {
    if (!Number.isInteger(patch.maxTurns) || patch.maxTurns < 1 || patch.maxTurns > 10) errors.push('maxTurns must be an integer 1-10');
    else out.maxTurns = patch.maxTurns;
  }
  if (patch.llmEnabled !== undefined) {
    if (typeof patch.llmEnabled !== 'boolean') errors.push('llmEnabled must be true or false');
    else out.llmEnabled = patch.llmEnabled;
  }
  if (errors.length) return { ok: false, settings: null, errors };
  // A named strictness preset sets both thresholds unless explicit thresholds came with it.
  if (out.strictness && out.strictness !== 'custom' && out.scamThreshold === undefined && out.suspiciousThreshold === undefined)
    Object.assign(out, PRESETS[out.strictness]);
  if (out.scamThreshold !== undefined && out.suspiciousThreshold !== undefined && out.scamThreshold <= out.suspiciousThreshold)
    errors.push('scamThreshold must be greater than suspiciousThreshold');
  if (errors.length) return { ok: false, settings: null, errors };
  return { ok: true, settings: out, errors: [] };
}
/** Effective settings: defaults overlaid with the persisted file (if any). */
function load() {
  let saved = {};
  try { saved = JSON.parse(fs.readFileSync(settingsPath(), 'utf8')); } catch { saved = {}; }
  const merged = { ...DEFAULTS, ...(saved && typeof saved === 'object' ? saved : {}) };
  const v = validate(merged);
  if (!v.ok) return { ...DEFAULTS }; // corrupt file: fall back to defaults, never crash a call
  // If thresholds were set explicitly, strictness is whatever the file says.
  return v.settings;
}
/** Persist a validated patch merged over current settings; returns the new effective settings. */
function save(patch) {
  const current = load();
  // A named strictness preset sets both thresholds — apply it to the patch
  // BEFORE merging over current, or the current thresholds would block it.
  const effective = { ...patch };
  if (effective.strictness && effective.strictness !== 'custom' &&
      effective.scamThreshold === undefined && effective.suspiciousThreshold === undefined)
    Object.assign(effective, PRESETS[effective.strictness]);
  const v = validate({ ...current, ...effective });
  if (!v.ok) return { ok: false, errors: v.errors };
  const next = v.settings;
  // Thresholds edited by hand without a named preset mean custom strictness.
  if (effective.scamThreshold !== undefined || effective.suspiciousThreshold !== undefined) {
    const preset = Object.entries(PRESETS).find(([, p]) => p.scamThreshold === next.scamThreshold && p.suspiciousThreshold === next.suspiciousThreshold);
    next.strictness = preset ? preset[0] : 'custom';
  }
  if (next.scamThreshold <= next.suspiciousThreshold) return { ok: false, errors: ['scamThreshold must be greater than suspiciousThreshold'] };
  fs.mkdirSync(dataDir(), { recursive: true });
  const tmp = settingsPath() + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(next, null, 2));
  fs.renameSync(tmp, settingsPath());
  return { ok: true, settings: next };
}
module.exports = { DEFAULTS, PRESETS, load, save, validate, settingsPath, dataDir };
