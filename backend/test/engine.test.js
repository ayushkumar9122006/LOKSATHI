import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateScheme, normalizeProfile } from '../src/engine/eligibility.js';

const ok = { status: 'official_extract' };
const scheme = (all, verification = ok) => ({ verification, eligibility: { all } });
const status = (all, p, v) => evaluateScheme(scheme(all, v), p, new Date('2026-06-15')).status;
const income = { field: 'annual_income', op: 'lte', value: 60000 };
const br = { field: 'state', op: 'eq', value: 'BR' };

test('all conditions met is only "potentially" eligible', () => assert.equal(status([br, income], { state: 'Bihar', annual_income: '50,000' }), 'potentially_eligible'));
test('a blank, null or absent income never passes an income limit', () => {
  for (const v of ['', '  ', null, undefined]) assert.equal(status([income], { annual_income: v }), 'more_info');
});
test('zero income is a real answer', () => assert.equal(status([income], { annual_income: 0 }), 'potentially_eligible'));
test('unreadable numbers are asked again, not judged', () => {
  const r = evaluateScheme(scheme([income]), { annual_income: 'about fifty' });
  assert.equal(r.status, 'more_info'); assert.deepEqual(r.unknown_fields, ['annual_income']);
});
test('boundaries are inclusive', () => {
  assert.equal(status([income], { annual_income: 60000 }), 'potentially_eligible');
  assert.equal(status([income], { annual_income: 60001 }), 'not_eligible');
});
test('one failed condition wins over unknown ones', () => assert.equal(status([income, br], { state: 'RJ' }), 'not_eligible'));
test('"any" passes on one branch and ignores the unanswered others', () => {
  const any = { any: [{ field: 'age', op: 'lte', value: 25 }, { all: [{ field: 'education_level', op: 'eq', value: 'graduate' }, { field: 'age', op: 'lte', value: 30 }] }] };
  assert.equal(status([any], { age: 20 }), 'potentially_eligible');
  assert.equal(status([any], { age: 28 }), 'more_info');
  assert.equal(status([any], { age: 28, education_level: 'graduate' }), 'potentially_eligible');
  assert.equal(status([any], { age: 31, education_level: 'graduate' }), 'not_eligible');
});
test('an unconfirmed rule can neither accept nor reject', () => {
  const r = { ...income, confirmed: false };
  assert.equal(status([br, r], { state: 'BR', annual_income: 10 }), 'cannot_verify');
  assert.equal(status([br, r], { state: 'BR', annual_income: 9e6 }), 'cannot_verify');
});
test('unverified schemes never give a yes or an income-based no', () => {
  const v = { status: 'unverified' };
  assert.equal(status([income], { annual_income: 1 }, v), 'cannot_verify');
  assert.equal(status([income], { annual_income: 1e6 }, v), 'cannot_verify');
});
test('a scheme without rules cannot be verified', () => assert.equal(status([], { age: 30 }), 'cannot_verify'));
test('age comes from date of birth and respects the birthday', () => {
  assert.equal(normalizeProfile({ dob: '2001-06-15', age: 90 }, new Date(2026, 5, 15)).age, 25);
  assert.equal(normalizeProfile({ dob: '2001-06-16' }, new Date(2026, 5, 15)).age, 24);
  assert.equal(normalizeProfile({ dob: '2090-01-01', age: 40 }, new Date(2026, 5, 15)).age, 40);
});
test('unknown operators are not guessed', () => assert.equal(status([{ field: 'age', op: 'around', value: 5 }], { age: 5 }), 'cannot_verify'));
