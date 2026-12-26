import { defineModel, paintOptions } from "../shared.ts";

// Two engines of one model. The options follow the 30e's prices and order;
// the M50 lists only how its offer differs. The M50's two 21" rims share one
// name at different prices (#23), so they are two keys.
export default defineModel({
  id: "x3",
  brand: "BMW",
  model: "BMW X3",
  options: {
    ...paintOptions(),
    mSportPro: {
      name: "M Sport Pro pakett",
      price: 4847,
      recommended: true,
      description:
        'M aerodünaamikapakett, M sportpidurid, sportrool ja 19" kergmetallveljed.',
    },
    innovation: {
      name: "Innovatsioonipakett",
      price: 2871,
      recommended: true,
      description:
        "BMW Head-Up Display, Driving Assistant Plus, Parking Assistant Plus (360° kaameraga)",
    },
    premium: {
      name: "Premium pakett",
      recommended: true,
      price: 1760,
      description:
        "Adaptive LED tuled, Harman/Kardon ruumiline helisüsteem, 765W, 15 kõlariga",
    },
    comfort: {
      name: "Comfort pakett",
      price: 1331,
      recommended: true,
      description: "Ventileeritavad esiistmed, Istme soojendus ees ja taga",
    },
    rims20Style1036: {
      name: '20" M kergmetallveljed Double-spoke style 1036 M',
      price: 1410,
      group: "rims",
      recommended: true,
    },
    rims21Style1037: {
      name: '21" M kergmetallveljed Star-spoke style 1037 M',
      price: 3031,
      group: "rims",
    },
    rims21Style1037Alt: {
      name: '21" M kergmetallveljed Star-spoke style 1037 M',
      price: 1779,
      group: "rims",
    },
    drivingAssistPro: {
      name: "Juhiassistent Professional",
      price: 1619,
      recommended: true,
    },
    parkingAssistPro: {
      name: "Parkimisassistent Professional",
      price: 320,
      recommended: true,
      description: "Remote parkimine, täpsem automaatne parkimine",
    },
    adaptiveSuspension: { name: "Adaptiivne M sportveermik", price: 730 },
    panoramaRoof: {
      name: "Klaasist elektriline panoraam-katuseluuk",
      price: 1570,
    },
    heatedWheel: { name: "Roolisoojendus", price: 340 },
    tintedWindows: { name: "Toonitud klaasid", price: 510 },
  },
  variants: [
    {
      id: "x3_m50",
      disabled: true, // hidden from picker/comparison; keep data to re-enable later
      name: "BMW X3 M50",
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
      options: {
        customMetallic: "required",
        mSportPro: {
          included: true,
          description:
            'M aerodünaamikapakett, M sportpidurid, sportrool ja 20" kergmetallveljed.',
        },
        premium: {
          price: 980,
          description: "Harman/Kardon ruumiline helisüsteem, 765W, 15 kõlariga",
        },
        rims20Style1036: "unavailable",
        rims21Style1037: { price: 1260, recommended: true },
        panoramaRoof: "required",
        heatedWheel: { recommended: true },
        tintedWindows: "unavailable",
      },
    },
    {
      id: "x3_30e",
      disabled: true, // hidden from picker/comparison; keep data to re-enable later
      name: "BMW X3 30e",
      basePrice: 69200,
      discount: 13250,
      powertrain: "phev",
      fuel: "phev",
      co2: 65,
      mass: 2710,
      powerKw: 220,
      mtpl: 168,
      kaskoOffers: [120, 81],
      baseRate: 1.85, // dealer interest spread in percent — effective rate = baseRate + EURIBOR 3M
      images: {
        required: "/images/cars/x3_30e/required.webp",
        recommended: "/images/cars/x3_30e/recommended.webp",
        full: "/images/cars/x3_30e/full.webp",
      },
      imageSources: {
        required:
          "https://prod.cosy.bmw.cloud/connext-bmw/cosySec?COSY-EU-100-7331cqgv2Z7d7DEsHS9uAqsr%25P61U39IjAEKU9ZG19mwapPeqKe16l9iswTsFYrirxl5jAvmZ7dgMujNRUQvwFrDwCGy2os4NwwqH2BDFRQgBbpT2aKJfXRTVcwL9cvwJL5kIVJ9qIbABK7K4AxnHSMfzH1boIjeEeKIfl6gX4UOahE4rDrlE2hFVonzghJHFlFmtou%25KXKMYHSfWQWcD%25V1PaXVqfNEbnQ5V10s9OaNoE4riInRascZwBO5wrxRteJ2gZ857Mu1vRUgChZB35GvloRsUgp2XH5pav6jQ%25gEt2YDafv0Zjmqn12WGDyLOEjmuqTJIsD8yL3uBrqUQJdSeZLGJuzVMRJ0jSkNh5EkTVA0ogsUkNF4Hvrbm0Kc%252Z9T4WxfjRN2cP81D6JAxbUEqYtN89GsLm7BUiprJymRGw6ZuTneptYRSY0c67m5VmHEYCygNyOomlTv0TceyX3243xZTQdjcdX13azDxzhcdnkq8ko7zOALUBykkIFJGe2CABNSvqJunlO30iyMV7sYlvAEKCpL0UOOPox1qjn3DXYuqCl19%25UsDOPFa2VGqTMuAvHWpHAms8L2OByXq3fbYGOHRL10tq3D%25JE47BdqfML8mzB1",
        recommended:
          "https://prod.cosy.bmw.cloud/connext-bmw/cosySec?COSY-EU-100-7331cqgv2Z7d7DEsHS9uAqsr%25P61U39IjAEKU9ZG19mwapPeqKe16l9iswTsDqRArxl5jAvmZ7dgMyDARUQvwFrDwCGy2os4NwwqH2BDFRQgBbpT2aKJfXRTVcwL9cvwJL5kIVJ9qIbABK7K4AxnHSMfzH1boIjeEeKIfl6gX4UOahE4rDrlE2hFVonzghJHFlFmtou%25KXKMYHSfWQlSD%25V1PaXRSfNEbnQpy10s9OaNoE4riInRascZwBO5wrxRteIgDZ857MujvRUgChSE25GvloVGCgp2XHNpMv6jQ%2505i2YDaf4evjmqn1cIJDyLOExBiqTJIsDfWL3uBrq1IJdSeZLj3uzVMRJzXSkNh5u2iVA0ogSjINF4HvVYL0Kc%252NmF4Wxfj0wYcP81D4drxbUEqc5O89GsLxY8UiprJ89YGw6ZuUAiptYRSGF167m5VpK6YCygN638mlTv0JlwyX324uFlTQdjcSUk3azDxVBadnkq8NetzOALU03CkIFJGbYQABKup97IFeWS6iHdKMPVYw%25gWhbNmtw4Po90y7ZvbHi4TCnR9%25wc3ZlMiftxdRyMw178z5hhtECUkgu77slGAvzVCrXpF2YclZQ6KjnkXRaYWDO0Q5nmPnitagOybOcGnvIT9IJ4O2B3iBtVIjedwe7YBDMztMjUeqhk7h0tMLoACo4ghJHFlSIoou%25KXVJIHSfWQNuE%25V1Pa0SmfNEbn4VX10tikWb9SqVo7gMcwjmBqk1YsDOP7aVVZ8X6WFSoKLB9WDq65GamKVZEuAwnWhc91kUrOU1emQPAV0MLWopRBnVU3P672WoKGbYCj0HWpcPQe%2506",
        full: "https://prod.cosy.bmw.cloud/connext-bmw/cosySec?COSY-EU-100-7331cqgv2Z7d7DEsHS9uAqsr%25P61U39IjAEKU9ZG19mwapPeqKe16l9iswTsDHrUrxl5jAvmZ7dgMyFkRUQvwFrDwCGy2os4NwwqH2BDFRQgBbpT2aKJfXRTVcwL9cvwJL5kIVJ9qIbABK7K4AxnHSMfzH1boIjeEeKIfl6gX4UOahE4rDrlE2hFVonzghJHFlFmtou%25KXKMYHSfWQleU%25V1PaXVqfNEbnQ5V10s9Oa6TE4riIn0HscZwBO5nrxRteIgtZ857MBvqRUgChSD25GvloVsjgp2XHNplv6jQ%2506h2YDaf4gwjmqn1cIJDyLOExBiqTJIs8VSL3uBrq0VJdSeZLEbuzVMRJseSkNh5uqyVA0ogSLkNF4HvVFn0Kc%252Nq74Wxfj0LMcP81D4TSxbUEqc3P89GsLxCTUiprJ8A5Gw6ZuU2eptYRSGTp67m5VpK6YCygNLCimlTv0JACyX324u8zTQdjcSIQ3azDxVBwdnkq8NTZzOALUP6XkIFJGbtOABKup9o3FeWS6iH5KMPVYwi0WhbNmtrgPo90y7aZbHi4TrYB9%25wc3ZeeiftxdRLww178z53utECUkgp07slGAvQdCrXpF2aVlZQ6KQbiXRaYWa08Q5nmPnqNagOybOiunvIT9IwpO2B3iBvxIjedweViBDMztLaeeqhk7JDaMLoACuq%25hJHFlSLpou%25KXVJ7HS9P3AKWL2Jei8lNbgpn23HGfvQFilJJE47UAzLekjnWAv2UrxlpkJE%25qdbXABNWH3c1QcHOpCFdJSIjAe8snXJcmFUi5AekxKGwgSMA8NFCOhSU",
      },
      options: {
        frozenMatt: "unavailable",
        rims21Style1037Alt: "unavailable",
        heatedWheel: "required",
      },
    },
  ],
});
