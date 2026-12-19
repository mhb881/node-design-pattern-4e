import { readFile } from "node:fs";

/**
 * 关键区别只有一处——consistentReadAsync 的缓存命中分支。
 * 这里用 process.nextTick 把回调推迟到当前事件循环 tick 结束之后再执行，
 * 从而让函数无论缓存是否命中都始终是异步的
 */

const cache = new Map<string | URL, unknown>();

function consistentReadAsync(
  filename: string | URL,
  callback: (arg: unknown) => void,
) {
  if (cache.has(filename)) {
    // deferred callback invocation
    process.nextTick(() => callback(cache.get(filename)));
  } else {
    // asynchronous function
    readFile(filename, "utf8", (_err, data) => {
      cache.set(filename, data);
      callback(data);
    });
  }
}

function createFileReader(filename: string | URL) {
  const listeners: Array<(value: unknown) => void> = [];
  consistentReadAsync(filename, (value: unknown) => {
    for (const listener of listeners) {
      listener(value);
    }
  });

  return {
    onDataReady: (listener: (value: unknown) => void) =>
      listeners.push(listener),
  };
}

const filename = new URL("data.txt", import.meta.url);
const reader1 = createFileReader(filename);
reader1.onDataReady((data) => {
  console.log(`First call data: ${data}`);

  // ...sometime later we try to read again from
  // the same file
  const reader2 = createFileReader(filename);
  reader2.onDataReady((data) => {
    console.log(`Second call data: ${data}`);
  });
});
