// Which flavor (staging | prod) each native project was generated for, saved in .native-config.json
// by setup-native.js and read by run-native.js and start-metro.js. Same idea as scwms-app, one app.
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const CONFIG_FILE = path.join(ROOT, '.native-config.json');
const ENVS = ['staging', 'prod'];

function readConfig() {
  if (!fs.existsSync(CONFIG_FILE)) return {};
  return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
}

function writeConfig(config) {
  fs.writeFileSync(CONFIG_FILE, `${JSON.stringify(config, null, 2)}\n`);
}

function requireSetup(config, platform) {
  const selection = config[platform];
  if (!selection) {
    throw new Error(`No ${platform} environment is set up. Run npm run ${platform}:setup:<staging|prod> first.`);
  }
  if (!ENVS.includes(selection.env)) {
    throw new Error(`The saved ${platform} setup is invalid. Rerun npm run ${platform}:setup:<staging|prod>.`);
  }
  return selection;
}

/** Environment for Expo commands: APP_ENV selects the flavor in app.config.js. */
function expoEnv(env) {
  return { ...process.env, APP_ENV: env, EXPO_PUBLIC_APP_ENV: env, EXPO_NO_GIT_STATUS: '1' };
}

module.exports = { CONFIG_FILE, ENVS, ROOT, expoEnv, readConfig, requireSetup, writeConfig };
