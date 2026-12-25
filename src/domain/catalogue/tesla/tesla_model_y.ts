import type { RawCar } from "../shared.ts";

const car: RawCar = {
  id: "tesla_model_y",
  brand: "Tesla",
  name: "Tesla Model Y Premium",
  basePrice: 51970,
  discount: 0,
  powertrain: "ev",
  fuel: "electric",
  co2: 0,
  mass: 2503,
  powerKw: 378,
  mtpl: 156.36, // €/yr — fill in from your insurance quote
  kaskoOffers: [89, 69], // €/mo quotes from different insurers (avg 89)
  baseRate: 1.39, // Tesla financing spread, lower than dealer average
  cropWidth: 150,
  cropAnchor: "center",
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
  options: [
    // Tesla-specific paint palette (Stealth Grey is the free standard —
    // implicit, no entry). Prices in EUR from tesla.com/et_EE.
    { name: "Stealth Grey", price: 1300, group: "paint" },
    { name: "Marine Blue", price: 1300, group: "paint" },
    { name: "Ultra Red", price: 2600, group: "paint" },
    { name: "Quicksilver", price: 2600, group: "paint", recommended: true },
    {
      name: "Long Range AWD",
      price: 2200,
      group: "teslaVersion",
      recommended: true,
      description:
        "Kaks mootorit, kõikide rataste vedu, tegevusraadius kuni 586 km (WLTP).",
    },
    {
      name: "Performance",
      price: 12000,
      group: "teslaVersion",
      description:
        'Kaks mootorit, 0–100 km/h 3,5 s, sport-veermik ja -pidurid, 21" Arachnid veljed.',
    },
    {
      name: '20" Helix 2.0 veljed',
      price: 2200,
      group: "rims",
      recommended: true,
    },
    {
      name: "Valge premium salong",
      price: 1200,
      description: "Valge nahkjas kate istmetel ja armatuurlaual.",
      recommended: true,
    },
  ],
};

export default car;
