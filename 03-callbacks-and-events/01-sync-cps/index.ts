function add(a: number, b: number) {
  return a + b;
}

function addCps(a: number, b: number, cb: (num: number) => void) {
  cb(add(a, b));
}

console.log("before"); // 1
addCps(1, 2, (result) => console.log(`Result: ${result}`)); // 2
console.log("after"); // 3
