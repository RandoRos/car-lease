import { paintOptions, type RawCar } from "../shared.ts";

const car: RawCar = {
  id: "x3_m50",
  disabled: true, // hidden from picker/comparison; keep data to re-enable later
  brand: "BMW",
  name: "BMW X3 M50",
  model: "BMW X3",
  basePrice: 87800,
  discount: 18010,
  powertrain: "ice",
  fuel: "petrol",
  co2: 177,
  mass: 2625,
  powerKw: 293,
  mtpl: 0, // €/yr — fill in from your insurance quote
  kaskoOffers: [106],
  baseRate: 2.29, // dealer interest spread in percent — effective rate = baseRate + EURIBOR 3M
  images: {
    required: "/images/cars/x3_m50/required.webp",
    recommended: "/images/cars/x3_m50/recommended.webp",
    full: "/images/cars/x3_m50/full.webp",
  },
  imageSources: {
    required:
      "https://prod.cosy.bmw.cloud/connext-bmw/cosySec?COSY-EU-100-7331cqgv2Z7d7DEsHS9uAqsr%25P61U39IjAEKU9ZG19mwapPeqKe16l9iswTsDqRArxl5jAvmZ7dgMyDWRUQvwFrDwCGy2os4NwwqH2BDFRQgBbpT2aKJfXRTVcwL9cvwJL5kIVJ9qIbABK7K4AxnHSMfzH1boIjeEeKIfl6gX4UOahE4rDrlE2hFVonzghJHFlFmtou%25KXKyBHSfWQWhm%25V1PaXVqfNEbnQpy10s9OaNoE4riInRascZwBO5vrxRteIgDZ857MujvRUgChSE25GvloVGegp2XHNR9v6jQ%250Bg2YDaf4OLjmqn1cI9DyLOEjVuqTJIsDfWL3uBrq26JdSeZLj3uzVMRJzXSkNh5u2OVA0ogS6qNF4HvVYA0Kc%252Nlz4Wxfj0wYcP81D4drxbUEqc6x89GsLxz8UiprJ2iWGw6Zuj3iptYRSD0y67m5VqQKYCygNLaImlTv0JnbyX324uYiTQdjcFU73azDxK9Qdnkq8WemzOALUPMrkIFJGbPSABKup91ZFeWS6ilEKMPVY1wOWhbNmEpOPo90ysIIbHi4TrD99%25wc3ZyLiftxdRUVw178z5lJtECUkCKP7slGAlS4CrXpFX2ulZQ6KQPqXRaYWab8Q5nmPnR0agOybOJPnvIT9jlOO2B3iDvlIjedwq2hBDMztLj8eqhk7JDiMLWFmdkAj5DOP4tuKZ8X5mMxoRCzPtDD%25VicdTjO3gXAdR5c10t83D%25h2yK7dnuAMmNHCNMQ8wzyDLagdO4fX7DNpzcPrdO30kxbZLId4uzwQBLc",
    recommended:
      "https://prod.cosy.bmw.cloud/connext-bmw/cosySec?COSY-EU-100-7331cqgv2Z7d7DEsHS9uAqsr%25P61U39IjAEKU9ZG19mwapPeqKe16l9iswTsDHrUrxl5jAvmZ7dgMyNxRUQvwFrDwCGy2os4NwwqH2BDFRQgBbpT2aKJfXRTVcwL9cvwJL5kIVJ9qIbABK7K4AxnHSMfzH1boIjeEeKIfl6gX4UOahE4rDrlE2hFVonzghJHFlFmtou%25KXKyBHSfWQWhm%25V1PaXVqfNEbnQ5V10s9Oa6TE4riIn0HscZwBO5nrxRteIg2Z857MBvqRUgChSD25GvloVsjgp2XHNpMv6jQ%2505i2YDaf4OLjmqn1cI9DyLOExSpqTJIsDNSL3uBrq1PJdSeZLEBuzVMRJDmSkNh5uqzVA0ogSAaNF4HvVDt0Kc%252Nqe4Wxfj0yucP81D4TWxbUEqc7y89GsLxkRUiprJ8vBGw6ZuUyGptYRSGFp67m5Vq79YCygNLk7mlTv0JxdyX324uObTQdjcSIM3azDxVBwdnkq8NT7zOALUP6XkIFJGbtOABKup9o3FeWS6iH5KMPVYwi0WhbNmtrgPo90y7aZbHi4TrCe9%25wc3ZmeiftxdRMMw178z5JttECUkgdS7slGAv64CrXpF2azlZQ6KjnNXRaYWa9wQ5nmPn4UagOybOL0nvIT9IwSO2B3iBt6Ijedwe28BDMztMNweqhk7JnMMLoACuqnhJHFlSLfou%25KXVJ6HSfWQNuC%25VibdFWPJjuMwUX09v6Ojd%25p12aKwXuuscCGFkJMADOPF2jGZ8X6AusfLz9QFe0P%25dxEax%25I6lKzuVBDFMUrOQuxyKGwgFMA8WptvVhFU0KlIoVG",
    full: "https://prod.cosy.bmw.cloud/connext-bmw/cosySec?COSY-EU-100-7331cqgv2Z7d7DEsHS9uAqsr%25P61U39IjAEKU9ZG19mwapPeqKe16l9iswTsOY6Drxl5jAvmZ7dgMyN0RUQvwFrDwCGy2os4NwwqH2BDFRQgBbpT2aKJfXRTVcwL9cvwJL5kIVJ9qIbABK7K4AxnHSMfzH1boIjeEeKIfl6gX4UOahE4rDrlE2hFVonzghJHFlFmtou%25KXKyBHSfWQWhm%25V1PaXVqfNEbnQ5V10s9Oa6TE4riIn0HscZwBO5nrxRteIg2Z857MBvARUgChe2L5GvloVqjgp2XHNrDv6jQ%2506h2YDaf4gwjmqn1cIJDyLOExBiqTJIs8VSL3uBrq0VJdSeZLEbuzVMRJseSkNh5uqyVA0ogSLkNF4HvVFn0Kc%252Nq74Wxfj0LMcP81D4TSxbUEqc3P89GsLxCTUiprJ8A5Gw6ZuU2eptYRSGTp67m5VpK6YCygNLCimlTv0JACyX324u8zTQdjcSIQ3azDxVBwdnkq8NTZzOALUP6XkIFJGbtOABKup9o3FeWS6iH5KMPVYwi0WhbNmtrgPo90y7aZbHi4TrYB9%25wc3ZeeiftxdRLww178z53utECUkgp07slGAvQdCrXpF2aVlZQ6KQbiXRaYWa08Q5nmPnqNagOybOiunvIT9IwpO2B3iBvxIjedweViBDMztLaeeqhk7JDaMLoACuq%25hJHFlSLpou%25KXVJ7HS9P3AKWL2Jei8lNbgpn23HGfvQFilJJE47UAzLekjnWAv2UrxlpkJE%25qdbXABNWH3c1QcHOpCFdJSIjAe8snXJcmFUi5AekxKGwgSMA8NFCOhSU",
  },
  options: [
    ...paintOptions({ required: true }),
    {
      name: "M Sport Pro pakett",
      price: 0,
      recommended: true,
      description:
        'M aerodünaamikapakett, M sportpidurid, sportrool ja 20" kergmetallveljed.',
    },
    {
      name: "Innovatsioonipakett",
      price: 2871,
      recommended: true,
      description:
        "BMW Head-Up Display, Driving Assistant Plus, Parking Assistant Plus (360° kaameraga)",
    },
    {
      name: "Premium pakett",
      recommended: true,
      price: 980,
      description: "Harman/Kardon ruumiline helisüsteem, 765W, 15 kõlariga",
    },
    {
      name: "Comfort pakett",
      price: 1331,
      recommended: true,
      description: "Ventileeritavad esiistmed, Istme soojendus ees ja taga",
    },
    {
      name: '21" M kergmetallveljed Star-spoke style 1037 M',
      price: 1260,
      group: "rims",
      recommended: true,
    },
    {
      name: '21" M kergmetallveljed Star-spoke style 1037 M',
      price: 1779,
      group: "rims",
    },
    { name: "Juhiassistent Professional", price: 1619, recommended: true },
    {
      name: "Parkimisassistent Professional",
      price: 320,
      recommended: true,
      description: "Remote parkimine, täpsem automaatne parkimine",
    },
    {
      name: "Klaasist elektriline panoraam-katuseluuk",
      price: 1570,
      required: true,
    },
    { name: "Adaptiivne M sportveermik", price: 730 },
    { name: "Roolisoojendus", price: 340, recommended: true },
  ],
};

export default car;
