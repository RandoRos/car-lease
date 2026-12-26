import { defineModel } from "../shared.ts";

// Dealer base (minimum) spec from the owner's Inchcape offers (one per
// engine): the M sportpakett is on both, so each variant marks it
// dealer-required. Insurance and dealer rate weren't in the offers and are
// left out until supplied. Only the i3 40's `required` image is supplied so
// far (the preview falls back to it); the i3 50 has none yet.
export default defineModel({
  id: "i3",
  brand: "BMW",
  model: "BMW i3",
  options: {
    mSport: {
      name: "M sportpakett",
      price: 3960,
      group: "bmwPackage",
      description:
        "Sportrool, M Sport pidurid (tumesinised), M Sport eksterjööri ja interjööri komponendid",
    },
    rims19Style1061: {
      name: "19\" M veljed 'polygon style 1061'",
      price: 0,
      group: "rims",
      description: "8Jx19, rehvid 245/45/19",
    },
    mSportPro: {
      // 7160 € incl. 24% VAT, from configure.bmw.ee (2026-12-26): total with
      // M Sport Pro minus base and registration tax. It's the full package price
      // (includes M Sport); same group as M sportpakett, so it replaces it.
      name: "M Sport Pro pakett",
      price: 7160,
      group: "bmwPackage",
      description:
        "M Sport pakett laiendatud varustusega (BMW.de: S033B, S03DP, S03M2, S04FM, S04GQ, S09TB)",
    },
  },
  variants: [
    {
      id: "i3_40",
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
      // BMW.de configurator states, same NA0G50/31JB base (market/spec code):
      //   base + white (FSFI7): https://configure.bmw.de/de_DE/configure/NA0G50/31JB/FSFI7,P0300,S01DG,S0230,S02VB,S02VD,S02XP,S0302,S03SC,S0428,S0494,S04T2,S04UR,S0548,S05AT,S05AV,S061B,S0654,S06AE,S06AF,S06NY,S0851,S0879,S08R3,S09QX/SE000001
      //   + M Sport:           https://configure.bmw.de/de_DE/configure/NA0G50/31JB/FSFI7,P0300,S01DG,S0230,S02PA,S02VB,S02VD,S02XP,S0302,S0337,S03M1,S03SL,S0428,S0494,S04T2,S04UR,S0548,S05AT,S05AV,S061B,S0654,S06AE,S06AF,S06NY,S0851,S0879,S08R3,S09QX,S09T1,S09T2/SE000001
      //   + M Sport Pro:       https://configure.bmw.de/de_DE/configure/NA0G50/31JB/FSFI7,P0300,S01DG,S0230,S02PA,S02VB,S02VD,S02XP,S0302,S033B,S03DP,S03M2,S03SL,S0428,S0494,S04FM,S04GQ,S04T2,S04UR,S0548,S05AT,S05AV,S061B,S0654,S06AE,S06AF,S06NY,S0851,S0879,S08R3,S09QX,S09T1,S09T2,S09TB/SE000001
      images: {
        required: "/images/cars/i3_40/required.webp",
      },
      imageSources: {
        required:
          "https://prod.cosy.bmw.cloud/connext-bmw/cosySec?COSY-EU-100-7331c9Nv2Z7d5yKlHS9gwyljT5lkQM370jreTQLTKs8VNP05P6wiDbH8wlD7Z9cvt3OleifG70qbX0x1RCzPheK0vkyyXqiGtySE5CpLnFUi5Bo0aVo70nawjmBnVQmSDyLcLhDH6kI3F2kKSzmlTWTLmF8stUhfYpdWhbXb8WCdqBz62tdnkq8qTOzOALUxOlkIFJG8frABKupUP8FeWS6GbiKMPVYpDyWhbNmQtiPo90yaoNbHi4TnxA9%25wc3OtQiftxd9W%25w178zijotECUkw1X7slGAtM7CrXpF3IslZQ6KdvDXRaYWz2%25Q5nmPeFFagOybMwrnvIT9hqlO2B3ioLxIjedwHoJBDMztMlQeqhk7hpyMLoACoXchJHFlS3Wou%25KXVJIHSfWQNuE%25VibdFWPJjuMwjXvMv6Ojd%25p12aKwXuuscCGFkJMADOPF2jGZ8XxLv2jRCzd6AG%25Vicy2oegYAwTQLzB6ShtSBlc93Y2DXRTaNHCw2SU30KETayVd4WsDnTNL39lOD0",
      },
      options: { mSport: "required" },
    },
    {
      id: "i3_50",
      name: "BMW i3 50 xDrive",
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
      options: { mSport: "required" },
    },
  ],
});
