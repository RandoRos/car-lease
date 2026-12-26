import { defineModel, paintOptions } from "../shared.ts";

export default defineModel({
  id: "glc_eq",
  brand: "Mercedes-Benz",
  mtpl: 0, // €/yr — fill in from your insurance quote
  kasko: 0, // €/mo — fill in from your insurance quote
  baseRate: 1.45, // dealer interest spread in percent — effective rate = baseRate + EURIBOR 3M
  cropWidth: 120,
  cropAnchor: "left",
  options: {
    ...paintOptions(),
    amgLine: {
      name: "AMG Line Sport pakett",
      price: 4018,
      recommended: true,
      description:
        'AMG-stiilis välimus, AMG-stiilis sisemus, Sportrool, AMG-stiilis 19" kergmetallveljed',
    },
    nightPackage: {
      name: "Night pakett",
      price: 1017,
      recommended: true,
      description:
        "Mustad peeglid, mustad katusereelingud, mustad aknaraamid, toonitud klaasid",
    },
    advancedPlus: {
      name: "Advanced Plus",
      price: 2548,
      group: "mbPackage",
      description:
        "Elektriliselt reguleeritavad mäludega esiistmed ja välispeeglid, Pimenurga abisüsteem, premium nav",
    },
    premium: {
      name: "Premium",
      price: 5878,
      group: "mbPackage",
      recommended: true,
      contains: ["comfortPlus"],
      description:
        "DIGITAL LIGHT tuled, KEYLESS-GO mugavuspakett, akustiline klaas, 360 kaamera",
    },
    premiumPlus: {
      name: "Premium Plus",
      price: 10862,
      group: "mbPackage",
      contains: ["comfortPlus", "panoramaRoof", "burmester"],
      description:
        "Klaasist panoraamkatus, Head-up display, 4-tsooniline kliimaseade, Burmester® 3D helisüsteem",
    },
    comfortPlus: {
      name: "Comfort plus pakett",
      price: 1178,
      required: true,
      description:
        "KEYLESS-GO võtmeta avamis- ja käivitussüsteem, Pagasiruumi puutevaba avamine",
    },
    winterPackage: {
      name: "Talvepakett",
      price: 384,
      required: true,
      description: "Roolisoojendus, klaasipesuri soojendus",
    },
    rims20Amg: {
      name: '20" AMG kergmetallveljed',
      price: 1178,
      group: "rims",
      recommended: true,
    },
    rims20AmgBlack: {
      name: '20" AMG mustad kergmetallveljed',
      price: 1426,
      group: "rims",
    },
    panoramaRoof: { name: "Klaasist panoraamkatus", price: 1761 },
    articoDashboard: {
      name: "ARTICO kunstnahast nappa välimusega armatuurlaud",
      price: 570,
      required: true,
    },
    burmester: {
      name: "Burmester® 3D helisüsteem",
      description: "3D helisüsteem, 15 kõlariga, 710W",
      price: 1252,
      recommended: true,
    },
  },
  variants: [
    {
      id: "mb_glc_300_eq",
      disabled: true, // hidden from picker/comparison; keep data to re-enable later
      name: "Mercedes GLC 300 EQ 4MATIC",
      basePrice: 74152,
      discount: 3163,
      powertrain: "ev",
      fuel: "electric",
      co2: 0,
      mass: 3030,
      powerKw: 360,
      images: {
        required: "/images/cars/mb_glc_300_eq/required.avif",
        recommended: "/images/cars/mb_glc_300_eq/recommended.avif",
        full: "/images/cars/mb_glc_300_eq/full.avif",
      },
      imageSources: {
        required:
          "https://media.oneweb.mercedes-benz.com/images/dynamic/europe/DE/540632/807/iris.webp?q=COSY-EU-100-1713d0VXqaWFng9jfZobxEnlqHI5QqqrQCPPnU2G2BTxm7skt0uBI5TB2rT28Apn6zL5uoS70C3MteBzNTc0Q7j6XK%25KVSJ1svqtQfhLRck8%25axXmAeH1Jh6Y8wO%25SMiZbyWJ4FIYd%25g9QrHrPDkwDdeWmZOmsdhFiSUf%259GtGEyDaO0lYWvKB2rV26ApnqDQ5uoRWvC3MxzJzNT1Rn7j6weqKVSzeTvqt72zLRcKpmaxXvFaH1JE0%258wOlp8iZb2uY4FIpB0g9QRCSPDkxjoeWm1GosdhwaCUf%25ZITGEyFQh0lY9kHB2rDevApnWsA5uodUJC3MfzgzNTERO7j6lxiKVS21RvqtpP6LRc687axXSAXH1JtBv8wODCUiZbWzi4FId7Cg9Qfz7Psg8oTn1BKVSWGIvqtd0vLRcfM7axX2hKVU09%25vq7vjyLRKnRYaxvoJrH1LPfn8wuOcoiZ4iEM4Fg4rTg9Pzn6PDecNSeWsXhtsLV79MOuljcVORA9XFdhcfWF0FT3THuPsa28uKxvEOo7em&IMGT=W27&POV=BE320&BKGND=9&uni=m&cp=o1Yw6tbhjdvotoOJyaA8nQ&imwidth=1920",
        recommended:
          "https://media.oneweb.mercedes-benz.com/images/dynamic/europe/EE/254356/807/iris.webp?q=COSY-EU-100-1713d0VXqaWeqtyO67PobzIr3eWsrrCsdRRzwQZgZGZbMw3SGtxa2tsd1JpcUfwFuXGEZT3J0l34lOB2Ng1bApjkyI5uVmJQC3qhQkzNRtbm7jxc3hKV1bW%25vqwylyLRDc1YaxWX9rH1dHdn8wf8xoiZEiIM4FlCJTg92z36PDp7lSeWuXjtsd3YQcUfNrqXGEj9RJ0lVDZOB2qbcbApRIVI5uG5IQC30grkzNBPxm7jAG1hKV5YV%25vqCuqyLRzQfYax7rWrH1Knln8wsOfoiZUbXM4FGIFTg90gE6PDB7FSeWAaRtsd5HDcUfCrkXGEzJmJ0l7OZOB2KbnbApvooI5uO42QC3bX1kzN4Pkm7jgeFhKVPXE%25vqeIkyLRsQHYaxU4drH1Gc%25n8w7O3oiZKiEM4FvC2Tg9Lt26PDa%25bSeWHw9tsd8otcUfiM0XGE4JSJ0lgOrOB2PzqbApe7yI5usKIQC3Uv3kzNGLKm7j0afhKVBTN%25vqNt9yLRjc6YaxVohrH1qO%25n8wPzfoiZekXM4FsmMTg9Uhk6PDGmhSc6o3juPb%25vqBJ9yLR0OEYaxvaprH1LBOn8wazcoiZH7pM4F8SjTg9itk6PD4%25DSeWgyjtsdP%25ucUfe5RXGE1ymJ0lwevOB2Ar%25bAp5ARI5uC5MQC3zgOkzN7PKm7jKGDhKVvYW%25vGdeNQnF1WydaR75EcqtyRV3H3k9kBF7v0wAFslUxnIeKS&POV=BE320%2CPZM&cp=KgoHmN1DAjqzC91Kd39CJQ&BKGND=9&IMGT=W27&crop=50,100,1900,850",
        full: "https://media.oneweb.mercedes-benz.com/images/dynamic/europe/EE/254356/807/iris.webp?q=COSY-EU-100-1713d0VXqrWeqtyO67PobzIr3eWsrrCsdRRzwQZg9pZbMw3SGtxa2tsd1JpcUfwFuXGEZT3J0l3YhOB2NgObApjPwI5uVmYQC3qhOkzNR%25km7jxcIhKV1pL%25vqwIdyLRZY2YaxF4hrH19gOn8wfOFoiZEbdM4Fl4lTg92gZ6PDpPmSeWuKItsd3vVcUfNLuXGEjbRJ0lVohOB2qM1bApRdwI5uxfDQC31kOkzNwmxm7jA7mhKV5sM%25vqCUZyLRzAFYax7oxrH1Kj1n8wvh2oiZLMIM4FGIlTg90QO6PDBP6SeWAe2tsd5vDcUfC81XGEzidJ0l7IAOB2KM%25bApvIyI5uLQDQC3akTkzNH66m7jQe3hKVkbF%25vqeU%25yLRsGWYaxUbprH1Gm%25n8w0h4oiZB%25lM4FAs2Tg95bT6PDakqSeWHeutsd8vNcUfi8jXGE4bjJ0lgohOB2PWEbApetbI5usczQC3UkOkzNGm6m7j0aZhKVBHM%25vqA8%25yLR5iRYaxC48rH1zgun8w7XxoiZxbEM4F1IJTg9wtn6PDZmoSeW0autsdBYQcUfArcXGE5nYJ0lCrnOIJtR1q0hoiZ7kEM4Fzm3Tg9igV6PD47pSeWgKhtsdPHQcUfeO1XGEsbYJ0lUolOB2GM1bAp0MMI5uBTLQC3ATxkzN5aSm7jd6ohKVf5R%25vqLtTyLRaLDYaxHaJrH18B%25n8wiA4oiZ47ZM4FgKuTg9Pt36PKNCZnX2f3SNsW4HVmDkSW9wUwopoL24PvEa2zq7dXrCgQ&POV=BE320%2CPZM&cp=KgoHmN1DAjqzC91Kd39CJQ&BKGND=9&IMGT=W27&crop=50,100,1900,850",
      },
    },
  ],
});
