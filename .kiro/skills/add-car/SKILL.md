---
name: add-car
description: Add a new car (or kasko quotes, options, image) to the car-lease catalogue in src/domain/cars.ts. Use when the user asks to add or edit a car, option, package tier or insurance quote.
---
# Add or edit a car

1. Read `src/domain/types.ts` (`Car`, `CarOption`) and an existing car in `src/domain/cars.ts` of the same powertrain as the template.
2. Append the object to `carsData`. Never reorder existing `options`, because ids are `"<carId>#<index>"`.
3. Required fields: `id`, `brand`, `name`, `basePrice`, `discount`, `powertrain` (`ice|phev|ev`), `fuel`, `co2`, `mass`, `powerKw`. Ask the user for any missing value. Never invent prices, CO2 or mass.
4. Units: `mtpl` is annual €. `kasko` is monthly €. Several quotes go in `kaskoOffers: number[]` (monthly). `baseRate` is the dealer spread in percent.
5. Options: mutually-exclusive choices share a `group`. Register new groups in `src/domain/sections.ts` (label, default label, section). A tier that bundles others uses `contains: [exact option names]`. Use `paintOptions({...})` for paint.
6. Images: local files go in `public/images/` and are referenced as `/images/x.jpg`.
7. Verify: `npm run typecheck && npm test`. Then compute the car's registration and annual tax with `computeTaxFor` and show the user the numbers so they can compare with the official Estonian calculator.
