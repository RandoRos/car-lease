import { defineModel, paintOptions } from "../shared.ts";

export default defineModel({
  id: "5_series",
  brand: "BMW",
  mtpl: 0, // €/yr — fill in from your insurance quote
  kasko: 0, // €/mo — fill in from your insurance quote
  baseRate: 1.85, // dealer interest spread in percent — effective rate = baseRate + EURIBOR 3M
  options: {
    ...paintOptions(),
    mSportPro: {
      name: "M Sport Pro pakett",
      price: 4548,
      recommended: true,
      description:
        'M aerodünaamikapakett, M sportpidurid, sportrool ja 19" kergmetallveljed, Harman/Kardon helisüsteem, 200W, 12 kõlariga.',
    },
    innovation: {
      name: "Innovatsioonipakett",
      price: 2561,
      required: true,
      description:
        "BMW Head-up Display, Parking Assistant Plus (360° kaameraga)",
    },
    travel: {
      name: "Travel pakett",
      price: 1980,
      recommended: true,
      description: "Automaatne tagaluugi avamine/sulgemine, Comfort Access",
    },
    comfort: {
      name: "Comfort pakett",
      price: 2871,
      recommended: true,
      description:
        "Ventileeritavad esiistmed, Istme soojendus ees ja taga, elektriliselt reguleeritavad esiistmed, 4-tsooline kliimaseade",
    },
    rims20Style939: {
      name: 'Veljed (20" M aerodünaamilised veljed 939)',
      price: 1510,
      group: "rims",
      recommended: true,
    },
    rims21Style954: {
      name: 'Veljed (21" M aerodünaamilised veljed 954)',
      price: 2810,
      group: "rims",
    },
    drivingAssistPro: {
      name: "Juhiassistent Professional",
      price: 1850,
      recommended: true,
    },
    parkingAssistPro: {
      name: "Parkimisassistent Professional",
      price: 370,
      recommended: true,
      description: "Remote parkimine, täpsem automaatne parkimine",
    },
    panoramaRoof: {
      name: "Klaasist elektriline panoraam-katuseluuk",
      price: 1700,
    },
    bowersWilkins: {
      name: "Bowers & Wilkins Surround helisüsteem",
      price: 890,
      recommended: true,
    },
    heatedWheel: { name: "Roolisoojendus", price: 370, recommended: true },
    tintedWindows: { name: "Toonitud klaasid", price: 510 },
    adaptiveSuspensionPro: {
      name: "Adaptiivne veermik Professional",
      price: 2080,
    },
    electricSeats: {
      name: "Elektriliselt reguleeritavad rool ja komfortistmed ees",
      price: 1260,
    },
  },
  variants: [
    {
      id: "bmw_530e",
      name: "BMW 5 Series 530e",
      disabled: true, // hidden from picker/comparison; keep data to re-enable later
      basePrice: 72400,
      discount: 17900,
      powertrain: "phev",
      fuel: "phev",
      co2: 58,
      mass: 2730,
      powerKw: 220,
      imageSources: {
        required:
          "https://prod.cosy.bmw.cloud/connext-bmw/cosySec?COSY-EU-100-7331cqgv2Z7d7DEsHS9uAqsr%25P61U39IjAEKU9ZG19mwapPeqKe16l9iswTsDRRArxlpKAuhFqIbKjDpRUQvqKjT5lk2oVq4gpnj7WRL7X63D%25Zx477JfDMLWgn2MiYdDOPSEagd087uw8j7SuvFe0SwJeiKMPlPxKUIfNoEAfsi%25eqhrhPeEQm2axpBOHrxRLRQrDHW0%25IA2HSfWQWTC%25V1PaPoyfNEbnQNL10s9Oa6TE4riIn0HscZwBO5nrxRteIg2Z857MujvRUgChSrK5GvloVNdgp2XH5rGv6jQ%25g6Y2YDafv06jmqn12WGDyLOEjSDqTJIsDySL3uBrqUTJdSeZLGauzVMRJpuSkNh5u4DVA0ogsUkNF4HvrDx0Kc%252Z9y4WxfjRi3cP81D50zxbUEqYuF89GsLmeKUiprJyC4Gw6ZuTlMptYRS3Xo67m5Vd%259YCygNzd2mlTv0keHyX324AbMTQdjce0s3azDxzG6dnkq8krgzOALUAoskIFJGF6fABKupKYjFeWS6WB5KMPVYPE6WhbNmbsnPo90y%25JnbH8cLV04MOhFUwmDoagdOLb5inTNUmhhtE6wzXtb7GqmA89R7BzcNhO%255eqKoVnb4gildr2X9c8U0KEcayVFbXMw1peLB9lOD05GaHKVZfNYGWHR",
        recommended:
          "https://prod.cosy.bmw.cloud/connext-bmw/cosySec?COSY-EU-100-7331cqgv2Z7d7DEsHS9uAqsr%25P61U39IjAEKU9ZG19mwapPeqKe16l9iswTsDHpcrxlpKAuhFqIbKjDpRUQvqKjT5lk2o3ehgpnj7WRL7X63D%25Zx477JfDMLWgn2MiYdDOPSEagd087uw8j7SuvFe0SwJeiKMPlPxKUIfNoEAfsi%25eqhrhPeEQm2axpBOHrxRLRQrDHW0%25IA2HSfWQWTC%25V1PaPoyfNEbnQNL10s9OagNE4riInY3scZwBO4%25rxRteIgOZ857MBvjRUgChSD25GvloVeYgp2XHNrDv6jQ%2506X2YDaf4Yojmqn1cvtDyLOEx8eqTJIs8eSL3uBrUMtJdSeZLj3uzVMRJzuSkNh5u2iVA0ogSjINF4HvVYA0Kc%252Ni64Wxfj03scP81D4RnxbUEqc6289GsLxY8UiprJ89YGw6ZuUAiptYRSGF167m5VpK6YCygN638mlTv0JACyX324u8zTQdjcSIQ3azDxVBwdnkq8NT7zOALUP6XkIFJGbhTABKup9oRFeWS6iHgKMPVYw2OWhbNmt1IPo90y7tcbHi4TCR29%25wc3lO5iftxdRXhw178z5ThtECUkgKH7slGAvHHCrXpF2VllZQ6KjA0XRaYWDX0Q5nmPqTUagOybLBKnvIT9ItCO2B3iB86IjedweSxBDMztMC0eqhk7hlyMLoACoqphJHFlHcCou%25KX%25x2HSfWQNuB%25V1Pa0SsfNEbn4Vy10s9OcNQE47wAP9iVLNHCZnz0DyeLAEmrqIbCnNNRUQZM2RE5lkno7sY5uMwbNLcmSk%250PqEiyrvep32sw7C9%25UwDOPHE2VZ8XSAusvLz9mlD4%25P6xbalf4Y",
        full: "https://prod.cosy.bmw.cloud/connext-bmw/cosySec?COSY-EU-100-7331cqgv2Z7d7DEsHS9uAqsr%25P61U39IjAEKU9ZG19mwapPeqKe16l9iswTsDHpcrxlpKAuhFqIbKjDpRUQvqKjT5lk2o34Ugpnj7WRL7X63D%25Zx477JfDMLWgn2MiYdDOPSEagd087uw8j7SuvFe0SwJeiKMPlPxKUIfNoEAfsi%25eqhrhPeEQm2axpBOHrxRLRQrDHW0%25IA2HSfWQWTC%25V1PaPoyfNEbnQNL10s9OagNE4riInY3scZwBO4%25rxRteIgOZ857MBvjRUgChe2V5GvloVqjgp2XHNMmv6jQ%250Zq2YDaf4YQjmqn1cmHDyLOEx27qTJIs8UUL3uBrUMVJdSeZGh7uzVMRJc0SkNh5uqyVA0ogSLkNF4HvVFp0Kc%252Nq74Wxfj0L9cP81D4tmxbUEqczZ89GsLxgIUiprJ8mDGw6ZuUyGptYRSGwy67m5VpKtYCygN6WsmlTv0YPmyX324mzGTQdjcSKX3azDxVGAdnkq8NenzOALU0M7kIFJG4dlABKup9maFeWS6iHdKMPVYw%25gWhbNmtf2Po90y7DBbHi4TCse9%25wc3lC8iftxdXgDw178zQBvtECUkg3o7slGAvW%25CrXpF2%25%25lZQ6KjNXXRaYWDF4Q5nmPqQ4agOybL3GnvIT9JeWO2B3iB7lIjedweUYBDMztMV8eqhk7hl4MLoACoXThJHFlHL6ou%25KX%25xlHSfWQf8j%25V1Pa0SefNEbn4Vr10s9OcNTE4riIx0ascCtFbiwNJ0%25lROk4qTMJFsyZLB9lO005GaRhj5sgXAOHCrmgSht90JxyVAf4bLswTZ2M6djrtClifGtqIb%25sjNRUQVFSr2JkiyXqcfbY89nX1cm",
      },
    },
  ],
});
