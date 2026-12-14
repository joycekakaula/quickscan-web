// SAMPLE plans and prices. Real prices are to be agreed with the businesses.
export const PLANS = [
  {
    id: "starter",
    name: "Starter",
    price: 300,
    description: "For a small restaurant or guest house.",
    includes: ["Public page and QR codes", "Menu and ordering", "Business dashboard"],
  },
  {
    id: "standard",
    name: "Standard",
    price: 600,
    description: "Rooms, bookings, services and a menu.",
    includes: ["Everything in Starter", "Rooms and booking requests", "Services and request forms"],
  },
  {
    id: "premium",
    name: "Premium",
    price: 1200,
    description: "Everything in Standard, plus priority support.",
    includes: ["Everything in Standard", "Priority support"],
  },
];

// Extra platform details for each registered business
export const businessMeta = {
  "sunrise-hotel": { createdOn: "2026-10-24", renewsOn: "2026-12-01", contactPerson: "Admin Joyce" },
  "river-grill": { createdOn: "2026-11-03", renewsOn: "2026-12-03", contactPerson: "River Manager" },
};

// What the platform owners have done (registering, switching on or off, changing plans)
export const platformActivity = [
  { id: 1, text: "River Grill was registered on the Starter plan", time: "17 days ago", tone: "green" },
  { id: 2, text: "Sunrise Hotel was registered on the Standard plan", time: "27 days ago", tone: "green" },
];