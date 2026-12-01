/* Report branding. Everything brand-specific lives here, so the report can be issued
 * under another name: pick "Neutral" or "Custom" in the report toolbar, or add a preset.
 * Tetra values follow the Tetra Energies brand book v1.0 (October 2026).
 */
(function (g) {
  'use strict';
  const TETRA_LOCKUP = '<svg viewBox="0 -150 1603 400" role="img" aria-label="Tetra Energies"><defs><linearGradient id="bR" gradientUnits="userSpaceOnUse" x1="20" y1="0" x2="280" y2="0"><stop offset="0" stop-color="#FF6A74"/><stop offset="1" stop-color="#B3102A"/></linearGradient><linearGradient id="bY" gradientUnits="userSpaceOnUse" x1="20" y1="0" x2="280" y2="0"><stop offset="0" stop-color="#FFD54A"/><stop offset="1" stop-color="#D98A00"/></linearGradient><linearGradient id="bB" gradientUnits="userSpaceOnUse" x1="193.21" y1="0" x2="279.81" y2="0"><stop offset="0" stop-color="#1F5DBA"/><stop offset="1" stop-color="#041A45"/></linearGradient></defs><g fill="#0E1B2C"><rect x="0" y="0" width="72" height="9"/><rect x="31.5" y="0" width="9" height="100"/><rect x="172" y="0" width="72" height="9"/><rect x="203.5" y="0" width="9" height="100"/><polygon points="293.75,50 304.35,50 331,100 320.4,100"/><polygon points="341,100 380,-4 419,100 409.39,100 380,21.63 350.61,100"/><rect x="366.36" y="45.5" width="27.28" height="9"/><rect x="595" y="0" width="9" height="100"/><rect x="658" y="0" width="9" height="100"/><polygon points="595,0 605.64,0 667,100 656.36,100"/><polygon points="827.75,50 838.35,50 865,100 854.4,100"/><rect x="1016" y="0" width="9" height="100"/></g><g fill="none" stroke="#0E1B2C" stroke-width="9" stroke-miterlimit="10"><path d="M155,4.5 H99.5 V95.5 H155 M99.5,50 H151"/><path d="M271.5,100 V4.5 H299.75 A22.75,22.75 0 0 1 299.75,50 H271.5"/><path d="M561,4.5 H505.5 V95.5 H561 M505.5,50 H557"/><path d="M767,4.5 H711.5 V95.5 H767 M711.5,50 H763"/><path d="M805.5,100 V4.5 H833.75 A22.75,22.75 0 0 1 833.75,50 H805.5"/><path d="M967.68,19.22 A46,46 0 1 0 979.5,50 H939.5"/><path d="M1125,4.5 H1069.5 V95.5 H1125 M1069.5,50 H1121"/><path d="M1201.5,17.5 C1198,8 1190,3.5 1179,3.5 C1166,3.5 1157,10.5 1157,25.5 C1157,39 1167.5,45.4 1179,50 C1191.5,55 1202,61 1202,74 C1202,88.5 1192,96.5 1179,96.5 C1166.5,96.5 1157.5,91.5 1154,82"/></g><g transform="translate(1230.33,-176.67) scale(1.3333)"><polygon points="20,170 279.81,20 193.21,170" fill="url(#bR)"/><polygon points="20,170 279.81,320 193.21,170" fill="url(#bY)"/><polygon points="279.81,20 279.81,320 193.21,170" fill="url(#bB)"/><g stroke="#FFFFFF" stroke-width="5"><line x1="193.21" y1="170" x2="20" y2="170"/><line x1="193.21" y1="170" x2="279.81" y2="20"/><line x1="193.21" y1="170" x2="279.81" y2="320"/></g></g></svg>';
  g.ReportBrands = {
    tetra: {
      label: 'Tetra Energies',
      name: 'Tetra Energies',
      legal: 'Tetra Energies Ltd',
      address: '57a Broadway, Leigh-on-Sea, Essex SS9 1PE, United Kingdom',
      reg: 'Registered in England and Wales, company number 13999731',
      web: 'www.tetraenergies.com',
      email: 'info@tetraenergies.com',
      logo: TETRA_LOCKUP,          // inline SVG markup or an image data URL
      docPrefix: 'TE-OMR',
      classification: 'Private and confidential',
      font: 'Inter, Arial, sans-serif',
      colours: { primary: '#0E1B2C', accent: '#1F5BB5', accent2: '#D7263A', accent3: '#F07A10', accent4: '#00995A', text: '#1E2734', muted: '#4C535C', rule: '#C9CFD6', tint: '#EEF1F5' }
    },
    neutral: {
      label: 'Neutral (no company name)',
      name: '', legal: '', address: '', reg: '', web: '', email: '',
      logo: '',
      docPrefix: 'OMR',
      classification: 'Confidential',
      font: 'Inter, Arial, sans-serif',
      colours: { primary: '#1F2933', accent: '#2563A6', accent2: '#B4323C', accent3: '#C7771B', accent4: '#2E7D5B', text: '#1F2933', muted: '#52606D', rule: '#CBD2D9', tint: '#F0F3F6' }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
