// Expo's default Metro config, plus one resolver fix.
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// @noble/hashes (scrypt for the password backup) maps its own "./crypto" to "./crypto.js" in its
// "browser" field, but only exports "./crypto". Metro then warns on every bundle ("not listed in
// the exports ... Falling back to file-based resolution") and loads crypto.js anyway. Point the
// import at that same file directly so the result is identical and the warning goes away.
const NOBLE_CRYPTO = path.join(__dirname, 'node_modules', '@noble', 'hashes', 'crypto.js');

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === '@noble/hashes/crypto' || moduleName === '@noble/hashes/crypto.js') {
    return { type: 'sourceFile', filePath: NOBLE_CRYPTO };
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
