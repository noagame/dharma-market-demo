import { createDharmaStore } from "@dharma/core";
import { webStorage } from "./almacenamiento";

export const useDharmaStore = createDharmaStore(webStorage);