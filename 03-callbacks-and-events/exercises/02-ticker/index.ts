import EventEmitter from "node:events";

type TickerEvents = {
  tick: [cntTicks: number];
};

function ticker(
  duration: number,
  cb: (err: Error | null, cntTicks: number) => void,
) {
  const eventEmitter = new EventEmitter<TickerEvents>();
  function tick(remaining: number, cntTicks: number) {
    // if (remaining < 50) {
    //   if (remaining > 0) {
    //     setTimeout(() => cb(null, cntTicks), remaining);
    //   } else {
    //     // 避免 duration <= 0 时的 Zalgo 问题
    //     process.nextTick(() => cb(null, cntTicks));
    //   }
    //   return;
    // }

    setTimeout(() => {
      cntTicks++;
      remaining -= 50;
      eventEmitter.emit("tick", cntTicks);

      if (remaining < 50) {
        if (remaining > 0) {
          setTimeout(() => cb(null, cntTicks), remaining);
        } else {
          cb(null, cntTicks);
        }
        return;
      }

      tick(remaining, cntTicks);
    }, 50);
  }
  // 启动定时器
  tick(duration, 0);
  return eventEmitter;
}

// 0 30 50 120
ticker(1000, (err, cntTicks) => {
  if (err) {
    console.error(err);
    return;
  }
  console.log(`The total number of ticks is ${cntTicks}`);
}).on("tick", (cntTicks) => {
  console.log(cntTicks);
});
