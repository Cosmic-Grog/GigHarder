/* Catch settings. Paste the two values from Supabase > Project Settings > API Keys / Data API.
   Both are safe to publish. Never put the secret or service_role key here. */
window.CATCH_CONFIG = {
  url: "PASTE_PROJECT_URL",
  key: "PASTE_PUBLISHABLE_KEY",
  crews: ["Open A", "Open B", "Womens A", "Womens B", "Mens SV", "Womens SV"],
  planStart: "2027-01-18",               /* sessions count against plan from this Monday */
  plan: {erg: 2, strength: 2, gig: 2}    /* planned sessions a week */
};
