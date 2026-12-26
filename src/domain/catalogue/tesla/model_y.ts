import { defineModel } from "../shared.ts";

export default defineModel({
  id: "model_y",
  brand: "Tesla",
  mtpl: 156.36, // €/yr — fill in from your insurance quote
  kaskoOffers: [89, 69], // €/mo quotes from different insurers (avg 89)
  baseRate: 1.39, // Tesla financing spread, lower than dealer average
  cropWidth: 150,
  cropAnchor: "center",
  options: {
    // Tesla-specific paint palette (Stealth Grey is the free standard —
    // implicit, no entry). Prices in EUR from tesla.com/et_EE.
    stealthGrey: { name: "Stealth Grey", price: 1300, group: "paint" },
    marineBlue: { name: "Marine Blue", price: 1300, group: "paint" },
    ultraRed: { name: "Ultra Red", price: 2600, group: "paint" },
    quicksilver: {
      name: "Quicksilver",
      price: 2600,
      group: "paint",
      recommended: true,
    },
    longRangeAwd: {
      name: "Long Range AWD",
      price: 2200,
      group: "teslaVersion",
      recommended: true,
      description:
        "Kaks mootorit, kõikide rataste vedu, tegevusraadius kuni 586 km (WLTP).",
    },
    performance: {
      name: "Performance",
      price: 12000,
      group: "teslaVersion",
      description:
        'Kaks mootorit, 0–100 km/h 3,5 s, sport-veermik ja -pidurid, 21" Arachnid veljed.',
    },
    rims20Helix: {
      name: '20" Helix 2.0 veljed',
      price: 2200,
      group: "rims",
      recommended: true,
    },
    whiteInterior: {
      name: "Valge premium salong",
      price: 1200,
      description: "Valge nahkjas kate istmetel ja armatuurlaual.",
      recommended: true,
    },
  },
  variants: [
    {
      id: "tesla_model_y",
      name: "Tesla Model Y Premium",
      basePrice: 51970,
      discount: 0,
      powertrain: "ev",
      fuel: "electric",
      co2: 0,
      mass: 2503,
      powerKw: 378,
      images: {
        required: "/images/cars/tesla_model_y/required.jpg",
        recommended: "/images/cars/tesla_model_y/recommended.jpg",
        full: "/images/cars/tesla_model_y/full.jpg",
      },
      imageSources: {
        required:
          "https://static-assets.tesla.com/configurator/compositor?context=design_studio_2&options=$MTY86,$PPSW,$WY19P,$IPW16&view=FRONT34&model=my&size=1920&bkba_opt=2&crop=0,0,0,0&overlay=0&",
        recommended:
          "https://static-assets.tesla.com/configurator/compositor?context=design_studio_2&options=$MTY86,$PN00,$WY20B,$IPW16&view=FRONT34&model=my&size=1920&bkba_opt=2&crop=0,0,0,0&overlay=0&",
        full: "https://static-assets.tesla.com/configurator/compositor?context=design_studio_2&options=$MTY53,$PPSW,$WY21A,$IPW14&view=FRONT34&model=my&size=1920&bkba_opt=2&crop=0,0,0,0&overlay=0&",
      },
    },
  ],
});
