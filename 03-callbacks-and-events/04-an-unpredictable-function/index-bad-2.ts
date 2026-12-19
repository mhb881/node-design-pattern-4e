import { readFile } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * Imagine a common scenario where we want to create an abstraction
 * that fetches the content of a file from disk and caches it for
 * faster future reads.
 */

const cache = new Map<string, unknown>();

/**
 * 下面这种做法非常糟糕，真正的核心问题在于它的不一致性（inconsistency）
 * 首次读取某个文件时，该函数是异步的；而一旦文件被缓存，它就变成了同步的
 */
function inconsistentRead(filename: string, cb: (arg: unknown) => void) {
  if (cache.has(filename)) {
    // invoked synchronously
    cb(cache.get(filename));
  } else {
    // asyncronous function
    readFile(filename, "utf-8", (_err, data) => {
      cache.set(filename, data);
      cb(data);
    });
  }
}

function createFileReader(filename: string) {
  // 监听器数组
  const listeners: Array<(value: unknown) => void> = [];

  inconsistentRead(filename, (value: unknown) => {
    for (const listener of listeners) {
      // 当读取操作完成时，调用所有监听器函数
      listener(value);
    }
  });

  return {
    onDataReady: (listener: (value: unknown) => void) =>
      // 注册监听器
      listeners.push(listener),
  };
}

// this makes sure that the `data.txt` file is relative to
// this JS file (and not the current working directory)
const fileUrl = new URL("data.txt", import.meta.url);
const filePath = fileURLToPath(fileUrl);
// 也可以用 path.join(import.meta.dirname, "data.txt")

const reader1 = createFileReader(filePath);
reader1.onDataReady((data) => {
  console.log(`First call data: ${data}`);

  // ...sometime later we try to read again from
  // the same file
  const reader2 = createFileReader(filePath);
  reader2.onDataReady((data) => {
    // this won't print because the data has been cached
    // and the previous call to `createFileReader`
    // has already invoked the callback before we have
    // the chance to add a new listener
    console.log(`Second call data: ${data}`);
  });
});
// 输出: First call data: 'hello world'
