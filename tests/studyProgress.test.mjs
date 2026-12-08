import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const source = readFileSync(new URL('../src/studyProgress.ts', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } });
const p = await import('data:text/javascript;base64,' + Buffer.from(outputText).toString('base64'));
test('toggle and progress', () => {
  const state = p.toggleStudyDay(p.emptyStudyProgress(), 'plan', 1);
  assert.equal(p.isStudyDayCompleted(state, 'plan', 1), true);
  assert.deepEqual(p.getStudyPlanProgress(state, 'plan', 4), { completedDays: 1, progress: 25 });
  assert.deepEqual(p.toggleStudyDay(state, 'plan', 1), p.emptyStudyProgress());
});
test('storage round trip, invalid and duplicate entries', () => {
  const data = new Map();
  const previous = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: k => data.get(k) ?? null, setItem: (k,v) => data.set(k,v) } });
  try {
    const state = p.toggleStudyDay(p.emptyStudyProgress(), 'plan', 2);
    p.writeStudyProgress({ version: 1, entries: [...state.entries, ...state.entries, null] });
    assert.deepEqual(p.readStudyProgress(), state);
    data.set(p.STUDY_PROGRESS_STORAGE_KEY, '{');
    assert.deepEqual(p.readStudyProgress(), p.emptyStudyProgress());
  } finally {
    if (previous === undefined) delete globalThis.localStorage;
    else Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: previous });
  }
});
