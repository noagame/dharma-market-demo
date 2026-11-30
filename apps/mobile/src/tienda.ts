import { createDharmaStore } from "@dharma/core";
import { mobileStorage } from "./almacenamiento";

export const useDharmaStore = createDharmaStore(mobileStorage);