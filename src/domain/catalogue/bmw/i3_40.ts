import type { RawCar } from "../shared.ts";

// Dealer base (minimum) spec from the owner's Inchcape offer: the M sportpakett
// is on that offer, so it's modelled as dealer-required. Insurance, dealer rate
// and images weren't in the offer and are left out until supplied.
const car: RawCar = {
  id: "i3_40",
  brand: "BMW",
  name: "BMW i3 40 xDrive",
  basePrice: 61400,
  discount: 14260,
  powertrain: "ev",
  fuel: "electric",
  co2: 0,
  // täismass. The EE offer lists only tühimass (2090 kg); BMW.de gives
  // EU-Leergewicht 2165 kg (= 2090 + 75 kg driver) and Zulässiges
  // Gesamtgewicht 2595 kg for the i3 40 xDrive.
  mass: 2595,
  powerKw: 275,
  source: {
    url: "https://www.bmw.de/de/neufahrzeuge/3er/limousine/bmw-i3-limousine-technische-daten.html",
    retrieved: "2026-12-25",
    note: "Prices and options: Inchcape näidispakkumine, BMW i3 40 xDrive NA0 - NA031JB (PDF from owner). kW and tühimass also from that PDF; täismass from the BMW.de page.",
  },
  options: [
    {
      name: "M sportpakett",
      price: 3960,
      required: true,
      description:
        "Sportrool, M Sport pidurid (tumesinised), M Sport eksterjööri ja interjööri komponendid",
    },
    {
      name: "19\" M veljed 'polygon style 1061'",
      price: 0,
      group: "rims",
      description: "8Jx19, rehvid 245/45/19",
    },
  ],
};

export default car;
