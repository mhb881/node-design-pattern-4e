"use strict";

async function main() {
  const { someFeature } = await import("./someModule.mts");
  console.log(someFeature);
}

main();
