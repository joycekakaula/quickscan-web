// Example values only. Each business sets its own in Settings, and should check
// the correct tax rates for its situation.
const DEFAULTS = {
  taxName: "VAT",
  taxRate: 16,
  taxIncluded: true,
  serviceFeePercent: 0,
  depositPercent: 0,
};

export function getPricing(business) {
  return { ...DEFAULTS, ...(business && business.pricing ? business.pricing : {}) };
}

const round = (n) => Math.round(n * 100) / 100;

// Works out what a stay costs, line by line
export function priceBreakdown(nightlyRate, nights, pricing) {
  const subtotal = round(nightlyRate * nights);
  const taxRate = Number(pricing.taxRate) || 0;
  const feeRate = Number(pricing.serviceFeePercent) || 0;
  const depositRate = Number(pricing.depositPercent) || 0;

  let tax;
  let addedTax = 0;
  if (pricing.taxIncluded) {
    // The tax is already inside the price, so we only show how much of it it is
    tax = round(subtotal - subtotal / (1 + taxRate / 100));
  } else {
    tax = round((subtotal * taxRate) / 100);
    addedTax = tax;
  }

  const serviceFee = round((subtotal * feeRate) / 100);
  const total = round(subtotal + addedTax + serviceFee);
  const deposit = round((total * depositRate) / 100);

  return {
    subtotal,
    tax,
    taxIncluded: !!pricing.taxIncluded,
    serviceFee,
    total,
    deposit,
    balance: round(total - deposit),
  };
}