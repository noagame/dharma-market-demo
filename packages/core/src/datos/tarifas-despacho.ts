
export type Courier = "Chilexpress" | "Starken" | "Correos de Chile";

export type ShippingRate = {
  courier: Courier;
  regionId: string;
  price: number;
  estimatedDays: string;
};

export const shippingRates: ShippingRate[] = [
  {
    courier: "Chilexpress",
    regionId: "metropolitana",
    price: 3990,
    estimatedDays: "1 a 2 días hábiles"
  },
  {
    courier: "Starken",
    regionId: "metropolitana",
    price: 3490,
    estimatedDays: "2 a 4 días hábiles"
  },
  {
    courier: "Correos de Chile",
    regionId: "metropolitana",
    price: 2990,
    estimatedDays: "3 a 5 días hábiles"
  },
  {
    courier: "Chilexpress",
    regionId: "araucania",
    price: 4490,
    estimatedDays: "2 a 3 días hábiles"
  },
  {
    courier: "Starken",
    regionId: "araucania",
    price: 3990,
    estimatedDays: "2 a 5 días hábiles"
  },
  {
    courier: "Correos de Chile",
    regionId: "araucania",
    price: 3490,
    estimatedDays: "4 a 6 días hábiles"
  },
  {
    courier: "Chilexpress",
    regionId: "lagos",
    price: 5490,
    estimatedDays: "3 a 5 días hábiles"
  },
  {
    courier: "Starken",
    regionId: "lagos",
    price: 4990,
    estimatedDays: "3 a 6 días hábiles"
  },
  {
    courier: "Correos de Chile",
    regionId: "lagos",
    price: 4490,
    estimatedDays: "5 a 8 días hábiles"
  },
  {
    courier: "Chilexpress",
    regionId: "magallanes",
    price: 8990,
    estimatedDays: "5 a 8 días hábiles"
  },
  {
    courier: "Starken",
    regionId: "magallanes",
    price: 7990,
    estimatedDays: "5 a 10 días hábiles"
  },
  {
    courier: "Correos de Chile",
    regionId: "magallanes",
    price: 6990,
    estimatedDays: "7 a 12 días hábiles"
  }
];

export const freeShippingThreshold = 50000;
