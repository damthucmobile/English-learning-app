const fs = require('fs');
const path = require('path');

const buildGradlePath = path.join(
  __dirname,
  '..',
  'node_modules',
  '@react-native-voice',
  'voice',
  'android',
  'build.gradle',
);

if (!fs.existsSync(buildGradlePath)) {
  process.exit(0);
}

const original = fs.readFileSync(buildGradlePath, 'utf8');

const next = original
  .replace(/\bjcenter\(\)/g, 'mavenCentral()')
  .replace(/^def DEFAULT_SUPPORT_LIB_VERSION = .*\n/m, '')
  .replace(
    /^def supportVersion = rootProject\.hasProperty\('supportLibVersion'\) \? rootProject\.supportLibVersion : DEFAULT_SUPPORT_LIB_VERSION\n\n/m,
    '',
  )
  .replace(/^\s*implementation\s+"com\.android\.support:appcompat-v7:\$\{supportVersion\}"\n/m, '');

if (next !== original) {
  fs.writeFileSync(buildGradlePath, next);
}
