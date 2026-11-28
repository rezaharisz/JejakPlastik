import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';
import { getData, storeData } from '../utils/localstorage';
import constants from '../utils/constants';
import id from './locales/id.json';
import en from './locales/en.json';

// Indonesian is the default; English is the fallback for missing keys.
export const SUPPORTED_LANGUAGES = ['id', 'en'];
const DEFAULT_LANGUAGE = 'id';

i18n.use(initReactI18next).init({
  resources: { id: { translation: id }, en: { translation: en } },
  lng: DEFAULT_LANGUAGE,
  fallbackLng: 'en',
  initAsync: false,
  returnEmptyString: false,
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
});

export const initLanguage = async () => {
  const saved = await getData(constants.storageKey.appLanguage);
  const device = getLocales()[0]?.languageCode;
  const code = saved ?? (SUPPORTED_LANGUAGES.includes(device) ? device : DEFAULT_LANGUAGE);
  await i18n.changeLanguage(code);
};

export const setLanguage = async code => {
  await storeData(constants.storageKey.appLanguage, code);
  await i18n.changeLanguage(code);
};

export default i18n;
