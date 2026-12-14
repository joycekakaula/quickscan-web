import { hotel } from "./hotel";
import { rooms } from "./rooms";
import { services } from "./services";
import { menuItems } from "./menu";
import {
  adminBookings,
  adminRequests,
  adminRoomStatus,
  adminActivity,
} from "./adminData";

// ---------- Business 1: a hotel (reuses the data you already built) ----------
Object.assign(hotel, {
  slug: "sunrise-hotel",
  type: "hotel",
  spotLabel: "Room",
  modules: ["rooms", "services", "menu"],
  brand: { accent: "#2563eb", accentDark: "#1d4ed8", accentSoft: "#eaf1ff" },
  plan: "Standard",
  status: "active",
});

// ---------- Business 2: a restaurant (new sample data) ----------
const grill = {
  id: 2,
  slug: "river-grill",
  type: "restaurant",
  name: "River Grill",
  tagline: "Fresh food, grilled to order, by the river.",
  currency: "K",
  spotLabel: "Table",
  modules: ["menu"],
  brand: { accent: "#15803d", accentDark: "#166534", accentSoft: "#e3f6ea" },
  plan: "Starter",
  status: "active",
  features: [
    { icon: "bell", title: "Friendly Service" },
    { icon: "shield", title: "Clean & Safe" },
  ],
  contact: {
    phone: "+260 97 000 1111",
    whatsapp: "260970001111",
    email: "hello@rivergrill.example",
    address: "Riverside Drive, Your City, Zambia",
    reception: "Open daily 10:00 - 22:00",
  },
  policies: {
    checkIn: "",
    payment: "Pay at your table or as agreed with the restaurant.",
    cancellation: "",
  },
};

const grillMenu = [
  { id: 1, name: "Grilled Bream", description: "Whole bream with chips and salad.", price: 160, category: "Main Meals", available: true },
  { id: 2, name: "Chicken and Chips", description: "Quarter chicken, flame grilled.", price: 110, category: "Main Meals", available: true },
  { id: 3, name: "T-Bone Steak", description: "300g steak with vegetables.", price: 220, category: "Main Meals", available: true },
  { id: 4, name: "Mixed Salad", description: "Fresh garden salad.", price: 60, category: "Starters", available: true },
  { id: 5, name: "Fresh Juice", description: "Orange or mango.", price: 35, category: "Drinks", available: true },
  { id: 6, name: "Soft Drink", description: "300ml bottle.", price: 20, category: "Drinks", available: true },
  { id: 7, name: "Chocolate Cake", description: "A slice of rich chocolate cake.", price: 55, category: "Desserts", available: true },
];

const grillRequests = [
  {
    id: 1,
    reference: "FO-7102",
    type: "Food order",
    team: "Restaurant",
    guestName: "Walk-in guest",
    room: "5",
    status: "pending",
    time: "4 mins ago",
    details: [
      { label: "Items", value: "1 x Grilled Bream, 2 x Fresh Juice" },
      { label: "Total", value: "K230" },
    ],
    notes: "",
  },
];

// ---------- All businesses on the platform ----------
export const stores = {
  "sunrise-hotel": {
    business: hotel,
    rooms,
    services,
    menu: menuItems,
    bookings: adminBookings,
    requests: adminRequests,
    roomStatus: adminRoomStatus,
    activity: adminActivity,
  },
  "river-grill": {
    business: grill,
    rooms: [],
    services: [],
    menu: grillMenu,
    bookings: [],
    requests: grillRequests,
    roomStatus: { total: 0, occupied: 0, maintenance: 0 },
    activity: [],
  },
};

export function getStore(slug) {
  return stores[slug] || null;
}