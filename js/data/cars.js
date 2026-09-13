(function (CL) {
  // Paint options builder — a mutually-exclusive group. White is the free
  // standard finish (implicit — no entry). Pass {required: true} to make
  // Custom metallic the dealer-required floor, or {required: "Individual"}
  // to require a specific finish. `exclude: ["Frozen (matt)"]` drops
  // finishes a car can't have.
  function paintOptions(opts) {
    opts = opts || {};
    const exclude = opts.exclude || [];
    const list = [
      {
        name: "Custom metallic",
        price: 1110,
        group: "paint",
        recommended: true,
      },
      { name: "Individual", price: 2111, group: "paint" },
      { name: "Frozen (matt)", price: 3110, group: "paint" },
    ]
      .filter((o) => !exclude.includes(o.name))
      .map((o) => Object.assign({}, o));
    if (opts.required) {
      const name = opts.required === true ? "Custom metallic" : opts.required;
      const target = list.find((o) => o.name === name);
      if (target) target.required = true;
    }
    return list;
  }

  const cars = [
    {
      id: "x3_30e",
      brand: "BMW",
      name: "BMW X3 30e",
      basePrice: 69200,
      discount: 13250,
      powertrain: "phev",
      fuel: "phev",
      co2: 65,
      mass: 2710,
      powerKw: 220,
      images: {
        required:
          "https://prod.cosy.bmw.cloud/connext-bmw/cosySec?COSY-EU-100-7331cqgv2Z7d7DEsHS9uAqsr%25P61U39IjAEKU9ZG19mwapPeqKe16l9iswTsFYrirxl5jAvmZ7dgMujNRUQvwFrDwCGy2os4NwwqH2BDFRQgBbpT2aKJfXRTVcwL9cvwJL5kIVJ9qIbABK7K4AxnHSMfzH1boIjeEeKIfl6gX4UOahE4rDrlE2hFVonzghJHFlFmtou%25KXKMYHSfWQWcD%25V1PaXVqfNEbnQ5V10s9OaNoE4riInRascZwBO5wrxRteJ2gZ857Mu1vRUgChZB35GvloRsUgp2XH5pav6jQ%25gEt2YDafv0Zjmqn12WGDyLOEjmuqTJIsD8yL3uBrqUQJdSeZLGJuzVMRJ0jSkNh5EkTVA0ogsUkNF4Hvrbm0Kc%252Z9T4WxfjRN2cP81D6JAxbUEqYtN89GsLm7BUiprJymRGw6ZuTneptYRSY0c67m5VmHEYCygNyOomlTv0TceyX3243xZTQdjcdX13azDxzhcdnkq8ko7zOALUBykkIFJGe2CABNSvqJunlO30iyMV7sYlvAEKCpL0UOOPox1qjn3DXYuqCl19%25UsDOPFa2VGqTMuAvHWpHAms8L2OByXq3fbYGOHRL10tq3D%25JE47BdqfML8mzB1",
        recommended:
          "https://prod.cosy.bmw.cloud/connext-bmw/cosySec?COSY-EU-100-7331cqgv2Z7d7DEsHS9uAqsr%25P61U39IjAEKU9ZG19mwapPeqKe16l9iswTsDqRArxl5jAvmZ7dgMyDARUQvwFrDwCGy2os4NwwqH2BDFRQgBbpT2aKJfXRTVcwL9cvwJL5kIVJ9qIbABK7K4AxnHSMfzH1boIjeEeKIfl6gX4UOahE4rDrlE2hFVonzghJHFlFmtou%25KXKMYHSfWQlSD%25V1PaXRSfNEbnQpy10s9OaNoE4riInRascZwBO5wrxRteIgDZ857MujvRUgChSE25GvloVGCgp2XHNpMv6jQ%2505i2YDaf4evjmqn1cIJDyLOExBiqTJIsDfWL3uBrq1IJdSeZLj3uzVMRJzXSkNh5u2iVA0ogSjINF4HvVYL0Kc%252NmF4Wxfj0wYcP81D4drxbUEqc5O89GsLxY8UiprJ89YGw6ZuUAiptYRSGF167m5VpK6YCygN638mlTv0JlwyX324uFlTQdjcSUk3azDxVBadnkq8NetzOALU03CkIFJGbYQABKup97IFeWS6iHdKMPVYw%25gWhbNmtw4Po90y7ZvbHi4TCnR9%25wc3ZlMiftxdRyMw178z5hhtECUkgu77slGAvzVCrXpF2YclZQ6KjnkXRaYWDO0Q5nmPnitagOybOcGnvIT9IJ4O2B3iBtVIjedwe7YBDMztMjUeqhk7h0tMLoACo4ghJHFlSIoou%25KXVJIHSfWQNuE%25V1Pa0SmfNEbn4VX10tikWb9SqVo7gMcwjmBqk1YsDOP7aVVZ8X6WFSoKLB9WDq65GamKVZEuAwnWhc91kUrOU1emQPAV0MLWopRBnVU3P672WoKGbYCj0HWpcPQe%2506",
        full: "https://prod.cosy.bmw.cloud/connext-bmw/cosySec?COSY-EU-100-7331cqgv2Z7d7DEsHS9uAqsr%25P61U39IjAEKU9ZG19mwapPeqKe16l9iswTsDHrUrxl5jAvmZ7dgMyFkRUQvwFrDwCGy2os4NwwqH2BDFRQgBbpT2aKJfXRTVcwL9cvwJL5kIVJ9qIbABK7K4AxnHSMfzH1boIjeEeKIfl6gX4UOahE4rDrlE2hFVonzghJHFlFmtou%25KXKMYHSfWQleU%25V1PaXVqfNEbnQ5V10s9Oa6TE4riIn0HscZwBO5nrxRteIgtZ857MBvqRUgChSD25GvloVsjgp2XHNplv6jQ%2506h2YDaf4gwjmqn1cIJDyLOExBiqTJIs8VSL3uBrq0VJdSeZLEbuzVMRJseSkNh5uqyVA0ogSLkNF4HvVFn0Kc%252Nq74Wxfj0LMcP81D4TSxbUEqc3P89GsLxCTUiprJ8A5Gw6ZuU2eptYRSGTp67m5VpK6YCygNLCimlTv0JACyX324u8zTQdjcSIQ3azDxVBwdnkq8NTZzOALUP6XkIFJGbtOABKup9o3FeWS6iH5KMPVYwi0WhbNmtrgPo90y7aZbHi4TrYB9%25wc3ZeeiftxdRLww178z53utECUkgp07slGAvQdCrXpF2aVlZQ6KQbiXRaYWa08Q5nmPnqNagOybOiunvIT9IwpO2B3iBvxIjedweViBDMztLaeeqhk7JDaMLoACuq%25hJHFlSLpou%25KXVJ7HS9P3AKWL2Jei8lNbgpn23HGfvQFilJJE47UAzLekjnWAv2UrxlpkJE%25qdbXABNWH3c1QcHOpCFdJSIjAe8snXJcmFUi5AekxKGwgSMA8NFCOhSU",
      },
      options: [
        ...paintOptions({ exclude: ["Frozen (matt)"] }),
        {
          name: "M Sport Pro pakett",
          price: 4847,
          recommended: true,
          description:
            'M aerodünaamikapakett, M sportpidurid, sportrool ja 19" kergmetallveljed.',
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
          price: 1760,
          description:
            "Adaptive LED tuled, Harman/Kardon ruumiline helisüsteem, 765W, 15 kõlariga",
        },
        {
          name: "Comfort pakett",
          price: 1331,
          recommended: true,
          description: "Ventileeritavad esiistmed, Istme soojendus ees ja taga",
        },
        {
          name: '20" M kergmetallveljed Double-spoke style 1036 M',
          price: 1410,
          group: "rims",
          recommended: true,
        },
        {
          name: '21" M kergmetallveljed Star-spoke style 1037 M',
          price: 3031,
          group: "rims",
        },
        { name: "Juhiassistent Professional", price: 1619, recommended: true },
        {
          name: "Parkimisassistent Professional",
          price: 320,
          recommended: true,
          description: "Remote parkimine, täpsem automaatne parkimine",
        },
        { name: "Adaptiivne M sportveermik", price: 730 },
        { name: "Klaasist elektriline panoraam-katuseluuk", price: 1570 },
        { name: "Roolisoojendus", price: 340, required: true },
        { name: "Toonitud klaasid", price: 510 },
      ],
    },
    {
      id: "x3_m50",
      brand: "BMW",
      name: "BMW X3 M50",
      basePrice: 87800,
      discount: 18010,
      powertrain: "ice",
      fuel: "petrol",
      co2: 177,
      mass: 2625,
      powerKw: 293,
      images: {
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
    },
    {
      id: "bmw_530e",
      brand: "BMW",
      name: "BMW 5 Series 530e",
      basePrice: 72400,
      discount: 17900,
      powertrain: "phev",
      fuel: "phev",
      co2: 58,
      mass: 2730,
      powerKw: 220,
      images: {
        required:
          "https://prod.cosy.bmw.cloud/connext-bmw/cosySec?COSY-EU-100-7331cqgv2Z7d7DEsHS9uAqsr%25P61U39IjAEKU9ZG19mwapPeqKe16l9iswTsDRRArxlpKAuhFqIbKjDpRUQvqKjT5lk2oVq4gpnj7WRL7X63D%25Zx477JfDMLWgn2MiYdDOPSEagd087uw8j7SuvFe0SwJeiKMPlPxKUIfNoEAfsi%25eqhrhPeEQm2axpBOHrxRLRQrDHW0%25IA2HSfWQWTC%25V1PaPoyfNEbnQNL10s9Oa6TE4riIn0HscZwBO5nrxRteIg2Z857MujvRUgChSrK5GvloVNdgp2XH5rGv6jQ%25g6Y2YDafv06jmqn12WGDyLOEjSDqTJIsDySL3uBrqUTJdSeZLGauzVMRJpuSkNh5u4DVA0ogsUkNF4HvrDx0Kc%252Z9y4WxfjRi3cP81D50zxbUEqYuF89GsLmeKUiprJyC4Gw6ZuTlMptYRS3Xo67m5Vd%259YCygNzd2mlTv0keHyX324AbMTQdjce0s3azDxzG6dnkq8krgzOALUAoskIFJGF6fABKupKYjFeWS6WB5KMPVYPE6WhbNmbsnPo90y%25JnbH8cLV04MOhFUwmDoagdOLb5inTNUmhhtE6wzXtb7GqmA89R7BzcNhO%255eqKoVnb4gildr2X9c8U0KEcayVFbXMw1peLB9lOD05GaHKVZfNYGWHR",
        recommended:
          "https://prod.cosy.bmw.cloud/connext-bmw/cosySec?COSY-EU-100-7331cqgv2Z7d7DEsHS9uAqsr%25P61U39IjAEKU9ZG19mwapPeqKe16l9iswTsDHpcrxlpKAuhFqIbKjDpRUQvqKjT5lk2o3ehgpnj7WRL7X63D%25Zx477JfDMLWgn2MiYdDOPSEagd087uw8j7SuvFe0SwJeiKMPlPxKUIfNoEAfsi%25eqhrhPeEQm2axpBOHrxRLRQrDHW0%25IA2HSfWQWTC%25V1PaPoyfNEbnQNL10s9OagNE4riInY3scZwBO4%25rxRteIgOZ857MBvjRUgChSD25GvloVeYgp2XHNrDv6jQ%2506X2YDaf4Yojmqn1cvtDyLOEx8eqTJIs8eSL3uBrUMtJdSeZLj3uzVMRJzuSkNh5u2iVA0ogSjINF4HvVYA0Kc%252Ni64Wxfj03scP81D4RnxbUEqc6289GsLxY8UiprJ89YGw6ZuUAiptYRSGF167m5VpK6YCygN638mlTv0JACyX324u8zTQdjcSIQ3azDxVBwdnkq8NT7zOALUP6XkIFJGbhTABKup9oRFeWS6iHgKMPVYw2OWhbNmt1IPo90y7tcbHi4TCR29%25wc3lO5iftxdRXhw178z5ThtECUkgKH7slGAvHHCrXpF2VllZQ6KjA0XRaYWDX0Q5nmPqTUagOybLBKnvIT9ItCO2B3iB86IjedweSxBDMztMC0eqhk7hlyMLoACoqphJHFlHcCou%25KX%25x2HSfWQNuB%25V1Pa0SsfNEbn4Vy10s9OcNQE47wAP9iVLNHCZnz0DyeLAEmrqIbCnNNRUQZM2RE5lkno7sY5uMwbNLcmSk%250PqEiyrvep32sw7C9%25UwDOPHE2VZ8XSAusvLz9mlD4%25P6xbalf4Y",
        full: "https://prod.cosy.bmw.cloud/connext-bmw/cosySec?COSY-EU-100-7331cqgv2Z7d7DEsHS9uAqsr%25P61U39IjAEKU9ZG19mwapPeqKe16l9iswTsDHpcrxlpKAuhFqIbKjDpRUQvqKjT5lk2o34Ugpnj7WRL7X63D%25Zx477JfDMLWgn2MiYdDOPSEagd087uw8j7SuvFe0SwJeiKMPlPxKUIfNoEAfsi%25eqhrhPeEQm2axpBOHrxRLRQrDHW0%25IA2HSfWQWTC%25V1PaPoyfNEbnQNL10s9OagNE4riInY3scZwBO4%25rxRteIgOZ857MBvjRUgChe2V5GvloVqjgp2XHNMmv6jQ%250Zq2YDaf4YQjmqn1cmHDyLOEx27qTJIs8UUL3uBrUMVJdSeZGh7uzVMRJc0SkNh5uqyVA0ogSLkNF4HvVFp0Kc%252Nq74Wxfj0L9cP81D4tmxbUEqczZ89GsLxgIUiprJ8mDGw6ZuUyGptYRSGwy67m5VpKtYCygN6WsmlTv0YPmyX324mzGTQdjcSKX3azDxVGAdnkq8NenzOALU0M7kIFJG4dlABKup9maFeWS6iHdKMPVYw%25gWhbNmtf2Po90y7DBbHi4TCse9%25wc3lC8iftxdXgDw178zQBvtECUkg3o7slGAvW%25CrXpF2%25%25lZQ6KjNXXRaYWDF4Q5nmPqQ4agOybL3GnvIT9JeWO2B3iB7lIjedweUYBDMztMV8eqhk7hl4MLoACoXThJHFlHL6ou%25KX%25xlHSfWQf8j%25V1Pa0SefNEbn4Vr10s9OcNTE4riIx0ascCtFbiwNJ0%25lROk4qTMJFsyZLB9lO005GaRhj5sgXAOHCrmgSht90JxyVAf4bLswTZ2M6djrtClifGtqIb%25sjNRUQVFSr2JkiyXqcfbY89nX1cm",
      },
      options: [
        ...paintOptions(),
        {
          name: "M Sport Pro pakett",
          price: 4548,
          recommended: true,
          description:
            'M aerodünaamikapakett, M sportpidurid, sportrool ja 19" kergmetallveljed, Harman/Kardon helisüsteem, 200W, 12 kõlariga.',
        },
        {
          name: "Innovatsioonipakett",
          price: 2561,
          required: true,
          description:
            "BMW Head-up Display, Parking Assistant Plus (360° kaameraga)",
        },
        {
          name: "Travel pakett",
          price: 1980,
          recommended: true,
          description: "Automaatne tagaluugi avamine/sulgemine, Comfort Access",
        },
        {
          name: "Comfort pakett",
          price: 2871,
          recommended: true,
          description:
            "Ventileeritavad esiistmed, Istme soojendus ees ja taga, elektriliselt reguleeritavad esiistmed, 4-tsooline kliimaseade",
        },
        {
          name: 'Veljed (20" M aerodünaamilised veljed 939)',
          price: 1510,
          group: "rims",
          recommended: true,
        },
        {
          name: 'Veljed (21" M aerodünaamilised veljed 954)',
          price: 2810,
          group: "rims",
        },
        { name: "Juhiassistent Professional", price: 1850, recommended: true },
        {
          name: "Parkimisassistent Professional",
          price: 370,
          recommended: true,
          description: "Remote parkimine, täpsem automaatne parkimine",
        },
        { name: "Klaasist elektriline panoraam-katuseluuk", price: 1700 },
        {
          name: "Bowers & Wilkins Surround helisüsteem",
          price: 890,
          recommended: true,
        },
        { name: "Roolisoojendus", price: 370, recommended: true },
        { name: "Toonitud klaasid", price: 510 },
        { name: "Adaptiivne veermik Professional", price: 2080 },
        {
          name: "Elektriliselt reguleeritavad rool ja komfortistmed ees",
          price: 1260,
        },
      ],
    },
    {
      id: "mb_glcc_300",
      brand: "Mercedes-Benz",
      name: "Mercedes GLC Coupe 300 4MATIC",
      basePrice: 75516,
      discount: 13660,
      powertrain: "ice",
      fuel: "petrol",
      co2: 159,
      mass: 2510,
      powerKw: 190,
      cropWidth: 110,
      cropAnchor: "left",
      images: {
        required:
          "https://media.oneweb.mercedes-benz.com/images/dynamic/europe/EE/254356/807/iris.webp?q=COSY-EU-100-1713d0VXqaWFqtyO67PobzIr3eWsrrCsdRRzwQZQ9vZbMw3SGtxa2tsd1JpcUfwFuXGEZT3J0l30fOB2Ng1bApjkbI5uV6JQC3qSpkzNRmdm7jZ6qhKVFKF%25vq9UTyLRDGfYaxWoErH1dItn8wfQ2oiZEqpM4FlRjTg926n6PDpSlSeWiKItsd4ZdcUfgMqXGEPJjJ0leOxOB2KrqbApvnpI5uL42QC3asWkzNHUum7j8cohKVi%25F%25vq4ylyLRgYFYax%25XqrH1yC%25n8wYhfoiZB5oM4FAC2Tg95hV6PDCrsSeWz03tsd7kTcUfi%251XGE4aVJ0lgDfOB2PSObApetCI5usQJQC3UkTkzNGLwm7j0aohKVBHh%25vqA8ayLR5i2YaxCtqrH1qJdn8wROcoiZx6YM4F1QrTg9Uv26PDG%25bSeW0yStsdBY%25cUfAyYXOc6VRjUkrH1CIdn8w5zhoiZHiZM4F84uTg9it96PD4cmSeWgyWtsdPZVcUfey3XGEsCqJ0lwYhOB2ZgcbAp5nyI5uC5xQC3zCOkzN7Pbm7jKGDhKUWP3IrZxD%25WLqzAftVS%25qjuauQFQ0ZzKG1BZeEsRrbP76&POV=BE320%2CPZM&cp=KgoHmN1DAjqzC91Kd39CJQ&BKGND=9&IMGT=W27&crop=50,100,1900,850",
        recommended:
          "https://media.oneweb.mercedes-benz.com/images/dynamic/europe/EE/254356/807/iris.webp?q=COSY-EU-100-1713d0VXqaWeqtyO67PobzIr3eWsrrCsdRRzwQZgZGZbMw3SGtxa2tsd1JpcUfwFuXGEZT3J0l34lOB2Ng1bApjkyI5uVmJQC3qhQkzNRtbm7jxc3hKV1bW%25vqwylyLRDc1YaxWX9rH1dHdn8wf8xoiZEiIM4FlCJTg92z36PDp7lSeWuXjtsd3YQcUfNrqXGEj9RJ0lVDZOB2qbcbApRIVI5uG5IQC30grkzNBPxm7jAG1hKV5YV%25vqCuqyLRzQfYax7rWrH1Knln8wsOfoiZUbXM4FGIFTg90gE6PDB7FSeWAaRtsd5HDcUfCrkXGEzJmJ0l7OZOB2KbnbApvooI5uO42QC3bX1kzN4Pkm7jgeFhKVPXE%25vqeIkyLRsQHYaxU4drH1Gc%25n8w7O3oiZKiEM4FvC2Tg9Lt26PDa%25bSeWHw9tsd8otcUfiM0XGE4JSJ0lgOrOB2PzqbApe7yI5usKIQC3Uv3kzNGLKm7j0afhKVBTN%25vqNt9yLRjc6YaxVohrH1qO%25n8wPzfoiZekXM4FsmMTg9Uhk6PDGmhSc6o3juPb%25vqBJ9yLR0OEYaxvaprH1LBOn8wazcoiZH7pM4F8SjTg9itk6PD4%25DSeWgyjtsdP%25ucUfe5RXGE1ymJ0lwevOB2Ar%25bAp5ARI5uC5MQC3zgOkzN7PKm7jKGDhKVvYW%25vGdeNQnF1WydaR75EcqtyRV3H3k9kBF7v0wAFslUxnIeKS&POV=BE320%2CPZM&cp=KgoHmN1DAjqzC91Kd39CJQ&BKGND=9&IMGT=W27&crop=50,100,1900,850",
        full: "https://media.oneweb.mercedes-benz.com/images/dynamic/europe/EE/254356/807/iris.webp?q=COSY-EU-100-1713d0VXqrWeqtyO67PobzIr3eWsrrCsdRRzwQZg9pZbMw3SGtxa2tsd1JpcUfwFuXGEZT3J0l3YhOB2NgObApjPwI5uVmYQC3qhOkzNR%25km7jxcIhKV1pL%25vqwIdyLRZY2YaxF4hrH19gOn8wfOFoiZEbdM4Fl4lTg92gZ6PDpPmSeWuKItsd3vVcUfNLuXGEjbRJ0lVohOB2qM1bApRdwI5uxfDQC31kOkzNwmxm7jA7mhKV5sM%25vqCUZyLRzAFYax7oxrH1Kj1n8wvh2oiZLMIM4FGIlTg90QO6PDBP6SeWAe2tsd5vDcUfC81XGEzidJ0l7IAOB2KM%25bApvIyI5uLQDQC3akTkzNH66m7jQe3hKVkbF%25vqeU%25yLRsGWYaxUbprH1Gm%25n8w0h4oiZB%25lM4FAs2Tg95bT6PDakqSeWHeutsd8vNcUfi8jXGE4bjJ0lgohOB2PWEbApetbI5usczQC3UkOkzNGm6m7j0aZhKVBHM%25vqA8%25yLR5iRYaxC48rH1zgun8w7XxoiZxbEM4F1IJTg9wtn6PDZmoSeW0autsdBYQcUfArcXGE5nYJ0lCrnOIJtR1q0hoiZ7kEM4Fzm3Tg9igV6PD47pSeWgKhtsdPHQcUfeO1XGEsbYJ0lUolOB2GM1bAp0MMI5uBTLQC3ATxkzN5aSm7jd6ohKVf5R%25vqLtTyLRaLDYaxHaJrH18B%25n8wiA4oiZ47ZM4FgKuTg9Pt36PKNCZnX2f3SNsW4HVmDkSW9wUwopoL24PvEa2zq7dXrCgQ&POV=BE320%2CPZM&cp=KgoHmN1DAjqzC91Kd39CJQ&BKGND=9&IMGT=W27&crop=50,100,1900,850",
      },
      options: [
        ...paintOptions(),
        {
          name: "AMG Line Sport pakett",
          price: 4018,
          recommended: true,
          description:
            'AMG-stiilis välimus, AMG-stiilis sisemus, Sportrool, AMG-stiilis 19" kergmetallveljed',
        },
        {
          name: "Night pakett",
          price: 1017,
          recommended: true,
          description:
            "Mustad peeglid, mustad katusereelingud, mustad aknaraamid, toonitud klaasid",
        },
        {
          name: "Advanced Plus",
          price: 2548,
          group: "mbPackage",
          description:
            "Elektriliselt reguleeritavad mäludega esiistmed ja välispeeglid, Pimenurga abisüsteem, premium nav",
        },
        {
          name: "Premium",
          price: 5878,
          group: "mbPackage",
          recommended: true,
          contains: ["Comfort plus pakett"],
          description:
            "DIGITAL LIGHT tuled, KEYLESS-GO mugavuspakett, akustiline klaas, 360 kaamera",
        },
        {
          name: "Premium Plus",
          price: 10862,
          group: "mbPackage",
          contains: [
            "Comfort plus pakett",
            "Klaasist panoraamkatus",
            "Burmester® 3D helisüsteem",
          ],
          description:
            "Klaasist panoraamkatus, Head-up display, 4-tsooniline kliimaseade, Burmester® 3D helisüsteem",
        },
        {
          name: "Comfort plus pakett",
          price: 1178,
          required: true,
          description:
            "KEYLESS-GO võtmeta avamis- ja käivitussüsteem, Pagasiruumi puutevaba avamine",
        },
        {
          name: "Talvepakett",
          price: 384,
          required: true,
          description: "Roolisoojendus, klaasipesuri soojendus",
        },
        {
          name: '20" AMG kergmetallveljed',
          price: 1178,
          group: "rims",
          recommended: true,
        },
        {
          name: '20" AMG mustad kergmetallveljed',
          price: 1426,
          group: "rims",
        },
        { name: "Klaasist panoraamkatus", price: 1761 },
        {
          name: "ARTICO kunstnahast nappa välimusega armatuurlaud",
          price: 570,
          required: true,
        },
        {
          name: "Burmester® 3D helisüsteem",
          description: "3D helisüsteem, 15 kõlariga, 710W",
          price: 1252,
          recommended: true,
        },
      ],
    },
    {
      id: "mb_glcc_300e",
      brand: "Mercedes-Benz",
      name: "Mercedes GLC Coupe 300e 4MATIC",
      basePrice: 84072,
      discount: 13660,
      powertrain: "phev",
      fuel: "phev",
      co2: 47,
      mass: 2830,
      powerKw: 230,
      cropWidth: 110,
      cropAnchor: "left",
      images: {
        required:
          "https://media.oneweb.mercedes-benz.com/images/dynamic/europe/EE/254356/807/iris.webp?q=COSY-EU-100-1713d0VXqaWFqtyO67PobzIr3eWsrrCsdRRzwQZQ9vZbMw3SGtxa2tsd1JpcUfwFuXGEZT3J0l30fOB2Ng1bApjkbI5uV6JQC3qSpkzNRmdm7jZ6qhKVFKF%25vq9UTyLRDGfYaxWoErH1dItn8wfQ2oiZEqpM4FlRjTg926n6PDpSlSeWiKItsd4ZdcUfgMqXGEPJjJ0leOxOB2KrqbApvnpI5uL42QC3asWkzNHUum7j8cohKVi%25F%25vq4ylyLRgYFYax%25XqrH1yC%25n8wYhfoiZB5oM4FAC2Tg95hV6PDCrsSeWz03tsd7kTcUfi%251XGE4aVJ0lgDfOB2PSObApetCI5usQJQC3UkTkzNGLwm7j0aohKVBHh%25vqA8ayLR5i2YaxCtqrH1qJdn8wROcoiZx6YM4F1QrTg9Uv26PDG%25bSeW0yStsdBY%25cUfAyYXOc6VRjUkrH1CIdn8w5zhoiZHiZM4F84uTg9it96PD4cmSeWgyWtsdPZVcUfey3XGEsCqJ0lwYhOB2ZgcbAp5nyI5uC5xQC3zCOkzN7Pbm7jKGDhKUWP3IrZxD%25WLqzAftVS%25qjuauQFQ0ZzKG1BZeEsRrbP76&POV=BE320%2CPZM&cp=KgoHmN1DAjqzC91Kd39CJQ&BKGND=9&IMGT=W27&crop=50,100,1900,850",
        recommended:
          "https://media.oneweb.mercedes-benz.com/images/dynamic/europe/EE/254356/807/iris.webp?q=COSY-EU-100-1713d0VXqaWeqtyO67PobzIr3eWsrrCsdRRzwQZgZGZbMw3SGtxa2tsd1JpcUfwFuXGEZT3J0l34lOB2Ng1bApjkyI5uVmJQC3qhQkzNRtbm7jxc3hKV1bW%25vqwylyLRDc1YaxWX9rH1dHdn8wf8xoiZEiIM4FlCJTg92z36PDp7lSeWuXjtsd3YQcUfNrqXGEj9RJ0lVDZOB2qbcbApRIVI5uG5IQC30grkzNBPxm7jAG1hKV5YV%25vqCuqyLRzQfYax7rWrH1Knln8wsOfoiZUbXM4FGIFTg90gE6PDB7FSeWAaRtsd5HDcUfCrkXGEzJmJ0l7OZOB2KbnbApvooI5uO42QC3bX1kzN4Pkm7jgeFhKVPXE%25vqeIkyLRsQHYaxU4drH1Gc%25n8w7O3oiZKiEM4FvC2Tg9Lt26PDa%25bSeWHw9tsd8otcUfiM0XGE4JSJ0lgOrOB2PzqbApe7yI5usKIQC3Uv3kzNGLKm7j0afhKVBTN%25vqNt9yLRjc6YaxVohrH1qO%25n8wPzfoiZekXM4FsmMTg9Uhk6PDGmhSc6o3juPb%25vqBJ9yLR0OEYaxvaprH1LBOn8wazcoiZH7pM4F8SjTg9itk6PD4%25DSeWgyjtsdP%25ucUfe5RXGE1ymJ0lwevOB2Ar%25bAp5ARI5uC5MQC3zgOkzN7PKm7jKGDhKVvYW%25vGdeNQnF1WydaR75EcqtyRV3H3k9kBF7v0wAFslUxnIeKS&POV=BE320%2CPZM&cp=KgoHmN1DAjqzC91Kd39CJQ&BKGND=9&IMGT=W27&crop=50,100,1900,850",
        full: "https://media.oneweb.mercedes-benz.com/images/dynamic/europe/EE/254356/807/iris.webp?q=COSY-EU-100-1713d0VXqrWeqtyO67PobzIr3eWsrrCsdRRzwQZg9pZbMw3SGtxa2tsd1JpcUfwFuXGEZT3J0l3YhOB2NgObApjPwI5uVmYQC3qhOkzNR%25km7jxcIhKV1pL%25vqwIdyLRZY2YaxF4hrH19gOn8wfOFoiZEbdM4Fl4lTg92gZ6PDpPmSeWuKItsd3vVcUfNLuXGEjbRJ0lVohOB2qM1bApRdwI5uxfDQC31kOkzNwmxm7jA7mhKV5sM%25vqCUZyLRzAFYax7oxrH1Kj1n8wvh2oiZLMIM4FGIlTg90QO6PDBP6SeWAe2tsd5vDcUfC81XGEzidJ0l7IAOB2KM%25bApvIyI5uLQDQC3akTkzNH66m7jQe3hKVkbF%25vqeU%25yLRsGWYaxUbprH1Gm%25n8w0h4oiZB%25lM4FAs2Tg95bT6PDakqSeWHeutsd8vNcUfi8jXGE4bjJ0lgohOB2PWEbApetbI5usczQC3UkOkzNGm6m7j0aZhKVBHM%25vqA8%25yLR5iRYaxC48rH1zgun8w7XxoiZxbEM4F1IJTg9wtn6PDZmoSeW0autsdBYQcUfArcXGE5nYJ0lCrnOIJtR1q0hoiZ7kEM4Fzm3Tg9igV6PD47pSeWgKhtsdPHQcUfeO1XGEsbYJ0lUolOB2GM1bAp0MMI5uBTLQC3ATxkzN5aSm7jd6ohKVf5R%25vqLtTyLRaLDYaxHaJrH18B%25n8wiA4oiZ47ZM4FgKuTg9Pt36PKNCZnX2f3SNsW4HVmDkSW9wUwopoL24PvEa2zq7dXrCgQ&POV=BE320%2CPZM&cp=KgoHmN1DAjqzC91Kd39CJQ&BKGND=9&IMGT=W27&crop=50,100,1900,850",
      },
      options: [
        ...paintOptions(),
        {
          name: "AMG Line Sport pakett",
          price: 4018,
          recommended: true,
          description:
            'AMG-stiilis välimus, AMG-stiilis sisemus, Sportrool, AMG-stiilis 19" kergmetallveljed',
        },
        {
          name: "Night pakett",
          price: 1017,
          recommended: true,
          description:
            "Mustad peeglid, mustad katusereelingud, mustad aknaraamid, toonitud klaasid",
        },
        {
          name: "Advanced Plus",
          price: 2548,
          group: "mbPackage",
          description:
            "Elektriliselt reguleeritavad mäludega esiistmed ja välispeeglid, Pimenurga abisüsteem, premium nav",
        },
        {
          name: "Premium",
          price: 5878,
          group: "mbPackage",
          recommended: true,
          contains: ["Comfort plus pakett"],
          description:
            "DIGITAL LIGHT tuled, KEYLESS-GO mugavuspakett, akustiline klaas, 360 kaamera",
        },
        {
          name: "Premium Plus",
          price: 10862,
          group: "mbPackage",
          contains: [
            "Comfort plus pakett",
            "Klaasist panoraamkatus",
            "Burmester® 3D helisüsteem",
          ],
          description:
            "Klaasist panoraamkatus, Head-up display, 4-tsooniline kliimaseade, Burmester® 3D helisüsteem",
        },
        {
          name: "Comfort plus pakett",
          price: 1178,
          required: true,
          description:
            "KEYLESS-GO võtmeta avamis- ja käivitussüsteem, Pagasiruumi puutevaba avamine",
        },
        {
          name: "Talvepakett",
          price: 384,
          required: true,
          description: "Roolisoojendus, klaasipesuri soojendus",
        },
        {
          name: '20" AMG kergmetallveljed',
          price: 1178,
          group: "rims",
          recommended: true,
        },
        {
          name: '20" AMG mustad kergmetallveljed',
          price: 1426,
          group: "rims",
        },
        { name: "Klaasist panoraamkatus", price: 1761 },
        {
          name: "ARTICO kunstnahast nappa välimusega armatuurlaud",
          price: 570,
          required: true,
        },
        {
          name: "Burmester® 3D helisüsteem",
          description: "3D helisüsteem, 15 kõlariga, 710W",
          price: 1252,
          recommended: true,
        },
      ],
    },
    {
      id: "bmw_x5_50e",
      brand: "BMW",
      name: "BMW X5 xDrive50e",
      basePrice: 99650,
      discount: 23200,
      powertrain: "phev",
      fuel: "phev",
      co2: 73,
      mass: 3200,
      powerKw: 360,
      images: {
        required:
          "https://prod.cosy.bmw.cloud/connext-bmw/cosySec?COSY-EU-100-7331cqgv2Z7d7DEsHS9uAqsr%25P61U39IjAEKU9ZG19mwapPeqKe16l9iswTsDcMarxlpKAuhFqIbKjDpRUQvqKjT5lk2o3LPgpnj7WRL7X63D%25Zx477fiHMLWgn2MiYdDOPSEagd087uw8j7SuvFe0SwJeiKMPlPxKUIfNoEAfsi%25eqhrhPeEQm2axpBOHrxRLRQrDHW0%25IA2HSfWQWTC%25V1PaPoyfNEbnbVb10s9Oa0JE4riInM0scZwBOmdrxRteIcOZ857MBvIRUgChe2R5GvloVqjgp2XHNrDv6jQ%250Zk2YDaf4YQjmqn1cInDyLOEj%25KqTJIsDvWL3uBrq2TJdSeZLctuzVMRJvFSkNh5u1CVA0ogSEZNF4HvViN0Kc%252NF84Wxfj0KKcP81D43WxbUEqcdo89GsLxz8UiprJ8Y0Gw6Zuj3iptYRSD0y67m5VqQ5YCygNLaAmlTv0JnPyX324uO9TQdjcSms3azDxKGCdnkq8WiazOALUPMykIFJGbhZABKup9o5FeWS6ivnKMPVYwi0WhbNmtrgPo90y7aZbHi4TrYB9%25wc3ZmiiftxdRMMw178z5JttECUkgF87slGAvKMCrXpFXP9lZQ6KQNxXRaYWaDVQ5nmPn9JagOybOiGnvIT9IBSO2B3iBvxIjedweViBDMztMNReqhk7JnMMLWFmdkAj5DOPMtIxZ8X5mMxoRCzPtDD%25ViHQs%25MfbYtnWhcfvQFzD5Jx2YIqdRMA8oEX0GshFWPkIVFZ7dOMsjHS92mvhE56kxbZLId4uzwbBLc",
        recommended: "images/bmw_x5_50e-recommended.jpg",
        full: "images/bmw_x5_50e-full.jpg",
      },
      options: [
        ...paintOptions({ required: true }),
        { name: "M sportpakett", price: 3860, required: true },
        { name: "Innovatsioonipakett", price: 3860, required: true },
        { name: "Comfort pakett", price: 1100, required: true },
        { name: "Klaasist panoraam katus", price: 2665 },
        { name: "Soft Close", price: 680, required: true },
        { name: "Comfort istmed", price: 890, required: true },
      ],
    },
    {
      id: "bmw_x5_30d",
      brand: "BMW",
      name: "BMW X5 xDrive30d",
      basePrice: 88800,
      discount: 22800,
      powertrain: "ice",
      fuel: "diesel",
      co2: 196,
      mass: 2950,
      powerKw: 219,
      images: {
        required:
          "https://prod.cosy.bmw.cloud/connext-bmw/cosySec?COSY-EU-100-7331cqgv2Z7d7DEsHS9uAqsr%25P61U39IjAEKU9ZG19mwapPeqKe16l9iswTsDcMarxlpKAuhFqIbKjDpRUQvqKjT5lk2o3LPgpnj7WRL7X63D%25Zx477fiHMLWgn2MiYdDOPSEagd087uw8j7SuvFe0SwJeiKMPlPxKUIfNoEAfsi%25eqhrhPeEQm2axpBOHrxRLRQrDHW0%25IA2HSfWQWTC%25V1PaPoyfNEbnbVb10s9Oa0JE4riInM0scZwBOmdrxRteIcOZ857MBvIRUgChe2R5GvloVqjgp2XHNrDv6jQ%250Zk2YDaf4YQjmqn1cInDyLOEj%25KqTJIsDvWL3uBrq2TJdSeZLctuzVMRJvFSkNh5u1CVA0ogSEZNF4HvViN0Kc%252NF84Wxfj0KKcP81D43WxbUEqcdo89GsLxz8UiprJ8Y0Gw6Zuj3iptYRSD0y67m5VqQ5YCygNLaAmlTv0JnPyX324uO9TQdjcSms3azDxKGCdnkq8WiazOALUPMykIFJGbhZABKup9o5FeWS6ivnKMPVYwi0WhbNmtrgPo90y7aZbHi4TrYB9%25wc3ZmiiftxdRMMw178z5JttECUkgF87slGAvKMCrXpFXP9lZQ6KQNxXRaYWaDVQ5nmPn9JagOybOiGnvIT9IBSO2B3iBvxIjedweViBDMztMNReqhk7JnMMLWFmdkAj5DOPMtIxZ8X5mMxoRCzPtDD%25ViHQs%25MfbYtnWhcfvQFzD5Jx2YIqdRMA8oEX0GshFWPkIVFZ7dOMsjHS92mvhE56kxbZLId4uzwbBLc",
        recommended: "images/bmw_x5_30d-recommended.jpg",
        full: "images/bmw_x5_50e-full.jpg",
      },
      options: [
        ...paintOptions({ required: true }),
        { name: "M sportpakett", price: 4590, required: true },
        { name: "Innovatsioonipakett", price: 3860, required: true },
        { name: "Comfort pakett", price: 2610, required: true },
        { name: "Klaasist panoraam katus", price: 2665 },
        { name: "Soft Close", price: 680, required: true },
        { name: "Comfort istmed", price: 890, required: true },
      ],
    },
    {
      id: "tesla_model_y",
      brand: "Tesla",
      name: "Tesla Model Y Premium",
      basePrice: 51970,
      discount: 0,
      powertrain: "ev",
      fuel: "electric",
      co2: 0,
      mass: 2500,
      powerKw: 220,
      cropWidth: 150,
      cropAnchor: "center",
      images: {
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
    },
  ];

  // Assign a stable per-car id to every option so selection can be tracked
  // by id (Set<string>) instead of object reference.
  for (const car of cars) {
    if (!car.options) continue;
    car.options.forEach((option, index) => {
      option.id = car.id + "#" + index;
    });
  }

  CL.data.cars = cars;
})(window.CarLease);
