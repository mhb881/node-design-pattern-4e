import { readFile } from "node:fs";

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
