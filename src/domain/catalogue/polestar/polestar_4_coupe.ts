import type { RawCar } from "../shared.ts";

const car: RawCar = {
  id: "polestar_4_coupe",
  brand: "Polestar",
  name: "Polestar 4 Coupe Long Range Dual Motor",
  basePrice: 67000,
  discount: 0,
  powertrain: "ev",
  fuel: "electric",
  co2: 0,
  mass: 2810,
  powerKw: 400,
  mtpl: 0, // €/yr — fill in from your insurance quote
  kaskoOffers: [], // €/mo quotes from different insurers (avg 89)
  baseRate: 1.39, // Tesla financing spread, lower than dealer average
  cropWidth: 110,
  cropAnchor: "center",
  images: {
    required: "/images/cars/polestar_4_coupe/required.webp",
    recommended: "/images/cars/polestar_4_coupe/recommended.webp",
  },
  imageSources: {
    required:
      "https://car-images.polestar.com/814/2027/summary/XCOMFO/PA/72900/P04300/19/_/_/_/_/1/221010/default/1.jpg?q=65&w=4096",
    recommended:
      "https://car-images.polestar.com/814/2027/summary/XCOMFO/PA/70700/P03200/19/_/_/XPLUSS/221001/1/221010/default/1.jpg?q=65&w=4096",
  },
  // No full image yet: the old one was the Model Y render (#11). The preview
  // falls back to recommended.
  options: [
    // Tesla-specific paint palette (Stealth Grey is the free standard —
    // implicit, no entry). Prices in EUR from tesla.com/et_EE.
    { name: "Electron", price: 1300, group: "paint" },
    { name: "Storm", price: 1300, group: "paint" },
    { name: "Space", price: 1300, group: "paint" },
    { name: "Snow", price: 1600, group: "paint", recommended: true },
    {
      name: '21" Sport',
      price: 1700,
      group: "rims",
      recommended: true,
    },
    {
      name: "Valge tekstiil, Mist interjöör, Zinc dekoorid",
      price: 1000,
      group: "interior",
      recommended: true,
    },
    {
      name: "Bridge of Weir Nappa nahk istmed",
      price: 4000,
      group: "interior",
      description: "Valge napa nahast istmeted ja armatuurlaua kate + ventileeritavad esiistmed ja massaažifunktsioon",
    },
    {
      name: "Performance pakett",
      price: 5000,
      description:
        "22-tollised Performance-veljed, Polestar Engineered veermiku häälestus, Brembo pidurid, Rootsi kuldsed detailid",
    },
    {
      name: "Plus pakett",
      price: 0,
      description:
        "Harman Kardon helisüsteem, Head-up Display, mugavus istemed, istmesoojendus tagumistel istmetel",
      required: true,
    },
    {
      name: "Pilot pakett",
      price: 2200,
      description: "Pilot Assist, Sõiduraja vahetamise abi",
      recommended: true,
    },
  ],
};

export default car;
