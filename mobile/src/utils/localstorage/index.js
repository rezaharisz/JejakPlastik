import AsyncStorage from '@react-native-async-storage/async-storage';

export const storeData = async (key, value) => {
  await AsyncStorage.setItem(key, JSON.stringify(value));
};

export const getData = async key => {
  const raw = await AsyncStorage.getItem(key);
  return raw == null ? null : JSON.parse(raw);
};

export const removeData = key => AsyncStorage.removeItem(key);
