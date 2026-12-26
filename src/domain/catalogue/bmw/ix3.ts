import { defineModel } from "../shared.ts";

export default defineModel({
  id: "ix3",
  brand: "BMW",
  mtpl: 0,
  kaskoOffers: [133, 90],
  baseRate: 1.49,
  options: {
    metallicPaint: {
      name: "Metallic Paint",
      price: 1110,
      group: "paint",
      recommended: true,
    },
    mSport: {
      name: "M Sport pakett",
      price: 3960,
      required: true,
      description:
        'M aerodünaamikapakett, M sportpidurid, sportrool ja 20" kergmetallveljed.',
    },
    mSportPro: {
      name: "M Sport Pro pakett",
      price: 2820,
      description: "M aerodünaamikapakett Pro, Iconic Glow",
      contains: ["iconicGlow", "multifunctionSeats"],
    },
    innovation: {
      name: "Innovatsioonipakett",
      price: 1980,
      required: true,
      description:
        "BMW Head-Up Display, Harman/Kardon ruumiline helisüsteem, tagumiste istmete kliima",
    },
    veganLeather: {
      name: "Vegan nahksisu",
      price: 320,
      recommended: true,
    },
    rims21Style1051: {
      name: '21" M aerodynamic wheels style 1051 M Jet Black',
      price: 1619,
      group: "rims",
    },
    rims22Style1054: {
      name: '22" M light alloy wheels Y-spoke style 1054 M bicolour',
      price: 3860,
      group: "rims",
    },
    parkingAssistPlus: {
      name: "Parkimisassistent Plus, 360° kaameraga",
      price: 550,
      required: true,
      description: "Remote parkimine, täpsem automaatne parkimine",
    },
    panoramaRoof: {
      name: "Klaasist panoraam katus",
      price: 1481,
      recommended: true,
    },
    heatedWheel: { name: "Roolisoojendus", price: 340, recommended: true },
    tintedWindows: { name: "Toonitud klaasid", price: 510 },
    iconicGlow: { name: "BMW Iconic Glow", price: 1110 },
    multifunctionSeats: {
      name: "Mitmefunktsioonilised esiistmed",
      price: 900,
      recommended: true,
    },
  },
  variants: [
    {
      id: "ix3_40",
      name: "BMW iX3 40",
      basePrice: 64500,
      discount: 3300,
      powertrain: "ev",
      fuel: "electric",
      co2: 0,
      mass: 2625,
      powerKw: 235,
      images: {
        required: "/images/cars/ix3_40/required.webp",
        recommended: "/images/cars/ix3_40/recommended.webp",
        full: "/images/cars/ix3_40/full.webp",
      },
      imageSources: {
        required:
          "https://prod.cosy.bmw.cloud/connext-bmw/cosySec?COSY-EU-100-7331c9Nv2Z7d5yKlHS9gwyljT5lkQM370jreTQLTKs8VNP05P6wiDbH8wlD7Z9cvt3OleifG70qbX0x1RCzPhe00QGayXqiGtySE5CpLnFUi5Bo0aVo70nawjmBnVQmSDyLcLhDH6kI3F2kKSzmlTWTLmF8stUhfYpdWhbXb8WCdqBz62tdnkq8cnCzOALUx%25skIFJG8WxABKupUP9FeWS6GjmKMPVYXw9WhbNmQhVPo90yackbHi4TnRF9%25wc3bKHiftxd92hw178zifltECUkwet7slGATOECrXpF3gjlZQ6KdvHXRaYWBAAQ5nmPeisagOybMDCnvIT9hqcO2B3iohzIjedweCXBDMztMGmeqhk7hl4MLoACuTKhJHFlSLOou%25KXVJ1HS9P3AKWL2JeiPlO5gpn23HGfvQFilJJE47UAzLekjnWAv2Urxlcqgv2Z7d3pkUHS94mvhB56kiyXqdIpuMwuIC4bT6vjlZyQVo7ivu8TNF1yQmS30KEjayVqTbCnjN",
        recommended:
          "https://prod.cosy.bmw.cloud/connext-bmw/cosySec?COSY-EU-100-7331c9Nv2Z7d5yKlHS9gwyljT5lkQM370jreTQLTKs8VNP05P6eNNbH8wlD7Z9cvt3Re4ifG70qbX0x1RCzPhe00QGayXqiGtySE5CpLnFUi5Bo0aVo70nawjmBnVQmSDyLcLhDH6kI3F2kKSzmlTWTLmF8stUhfYpdWhbXb8WCdqBz62tdnkq8cnCzOALUx%25skIFJG8WxABKupUP9FeWS6Gj2KMPVYXw9WhbNmQhVPo90yackbHi4TnRF9%25wc3blHiftxd9W%25w178zijotECUkw1X7slGAtM7CrXpF3rflZQ6KdBrXRaYWz2qQ5nmPkjfagOybAXEnvIT9hWyO2B3ioPPIjedwHC5BDMzt%25Ggeqhk7fSnMLoAC1VphJHFlE1Wou%25KXcCyHSfWQfOB%25V1Pa1TkfNEbnEIp10s9OcFwE4riIx0oscZwB845rxl7K9wt0u4fX7IoqL3huKrTRJeiXI44gpny9P0fbSht9Juy2YI6NLJujnWK3byrxlpkJE%25qdbXABNWH3c1QcHOpCFdJSIjAe8snXJcmFUi5AekxKGwgSMA8NFCOhSU",
        full: "https://prod.cosy.bmw.cloud/connext-bmw/cosySec?COSY-EU-100-7331c9Nv2Z7d5yKlHS9gwyljT5lkQM370jreTQLTKs8VNP05P6eNhbH8wlD7Z9cvt3RqIifG70qbX0x1RCzPhe00QGayXqiGtySE5CpLnFUi5Bo0aVo70nawjmBnVQmSDyLcLhDH6kI3F2kKSzmlTWTLmF8stUhfYpdWhbXb8WCdqBz62tdnkq8cnCzOALUxbnkIFJG8frABKupUP8FeWS6GbiKMPVYXw9WhbNmQkOPo90yao6bHi4TnWL9%25wc3O87iftxdI%25Iw178ziQftECUkwbo7slGAt9ECrXpF7LflZQ6KC2FXRaYWl%25TQ5nmPXRIagOybQfanvIT9FvZO2B3iKHvIjedwWJVBDMztPuZeqhk7bI5MLoAC1wkhJHFlEttou%25KXsnDHSfWQryq%25V1PaZcMfNEbnRxT10s9O5RwE4riIpgascZwB6OArxRteRo%25Z857M5FbRUgChgH35Gvlo6iQgp2XHYGsv6jQ%25mpq2YDafy6ojmBOtXanpx65eO%25r04WsxtjKqc1Qe%2566JdoFXCp5l8snXcxFSk%25zG4cxVo7tWlFjmBd9cvR0PleifG7ZWYgMYZHdIwPc8%25Vi1y2oecYAwTQLi19mt3aJ8EiyGwIHs8T",
      },
    },
  ],
});
