// Generates the native project for one flavor: node scripts/setup-native.js <android|ios> <staging|prod> [--clean]
// Switching flavor always regenerates from scratch, because the package name changes.
const { execFileSync, execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { ENVS, ROOT, expoEnv, readConfig, writeConfig } = require('./native-config');

const [platform, env, ...options] = process.argv.slice(2);
const forceClean = options.includes('--clean');

if (!['android', 'ios'].includes(platform) || !ENVS.includes(env) || !options.every(o => o === '--clean')) {
  console.error('Usage: node scripts/setup-native.js <android|ios> <staging|prod> [--clean]');
  process.exit(1);
}
if (platform === 'ios' && process.platform !== 'darwin') {
  console.error('iOS setup requires macOS with Xcode and CocoaPods installed.');
  process.exit(1);
}

const environment = expoEnv(env);
const run = (command, cwd = ROOT) => {
  console.log(`\n> ${command}`);
  execSync(command, { stdio: 'inherit', cwd, env: environment });
};

// Gradle daemons keep files in android/ open on Windows, which breaks a clean prebuild.
const stopGradle = () => {
  const androidDir = path.join(ROOT, 'android');
  const wrapper = path.join(androidDir, process.platform === 'win32' ? 'gradlew.bat' : 'gradlew');
  if (fs.existsSync(wrapper)) {
    run(process.platform === 'win32' ? '.\\gradlew.bat --stop' : './gradlew --stop', androidDir);
  } else if (process.platform === 'win32') {
    const script =
      "Get-CimInstance Win32_Process -Filter \"Name = 'java.exe'\" | Where-Object { $_.CommandLine -match 'GradleDaemon' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }";
    execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { stdio: 'inherit' });
  }
};

try {
  const config = readConfig();
  const clean = forceClean || config[platform]?.env !== env || !fs.existsSync(path.join(ROOT, platform));

  console.log(`\nSetting up JejakPlastik ${env.toUpperCase()} for ${platform}...`);
  if (platform === 'android' && clean) stopGradle();
  run(`npx expo prebuild --platform ${platform}${clean ? ' --clean' : ''} --no-install`);
  if (platform === 'ios') run('pod install', path.join(ROOT, 'ios'));

  config[platform] = { env };
  writeConfig(config);
  console.log(`\n✅ ${platform} is configured for JejakPlastik ${env.toUpperCase()}. Run: npm run ${platform}`);
} catch (error) {
  console.error(`\n❌ ${platform} setup failed: ${error.message}`);
  process.exit(1);
}
