import * as rules from '../app/src/main/assets/js/rules.js';
import { run } from './rules-tests.js';
const { count, fails } = run(rules);
if (fails.length) { console.error(fails.join('\n')); process.exit(1); }
console.log(`${count} rule checks passed`);
