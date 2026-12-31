export function calcInvoiceTotals(items = [], discountRate = 0, taxRate = 0) {
  const subtotal = items.reduce((sum, it) => sum + (Number(it.qty) || 0) * (Number(it.rate) || 0), 0);
  const discPct = Math.max(0, Math.min(100, Number(discountRate) || 0));
  const discountAmt = subtotal * (discPct / 100);
  const taxable = Math.max(0, subtotal - discountAmt);
  const taxPct = Math.max(0, Math.min(60, Number(taxRate) || 0));
  const taxAmt = taxable * (taxPct / 100);
  return {
    subtotal,
    discountAmt,
    taxable,
    taxAmt,
    total: taxable + taxAmt,
  };
}

export function calcFreelanceRate({
  targetNet = 0,
  taxPct = 0,
  monthlyExpenses = 0,
  healthMonthly = 0,
  billableHoursPerWeek = 1,
  weeksOff = 0,
  profitMargin = 0,
}) {
  const annualExpenses = (Number(monthlyExpenses) || 0) * 12;
  const annualHealth = (Number(healthMonthly) || 0) * 12;
  const netTarget = Math.max(0, Number(targetNet) || 0);
  const taxRate = Math.min(0.65, Math.max(0, (Number(taxPct) || 0) / 100));
  const preTaxIncome = netTarget / (1 - taxRate);
  const taxReserve = preTaxIncome - netTarget;
  const breakEvenGross = preTaxIncome + annualExpenses + annualHealth;
  const billableWeeks = Math.max(1, 52 - (Number(weeksOff) || 0));
  const billableHoursYear = Math.max(1, billableWeeks * Math.max(1, Number(billableHoursPerWeek) || 1));
  const minHourly = breakEvenGross / billableHoursYear;
  const recommendedHourly = minHourly * (1 + Math.max(0, Number(profitMargin) || 0) / 100);
  return {
    annualExpenses,
    annualHealth,
    taxReserve,
    breakEvenGross,
    billableHoursYear,
    minHourly,
    recommendedHourly,
    dayRate: recommendedHourly * 8,
    sprintRate: recommendedHourly * 40,
    monthlyGross: (recommendedHourly * billableHoursYear) / 12,
  };
}

export function calcContractorVsW2({
  salary = 0,
  bonusPct = 0,
  employerMatchPct = 0,
  healthEmployer = 0,
  ptoDays = 0,
  holidays = 0,
  contractorRate = 0,
  overheadYear = 0,
}) {
  const base = Number(salary) || 0;
  const bonus = base * ((Number(bonusPct) || 0) / 100);
  const match = base * ((Number(employerMatchPct) || 0) / 100);
  const employerFica = Math.min(base + bonus, 176100) * 0.062 + (base + bonus) * 0.0145;
  const health = Number(healthEmployer) || 0;
  const totalW2Comp = base + bonus + match + health + employerFica;

  const workingDays = Math.max(100, 260 - (Number(ptoDays) || 0) - (Number(holidays) || 0));
  const billableHours = workingDays * 8;
  const breakEvenGross = totalW2Comp + (Number(overheadYear) || 0);
  const breakEvenHourly = breakEvenGross / billableHours;

  const contractorGross = (Number(contractorRate) || 0) * billableHours;
  const contractorEquivalent = contractorGross - (Number(overheadYear) || 0) - employerFica - health - match;
  const delta = contractorEquivalent - (base + bonus);

  return {
    bonus,
    match,
    employerFica,
    totalW2Comp,
    billableHours,
    breakEvenHourly,
    contractorGross,
    contractorEquivalent,
    delta,
    wins: delta >= 0 ? '1099' : 'W-2',
  };
}

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function underThousand(n) {
  let out = '';
  if (n >= 100) {
    out += `${ONES[Math.floor(n / 100)]} Hundred`;
    n %= 100;
    if (n) out += ' ';
  }
  if (n >= 20) {
    out += TENS[Math.floor(n / 10)];
    if (n % 10) out += ` ${ONES[n % 10]}`;
  } else if (n > 0) {
    out += ONES[n];
  }
  return out;
}

export function amountToWords(amount, currencyCode = 'USD') {
  const val = Math.max(0, Number(amount) || 0);
  const whole = Math.floor(val);
  const sub = Math.round((val - whole) * 100);
  const names = {
    NPR: ['Rupees', 'Paisa'],
    INR: ['Rupees', 'Paisa'],
    USD: ['US Dollars', 'Cents'],
    EUR: ['Euros', 'Cents'],
    GBP: ['Pounds', 'Pence'],
    CAD: ['Canadian Dollars', 'Cents'],
    AUD: ['Australian Dollars', 'Cents'],
  };
  const [major, minor] = names[currencyCode] || [currencyCode, 'Cents'];
  const southAsian = currencyCode === 'NPR' || currencyCode === 'INR';

  const toWords = (num) => {
    if (num === 0) return 'Zero';
    if (southAsian) {
      const parts = [];
      const crore = Math.floor(num / 10_000_000);
      num %= 10_000_000;
      const lakh = Math.floor(num / 100_000);
      num %= 100_000;
      const thou = Math.floor(num / 1000);
      num %= 1000;
      if (crore) parts.push(`${toWords(crore)} Crore`);
      if (lakh) parts.push(`${underThousand(lakh)} Lakh`);
      if (thou) parts.push(`${underThousand(thou)} Thousand`);
      if (num) parts.push(underThousand(num));
      return parts.join(' ');
    }
    const parts = [];
    const bil = Math.floor(num / 1_000_000_000);
    num %= 1_000_000_000;
    const mil = Math.floor(num / 1_000_000);
    num %= 1_000_000;
    const thou = Math.floor(num / 1000);
    num %= 1000;
    if (bil) parts.push(`${underThousand(bil)} Billion`);
    if (mil) parts.push(`${underThousand(mil)} Million`);
    if (thou) parts.push(`${underThousand(thou)} Thousand`);
    if (num) parts.push(underThousand(num));
    return parts.join(' ');
  };

  let phrase = `${major} ${toWords(whole)}`;
  if (sub > 0) phrase += ` and ${underThousand(sub)} ${minor}`;
  return `${phrase} Only`;
}
