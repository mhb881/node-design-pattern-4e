import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { someFeature } = require("./someModule.cts");

console.log(someFeature);
