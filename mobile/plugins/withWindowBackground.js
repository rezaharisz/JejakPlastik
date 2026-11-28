// Gives the app window a background colour (the splash green).
// Android 12+ removes the system splash about 5 s after launch even if JS has not drawn yet. In a
// debug build the JS bundle can take longer than that to arrive from Metro, and AppTheme has no
// windowBackground, so the empty window showed black in between. With this it stays green until
// the JS splash view takes over.
const { AndroidConfig, withAndroidStyles } = require('expo/config-plugins');

module.exports = (config, { color = '@color/splashscreen_background' } = {}) =>
  withAndroidStyles(config, cfg => {
    cfg.modResults = AndroidConfig.Styles.assignStylesValue(cfg.modResults, {
      add: true,
      parent: AndroidConfig.Styles.getAppThemeGroup(),
      name: 'android:windowBackground',
      value: color,
    });
    return cfg;
  });
