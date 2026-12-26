import type { RawCar } from "../shared.ts";
// Dealer base (minimum) spec from the owner's Inchcape offer: the M sportpakett
// is on that offer, so it's modelled as dealer-required. Insurance, dealer rate
// and images weren't supplied and are left out until they are.
const car: RawCar = {
  id: "i3_50",
  brand: "BMW",
  name: "BMW i3 50 xDrive",
  model: "BMW i3",
  basePrice: 66900,
  discount: 15260,
  powertrain: "ev",
  fuel: "electric",
  co2: 0,
  // täismass. The EE offer lists only tühimass (2205 kg); BMW's i3 50 xDrive
  // technical data sheet gives Zul. Gesamtgewicht 2710 kg.
  mass: 2710,
  powerKw: 345,
  source: {
    url: "https://cdn.motor1.com/pdf-files/bmw-i3-technische-daten.pdf",
    retrieved: "2026-12-26",
    note: "Prices, options, kW: Inchcape näidispakkumine, BMW i3 50 xDrive NA0 - NA051JB (PDF from owner). Täismass 2710 kg from BMW's i3 technical data sheet (PDF hosted on motor1.com); the offer's WLTP CO2 is 'to be specified', 0 g/km per BMW.de for this EV.",
  },
  options: [
    {
      name: "M sportpakett",
      price: 3960,
      group: "bmwPackage",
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
    {
      // 7160 € incl. 24% VAT, from configure.bmw.ee (2026-12-26): total with
      // M Sport Pro minus base and registration tax. It's the full package price
      // (includes M Sport); same group as M sportpakett, so it replaces it.
      name: "M Sport Pro pakett",
      price: 7160,
      group: "bmwPackage",
      description:
        "M Sport pakett laiendatud varustusega (BMW.de: S033B, S03DP, S03M2, S04FM, S04GQ, S09TB)",
    },
  ],
};
export default car;
