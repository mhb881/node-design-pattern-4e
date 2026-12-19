function addAsync(a: number, b: number, cb: (num: number) => void) {
  setTimeout(() => cb(a + b), 0);
}

console.log("before"); // 1
addAsync(1, 2, (result) => console.log(`Result: ${result}`)); // 2
console.log("after"); // 3
