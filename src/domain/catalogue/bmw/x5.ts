import { defineModel, paintOptions } from "../shared.ts";

export default defineModel({
  id: "x5",
  brand: "BMW",
  mtpl: 0, // €/yr — fill in from your insurance quote
  kasko: 0, // €/mo — fill in from your insurance quote
  baseRate: 1.85, // dealer interest spread in percent — effective rate = baseRate + EURIBOR 3M
  options: { ...paintOptions({ required: true }) },
  variants: [
    {
      id: "bmw_x5_40",
      disabled: true, // hidden from picker/comparison; keep data to re-enable later
      name: "BMW X5 40 xDrive",
      basePrice: 98800,
      discount: 1910,
      powertrain: "ice",
      fuel: "petrol",
      co2: 205,
      mass: 3000,
      powerKw: 294,
      // Only `required` has a real image; recommended/full used to point at
      // files that never existed (#11). The preview falls back to required.
      images: {
        required: "/images/cars/bmw_x5_40/required.webp",
      },
      imageSources: {
        required:
          "https://prod.cosy.bmw.cloud/connext-bmw/cosySec?COSY-EU-100-7331c9Nv2Z7d5yKlHS9gwyljT5lkQM370jreTQLTKs8VNP05P6eiDbH8wlD7Z9cvt3RnMifG70qbX0x1RCzPheK0vkyyXqiGtySE5CpLnFUi5Bo0aVo70nawjmBnVQmSDyLcLhDH6kI3F2kKSzmlTWTLmF8stUhfYpdWhbXb8WCdqBz62tdnkq8qZ4zOALULRykIFJGJdBABKupuzYFeWS6GeaKMPVYpteWhbNm6rgPo90yYhAbHi4TmtY9%25wc3y7ciftxdIXCw178zBTNtECUkeb27slGAM52CrXpFhDYlZQ6KCInXRaYWlALQ5nmPX7RagOybQ%257nvIT9FogO2B3iK7MIjedwWJVBDMztPuZeqhk7bI5MLoAC1wkhJHFlEttou%25KXsnDHSfWQryK%25V1PaZcMfNEbnRxT10s9O5R8E4riIrMoscZwBZkWrxRteRYzZ857M5oTRUgChg8F5Gvlo6sggp2XHYwav6OaiCXQU4GZIuoNXNF14ivAj0%25lIoGGqTMkCtUZ7c1QC04kJdo38N04uMwiF7kv6OTP05rVK7IbH8wsFpRBpshTn9K0coub%25YgMI0pz9mlDb%25P6iyXqcfbY89nh1cm",
      },
    },
  ],
});
