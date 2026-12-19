// Validates the menu in src/config/restaurant.ts before the production build.
// Prints every error and exits with code 1 so the Vercel build fails (Req 8.7, 8.8).

import { restaurant } from '../src/config/restaurant';
import { buildMenuIndex, validateMenu } from '../src/domain/menu';

const errors = validateMenu(restaurant.menu);

if (errors.length > 0) {
  console.error(`Menu config has ${errors.length} error(s):`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

console.log(`Menu config OK (${buildMenuIndex(restaurant.menu).size} items)`);
