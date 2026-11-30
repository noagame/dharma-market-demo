
import type { AdaptadorAlmacenamiento } from "@dharma/core";

export const webStorage: AdaptadorAlmacenamiento = {
  async getItem(key) {
    return window.localStorage.getItem(key);
  },
  async setItem(key, value) {
    window.localStorage.setItem(key, value);
  },
  async removeItem(key) {
    window.localStorage.removeItem(key);
  }
};