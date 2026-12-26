/** The festive look runs from 1 December to 1 January. */
const now = new Date();
export const isChristmas = now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() === 1);

/** TMDB's "christmas" keyword. */
export const CHRISTMAS_KEYWORD = 207317;
