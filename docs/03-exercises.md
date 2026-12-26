# **练习（Exercises）**

## **3.1 一个简单的事件（A Simple Event）**

修改异步版本的 `FindRegex` 类，使其在搜索/查找（find）过程开始时触发一个事件，并将输入的文件列表作为参数传递给监听器。

**提示：** 注意避免 Zalgo 问题（Zalgo Problem）。

---

### Solution

`for` 循环会逐个为文件发起异步 `readFile`，所以“搜索开始”是整个搜索任务启动的那一刻，而不是每个文件被读取时。

因为先调用 `.find()`，**之后**才用 `.on(...)` 注册监听器。

所以，如果在 `find()` 开头直接同步 `emit`，事件会在监听器绑定之前就触发并丢失——因此需要把这次 `emit` 推迟到异步执行（和 `readFile` 回调一样都在异步阶段触发）。

```ts
import EventEmitter from "node:events";
import { readFile } from "node:fs";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";

type FindRegexEvents = {
  fileread: [file: string | URL];
  found: [file: string | URL, match: string];
  startSearch: [files: ReadonlyArray<string | URL>];
  error: [err: NodeJS.ErrnoException];
};

class FindRegex extends EventEmitter<FindRegexEvents> {
  files: Array<string | URL>;
  regex: RegExp;

  constructor(regex: RegExp) {
    super();
    this.regex = regex;
    this.files = [];
  }

  addFile(file: string | URL) {
    this.files.push(file);
    return this;
  }

  find() {
    // 推迟到当前同步栈清空后/O 回调/O 回调之前执行，确保监听器已注册且早于 fileread 触发
    const filesSnapshot = [...this.files];
    process.nextTick(() => {
      this.emit("startSearch", filesSnapshot);
    });
    for (const file of this.files) {
      readFile(file, "utf-8", (err, content) => {
        if (err) {
          return this.emit("error", err);
        }
        this.emit("fileread", file);

        const match = content.match(this.regex);
        if (match) {
          for (const elem of match) {
            this.emit("found", file, elem);
          }
        }
      });
    }
    return this;
  }
}

const findRegexInstance = new FindRegex(/hello [\w.]+/);

findRegexInstance
  .addFile(new URL("fileA.txt", import.meta.url))
  .addFile(new URL("fileB.json", import.meta.url))
  .find()
  .on("startSearch", (files) => {
    const filesList: string[] = [];
    for (const file of files) {
      const fileName = basename(
        file instanceof URL ? fileURLToPath(file) : file,
      );
      filesList.push(fileName);
    }
    console.log(`Start search in files: ${filesList.join(", ")}\n`);
  })
  .on("fileread", (file) => console.log(`${file} was read\n`))
  .on("found", (file, match) =>
    console.log(`Matched "${match}" in file ${file}\n`),
  )
  .on("error", (err) => console.error(`Error emitted ${err.message}\n`));
```

---

### 补充说明

**（1）注释中对 `process.nextTick` 的描述有误**

```ts
// 推迟到下一个事件循环，确保文件读取完成
process.nextTick(() => {
  this.emit("startSearch", this.files);
});
```

这里有两个小偏差：

- **时机不是“下一个事件循环”**：`process.nextTick` 的回调会被放入 `nextTickQueue`，在**当前同步代码执行完毕后、事件循环进入下一个阶段之前**立即执行（优先级高于所有 I/O 回调和 `setImmediate`）。
- **目的不是“确保文件读取完成”**：恰恰相反，我们要确保 `startSearch` 在**同步的 `.on()` 注册完成之后、异步的 `readFile` 回调之前**触发。用 `process.nextTick` 正好能保证 `startSearch` 一定先于 `fileread` / `found` / `error`。

**（2）传出 `this.files` 时建议做浅拷贝**

目前直接传了内部数组引用 `this.files`：

- 如果外部监听器不小心修改了参数数组（比如 `files.pop()`），会直接破坏实例内部状态。
- 如果有人在 `.find()` 之后紧接着同步调用了 `.addFile()`，`nextTick` 触发时拿到的会是修改后的列表。

可以改为在 `find()` 调用瞬间做一份浅拷贝：

```ts
const filesSnapshot = [...this.files];
process.nextTick(() => {
  this.emit("startSearch", filesSnapshot);
});
```

对应事件类型也可以写成 `startSearch: [files: ReadonlyArray<string | URL>]`。

**（3）监听回调里提取文件名的小坑（仅限演示代码）**

`filePath.split("/").pop()` 对 `new URL(...)` 没问题（`file://` URL 统一用 `/`），但如果后续调用 `addFile("dir\\fileA.txt")` 传入 Windows 路径字符串，按 `/` 切分就拿不到纯文件名了。

在 Node.js 里更稳妥的写法是配合 `node:path` 和 `node:url`：

```ts
import { basename } from "node:path";
import { fileURLToPath } from "node:url";

const fileName = basename(file instanceof URL ? fileURLToPath(file) : file);
```

- `node:path` 的 `basename(p)`：返回路径 `p` 的最后一段，即文件名。例如 `basename("/a/b/c.txt")` → `"c.txt"`。
- `node:url` 的 `fileURLToPath(url)`：把一个 `file://` 协议的 URL **转成操作系统的本地文件路径**。它做三件事：去掉 `file://` 前缀、把百分号编码还原（`%20` → 空格）、在 Windows 上把 `file:///C:/dir/a.txt` 转成 `C:\dir\a.txt`（去掉开头的斜杠、恢复盘符）。

一个可选的加固写法：

```ts
import { basename, sep } from "node:path";
import { fileURLToPath } from "node:url";

function getFileName(file) {
  if (file == null) throw new TypeError("file is required");
  if (file instanceof URL) {
    if (file.protocol !== "file:") {
      throw new TypeError(`unsupported protocol: ${file.protocol}`);
    }
    return basename(fileURLToPath(file));
  }
  return basename(file);
}
```

总体来说，这是一个典型的**入参归一化（normalization）**片段：把"URL 或路径"这一联合类型收敛成统一的路径字符串，再提取文件名，常见于文件上传、日志记录、模块加载等需要展示或落盘文件名的场景。

---

## **3.2  节拍器（Ticker）**

编写一个函数，接收一个数字和一个回调函数作为参数。

该函数需要返回一个 `EventEmitter` 实例，每隔 **50 毫秒**触发一次名为 `tick` 的事件，直到从函数被调用时开始经过指定的毫秒数。

当指定的时间已经过去时，函数还需要调用回调函数，并将已经触发的 `tick` 事件总次数作为结果传递给回调函	数。

**提示：** 可以使用 `setTimeout()`，通过递归调用的方式安排下一次 `setTimeout()`。

---

### Solution

```ts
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
    if (remaining < 50) {
      if (remaining > 0) {
        setTimeout(() => cb(null, cntTicks), remaining);
      } else {
        // 避免 duration <= 0 时的 Zalgo 问题
        process.nextTick(() => cb(null, cntTicks));
      }
      return;
    }

    setTimeout(() => {
      cntTicks++;
      remaining -= 50;
      eventEmitter.emit("tick", cntTicks);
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
```

还有另一种保证全异步的方法，把下面判断剩余时间的逻辑放进 `setTimeout` 里面：

```ts
// ...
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
// ...
```

---

### 补充说明

**（1）Bug：`duration <= 0` 时踩中了 Zalgo 坑**

```ts
function tick(duration: number, cntTicks: number) {
  if (duration <= 0) {
    cb(null, cntTicks); // 同步调用！
    return;
  }
  ...
}
tick(duration, cntTicks);
```

如果调用方传入 `ticker(0, cb)` 或负数，`tick()` 在 `ticker()` 返回之前就**同步**执行了 `cb(null, 0)`；而传入 `ticker(100, cb)` 时，`cb` 是**异步**执行的。这正是第 3 章反复强调的 **Zalgo（同步/异步行为不一致）**。

如果 `cb` 里引用了 `const emitter = ticker(0, ...)` 的返回值，同步执行甚至会直接触发 `ReferenceError`。

**修复**：确保回调始终异步触发（例如在 `duration <= 0` 分支用 `process.nextTick(() => cb(null, cntTicks))`）。

**（2）Bug：`duration` 不是 50 的整数倍时会“超时多跳”**

用 `ticker(120, cb)` 走一遍你的逻辑：

- `t = 0ms`：`duration = 120` → 预约 50ms 后执行
- `t = 50ms`：第 1 次 `tick`，传入 `70` → 预约 50ms 后执行
- `t = 100ms`：第 2 次 `tick`，传入 `20` → `20 <= 0` 为 `false`，**又预约了 50ms**
- `t = 150ms`：在 **150ms** 时触发了第 3 次 `tick` 并调用 `cb(null, 3)`

同理，`ticker(30, cb)` 会在 50ms 时触发 1 次 `tick`——明明只要求运行 30ms，却在超时后多触发了一次事件。

**修复思路**：

- 每次预约下一次 `tick` 前，判断剩余时间是否 **至少还有 50ms**（`remaining >= 50`）；
- 如果剩余时间不足 50ms（例如还剩 `20ms`），不再触发 `tick`，而是等剩下的 `remaining` 毫秒过去后再调用 `cb`（或者若刚好为 `0`，直接调用 `cb`）。
- *进阶提示*：`setTimeout(fn, 50)` 的延迟只是“至少 50ms”，多次递归会有累积漂移。如果追求更贴近真实流逝时间，也可以用 `const endTime = Date.now() + duration` 来计算剩余时间 `endTime - Date.now()`。

---

### GPT的优化

改进实现：根据实际经过的时间判断

```ts
import { EventEmitter } from "node:events";
import { performance } from "node:perf_hooks";

function ticker(
  duration: number,
  cb: (err: Error | null, cntTicks: number) => void,
): EventEmitter {
  const eventEmitter = new EventEmitter();

  const interval = 50;
  const startTime = performance.now();
  const deadline = startTime + Math.max(0, duration);

  function scheduleNext(nextTickTime: number, cntTicks: number) {
    // 下一次需要处理的时间点：下一个 tick 或最终截止时间
    const targetTime = Math.min(nextTickTime, deadline);
    const delay = Math.max(0, targetTime - performance.now());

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

ticker(10000, (err, cntTicks) => {
  if (err) {
    console.error(err);
    return;
  }

  console.log(`The total number of ticks is ${cntTicks}`);
}).on("tick", (cntTicks) => {
  console.log(cntTicks);
});
```

执行流程（以 duration = 10000 为例）

1. 创建 `EventEmitter` 实例，记录起始时间 `startTime = performance.now()`，并计算截止时间 `deadline = startTime + 10000`（负数或非有限数会被钳制为 `0`）。
2. 调用 `scheduleNext(startTime + 50, 0)`，预约第 1 个 `tick` 在 50 ms 后触发，而不是同步立即触发。
3. `scheduleNext` 取 `nextTickTime` 与 `deadline` 的较小值作为 `targetTime`，再换算出距今需要等待的相对时长 `delay`，交给 `setTimeout` 挂起。
4. 定时器回调执行时：
   - 获取当前时间快照 `now`，通过 `while` 循环将所有已到期的 `tick` 逐个触发，同时递增 `cntTicks` 并将 `nextTickTime` 向后推进 50 ms；
   - 若 `now >= deadline`，说明总时长已到，调用 `cb(null, cntTicks)` 并终止递归；
   - 否则继续调用 `scheduleNext(nextTickTime, cntTicks)` 调度下一轮。
5. `ticker()` 同步返回 `eventEmitter`，调用方紧接着通过 `.on("tick", ...)` 注册监听器。因为所有事件和回调都在 `setTimeout` 中异步触发，不存在 Zalgo 问题，也不会漏掉首次事件。

在事件循环无阻塞的情况下，`tick` 会落在 `startTime + 50`、`+ 100`、……、`+ 10000`（含右端点），共触发 200 次，最后输出 `The total number of ticks is 200`。

这里主要有三个值得理解的地方：

**第一，使用** `performance.now()` **记录时间。**

`performance.now()` 提供高精度单调时钟，只随时间单向递增，不受系统校时或时区调整影响，适合测量时间间隔。任务边界直接由绝对时间定义：
$$
 deadline = startTime + duration 
$$
后续只需将当前时间 `now` 与 `deadline` 比较，就能判断任务是否结束。

**第二，使用** `nextTickTime` **确定下一次事件的目标时间。**

每次触发 `tick` 后，将目标时间向后推进 50 毫秒：
$$
 nextTickTime = nextTickTime + 50 
$$
这样计算的是相对于开始时间的预定触发时刻，而不是简单地将剩余时间减去 50。

由于每次等待时长都由 `targetTime - performance.now()` 动态计算，即使某一轮 `setTimeout` 晚醒了几毫秒，下一轮也会自动缩短等待时间，把节奏拉回最初的时间网格，不会把误差越滚越大。

**第三，**`Math.min()` **保证不会把下一次定时器安排到截止时间之后。**

```ts
const targetTime = Math.min(nextTickTime, deadline);
```

当 `duration` 不是 50 的整数倍时，这行代码能保证最后一次定时器精准落在 `deadline`，而不是多等一个完整周期。例如 `duration = 75` 时：

- **50 ms**：触发第 1 个 `tick`，`nextTickTime` 推进到 100 ms；
- **下一轮调度**：`Math.min(100, 75) = 75`，只再等待 25 ms；
- **75 ms**：到达 `deadline`，直接调用回调函数，不会在 100 ms 额外触发第 2 个 `tick`。

**第四，`nextTickTime <= now` 到底在拦什么**

这个 `while` 实现的是**补发（catch-up）机制**：把从上次定时器唤醒到当前时刻，所有已经到达预定触发时间、但尚未触发的 `tick` 事件逐个补发。

既然是补发已经到期的事件，判断标准就应该是：**这个事件的预定触发时间是否小于或等于当前时间？**

因为 `setTimeout()` 的回调可能晚于预定时间执行。例如，事件循环繁忙、同步任务阻塞或 GC 停顿，都可能导致定时器回调延迟。此时，回调中获取的 `now` 就会晚于原本预定的 `targetTime`。

循环需要知道补发到哪个时间点为止，这个边界就是 `now`。假设：

- `interval = 50`
- `duration = 10000`
- `deadline = 10000`（假设开始时间为 0）
- 某一轮 `nextTickTime = 1000`
- 由于事件循环阻塞 300 ms，定时器回调直到 `now = 1300` 才执行。

**有 `nextTickTime <= now`（正确行为）**：

| 迭代 | `nextTickTime` | 是否 ≤ `now`（1300） | 动作              |
| ---- | -------------- | -------------------- | ----------------- |
| 1    | 1000           | 是                   | emit 第 1 个 tick |
| 2    | 1050           | 是                   | emit              |
| 3    | 1100           | 是                   | emit              |
| 4    | 1150           | 是                   | emit              |
| 5    | 1200           | 是                   | emit              |
| 6    | 1250           | 是                   | emit              |
| 7    | 1300           | 是                   | emit              |
| 8    | 1350           | 否                   | 退出循环          |

一共补发 7 个 `tick`。

此时 `nextTickTime` 已经推进到 1350，下一次调用 `scheduleNext()` 时：

```typescript
const targetTime = Math.min(nextTickTime, deadline);
// Math.min(1350, 10000) = 1350

const delay = Math.max(0, targetTime - performance.now());
// 约为 50 ms
```

因此，下一次定时器将继续瞄准 1350 ms 这个预定时间点，恢复原有的时间基准。

这里需要注意：7 个事件是在当前回调中连续补发的，它们的实际执行时刻非常接近，并没有重新按照每隔 50 ms 的间隔逐个执行。

**如果去掉 `nextTickTime <= now`（只保留 `nextTickTime <= deadline`）**，循环将从 1000 一直执行到 10000，因为所有这些时间点都满足：`nextTickTime <= deadline`

总共触发：$\frac{10000-1000}{50}+1=181$ 。也就是说，原本应该分布在接下来 9 秒内的 181 个 `tick`，会在当前这一次定时器回调中连续触发。

后果包括：

- **提前触发未来事件**：大量本应在未来发生的 `tick` 被提前执行，破坏了每隔 50 ms 触发一次的时间语义。
- **计数与实际经过时间脱钩**：`cntTicks` 已经包含未来时间点对应的事件。尽管任务实际上才经过 1300 ms，计数却已经增长到了最终应有的总次数。
- **失去正常的调度节奏**：事件监听器会在短时间内连续执行。如果监听器包含复杂计算、日志处理等操作，可能造成明显的执行压力。

此外，这时 `nextTickTime` 已经变成 10050，下一次调用 `scheduleNext()`：

```typescript
const targetTime = Math.min(10050, 10000);
// 10000
```

因此，程序会安排一个指向截止时间 10000 ms 的定时器，而不是等待到 10050 ms。从 1300 ms 到 10000 ms，名义上还需要等待：$10000-1300=8700\text{ ms}$。 这段时间内，虽然 `tick` 已经全部提前触发，回调函数仍然要等到截止时间到达后才能执行。

回到原始代码：

```typescript
while (
  nextTickTime <= deadline &&
  nextTickTime <= now
) {
  cntTicks++;
  eventEmitter.emit("tick", cntTicks);
  nextTickTime += interval;
}
```

实际上，两个条件分别约束了不同的时间边界：

| 条件                       | 职责         | 防止的问题                 |
| -------------------------- | ------------ | -------------------------- |
| `nextTickTime <= deadline` | 任务时间边界 | 触发超出任务持续时间的事件 |
| `nextTickTime <= now`      | 当前时间边界 | 提前触发尚未到期的事件     |

因此，**`nextTickTime <= now` 是限制补发范围的关键条件，而 `nextTickTime <= deadline` 则限制任务允许产生事件的时间范围。两者共同决定 `while` 循环何时结束。**

还有一个容易忽略的细节：这里的 `now` 是进入定时器回调时获取的一次时间快照，并不是每次循环都会重新读取的时间。这样做可以明确本轮补发的时间边界；如果补发过程本身耗时较长，新到期的事件会在下一轮定时器回调中继续处理。

---

## **3.3 一个简单的修改（A Simple Modification）**

修改练习 3.2 中实现的函数，使其在函数调用后**立即触发一次** `tick` **事件**。

---

## **3.4 错误处理实践（Playing with Errors）**

修改练习 3.3 中实现的函数，使其在每次触发 `tick` 事件时（包括练习 3.3 中添加的首次立即触发的事件），检查当前时间戳：如果触发事件时的时间戳能够被 **5 整除**，就产生一个错误。

使用**回调函数和 EventEmitter** 两种方式传递这个错误。

**提示：**

- 使用 `Date.now()` 获取当前时间戳。
- 使用取余运算符（`%`）检查时间戳是否能够被 5 整除。

---

## **3.5 磁盘空间占用查找器（Disk Bloat Finder）**

创建一个函数，接收本地文件系统中某个文件夹的路径，并找出该文件夹中**体积最大的文件**。

作为进阶要求，可以进一步增强这个函数，使其能够递归搜索所有子文件夹。

**提示：**

可以使用 Node.js 的 `node:fs` 模块完成这项任务，具体可以使用以下函数：

- `stat()`：判断指定路径是目录还是文件，并获取文件的字节大小。
- `readdir()`：列出指定目录中的内容。





