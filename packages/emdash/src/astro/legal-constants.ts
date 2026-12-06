/** Constants shared by the plugin, the admin and the page cache, free of any heavy import. */

/** The plugin-settings key the review records live under. */
export const LEGAL_SETTINGS_KEY = 'legalReview';
/** Cache tag a legal page carries; marking a document reviewed purges it. */
export const LEGAL_TAG = 'legal';
/** Where the plugin route is mounted (`createLegalRoute`). */
export const LEGAL_ROUTE_PATH = '/_emdash/api/plugins/vitops/legal';
