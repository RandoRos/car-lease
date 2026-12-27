// Prices on main a0edf95 (before #36), per car and preset, with lease params
// { downpaymentPercent: 10, interestRate: 4, residualPercent: 40, leaseTerm: 60 }.
// pricing.test.ts checks that the option rules leave every car without rule
// fields exactly here. Regenerate only for a deliberate price change.
export interface PinnedPresetPrice {
  keys: string[];
  optionsPrice: number;
  totalPrice: number;
  /** Rounded to cents. */
  monthly: number;
}
export const mainPrices: Record<string, Record<string, PinnedPresetPrice>> = {
  x3_m50: {
    required: { keys: ["customMetallic", "mSportPro", "panoramaRoof"], optionsPrice: 2680, totalPrice: 75595, monthly: 793.75 },
    recommended: { keys: ["customMetallic", "mSportPro", "innovation", "premium", "comfort", "rims21Style1037", "drivingAssistPro", "parkingAssistPro", "panoramaRoof", "heatedWheel"], optionsPrice: 11401, totalPrice: 84316, monthly: 885.32 },
    full: { keys: ["frozenMatt", "mSportPro", "innovation", "premium", "comfort", "rims21Style1037Alt", "drivingAssistPro", "parkingAssistPro", "adaptiveSuspension", "panoramaRoof", "heatedWheel"], optionsPrice: 14650, totalPrice: 87565, monthly: 919.43 },
  },
  x3_30e: {
    required: { keys: ["heatedWheel"], optionsPrice: 340, totalPrice: 57785, monthly: 606.74 },
    recommended: { keys: ["customMetallic", "mSportPro", "innovation", "premium", "comfort", "rims20Style1036", "drivingAssistPro", "parkingAssistPro", "heatedWheel"], optionsPrice: 15608, totalPrice: 73053, monthly: 767.06 },
    full: { keys: ["individual", "mSportPro", "innovation", "premium", "comfort", "rims21Style1037", "drivingAssistPro", "parkingAssistPro", "adaptiveSuspension", "panoramaRoof", "heatedWheel", "tintedWindows"], optionsPrice: 21040, totalPrice: 78485, monthly: 824.09 },
  },
  ix3_40: {
    required: { keys: ["mSport", "innovation", "parkingAssistPlus"], optionsPrice: 6490, totalPrice: 68290, monthly: 717.05 },
    recommended: { keys: ["metallicPaint", "mSport", "innovation", "veganLeather", "parkingAssistPlus", "panoramaRoof", "heatedWheel", "multifunctionSeats"], optionsPrice: 10641, totalPrice: 72441, monthly: 760.63 },
    full: { keys: ["metallicPaint", "mSport", "mSportPro", "innovation", "veganLeather", "rims22Style1054", "parkingAssistPlus", "panoramaRoof", "heatedWheel", "tintedWindows", "iconicGlow", "multifunctionSeats"], optionsPrice: 16931, totalPrice: 78731, monthly: 826.68 },
  },
  i3_40: {
    required: { keys: ["mSport", "rims19Style1061"], optionsPrice: 3960, totalPrice: 51640, monthly: 542.22 },
    recommended: { keys: ["mSport", "rims19Style1061"], optionsPrice: 3960, totalPrice: 51640, monthly: 542.22 },
    full: { keys: ["rims19Style1061", "mSportPro"], optionsPrice: 7160, totalPrice: 54840, monthly: 575.82 },
  },
  i3_50: {
    required: { keys: ["mSport", "rims19Style1061"], optionsPrice: 3960, totalPrice: 56370, monthly: 591.89 },
    recommended: { keys: ["mSport", "rims19Style1061"], optionsPrice: 3960, totalPrice: 56370, monthly: 591.89 },
    full: { keys: ["rims19Style1061", "mSportPro"], optionsPrice: 7160, totalPrice: 59570, monthly: 625.49 },
  },
  bmw_530e: {
    required: { keys: ["innovation"], optionsPrice: 2561, totalPrice: 58561, monthly: 614.89 },
    recommended: { keys: ["customMetallic", "mSportPro", "innovation", "travel", "comfort", "rims20Style939", "drivingAssistPro", "parkingAssistPro", "bowersWilkins", "heatedWheel"], optionsPrice: 18060, totalPrice: 74060, monthly: 777.63 },
    full: { keys: ["frozenMatt", "mSportPro", "innovation", "travel", "comfort", "rims21Style954", "drivingAssistPro", "parkingAssistPro", "panoramaRoof", "bowersWilkins", "heatedWheel", "tintedWindows", "adaptiveSuspensionPro", "electricSeats"], optionsPrice: 26910, totalPrice: 82910, monthly: 870.56 },
  },
  mb_glc_300_eq: {
    required: { keys: ["comfortPlus", "winterPackage", "articoDashboard"], optionsPrice: 2132, totalPrice: 74531, monthly: 782.58 },
    recommended: { keys: ["customMetallic", "amgLine", "nightPackage", "premium", "comfortPlus", "winterPackage", "rims20Amg", "articoDashboard", "burmester"], optionsPrice: 15407, totalPrice: 87806, monthly: 921.96 },
    full: { keys: ["frozenMatt", "amgLine", "nightPackage", "premiumPlus", "comfortPlus", "winterPackage", "rims20AmgBlack", "panoramaRoof", "articoDashboard", "burmester"], optionsPrice: 21387, totalPrice: 93786, monthly: 984.75 },
  },
  bmw_x5_40: {
    required: { keys: ["customMetallic"], optionsPrice: 1110, totalPrice: 102815, monthly: 1079.56 },
    recommended: { keys: ["customMetallic"], optionsPrice: 1110, totalPrice: 102815, monthly: 1079.56 },
    full: { keys: ["frozenMatt"], optionsPrice: 3110, totalPrice: 104815, monthly: 1100.56 },
  },
  tesla_model_y: {
    required: { keys: [], optionsPrice: 0, totalPrice: 52326, monthly: 549.42 },
    recommended: { keys: ["quicksilver", "longRangeAwd", "rims20Helix", "whiteInterior"], optionsPrice: 8200, totalPrice: 60526, monthly: 635.52 },
    full: { keys: ["quicksilver", "performance", "rims20Helix", "whiteInterior"], optionsPrice: 18000, totalPrice: 70326, monthly: 738.42 },
  },
  polestar_4_coupe: {
    required: { keys: ["plusPack"], optionsPrice: 0, totalPrice: 67970, monthly: 713.69 },
    recommended: { keys: ["snow", "rims21Sport", "interiorMist", "plusPack", "pilotPack"], optionsPrice: 6500, totalPrice: 74470, monthly: 781.94 },
    full: { keys: ["snow", "rims21Sport", "interiorNappa", "performancePack", "plusPack", "pilotPack"], optionsPrice: 14500, totalPrice: 82470, monthly: 865.94 },
  },
};
