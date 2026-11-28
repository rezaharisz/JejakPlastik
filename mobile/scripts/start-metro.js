// Starts Metro for an already installed build: npm start
// Serves the flavor of the iOS setup if there is one, otherwise the Android one.
const { spawnSync } = require('child_process');
const { ROOT, expoEnv, readConfig, requireSetup } = require('./native-config');

let selection;
try {
  const config = readConfig();
  selection = requireSetup(config, config.ios ? 'ios' : 'android');
} catch (error) {
  console.error(`Metro needs an Android or iOS setup first. ${error.message}`);
  process.exit(1);
}

console.log(`Starting Metro for JejakPlastik ${selection.env.toUpperCase()}...`);
// Extra flags pass through, e.g. `npm start -- --clear` after adding new folders.
const extra = process.argv.slice(2);
const result = spawnSync(process.execPath, [require.resolve('expo/bin/cli'), 'start', '--dev-client', ...extra], {
  cwd: ROOT,
  env: expoEnv(selection.env),
  stdio: 'inherit',
});
if (result.error) {
  console.error(`Could not start Metro: ${result.error.message}`);
  process.exit(1);
}
process.exit(result.status ?? 1);
