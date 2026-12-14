/*
 * Site settings for Carla & Barry's wedding website.
 * Everything that is likely to change lives here, so nobody has to dig through the HTML.
 */
window.WEDDING_CONFIG = {
  // Ceremony start (South African time, UTC+2). Drives the countdown.
  weddingDate: "2027-03-06T15:30:00+02:00",

  // Google Apps Script web-app URL that writes RSVPs to the Google Sheet.
  // Leave empty to run the form in demo mode (nothing is saved).
  rsvpEndpoint: "https://script.google.com/macros/s/AKfycbw0u_sE4gDx_odZkpb0pdTcXgU4jXe_DDTWmuPOUEHdFWmcIBVvTozVoTVq2PKdMhTJ1A/exec",

  // PLACEHOLDER — confirm the real RSVP deadline with Carla & Barry.
  rsvpDeadline: { af: "1 Desember 2026", en: "1 December 2026" },

  // WhatsApp group invite links per accommodation option (https://chat.whatsapp.com/...).
  // Empty links show a "coming soon" message after RSVP.
  whatsapp: {
    guesthouse: "",
    glamping: "",
    camping: ""
  },

  mapsUrl: "https://www.google.com/maps/place/Spitzkop+Campsite/@-32.8391282,20.8730514,17z/data=!4m6!3m5!1s0x1dd36faeaaaaaaab:0xf08c07cb39931012!8m2!3d-32.8391282!4d20.8730514!16s%2Fg%2F11s3r23b31",

  // "Our story" section is built but hidden until Carla signs off on it.
  showStory: false,

  // Language shown on first visit ("af" or "en").
  defaultLang: "af"
};
