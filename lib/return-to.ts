/** Where someone wanted to go before they had to log in. proxy.ts sets it. */
export const returnCookie = "bookedin-return";

/** Set once someone has logged in on this browser. */
export const knownCookie = "bookedin-known";

/** Set for a few minutes by the link in our "forgot password" email. */
export const resetCookie = "bookedin-reset";

/** Only our own screens, so a made-up address leads nowhere else. */
const screens = /^\/(book|author|read|reader|battle|profile|friend)(\/|\?|$)/;

/** The screen to go back to, or undefined for anything else. */
export const toReturn = (address?: string | null) =>
  address && screens.test(address) ? address : undefined;
