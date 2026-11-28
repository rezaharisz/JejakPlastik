// Builds a release APK (JS bundle built in, no Metro needed) for the flavor set up last, and copies it
// to dist/. Usage: npm run android:release
// Signed with the debug keystore: fine to install on demo phones, not for the Play Store.
// The server address comes from Environment.js, or EXPO_PUBLIC_API_URL in .env.local if set.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { ROOT, expoEnv, readConfig, requireSetup } = require('./native-config');

let selection;
try {
  selection = requireSetup(readConfig(), 'android');
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const androidDir = path.join(ROOT, 'android');
if (!fs.existsSync(androidDir)) {
  console.error(`No android/ folder. Run npm run android:setup:${selection.env} first.`);
  process.exit(1);
}

console.log(`Building JejakPlastik ${selection.env.toUpperCase()} release APK...`);
const gradlew = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';
const result = spawnSync(gradlew, ['assembleRelease'], {
  cwd: androidDir,
  env: expoEnv(selection.env),
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
if (result.status !== 0) process.exit(result.status ?? 1);

const apk = path.join(androidDir, 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk');
const { version } = require(path.join(ROOT, 'package.json'));
const outDir = path.join(ROOT, 'dist');
fs.mkdirSync(outDir, { recursive: true });
const name = selection.env === 'prod' ? `JejakPlastik-${version}.apk` : `JejakPlastik-beta-${version}.apk`;
const out = path.join(outDir, name);
fs.copyFileSync(apk, out);
console.log(`\nRelease APK: ${out} (${(fs.statSync(out).size / 1024 / 1024).toFixed(1)} MB)`);
console.log('Install on a connected phone: adb install -r "' + out + '"');
