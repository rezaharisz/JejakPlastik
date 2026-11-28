// Removes the generated android/ folder and the saved setup, for a fresh npm run android:setup:*.
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { ROOT, readConfig, writeConfig } = require('./native-config');

const androidDir = path.join(ROOT, 'android');
const wrapper = path.join(androidDir, process.platform === 'win32' ? 'gradlew.bat' : 'gradlew');
if (fs.existsSync(wrapper)) {
  execSync(process.platform === 'win32' ? '.\\gradlew.bat --stop' : './gradlew --stop', { cwd: androidDir, stdio: 'inherit' });
}
fs.rmSync(androidDir, { recursive: true, force: true });
const config = readConfig();
delete config.android;
writeConfig(config);
console.log('Removed android/. Run npm run android:setup:staging (or :prod) next.');
