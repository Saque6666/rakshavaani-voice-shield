'use strict';
const fs = require('node:fs'); const path = require('node:path');
const { dataDir } = require('./settings');
/**
 * Call-history persistence: local JSON file, no database, no account.
 * data/calls.json holds completed calls, newest first, capped at 200.
 * Writes are atomic (temp file + rename) so a crash mid-write cannot
 * corrupt the history. The file is gitignored — history lives on the
 * machine that ran the calls, never in the repo.
 */
const MAX_CALLS = 200;
function callsPath() { return path.join(dataDir(), 'calls.json'); }
function loadCalls() {
  try {
    const raw = JSON.parse(fs.readFileSync(callsPath(), 'utf8'));
    return Array.isArray(raw) ? raw : [];
  } catch { return []; }
}
function writeCalls(calls) {
  fs.mkdirSync(dataDir(), { recursive: true });
  const tmp = callsPath() + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(calls, null, 2));
  fs.renameSync(tmp, callsPath());
}
function saveCall(record) {
  const calls = loadCalls().filter(c => c.id !== record.id);
  calls.unshift(record);
  calls.length = Math.min(calls.length, MAX_CALLS);
  writeCalls(calls);
  return record;
}
function listCalls() {
  return loadCalls().map(c => ({
    id: c.id, source: c.source, startedAt: c.startedAt, endedAt: c.endedAt,
    verdict: c.verdict, score: c.score, turns: c.turns ? c.turns.length : (c.transcript || []).length,
    patterns: (c.patterns || []).map(p => p.label || p.id), language: c.language || null,
  }));
}
function getCall(id) { return loadCalls().find(c => c.id === id) || null; }
function deleteCall(id) {
  const calls = loadCalls(); const next = calls.filter(c => c.id !== id);
  if (next.length === calls.length) return false;
  writeCalls(next); return true;
}
function clearCalls() { writeCalls([]); }
module.exports = { MAX_CALLS, callsPath, loadCalls, saveCall, listCalls, getCall, deleteCall, clearCalls };
