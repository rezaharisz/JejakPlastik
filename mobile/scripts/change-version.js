const fs = require('fs');
const path = require('path');

// Change the app version and/or build number in app.config.js (the only place they live;
// Android versionCode and iOS buildNumber both read BUILD_NUMBER when the native project is
// generated, so run `npm run android:setup:<staging|prod>` again afterwards).
//
// Usage: node scripts/change-version.js [version] [--build <number>]
//        (or: npm run set-version -- [version] [--build <number>])
//
//   npm run set-version                         add 1 to the build number (version stays)
//   npm run set-version -- 1.2.0                set the version (build number stays)
//   npm run set-version -- --build 7            set the build number
//   npm run set-version -- 1.2.0 --build 7      set both

const CONFIG_PATH = path.resolve(__dirname, '..', 'app.config.js');
const USAGE = 'Usage: npm run set-version -- [version] [--build <number>]';
const VERSION_RE = /(const VERSION = ')([^']+)(';)/;
const BUILD_RE = /(const BUILD_NUMBER = )(\d+)(;)/;

const fail = message => {
  console.error(`\n❌ ${message}\n${USAGE}\n`);
  process.exit(1);
};

const args = process.argv.slice(2);

let newBuild;
const buildIndex = args.indexOf('--build');
if (buildIndex !== -1) {
  newBuild = args[buildIndex + 1];
  args.splice(buildIndex, 2);
  if (!/^\d+$/.test(newBuild ?? '') || Number(newBuild) < 1)
    fail('The build number must be a whole number from 1 (e.g. --build 7).');
}

if (args.length > 1) fail(`Unexpected arguments: ${args.slice(1).join(' ')}`);
const newVersion = args[0];
if (newVersion !== undefined && !/^\d+\.\d+\.\d+$/.test(newVersion)) {
  fail(`"${newVersion}" is not a valid version. Use three numbers, e.g. 1.2.0.`);
}

let content = fs.readFileSync(CONFIG_PATH, 'utf8');
const currentVersion = content.match(VERSION_RE)?.[2];
const currentBuild = content.match(BUILD_RE)?.[2];
if (currentVersion === undefined) fail("Could not find `const VERSION = '...';` in app.config.js.");
if (currentBuild === undefined) fail('Could not find `const BUILD_NUMBER = ...;` in app.config.js.');

console.log(`\n📱 JejakPlastik  (${path.relative(process.cwd(), CONFIG_PATH)})`);
console.log(`   version      : ${currentVersion}`);
console.log(`   build number : ${currentBuild}  (Android versionCode / iOS buildNumber)`);

// No version and no --build: add 1 to the build number.
if (newVersion === undefined && newBuild === undefined) newBuild = String(Number(currentBuild) + 1);

if (newBuild !== undefined && Number(newBuild) <= Number(currentBuild)) {
  console.warn(
    `\n⚠️  Build ${newBuild} is not higher than ${currentBuild}: Android will not install it over the current APK.`,
  );
}

if (newVersion !== undefined) content = content.replace(VERSION_RE, `$1${newVersion}$3`);
if (newBuild !== undefined) content = content.replace(BUILD_RE, `$1${newBuild}$3`);
fs.writeFileSync(CONFIG_PATH, content);

console.log('\n✅ Changed:');
if (newVersion !== undefined) console.log(`   version      : ${currentVersion} → ${newVersion}`);
if (newBuild !== undefined) console.log(`   build number : ${currentBuild} → ${newBuild}`);
console.log('\nRun `npm run android:setup:<staging|prod>` again so android/ picks it up.\n');
