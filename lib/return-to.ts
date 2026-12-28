/** Where someone wanted to go before they had to log in. proxy.ts sets it. */
export const returnCookie = "bookedin-return";

/** Set once someone has logged in on this browser. */
export const knownCookie = "bookedin-known";

/** Only our own screens, so a made-up address leads nowhere else. */
const screens = /^\/(book|author|read|reader|battle|profile)(\/|\?|$)/;

/** The screen to go back to, or undefined for anything else. */
export const toReturn = (address?: string | null) =>
  address && screens.test(address) ? address : undefined;
