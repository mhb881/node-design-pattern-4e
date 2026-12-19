"use strict";

async function main() {
  const { loadData } = await import("./nobel.ts");
  console.log(await loadData());
}

main();
