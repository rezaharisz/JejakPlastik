// Builds, installs and opens the app on an emulator or connected device: npm run android | npm run ios
// Uses the flavor saved by the matching setup command.
const { spawnSync } = require('child_process');
const { ROOT, expoEnv, readConfig, requireSetup } = require('./native-config');

const platform = process.argv[2];
if (!['android', 'ios'].includes(platform)) {
  console.error('Usage: node scripts/run-native.js <android|ios>');
  process.exit(1);
}

let selection;
try {
  selection = requireSetup(readConfig(), platform);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

// npm keeps `--device` for itself and exposes it as npm_config_device.
const device = process.argv.includes('--device') || process.env.npm_config_device === 'true';
console.log(`Running JejakPlastik ${selection.env.toUpperCase()} on ${platform}...`);

const result = spawnSync(
  process.execPath,
  [require.resolve('expo/bin/cli'), `run:${platform}`, ...(device ? ['--device'] : [])],
  { cwd: ROOT, env: expoEnv(selection.env), stdio: 'inherit' },
);
if (result.error) {
  console.error(`Could not start Expo: ${result.error.message}`);
  process.exit(1);
}
process.exit(result.status ?? 1);
