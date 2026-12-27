import { defineModel } from "../shared.ts";

export default defineModel({
  id: "polestar_4",
  brand: "Polestar",
  mtpl: 0, // €/yr — fill in from your insurance quote
  kaskoOffers: [], // €/mo quotes from different insurers; none yet
  // Unconfirmed: carried over from the Tesla entry when this car was added.
  // Replace with the Polestar financing spread once the owner has a quote (#11).
  baseRate: 1.39,
  cropWidth: 110,
  cropAnchor: "center",
  options: {
    // Polestar paint options; the free standard colour is implicit (no entry).
    // Price source wasn't recorded when the car was added (the old comment was
    // copied from the Tesla entry); confirm on polestar.com before relying on it.
    electron: { name: "Electron", price: 1300, group: "paint" },
    storm: { name: "Storm", price: 1300, group: "paint" },
    space: { name: "Space", price: 1300, group: "paint" },
    snow: { name: "Snow", price: 1600, group: "paint", recommended: true },
    rims21Sport: {
      name: '21" Sport',
      price: 1700,
      group: "rims",
      recommended: true,
    },
    interiorMist: {
      name: "Valge tekstiil, Mist interjöör, Zinc dekoorid",
      price: 1000,
      group: "interior",
      recommended: true,
    },
    interiorNappa: {
      name: "Bridge of Weir Nappa nahk istmed",
      price: 4000,
      group: "interior",
      description: "Valge napa nahast istmeted ja armatuurlaua kate + ventileeritavad esiistmed ja massaažifunktsioon",
    },
    performancePack: {
      name: "Performance pakett",
      price: 5000,
      description:
        "22-tollised Performance-veljed, Polestar Engineered veermiku häälestus, Brembo pidurid, Rootsi kuldsed detailid",
    },
    plusPack: {
      name: "Plus pakett",
      price: 0,
      description:
        "Harman Kardon helisüsteem, Head-up Display, mugavus istemed, istmesoojendus tagumistel istmetel",
      required: true,
    },
    pilotPack: {
      name: "Pilot pakett",
      price: 2200,
      description: "Pilot Assist, Sõiduraja vahetamise abi",
      recommended: true,
    },
  },
  variants: [
    {
      id: "polestar_4_coupe",
      name: "Polestar 4 Coupe Long Range Dual Motor",
      basePrice: 67000,
      discount: 0,
      powertrain: "ev",
      fuel: "electric",
      co2: 0,
      mass: 2810,
      powerKw: 400,
      // No full image yet: the old one was a Tesla Model Y render. The preview
      // falls back to recommended.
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
    },
  ],
});
