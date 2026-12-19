// biome-ignore lint/style/noNamespaceImport: needs namespace import for simplicity
import * as aModule from "./a.ts";

export let loaded = false;
export const a = aModule;

loaded = true;
