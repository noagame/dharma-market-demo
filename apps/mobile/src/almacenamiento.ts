
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { AdaptadorAlmacenamiento } from "@dharma/core";

export const mobileStorage: AdaptadorAlmacenamiento = {
  getItem(key) {
    return AsyncStorage.getItem(key);
  },

  setItem(key, value) {
    return AsyncStorage.setItem(key, value);
  },

  removeItem(key) {
    return AsyncStorage.removeItem(key);
  }
};
