// Option ids are "<carId>#<key>" since #35 (model files): the key is the
// option's key in its model file, so reordering or inserting options keeps
// every id. Selections and (after #3) shared URLs refer to these ids, so
// catalogue.test.ts asserts they survive. Renaming a key or a car id changes
// ids; never do it once released. New cars and new options don't need an
// entry here.
//
// Re-pinned on #35 from the index ids ("<carId>#<index>") pinned since #9;
// the PR lists the old → new id for every option.

/** Car ids in catalogue order. Order drives the picker and the default car. */
export const pinnedCarOrder: readonly string[] = [
  "x3_m50",
  "x3_30e",
  "ix3_40",
  "i3_40",
  "i3_50",
  "bmw_530e",
  "mb_glc_300_eq",
  "bmw_x5_40",
  "tesla_model_y",
  "polestar_4_coupe",
];

/** Every option id with the name it pointed at when pinned. */
export const pinnedOptions: ReadonlyArray<{ id: string; name: string }> = [
  { id: "x3_m50#customMetallic", name: "Custom metallic" },
  { id: "x3_m50#individual", name: "Individual" },
  { id: "x3_m50#frozenMatt", name: "Frozen (matt)" },
  { id: "x3_m50#mSportPro", name: "M Sport Pro pakett" },
  { id: "x3_m50#innovation", name: "Innovatsioonipakett" },
  { id: "x3_m50#premium", name: "Premium pakett" },
  { id: "x3_m50#comfort", name: "Comfort pakett" },
  {
    id: "x3_m50#rims21Style1037",
    name: '21" M kergmetallveljed Star-spoke style 1037 M',
  },
  {
    id: "x3_m50#rims21Style1037Alt",
    name: '21" M kergmetallveljed Star-spoke style 1037 M',
  },
  { id: "x3_m50#drivingAssistPro", name: "Juhiassistent Professional" },
  { id: "x3_m50#parkingAssistPro", name: "Parkimisassistent Professional" },
  { id: "x3_m50#adaptiveSuspension", name: "Adaptiivne M sportveermik" },
  {
    id: "x3_m50#panoramaRoof",
    name: "Klaasist elektriline panoraam-katuseluuk",
  },
  { id: "x3_m50#heatedWheel", name: "Roolisoojendus" },
  { id: "x3_30e#customMetallic", name: "Custom metallic" },
  { id: "x3_30e#individual", name: "Individual" },
  { id: "x3_30e#mSportPro", name: "M Sport Pro pakett" },
  { id: "x3_30e#innovation", name: "Innovatsioonipakett" },
  { id: "x3_30e#premium", name: "Premium pakett" },
  { id: "x3_30e#comfort", name: "Comfort pakett" },
  {
    id: "x3_30e#rims20Style1036",
    name: '20" M kergmetallveljed Double-spoke style 1036 M',
  },
  {
    id: "x3_30e#rims21Style1037",
    name: '21" M kergmetallveljed Star-spoke style 1037 M',
  },
  { id: "x3_30e#drivingAssistPro", name: "Juhiassistent Professional" },
  { id: "x3_30e#parkingAssistPro", name: "Parkimisassistent Professional" },
  { id: "x3_30e#adaptiveSuspension", name: "Adaptiivne M sportveermik" },
  {
    id: "x3_30e#panoramaRoof",
    name: "Klaasist elektriline panoraam-katuseluuk",
  },
  { id: "x3_30e#heatedWheel", name: "Roolisoojendus" },
  { id: "x3_30e#tintedWindows", name: "Toonitud klaasid" },
  { id: "ix3_40#metallicPaint", name: "Metallic Paint" },
  { id: "ix3_40#mSport", name: "M Sport pakett" },
  { id: "ix3_40#mSportPro", name: "M Sport Pro pakett" },
  { id: "ix3_40#innovation", name: "Innovatsioonipakett" },
  { id: "ix3_40#veganLeather", name: "Vegan nahksisu" },
  {
    id: "ix3_40#rims21Style1051",
    name: '21" M aerodynamic wheels style 1051 M Jet Black',
  },
  {
    id: "ix3_40#rims22Style1054",
    name: '22" M light alloy wheels Y-spoke style 1054 M bicolour',
  },
  {
    id: "ix3_40#parkingAssistPlus",
    name: "Parkimisassistent Plus, 360° kaameraga",
  },
  { id: "ix3_40#panoramaRoof", name: "Klaasist panoraam katus" },
  { id: "ix3_40#heatedWheel", name: "Roolisoojendus" },
  { id: "ix3_40#tintedWindows", name: "Toonitud klaasid" },
  { id: "ix3_40#iconicGlow", name: "BMW Iconic Glow" },
  { id: "ix3_40#multifunctionSeats", name: "Mitmefunktsioonilised esiistmed" },
  { id: "i3_40#mSport", name: "M sportpakett" },
  { id: "i3_40#rims19Style1061", name: "19\" M veljed 'polygon style 1061'" },
  { id: "i3_40#mSportPro", name: "M Sport Pro pakett" },
  { id: "i3_50#mSport", name: "M sportpakett" },
  { id: "i3_50#rims19Style1061", name: "19\" M veljed 'polygon style 1061'" },
  { id: "i3_50#mSportPro", name: "M Sport Pro pakett" },
  { id: "bmw_530e#customMetallic", name: "Custom metallic" },
  { id: "bmw_530e#individual", name: "Individual" },
  { id: "bmw_530e#frozenMatt", name: "Frozen (matt)" },
  { id: "bmw_530e#mSportPro", name: "M Sport Pro pakett" },
  { id: "bmw_530e#innovation", name: "Innovatsioonipakett" },
  { id: "bmw_530e#travel", name: "Travel pakett" },
  { id: "bmw_530e#comfort", name: "Comfort pakett" },
  {
    id: "bmw_530e#rims20Style939",
    name: 'Veljed (20" M aerodünaamilised veljed 939)',
  },
  {
    id: "bmw_530e#rims21Style954",
    name: 'Veljed (21" M aerodünaamilised veljed 954)',
  },
  { id: "bmw_530e#drivingAssistPro", name: "Juhiassistent Professional" },
  { id: "bmw_530e#parkingAssistPro", name: "Parkimisassistent Professional" },
  {
    id: "bmw_530e#panoramaRoof",
    name: "Klaasist elektriline panoraam-katuseluuk",
  },
  {
    id: "bmw_530e#bowersWilkins",
    name: "Bowers & Wilkins Surround helisüsteem",
  },
  { id: "bmw_530e#heatedWheel", name: "Roolisoojendus" },
  { id: "bmw_530e#tintedWindows", name: "Toonitud klaasid" },
  {
    id: "bmw_530e#adaptiveSuspensionPro",
    name: "Adaptiivne veermik Professional",
  },
  {
    id: "bmw_530e#electricSeats",
    name: "Elektriliselt reguleeritavad rool ja komfortistmed ees",
  },
  { id: "mb_glc_300_eq#customMetallic", name: "Custom metallic" },
  { id: "mb_glc_300_eq#individual", name: "Individual" },
  { id: "mb_glc_300_eq#frozenMatt", name: "Frozen (matt)" },
  { id: "mb_glc_300_eq#amgLine", name: "AMG Line Sport pakett" },
  { id: "mb_glc_300_eq#nightPackage", name: "Night pakett" },
  { id: "mb_glc_300_eq#advancedPlus", name: "Advanced Plus" },
  { id: "mb_glc_300_eq#premium", name: "Premium" },
  { id: "mb_glc_300_eq#premiumPlus", name: "Premium Plus" },
  { id: "mb_glc_300_eq#comfortPlus", name: "Comfort plus pakett" },
  { id: "mb_glc_300_eq#winterPackage", name: "Talvepakett" },
  { id: "mb_glc_300_eq#rims20Amg", name: '20" AMG kergmetallveljed' },
  {
    id: "mb_glc_300_eq#rims20AmgBlack",
    name: '20" AMG mustad kergmetallveljed',
  },
  { id: "mb_glc_300_eq#panoramaRoof", name: "Klaasist panoraamkatus" },
  {
    id: "mb_glc_300_eq#articoDashboard",
    name: "ARTICO kunstnahast nappa välimusega armatuurlaud",
  },
  { id: "mb_glc_300_eq#burmester", name: "Burmester® 3D helisüsteem" },
  { id: "bmw_x5_40#customMetallic", name: "Custom metallic" },
  { id: "bmw_x5_40#individual", name: "Individual" },
  { id: "bmw_x5_40#frozenMatt", name: "Frozen (matt)" },
  { id: "tesla_model_y#stealthGrey", name: "Stealth Grey" },
  { id: "tesla_model_y#marineBlue", name: "Marine Blue" },
  { id: "tesla_model_y#ultraRed", name: "Ultra Red" },
  { id: "tesla_model_y#quicksilver", name: "Quicksilver" },
  { id: "tesla_model_y#longRangeAwd", name: "Long Range AWD" },
  { id: "tesla_model_y#performance", name: "Performance" },
  { id: "tesla_model_y#rims20Helix", name: '20" Helix 2.0 veljed' },
  { id: "tesla_model_y#whiteInterior", name: "Valge premium salong" },
  { id: "polestar_4_coupe#electron", name: "Electron" },
  { id: "polestar_4_coupe#storm", name: "Storm" },
  { id: "polestar_4_coupe#space", name: "Space" },
  { id: "polestar_4_coupe#snow", name: "Snow" },
  { id: "polestar_4_coupe#rims21Sport", name: '21" Sport' },
  {
    id: "polestar_4_coupe#interiorMist",
    name: "Valge tekstiil, Mist interjöör, Zinc dekoorid",
  },
  {
    id: "polestar_4_coupe#interiorNappa",
    name: "Bridge of Weir Nappa nahk istmed",
  },
  { id: "polestar_4_coupe#performancePack", name: "Performance pakett" },
  { id: "polestar_4_coupe#plusPack", name: "Plus pakett" },
  { id: "polestar_4_coupe#pilotPack", name: "Pilot pakett" },
];
