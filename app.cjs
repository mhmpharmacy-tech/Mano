'use strict';

/**
 * Phusion Passenger / cPanel / DirectAdmin Node.js Selector startup file.
 * Configure "Application startup file" in cPanel/DirectAdmin to: app.cjs
 */
import('./scripts/cpanel-entry.mjs').catch((err) => {
  console.error('MANO Kid cPanel/DirectAdmin startup failed:', err && err.message ? err.message : err);
  process.exit(1);
});
