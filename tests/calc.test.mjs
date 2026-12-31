import test from 'node:test';
import assert from 'node:assert/strict';
import { amountToWords, calcInvoiceTotals, calcFreelanceRate, calcContractorVsW2 } from '../src/lib/calc.js';

test('amountToWords formats NPR using Lakh/Crore and USD using Thousand/Million', () => {
  assert.equal(amountToWords(125000, 'NPR'), 'Rupees One Lakh Twenty Five Thousand Only');
  assert.equal(amountToWords(4250.5, 'USD'), 'US Dollars Four Thousand Two Hundred Fifty and Fifty Cents Only');
});

test('calcInvoiceTotals applies discount before tax accurately', () => {
  const res = calcInvoiceTotals([{ qty: 10, rate: 100 }], 10, 8);
  assert.equal(res.subtotal, 1000);
  assert.equal(res.discountAmt, 100);
  assert.equal(res.taxable, 900);
  assert.equal(res.taxAmt, 72);
  assert.equal(res.total, 972);
});

test('calcFreelanceRate accounts for tax reserve, expenses, and unbilled weeks', () => {
  const res = calcFreelanceRate({
    targetNet: 80000,
    taxPct: 20,
    monthlyExpenses: 500,
    healthMonthly: 500,
    billableHoursPerWeek: 25,
    weeksOff: 4,
    profitMargin: 10,
  });
  // preTax = 100000, expenses = 6000, health = 6000 => 112000 / (48 * 25 = 1200)
  assert.equal(res.billableHoursYear, 1200);
  assert.equal(res.taxReserve, 20000);
  assert.ok(Math.abs(res.minHourly - 93.3333) < 0.01);
  assert.ok(Math.abs(res.recommendedHourly - 102.6666) < 0.01);
});

test('calcContractorVsW2 computes employer FICA & break-even hourly accurately', () => {
  const res = calcContractorVsW2({
    salary: 100000,
    bonusPct: 0,
    employerMatchPct: 4,
    healthEmployer: 6000,
    ptoDays: 20,
    holidays: 10,
    contractorRate: 65,
    overheadYear: 4000,
  });
  assert.equal(res.billableHours, 230 * 8);
  assert.equal(res.employerFica, 7650);
  assert.equal(res.totalW2Comp, 117650);
  assert.ok(Math.abs(res.breakEvenHourly - (121650 / 1840)) < 0.001);
});
