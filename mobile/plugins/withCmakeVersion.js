// Pins the CMake used for every native (C++) part of the Android build.
// CMake 3.22.1 ships ninja 1.10, which cannot open paths over 260 characters on Windows; the object
// paths of react-native-gesture-handler and react-native-reanimated are longer than that. CMake 3.31
// ships ninja 1.12, which honours Windows long paths (LongPathsEnabled = 1).
//   - app/build.gradle gets `cmake { version }` for the app's own C++ build
//   - local.properties gets `cmake.dir`, which every library module (reanimated, ...) uses too
// Install the version once: Android Studio > SDK Manager > SDK Tools > CMake <version>.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { withAppBuildGradle, withDangerousMod } = require('expo/config-plugins');

const MARKER = '// withCmakeVersion';

const sdkDir = () =>
  process.env.ANDROID_HOME ||
  process.env.ANDROID_SDK_ROOT ||
  (process.platform === 'win32'
    ? path.join(process.env.LOCALAPPDATA ?? '', 'Android', 'Sdk')
    : path.join(os.homedir(), process.platform === 'darwin' ? 'Library/Android/sdk' : 'Android/Sdk'));

const withAppCmake = (config, version) =>
  withAppBuildGradle(config, cfg => {
    if (cfg.modResults.contents.includes(MARKER)) return cfg;
    cfg.modResults.contents = cfg.modResults.contents.replace(
      /\nandroid\s*\{\n/,
      `\nandroid {\n    ${MARKER}\n    externalNativeBuild {\n        cmake {\n            version "${version}"\n        }\n    }\n`,
    );
    return cfg;
  });

const withCmakeDir = (config, version) =>
  withDangerousMod(config, [
    'android',
    cfg => {
      const cmakeDir = path.join(sdkDir(), 'cmake', version);
      if (!fs.existsSync(cmakeDir)) {
        console.warn(`withCmakeVersion: CMake ${version} not found at ${cmakeDir}. Install it in the SDK Manager.`);
        return cfg;
      }
      const file = path.join(cfg.modRequest.platformProjectRoot, 'local.properties');
      const lines = (fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '')
        .split(/\r?\n/)
        .filter(l => l && !l.startsWith('cmake.dir='));
      // local.properties uses Java properties escaping: backslashes must be doubled.
      lines.push(`cmake.dir=${cmakeDir.replace(/\\/g, '\\\\').replace(/:/g, '\\:')}`);
      fs.writeFileSync(file, `${lines.join('\n')}\n`);
      return cfg;
    },
  ]);

module.exports = (config, { version }) => withCmakeDir(withAppCmake(config, version), version);
