import { defineModel } from "../shared.ts";
// BMW i3 (NA0), the #36 reference import. Sources, in precedence order:
//  - ee-config: configure.bmw.ee summaries read 2026-12-26/27 (i3 40 and i3 50,
//    M Sport / M Sport Pro and the owner's fully optioned i3 50 link);
//  - ee-offer: the owner's Inchcape näidispakkumine per engine (base price,
//    discount, the dealer-required M sportpakett);
//  - de-converted: BMW.de Preisliste BMW i3, Ausgabe 1, 30.09.2026 (PDF from
//    the owner, not in the repo), DE ÷ 1.19 × 1.24 rounded up to 10 €
//    (domain/priceConvert.ts), shown "Est.". The Preisliste also gives every
//    code, the ■/□ per engine (identical on both) and the "Nur / Nicht in
//    Verbindung mit" rules below.
// Paint is never converted: only the tiers with an Estonian price are here
// (white is the implicit default, see sections.ts "Default (white)"). Left
// out: Frozen Space Silver C7W (no EE price yet), 320 Modellschriftzug
// Entfall and 4NV Instrumententafel Veganza (owner, #36), and content-only
// codes (9T1, 9T2, 3M1, 3M2, 9TB, 4GQ, 4UR), which sit in the descriptions.
// "M" below means M sportpakett or M Sport Pro pakett. M sportpakett is
// dealer-required on both variants, so options priced "with M" only ever
// show that price. Insurance and dealer rate weren't in the offers.
const M = ["mSport", "mSportPro"] as const;
export default defineModel({
  id: "i3",
  brand: "BMW",
  model: "BMW i3",
  options: {
    metallicPaint: {
      // Every metallic colour (475, A96, C67, C68, C7U, C7T, C7V): DE 990 €.
      // EE: the configurator's flat metallic price on every BMW in the
      // catalogue (iX3, X3, X5, 5 Series) and the i3's C89 below.
      name: "Metallic",
      price: 1110,
      priceSource: "ee-config",
      group: "paint",
      description:
        "Saphirschwarz 475, Mineralweiß A96, Spacesilber C67, Fire Red C68, Ocean Wave Blau C7U, Polarized Grau C7T, Eucalyptus Grün C7V",
    },
    mMetallicPaint: {
      // DE 1190 €, 990 € with M. EE: C89 with M Sport = 1110 € (configurator,
      // owner's i3 50 link). The price without M is unknown, so the tier is
      // only offered with M rather than shown at a guessed price.
      name: "M metallic",
      price: 1110,
      priceSource: "ee-config",
      group: "paint",
      requires: [...M],
      description: "M Brooklyn Grau C4P, M Le Castellet Blau C89",
    },
    rims19Style1060: {
      code: "3SC",
      name: '19" aerodünaamilised veljed Star-spoke style 1060',
      price: 0,
      group: "rims",
      excludes: [...M],
      description: "8,0 J x 19, 245/45 R19, Jetblack Uni glanzgedreht",
    },
    rims19Style1061: {
      code: "3SL",
      name: "19\" M veljed 'polygon style 1061'",
      price: 0,
      priceSource: "ee-offer",
      group: "rims",
      requires: [...M],
      description: "8Jx19, rehvid 245/45/19",
    },
    rims20Style1064: {
      code: "3SG",
      name: '20" aerodünaamilised veljed Five-spoke style 1064',
      price: 1050,
      priceSource: "de-converted",
      group: "rims",
      description: "8,5 J x 20, 245/40 R20, Jetblack Uni glanzgedreht",
    },
    rims20Style1066: {
      code: "3SZ",
      name: '20" M aerodünaamilised veljed Cross-spoke style 1066 M',
      price: 1050,
      priceSource: "de-converted",
      group: "rims",
      requires: [...M],
      description: "8,5 J x 20, 245/40 R20, Jetblack Uni glanzgedreht",
    },
    rims20Style1065: {
      code: "3ST",
      name: '20" M kergmetallveljed Cross-spoke style 1065 M',
      price: 1050,
      priceSource: "de-converted",
      group: "rims",
      requires: [...M],
      description: "8,5 J x 20, 245/40 R20, Jetblack Uni glanzgedreht",
    },
    rims20Style1065Jet: {
      code: "3RC",
      name: '20" M kergmetallveljed Cross-spoke style 1065 M Jet Black',
      price: 1410,
      priceSource: "de-converted",
      group: "rims",
      requires: [...M],
      description: "8,5 J x 20, 245/40 R20, Jetblack Uni",
    },
    rims20Style1068: {
      code: "3T7",
      name: '20" BMW Individual aerodünaamilised veljed style 1068 I',
      price: 1410,
      priceSource: "de-converted",
      group: "rims",
      priceWith: { mSport: 1050, mSportPro: 1050 },
      description: "8,5 J x 20, 245/40 R20, Jetblack Uni glanzgedreht",
    },
    rims21Style1067: {
      code: "3T5",
      name: '21" M aerodynamic wheels Trigon style 1067 M with mixed tyres',
      price: 2251,
      priceSource: "ee-config",
      group: "rims",
      requires: [[...M], ["adaptiveMSuspension"]],
      description: "8,5 J x 21 / 9,0 J x 21, 245/35 R21 ees, 265/35 R21 taga",
    },
    interiorEssential: {
      code: "SEJ7",
      name: "Salongidisain 'Essential | Vivid Grey'",
      price: 0,
      group: "interior",
      // The offers list it next to the M sportpakett, but the Preisliste and
      // the configurator replace it with BMW M Black (SGSW) under M.
      excludes: [...M, "mSportSeats"],
    },
    interiorMBlack: {
      code: "SGSW",
      name: "Interior design BMW M | Black",
      price: 0,
      priceSource: "ee-config",
      group: "interior",
      requires: [...M],
      description: "Ambientvalgus (4UR)",
    },
    // Contemporary: DE 1060 / 1210 € (the Preisliste doesn't say which colour
    // costs which), 300 € with M → EE 320 € (SFI7 read in the configurator).
    // The price without M is unclear, so these are only offered with M.
    contemporaryBlack: {
      code: "SFI6",
      name: "Contemporary interior design | Black bicolour",
      price: 320,
      priceSource: "de-converted",
      group: "interior",
      requires: [...M],
      excludes: ["mSportSeats"],
      description: "Ambientvalgus (4UR)",
    },
    contemporaryDigitalWhite: {
      code: "SFI7",
      name: "Contemporary interior design | Digital White bicolour",
      price: 320,
      priceSource: "ee-config",
      group: "interior",
      requires: [...M],
      excludes: ["mSportSeats"],
      description: "Ambientvalgus (4UR)",
    },
    contemporaryCastanea: {
      code: "SFI8",
      name: "Contemporary interior design | Castanea bicolour",
      price: 320,
      priceSource: "de-converted",
      group: "interior",
      requires: [...M],
      excludes: ["mSportSeats"],
      description: "Ambientvalgus (4UR)",
    },
    contemporaryAgave: {
      // The interior table prints SKF3, the 4FM rule SFK3; SF… is the
      // Contemporary prefix (SFI6–8), SK… the leather one. Confirm on #36.
      code: "SFK3",
      name: "Contemporary interior design | Agave Green bicolour",
      price: 320,
      priceSource: "de-converted",
      group: "interior",
      requires: [...M],
      excludes: ["mSportSeats"],
      description: "Ambientvalgus (4UR)",
    },
    individualLeatherBlack: {
      code: "SKI6",
      name: "BMW Individual interior design with leather | Black bicolour",
      price: 3110,
      priceSource: "de-converted",
      group: "interior",
      priceWith: { mSport: 1760, mSportPro: 1760 },
      description: "Ambientvalgus (4UR)",
    },
    individualLeatherAdelaide: {
      code: "SKJ8",
      name: "BMW Individual interior design with leather | Adelaide Grey bicolour",
      price: 1910,
      priceSource: "de-converted",
      group: "interior",
      requires: [[...M], ["mSportSeats"]],
      description: "Ambientvalgus (4UR)",
    },
    sportWheel: {
      code: "2XH",
      name: "Sportrool",
      price: 0,
      priceSource: "ee-offer",
      group: "steeringWheel",
      requires: [...M],
    },
    mWheel: {
      code: "70B",
      name: "M steering wheel",
      price: 320,
      priceSource: "de-converted",
      group: "steeringWheel",
      // 110 € with M Sport: configure.bmw.ee 2026-12-27 (bmw:ee run on #36).
      priceWith: { mSport: { price: 110, priceSource: "ee-config" } },
    },
    individualWheel: {
      code: "2XP",
      name: "BMW Individual rool",
      price: 270,
      priceSource: "de-converted",
      group: "steeringWheel",
      priceWith: { mSport: 110, mSportPro: 110 },
      requires: ["contemporaryDigitalWhite"],
    },
    multifunctionSeats: {
      code: "4FM",
      name: "Mitmefunktsioonilised esiistmed",
      price: 900,
      priceSource: "ee-config",
      group: "seats",
      // "In Verbindung mit M Sportpaket Pro –,–": a free alternative to the
      // M seats the Pro package fits.
      includedWith: ["mSportPro"],
      requires: [
        "interiorMBlack",
        "contemporaryBlack",
        "contemporaryDigitalWhite",
        "contemporaryCastanea",
        "contemporaryAgave",
        "individualLeatherBlack",
      ],
      description: "Elektriline istme kalde ja seljatoe laiuse reguleerimine, nimmetugi, massaaž",
    },
    mSportSeats: {
      code: "711",
      name: "M Sport istmed juhile ja kaassõitjale",
      price: 1570,
      priceSource: "de-converted",
      group: "seats",
      requires: ["interiorMBlack", "individualLeatherAdelaide"],
      description: "Integreeritud peatugi, valgustatud M logo, massaaž",
    },
    mSport: {
      code: "337",
      name: "M sportpakett",
      price: 3960,
      priceSource: "ee-offer",
      group: "bmwPackage",
      contains: ["rims19Style1061", "interiorMBlack", "sportWheel"],
      description:
        "Sportrool, M Sport pidurid (tumesinised), M Sport eksterjööri ja interjööri komponendid",
    },
    mSportPro: {
      // The full package price (it includes M Sport): same group as M
      // sportpakett, so it replaces it.
      code: "33B",
      name: "M Sport Pro pakett",
      price: 7160,
      priceSource: "ee-config",
      group: "bmwPackage",
      contains: [
        "rims19Style1061",
        "interiorMBlack",
        "mWheel",
        "iconicGlow",
        "mSportSeats",
      ],
      description:
        "M Sport pakett + M Sport pidurid punased (3M2), must läikiv tagaspoiler ja peeglikatted (9TB), M turvavööd (4GQ), M rool, Iconic Glow, M Sport istmed",
    },
    innovationPackage: {
      code: "7EW",
      name: "Innovatsiooni pakett",
      price: 1980,
      priceSource: "ee-config",
      description:
        "BMW 3D Head-Up Display, Harman/Kardon helisüsteem, 3-tsooniline kliimaseade",
    },
    adaptiveMSuspension: {
      code: "2VF",
      name: "Adaptiivne M sportveermik",
      price: 890,
      priceSource: "ee-config",
      requires: [...M],
    },
    highwayCityAssistant: {
      code: "5BB",
      name: "Highway & City Assistant (limited duration)",
      price: 1830,
      priceSource: "de-converted",
      description: "Esialgu 2 aastat; BMW ConnectedDrive Store'is ka hiljem",
    },
    parkingAssistantPlus: {
      code: "5DN",
      name: "Parking Assistant Plus",
      price: 680,
      priceSource: "de-converted",
      description: "Parkimisvaade 360°, manööverdusassistent",
    },
    parkingAssistantPro: {
      // 890 € in the configurator; the conversion rule gives 990 €.
      code: "5DW",
      name: "Parkimisassistent Professional",
      price: 890,
      priceSource: "ee-config",
      contains: ["parkingAssistantPlus"],
      description: "Parking Assistant Plus + kaugjuhtimisega parkimine",
    },
    panoramaRoof: {
      code: "408",
      name: "Panoramic glass sunroof with climate comfort glazing",
      price: 1481,
      priceSource: "ee-config",
    },
    powerTailgate: {
      code: "316",
      name: "Automaatne tagaluugi avamine/sulgemine",
      price: 470,
      priceSource: "ee-config",
    },
    sunProtectionGlass: {
      code: "420",
      name: "Toonitud klaasid",
      price: 470,
      priceSource: "de-converted",
    },
    iconicGlow: {
      code: "3DP",
      name: "BMW Iconic Glow välispakett",
      price: 960,
      priceSource: "ee-config",
    },
    towHitch: {
      code: "3AC",
      name: "Haakeseade elektriliselt väljapööratava kuuliga",
      price: 1200,
      priceSource: "de-converted",
    },
    rearSeatHeating: {
      code: "496",
      name: "Tagaistmete soojendus",
      price: 420,
      priceSource: "de-converted",
      requires: ["innovationPackage"],
    },
    heatedWheel: {
      code: "248",
      name: "Roolisoojendus",
      price: 340,
      priceSource: "ee-config",
    },
    digitalPremium: {
      code: "6D5",
      name: "BMW Digital Premium (limited duration)",
      price: 510,
      priceSource: "ee-config",
    },
    acChargingPro: {
      code: "4U6",
      name: "Vahelduvvooluga (AC) kiirlaadimine",
      price: 780,
      priceSource: "ee-config",
      description: "AC laadimine 11 → 22 kW, Vehicle-to-Load (V2L)",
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
      // Gesamtgewicht 2595 kg for the i3 40 xDrive; configure.bmw.ee shows
      // the same 2595 kg as "Lubatud koormus".
      mass: 2595,
      powerKw: 275,
      source: {
        url: "https://www.bmw.de/de/neufahrzeuge/3er/limousine/bmw-i3-limousine-technische-daten.html",
        retrieved: "2026-12-27",
        note: "Base price, discount, required M sportpakett: Inchcape näidispakkumine, BMW i3 40 xDrive NA0 - NA031JB (PDF from owner). Option prices: configure.bmw.ee NA0G50/31JB (2026-12-26/27), else BMW.de Preisliste BMW i3 Ausgabe 1, 30.09.2026 (PDF from owner) converted (Est.). Codes and rules: that Preisliste. kW and tühimass from the offer; täismass from the BMW.de page.",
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
      options: {
        mSport: "required",
        rims19Style1060: "included",
        interiorEssential: "included",
      },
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
      // technical data sheet and the BMW.de Preisliste give Zul.
      // Gesamtgewicht 2710 kg (configure.bmw.ee "Lubatud koormus": 2710 kg).
      mass: 2710,
      powerKw: 345,
      source: {
        url: "https://cdn.motor1.com/pdf-files/bmw-i3-technische-daten.pdf",
        retrieved: "2026-12-27",
        note: "Base price, discount, required M sportpakett, kW: Inchcape näidispakkumine, BMW i3 50 xDrive NA0 - NA051JB (PDF from owner). Option prices: configure.bmw.ee NA0G50/51JB (2026-12-26), else BMW.de Preisliste BMW i3 Ausgabe 1, 30.09.2026 (PDF from owner) converted (Est.). Täismass 2710 kg from BMW's i3 technical data sheet (PDF hosted on motor1.com); the offer's WLTP CO2 is 'to be specified', 0 g/km per BMW.de for this EV.",
      },
      options: {
        mSport: "required",
        rims19Style1060: "included",
        interiorEssential: "included",
      },
    },
  ],
});
