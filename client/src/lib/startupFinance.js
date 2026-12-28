// The browser's scenario editor and the exported PDF use the same model.
const fields = require('./startupFields.json');
const financeFields = fields[1].fields.filter(f => f.kind);
const modelFields = [fields[0].fields.find(f => f.key === 'customers'), ...financeFields];

function validNumber(field, value) {
  if (typeof value !== 'number' && typeof value !== 'string') return false;
  if (typeof value === 'string' && !value.trim()) return false;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 && n <= (field.kind === 'percent' ? 100 : 1e12)
    && (field.kind !== 'count' || Number.isInteger(n));
}

function assumptions(advanced = {}, estimated = {}) {
  const inputs = {}, origins = {};
  for (const f of modelFields) {
    const k = f.key;
    if (validNumber(f, advanced[k])) {
      inputs[k] = Number(advanced[k]);
      origins[k] = 'Founder';
    } else if (k === 'price' && inputs.customers > 0 && inputs.revenue != null) {
      inputs.price = inputs.revenue / inputs.customers;
      origins.price = 'Calculated';
    } else if (!['capital', 'revenue', 'customers'].includes(k) && validNumber(f, estimated[k])) {
      inputs[k] = Number(estimated[k]);
      origins[k] = 'AI estimate';
    }
  }
  if (inputs.customers == null) {
    inputs.customers = 0;
    origins.customers = 'Starting assumption';
  }
  return { inputs, origins };
}

const scenarios = [
  { name: 'Conservative', adoption: 0.75, cost: 1.15 },
  { name: 'Base', adoption: 1, cost: 1 },
  { name: 'Optimistic', adoption: 1.25, cost: 0.9 }
];

function project(inputs, scenario = scenarios[1]) {
  const read = key => validNumber(modelFields.find(f => f.key === key), inputs[key]) ? Number(inputs[key]) : NaN;
  const price = read('price'), capital = read('capital'), lifetime = read('lifetime');
  const fixed = read('expenses') * scenario.cost, unit = read('unitCost') * scenario.cost;
  const cac = read('cac') * scenario.cost, adds = read('newCustomers') * scenario.adoption;
  const churn = read('churn') / 100, contribution = price - unit;
  const acquisition = adds === 0 ? 0 : adds * cac;
  const overhead = fixed + acquisition;
  const start = read('customers');
  const revenue = Number.isFinite(read('revenue')) ? read('revenue') : start * price;
  const burn = Math.max(0, overhead + start * unit - revenue);
  const ltv = lifetime > 0 ? contribution * lifetime : NaN;
  const metrics = {
    'Monthly contribution per customer': contribution,
    'Gross margin (%)': price > 0 ? 100 * contribution / price : NaN,
    'Monthly acquisition spend': acquisition,
    'Break-even customers': contribution > 0 ? Math.ceil(overhead / contribution) : NaN,
    'Monthly net burn': burn,
    'Runway (months at current burn)': burn > 0 ? capital / burn : NaN,
    'Lifetime gross profit': ltv,
    'Lifetime profit / acquisition cost': cac > 0 ? ltv / cac : NaN
  };
  // Expected customers may be fractional. Round monetary totals only for display.
  let customers = start;
  const years = [];
  for (let year = 1; year <= 3; year++) {
    let sales = 0, profit = 0;
    for (let month = 0; month < 12; month++) {
      customers = customers * (1 - churn) + adds;
      sales += customers * price;
      profit += customers * contribution - overhead;
    }
    years.push({ year, sales, profit, customers });
  }
  return { metrics, years };
}

function display(value) {
  return Number.isFinite(value) ? value.toLocaleString('en-US', { maximumFractionDigits: 2 }) : '—';
}

module.exports = { modelFields, financeFields, validNumber, assumptions, scenarios, project, display };
