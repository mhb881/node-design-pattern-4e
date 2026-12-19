import { readFile } from "node:fs";

/**
 * 这个例子的教学点：recursiveNextTick 通过 process.nextTick
 * 递归地不断往微任务队列里塞任务。
 * 由于 nextTick 队列在当前事件循环阶段结束前会一直被清空，
 * 这 1000 次递归会让事件循环始终忙于处理 nextTick 回调，
 * 导致上面 readFile 的 I/O 完成回调（本应在 I/O 阶段被调用）一直得不到执行——
 * 这就是「I/O 饥饿」（IO starvation），
 * 也是上一例 06 用 process.nextTick 修复 Zalgo 时
 * 要注意的副作用：不能无节制地递归调度 nextTick。
 */

const filePath = new URL("data.txt", import.meta.url);
readFile(filePath, "utf8", (_err, data) => {
  console.log(`Data from file: ${data}`);
});

let scheduledNextTicks = 0;
function recursiveNextTick() {
  if (scheduledNextTicks++ >= 1000) {
    return;
  }
  console.log("Keeping the event loop busy");
  process.nextTick(() => recursiveNextTick());
}
recursiveNextTick();
