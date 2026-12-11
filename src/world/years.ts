// Years of the setting on the world's time axis, apart from the world definition so that pages need not load it.
/**
 * The setting counts years as we do (its history parts from ours in the late twentieth century), but its dates
 * are fiction, so the atlas keeps them in a fictional time system. Axis value = EPOCH − year (larger is older).
 */
export const EPOCH = 2100
export const yearToAxis = (year: number) => EPOCH - year
export const axisToYear = (value: number) => EPOCH - value
