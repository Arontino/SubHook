require('reflect-metadata');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Period } = require('../dist/common/enums/billing-period.enum.js');
const { occurrence, isOccurrence, monthEnd, unpaidOccurrences } = require('../dist/subscriptions/schedule');

test('ежемесячный день восстанавливается после короткого месяца', () => {
  assert.equal(occurrence('2027-01-31', Period.Monthly, 1), '2027-02-28');
  assert.equal(occurrence('2027-01-31', Period.Monthly, 2), '2027-03-31');
  assert.equal(occurrence('2028-01-31', Period.Monthly, 1), '2028-02-29');
  assert.equal(isOccurrence('2027-01-31', Period.Monthly, '2027-03-28'), false);
  assert.equal(isOccurrence('2027-01-31', Period.Monthly, '2027-03-31'), true);
});
test('годовой, квартальный и недельный периоды пересекают границы календаря', () => {
  assert.equal(occurrence('2024-02-29', Period.Yearly, 1), '2025-02-28');
  assert.equal(occurrence('2024-02-29', Period.Yearly, 4), '2028-02-29');
  assert.equal(occurrence('2027-01-31', Period.Quarterly, 1), '2027-04-30');
  assert.equal(occurrence('2026-12-30', Period.Weekly, 1), '2027-01-06');
  assert.equal(monthEnd('2028-02'), '2028-02-29');
});

test('неоплаченное списание сохраняет пропущенные периоды и день исходного графика', () => {
  const paid = new Set(['2027-02-28', '2027-04-30']);
  const remaining = unpaidOccurrences('2027-01-31', Period.Monthly, date => paid.has(date));
  assert.equal(remaining.next().value, '2027-01-31');
  paid.add('2027-01-31');
  const refreshed = unpaidOccurrences('2027-01-31', Period.Monthly, date => paid.has(date));
  assert.equal(refreshed.next().value, '2027-03-31');
  assert.equal(refreshed.next().value, '2027-05-31');
});

