// biome-ignore lint/style/noNamespaceImport: needs namespace import for simplicity
import * as aModule from "./a.ts";

export let loaded: boolean = false;
export const a = aModule;

loaded = true;
