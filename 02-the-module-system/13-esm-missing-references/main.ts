import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

// @ts-ignore `exports` is a CommonJS-only global and is missing in ESM
// console.log(exports);

console.log(import.meta.filename);
console.log(import.meta.dirname);

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
console.log(__filename);
console.log(__dirname);
