# Project structure and code rules

Single app with a focused structure for screens, components, hooks and shared utilities.

## Rules

1. **Atomic design.** Components live in `src/components/` under `atoms/`, `molecules/`, `organisms/` or `templates/`.
2. **Sizing** for icons, spacing, padding, radius, QR and font size comes from `Metrics`.
3. **Colors** come from `variable.color`. Brand colors are in `src/theme.js`.
4. **Text styling** comes from `labelStyles` (`<size><Color>Label<weight>`, e.g. `smallDarkLabel500`).
   Labels are generated for every size × color × weight; to add a color, add it to `LABEL_COLORS`.
5. **Check `src/utils/` first** before adding a helper.
6. **Redux** reducers are a folder with `slice.js` (state, sync actions) and `index.js` (thunks + re-export).
7. **Constants** (`src/utils/constants`) hold business values, storage keys, timing and lengths.
8. **Buttons** use `Button` from `components/atoms/Button`.
9. **Icons** come from Lucide (`lucide-react-native`), sized with `Metrics.icon`.
10. **Wording** comes from `src/i18n/locales/{id,en}.json`. Indonesian is the default. No hardcoded visible text.

## Layout

```
mobile/
  app.config.js       Flavors: APP_ENV=staging (default) | prod
  index.js            Entry -> src/App.js
  src/
    App.js            Root: fonts, language, store, navigation
    Environment.js    API url and cluster per flavor
    theme.js          Brand colors
    api/              Server calls
    assets/fonts/     Poppins
    components/       atoms, molecules, organisms, templates
    hooks/<feature>/  use<Name>Screen.js: screen logic
    i18n/             i18next setup and locales
    navigators/       RootNavigator, BottomTabNavigator, config/routes.js
    redux/            store.js and <X>Reducer/{index,slice}.js
    screens/<Name>/   index.js (default export) + styles.js
    styles/           metrics.js, variable.js, label-styles.js
    utils/            constants, converter, localstorage, wallet
```

## Components and screens

- Each component has its own folder: `<level>/<Name>/index.js` + `styles.js`, named export, added to the level's barrel `index.js`.
- A screen is `screens/<Name>/index.js` with a default export plus `styles.js`; its logic goes in `hooks/<feature>/use<Name>Screen.js`.
- To add a screen, add its name to `navigators/config/routes.js` and register it in the navigator.

## Data flow

```
Screen -> hook -> thunk (redux/<X>/index.js) -> api/ and utils/wallet
                                            -> slice action -> state -> screen
```
