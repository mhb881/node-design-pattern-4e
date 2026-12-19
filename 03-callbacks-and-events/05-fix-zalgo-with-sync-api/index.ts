import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const cache = new Map<string, unknown>();

function consistentReadSync(filename: string) {
  if (cache.has(filename)) {
    console.log(`Hit the cache: ${filename}`);
    return cache.get(filename);
  }

  const data = readFileSync(filename, "utf-8");
  cache.set(filename, data);
  return data;
}

const fileUrl = new URL("data.txt", import.meta.url);
const filePath = fileURLToPath(fileUrl);

console.log(consistentReadSync(filePath));
// the next call will read from the cache
console.log(consistentReadSync(filePath));
