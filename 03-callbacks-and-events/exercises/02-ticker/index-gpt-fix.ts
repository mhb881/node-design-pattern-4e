import { EventEmitter } from "node:events";
import { performance } from "node:perf_hooks";

type TickerEvents = {
  tick: [cntTicks: number];
};

function ticker(
  duration: number,
  cb: (err: Error | null, cntTicks: number) => void,
) {
  const eventEmitter = new EventEmitter<TickerEvents>();

  const interval = 50;
  const startTime = performance.now();
  const deadline = startTime + Math.max(0, duration);

  function scheduleNext(nextTickTime: number, cntTicks: number) {
    // 下一次需要处理的时间点：下一个 tick 或最终截止时间
    const targetTime = Math.min(nextTickTime, deadline);
    const delay = Math.max(0, Math.round(targetTime - performance.now()));

    setTimeout(() => {
      const now = performance.now();

      // 处理已经到达的 tick 时间点
      while (nextTickTime <= deadline && nextTickTime <= now) {
        cntTicks++;
        eventEmitter.emit("tick", cntTicks);
        nextTickTime += interval;
      }

      // 指定时间已经过去，结束任务
      if (now >= deadline) {
        cb(null, cntTicks);
        return;
      }

      scheduleNext(nextTickTime, cntTicks);
    }, delay);
  }

  scheduleNext(startTime + interval, 0);

  return eventEmitter;
}

ticker(1000, (err, cntTicks) => {
  if (err) {
    console.error(err);
    return;
  }

  console.log(`The total number of ticks is ${cntTicks}`);
}).on("tick", (cntTicks) => {
  console.log(cntTicks);
});
