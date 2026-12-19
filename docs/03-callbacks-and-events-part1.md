# 回调与事件（Callbacks and Events）

在**同步编程（synchronous programming）**中，我们通常把代码看作一连串按顺序执行（consecutive）的步骤，它们协同完成某个特定任务。每一步操作都是**阻塞的（blocking）**，也就是说，必须等前一个任务彻底完成，下一个任务才能开始。这种方式写出的代码直观明了，易于阅读、理解和调试。

而异步编程的运作方式截然不同。某些操作（例如读取文件或发起网络请求）会在"后台"运行。当我们发起一个异步操作时，即便前一个任务尚未完成，下一条指令也会立即执行。

在这种情况下，我们需要一种机制，**在异步操作完成时收到通知，以便拿着操作结果继续后续的执行流程**。

在 Node.js 中，处理这一问题最基础的方式就是**回调函数（callbacks）**——也就是在异步操作完成后，由运行时自动调用的函数。

**回调函数是构建其他所有异步机制的基石**。没有回调，就不会有 **Promise**，自然也不会有 **`async/await`**。此外，流（streams）和事件也同样依赖于回调。**正因如此，透彻理解回调的工作原理至关重要**。

在现代 JavaScript 和 Node.js 开发中，人们很容易误以为回调和事件触发器（event emitters）已经过时甚至被淘汰了，但事实远非如此。真正掌握**回调和事件触发器**，是理解 Promise 与 `async/await` 底层运作机制的前提。所以，千万不要跳过这一章——它是你精通 JavaScript 和 Node.js 异步编程的关键第一步！

在本章中，你将深入探索 Node.js 的**回调模式（Callback pattern）**，并切身体会在实践中编写异步代码究竟意味着什么。我们会逐一讲解相关的惯例、常见模式以及容易踩到的坑。学完本章后，你将对回调模式的基础知识形成扎实的掌握。

同时，你还会接触到与回调模式紧密相关的**观察者模式（Observer pattern）**。在 Node.js 中，观察者模式以 **`EventEmitter`** 为代表，它利用回调来处理多种不同类型的事件，是 Node.js 编程中使用最广泛的组件之一。

概括来说，本章将涵盖以下内容：

* **回调模式（The Callback pattern）**：它的工作原理、Node.js 中的使用惯例，以及如何应对最常见的陷阱。
* **观察者模式（The Observer pattern）**：如何在 Node.js 中使用 `EventEmitter` 类来实现它。
* **对比与结合**：将 `EventEmitter` 与回调函数进行对比，并探讨如何将两者结合起来以兼得其利。

---

## 回调模式（The Callback pattern）

回调函数是 Reactor 模式（Reactor pattern）中**处理程序（handlers）**的具体体现——这一机制（我们在第 1 章《The Node.js Platform》中介绍过）正是 Node.js 架构的核心组成部分。

回调函数可以定义为：被触发用于处理某项操作结果的函数——这正是我们在处理异步任务时所需要的。在异步上下文中，回调函数取代了只能在同步环境下生效的传统 `return` 语句。

JavaScript 尤其适合使用回调，因为函数在其中属于**一等对象（first-class objects）**。这使得函数可以轻松地赋值给变量、作为参数传递、从其他函数返回，或是存储在数据结构中。

多年来，回调函数在塑造 Node.js 独特的编程风格方面发挥了关键作用。尽管在现代面向用户的代码中，回调的使用热度有所下降，但它们依然是 Node.js 和 JavaScript 生态中基础且不可或缺的组成部分。

事实上，回调是构建 Promises 和 Async/Await 的基石，要真正理解这些更高层次的抽象并正确使用它们，离不开对回调的掌握。

此外，本章及后续章节将要探讨的许多进阶技术，也都需要对回调有扎实的理解。正因如此，本书选择从回调的视角切入，开启我们对**异步模式**的探索。

**闭包（closures）**也是回调函数的理想搭档。**闭包允许函数保留对其创建时所处环境的访问权，从而确保无论回调最终在何时、何地被调用，该异步操作的上下文都能得以完整保留**。

> [!tip]
>
> 如果需要重温闭包的知识，可以参考 MDN Web Docs 上的这篇文章：[nodejsdp.link/mdn-closures](https://nodejsdp.link/mdn-closures)。

在本节中，我们将深入探讨这种依赖回调函数而非传统 `return` 语句的编程风格。

---

### 连续传递风格（The continuation-passing style）

在 JavaScript（因此也包括 Node.js）中，回调函数是作为参数传递给函数 `f` 的函数。当 `f` 执行完毕时，这个回调函数最终会被调用，并接收该操作的结果。

在**函数式编程（functional programming）**中，这种传递结果的方式称为**连续传递风格（continuation-passing style，CPS）**。

这是一个通用概念，并不一定与异步操作绑定。实际上，**它仅仅表示结果不是直接返回给调用方，而是通过传递给另一个函数（即回调函数）来向外传递**。

#### 同步 CPS（Synchronous CPS）

为了阐明这一概念，我们先从一个简单的同步函数入手：

```js
function add(a, b) {
  return a + b
}
```

这里没什么花哨的，就是一个简单的加法函数，接收两个数字并返回它们的和。**结果通过 `return` 语句返回给调用方**。

这种做法称为**直接风格（direct style）**，也是大多数编程语言（包括 JavaScript）在同步编程中最常见的结果返回方式。

现在，我们来看看采用连续传递风格（CPS）编写的等价函数：

```js
function addCps(a, b, callback) {
  callback(a + b)
}
```

将 `addCps()` 与前面的 `add()` 对比，可以看出两个主要区别：

* `addCps()` 多接收一个参数：一个回调函数。
* `addCps()` 没有使用 `return` 语句，而是**通过调用回调函数并将运算结果（`a + b`）作为参数传入，来向外传递操作结果**。

`addCps()` 是一个**同步 CPS 函数**。它依然是同步的，因为在其执行过程中并没有发生任何异步操作。一旦调用 `addCps()`，就会计算 `a + b` 并**立即调用回调函数**。

此外，**只有当回调函数执行完毕，`addCps()` 才算完成执行**。

从更宽泛的角度看，CPS 的核心思想是：**在调用某个函数的同时传入一个回调函数，待计算完成后，再带着结果去调用这个回调函数**。

> when we call a function, we also pass a callback function. Once the computation is finished, the callback is invoked with the result.

从某种意义上说，我们是在告诉这个函数：**干完活后，"把球传给"回调函数**。

在这个具体例子中，由于操作是同步的，回调函数会被立即调用。我们通过一段代码来进一步说明：

```js
console.log('before') // 1
addCps(1, 2, result => console.log(`Result: ${result}`)) // 2
console.log('after') // 3
```

上面的代码会输出以下内容：

```text
before
Result: 3
after
```

我们来拆解一下这段输出：

1. 第一行代码执行了一次同步调用，向标准输出（standard output）打印单词 `before`。
2. 第二行调用了 `addCps()`，并传入了 `1`、`2` 以及一个回调函数。这个回调是一个内联定义的箭头函数。回头看 `addCps()` 的实现可以发现，回调函数会立即被调用，并接收到前两个参数相加的结果（`1 + 2 = 3`）。因此，回调函数体打印出字符串 `Result: 3`。
3. 最后一行则只是简单地打印单词 `after`。

看到这里，你可能还不是百分之百确信上面发生的一切都是同步的。比如，你可能会纳闷：**我们怎么知道 `console.log()` 是一个同步函数**？

这个问题提得很有道理。查阅该函数的官方文档确实能给出答案，但总体而言，随着我们接触越来越多同步和异步函数，大家会逐渐学会识别常见的模式与惯用法，并培养出一种直觉，能够判断代码何时是同步执行、何时是异步执行。

那么，接下来就来看看**异步 CPS** 是如何运作的。

---

#### 异步 CPS（Asynchronous CPS）

现在，我们来看看 `addCps()` 的另一种异步实现方式，不妨称之为 `addAsync()`：

```js
function addAsync(a, b, callback) {
  setTimeout(() => callback(a + b), 100)
}
```

在这个例子中，我们利用 `setTimeout()` 引入了一段人为延迟来模拟异步行为。

`setTimeout()` 会在事件队列（event queue）中调度一个任务，使其在指定的毫秒数之后运行，因此这是一个异步操作。

尽管这只是一个用来演示该模式的简单示例，但你可以联想到真实世界中的类似场景：函数在执行运算前需要先获取外部数据，例如一个货币换算函数，在换算之前必须先拉取最新的汇率。

> [!tip]
>
> 我们刚刚了解到 `setTimeout()` 是一个异步函数，而通过调用它，我们也把 `addAsync()` 变成了一个异步函数。
>
> 异步函数通常是通过组合更底层的异步函数构建而成的，例如 `setTimeout()`、`setInterval()`、`setImmediate()`、`process.nextTick()`、`fetch()`、`http.request()` 等。
>
> 查阅这些函数的文档就能确认它们的异步特性；但作为一条通用经验，只要涉及定时器，或者需要等待输入/输出操作完成（如读取文件或发起 HTTP 请求），我们往往就会遇到某种形式的异步抽象。

下面我们试着调用 `addAsync()`，观察操作的执行顺序发生了怎样的变化：

```js
console.log('before')
addAsync(1, 2, result => console.log(`Result: ${result}`))
console.log('after')
```

上面的代码会输出以下内容：

```text
before
after
Result: 3
```

由于 `setTimeout()` 触发的是一个异步操作，**它不会等待回调执行完毕，而是立即返回，将控制权交还给 `addAsync()`，再由 `addAsync()` 交还给调用方**。

这一特性在 Node.js 中至关重要：一旦异步请求发出，控制权就会立刻回到**事件循环（event loop）**，从而让事件循环能够继续处理队列中的新事件。

![image-20261219012248170](./03-callbacks-and-events-part1.assets/image-20261219012248170.png)

> 图 3.1：异步函数调用的控制流
>

图 3.1 逐步展示了这段代码的执行过程：

1. **执行 `console.log('before')`**：在控制台打印消息 `before`。
2. **执行 `addAsync()`**：控制权移交给 `addAsync()` 函数，并传入两个参数和一个回调函数。
3. **调用 `setTimeout()`**：在 `addAsync()` 内部，`setTimeout()` 调度该回调函数在指定延迟（此处为 100 毫秒）后执行。
4. **控制权从 `setTimeout()` 返回给 `addAsync()`**：因为 `setTimeout()` 是异步的，它不会等待延迟结束就立即交还控制权。
5. **控制权返回给调用方函数**：由于 `setTimeout()` 是 `addAsync()` 中的最后一条（也是唯一一条）指令，`addAsync()` 随即返回。控制权进入下一行代码 `console.log('after')`，并立即执行，打印出 `after`。
6. **控制权交还事件循环**：此时已没有更多指令需要执行，控制权回到事件循环。事件循环知道当前仍有待处理的任务（即与 `setTimeout()` 调用关联的定时器），因此会等待该异步操作完成。
7. **异步任务完成**：100 毫秒超时结束后，传给 `setTimeout()` 的回调函数被调用。
8. **回调函数开始执行**，并接收表达式 `a + b` 的计算结果作为参数。
9. **调用 `console.log('Result: ${result}')`**：这是所传入回调函数的函数体。由于我们将参数命名为 `result`，这里会在控制台打印出"Result: 3"（因为 `a` 为 `1`，`b` 为 `2`）。
10. **控制权返回事件循环**：回调函数执行完毕后，控制权再次交还给事件循环；此时事件循环已准备好处理其他待执行任务，若无其他任务，程序则退出。

> [!note]
>
> 因为 `setTimeout` 是向事件队列里面调度一个任务，所以控制权得回到事件循环才能处理这个任务，而回到事件循环则需要 `addAsync` 函数调度完成。
>
> 例如：
>
> ```ts
> function addAsync(a: number, b: number, cb: (num: number) => void) {
>   setTimeout(() => cb(a + b), 0);
> }
> 
> console.log("before"); // 1
> addAsync(1, 2, (result) => console.log(`Result: ${result}`)); // 2
> console.log("after"); // 3
> ```
>
> 其结果还是：
>
> ```
> before
> after
> Result: 3
> ```

需要**着重强调**的是：**当回调函数被执行时，它是从一个全新的调用栈（call stack）开始的，且起点正是事件循环**。

这正是 JavaScript 大放异彩的地方——借助**闭包**，即使回调函数在稍后的时间点或代码的其他位置被调用，也能轻松**保留原始调用方的上下文**。

正如本章后面的示例所展示的，这使得异步 CPS 成为一种极为高效的编程风格。

> [!note]
>
> **调用栈**是 JavaScript **解释器用来追踪执行上下文（execution context）的机制**，它让解释器能够清楚程序当前运行到了哪里、正在执行哪些函数。
>
> 每当调用一个函数时，该函数就会被压入调用栈；如果它又调用了另一个函数，后者同样会被压入栈中。一旦某个函数执行完毕，它就会从栈中弹出，解释器随之回到上一层继续执行。
>
> 当回调函数通过事件循环触发执行时，它会以一个全新的调用栈启动——这种干净的执行上下文，正是 JavaScript 异步行为的基石。
>
> 闭包使得保留原始上下文成为可能，**确保回调函数最终运行时依然能够访问相关的数据和变量**。这种保留上下文的能力，让闭包成为连续传递风格编程（CPS）中不可或缺的一环——因为在 CPS 中，函数作为参数传递并在稍后（往往是异步地）执行。闭包恰好架起了桥梁，弥合了调用栈的短暂性与回调函数对持久化数据的需求之间的鸿沟。

---

#### 非 CPS 回调✨

在很多情况下，只要看到回调函数，我们就会想当然地认为该函数是异步的，或者采用了 CPS，但事实并非总是如此。以数组的 `map()` 方法为例：

```js
const result = [1, 5, 7].map(element => element - 1)
console.log(result) // [0, 4, 6]
```

在这里，**回调函数仅仅用来遍历数组元素，而不是用于处理整个操作的结果**。实际上，操作结果是通过**直接风格**同步返回的。

**非 CPS 回调**与 **CPS 回调**在语法上没有任何区别，正因如此，**API 文档中应当明确说明回调函数的预期用途**。

在下一节中，我们将深入探讨回调函数中最常见的陷阱之一——这是每位 Node.js 开发者都必须留意的。

---

### 同步还是异步？

前面我们已经看到，函数究竟是同步还是异步，会让指令的执行顺序发生根本性的变化。这会对整个应用的执行流程产生深远影响，既关乎正确性，也关乎效率。下面我们就来分析这两种范式（paradigms）及其潜在陷阱。

总体而言，最需要避免的就是让 API 的性质显得不一致或含糊不清，因为这会引发一系列极难察觉、也极难复现的问题。为了展开分析，我们以一个**行为不一致的异步函数**为例。

#### 编写一个行为不一致的函数（Writing an inconsistent function）✨

最危险的情况之一，就是**某个 API 在某些条件下表现为同步，在另一些条件下却表现为异步**。

设想一个常见场景：**我们需要构建一个抽象层，从磁盘读取文件内容并将其缓存起来，以便后续更快地读取**。下面是一种可能的实现（但存在缺陷）：

```js
import { readFile } from 'node:fs'

const cache = new Map()

function inconsistentRead(filename, cb) {
  if (cache.has(filename)) {
    // invoked synchronously
    cb(cache.get(filename))
  } else {
    // asynchronous function
    readFile(filename, 'utf8', (_err, data) => {
      cache.set(filename, data)
      cb(data)
    })
  }
}
```

这个函数使用 `cache` 变量来存储文件内容。

它只是一个非常基础的示例，本身存在几个固有问题——缺少错误处理（例如读取文件失败时该怎么办），而且缓存逻辑也有很大的改进空间（在第 11 章《Advanced Recipes》中，你会学到如何正确处理异步缓存）。

不过，真正的核心问题在于它的**不一致性（inconsistency）**：首次读取某个文件时，该函数是异步的；而一旦文件被缓存，它就变成了同步的。**这种不可预测的行为会引发意料之外的问题，简直是滋生各种混乱的温床**！

接下来，我们看看这种做法究竟会把事情搞得多糟糕！

---

#### 释放 Zalgo（Unleashing Zalgo）

现在，我们来看看使用行为不一致的函数——即某些调用表现为同步、另一些调用表现为异步的函数（例如前面定义的 `inconsistentRead()`）——会如何以隐蔽且不易察觉的方式破坏应用。

下面这个例子就展示了一种意想不到的副作用：

```js
function createFileReader(filename) {
  const listeners = []
  inconsistentRead(filename, (value) => {
    for (const listener of listeners) {
      listener(value)
    }
  })
  return {
    onDataReady: listener => listeners.push(listener)
  }
}
```

调用上述函数时，它会创建一个充当**通知器（notifier）**的新对象，允许我们为**一次文件读取操作**注册多个**监听器（listeners）**。当读取操作完成且数据就绪时，**所有监听器都会被一并调用**。

该函数内部正是借助前面的 `inconsistentRead()` 来实现这一功能的。

下面来看看如何使用 `createFileReader()` 读取当前工作目录下的 `data.txt` 文件（其内容为文本 `some data`）：

```js
// this makes sure that the `data.txt` file is relative to
// this JS file (and not the current working directory)
const filePathUrlObj = new URL("data.txt", import.meta.url);
const filePath = fileURLToPath(filePathUrlObj);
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
```

上述代码会输出以下内容：

```text
First call data: some data
```

……仅此而已！第二个 `console.log()` 去哪儿了？为什么输出里看不到它？我们来仔细梳理一下代码，找出原因：

* 创建 `reader1` 时，由于还没有针对 `data.txt` 的缓存结果，`inconsistentRead()` 表现为**异步**。这意味着**任何 `onDataReady` 监听器都会在事件循环的后续周期中才被调用，因此我们有充足的时间去注册监听器**。
* 调用 `readFile(...)` 不等于回调立刻执行。`readFile` 只是发起任务，随后代码继续往下走；即使文件很小、很快读完，它的完成回调也不会插到当前同步代码中间。或者说，需要等这一个周期的事件循环走完同步代码之后，下一个周期的事件循环才会处理异步事件。
* 随后，`reader2` 是在事件循环的另一个周期中创建的，此时 `data.txt` 的缓存已经存在。在这种情况下，内部对 `inconsistentRead()` 的调用会变为**同步**，其回调函数会立即执行，也就是说 `reader2` 的所有监听器也会被同步触发。然而，我们是在创建 `reader2` **之后**才注册监听器的，**因此这个监听器永远不会被调用**。

`inconsistentRead()` 的回调行为极其不可预测，因为它取决于多种因素，例如调用频率、传入的文件名，以及加载文件所需的耗时。

这种不一致的行为在真实应用中会引发极难定位、也极难复现的 bug。试想一下，如果在一个可能同时存在大量**并发请求（concurrent requests）**的 Web 服务器中使用了类似的函数，你会看到其中一部分请求莫名其妙地**挂起（hanging）**，既找不到明显原因，日志里也看不到任何报错。

npm 的创建者、前 Node.js 项目负责人 Isaac Z. Schlueter 曾在一篇博客文章中，将使用这类不可预测的函数比作**释放 Zalgo（unleashing Zalgo）**。

Zalgo 是一个互联网传说中的恐怖存在，据说会带来混乱、疯狂甚至世界末日。如果你此前没听说过 Zalgo，不妨去查一下——绝对值得一读！

> [!tip]
>
> 你可以在这里阅读 Isaac Z. Schlueter 的原始博文：[nodejsdp.link/unleashing-zalgo](https://nodejsdp.link/unleashing-zalgo)。

---

#### 使用同步 API（Using synchronous APIs）

从"释放 Zalgo"的例子中，我们必须吸取一条教训：**一个 API 必须明确界定自身的性质——要么是同步的，要么是异步的**，将两者混用只会招致各种麻烦。

修复 `inconsistentRead()` 的一种方式，是**将其改造成完全同步的函数**。在 Node.js 中这完全可行，因为大多数基础 I/O 操作都提供了对应的同步 API。

例如，我们可以用 `readFileSync()` 来替代它的异步版本。修改后的代码如下：

```js
import { readFileSync } from 'node:fs'

const cache = new Map()

function consistentReadSync(filename) {
  if (cache.has(filename)) {
    return cache.get(filename)
  }

  const data = readFileSync(filename, 'utf8')
  cache.set(filename, data)
  return data
}
```

你会注意到，这个函数现在采用了**直接风格**，也就是直接返回数据，而不再使用回调函数。**既然它本身是同步的，也就没有必要再用回调**。

事实上，为同步 API 采用直接风格正是最佳实践，能够让代码保持简洁清晰。

> [!note]
>
> **模式**
>
> 对于纯同步函数，始终选择**直接风格**。就是直接使用 `return` 返回结果给调用方。
>
> Always choose a direct style for purely synchronous functions

> [!tip]
>
> 请注意，将 API 从回调风格（CPS）切换为直接风格，或从异步切换为同步（反之亦然），都属于**破坏性变更（breaking change）**。这意味着所有调用该 API 的代码也必须随之修改。

不过，用同步 API 替代异步 API 也存在几点需要注意的局限：

* 某些特定功能未必提供对应的同步 API。
* 同步 API 会阻塞事件循环，**导致所有并发请求被迫挂起等待**。这与 Node.js 的并发模型（concurrency model）相冲突，**会拖慢整个应用的性能**。关于这一点，我们将在第 11 章《Advanced Recipes》中展开更深入的讨论。

在我们的 `consistentReadSync()` 函数中，阻塞事件循环的风险在一定程度上得到了缓解，**因为每个文件名只会触发一次同步 I/O 调用，后续所有调用都会直接命中缓存**。

如果静态文件的数量有限，使用 `consistentReadSync()` 对事件循环的影响并不大；但如果需要读取大量文件，且每个文件只读一次，情况就会迅速恶化。

在 Node.js 中通常**不推荐**使用同步 I/O，但在某些场景下，它反而可能是最简单、最高效的选择。

如果你在构建**一个需要处理大量并发请求的 Web 服务器，就必须使用异步 API 以避免阻塞事件循环，确保所有请求能够并发处理**。

另一方面，如果你只是编写**一个在命令行运行的自动化脚本**，不需要并发能力，那么使用同步 API 完全没有问题——它能让代码更简洁、更易于维护。

有时，你甚至可以将两者结合使用。例如，你可能需要在启动 Web 服务器之前先加载一个配置文件（configuration file）。在这种情况下，用同步 API 读取配置文件合情合理，但后续的请求处理逻辑则应当尽可能采用异步、非阻塞（non-blocking）的代码。

务必结合具体的使用场景来权衡，选择最恰当的方案。（Always evaluate your specific use case to choose the right approach.）

> [!note]
>
> **模式**
>
> 谨慎使用阻塞式 API，仅在它们不会影响应用处理并发异步操作的能力时才予以采用。
>
> Use blocking APIs sparingly and only when they don’t affect the ability of the application to handle concurrent asynchronous operations.

---

#### 通过延迟执行保证异步性（Guaranteeing asynchronicity with deferred execution）✨
修复 `inconsistentRead()` 的另一种方案，是将其改造成纯异步函数。这里的技巧在于，**将原本同步执行的回调调用调度到"未来"再运行，而不是在当前这个事件循环周期内立即执行**。

> 不是在当前这个事件循环周期内立即执行——这句话很重要，因为这个事件循环周期内，同步代码优先级是最高的。

在 Node.js 中，这可以通过 **`process.nextTick()`** 来实现——它会将函数的执行推迟到当前正在运行的操作完成之后。

它的工作原理非常简单：**接收一个回调函数作为参数，将其推到事件队列的最顶端（排在所有待处理的 I/O 事件之前），然后立即返回**。一旦当前正在运行的操作将控制权交还给事件循环，这个回调函数就会立刻被调用。

下面我们应用这项技术来修复 `inconsistentRead()` 中的问题：

```js
import { readFile } from 'node:fs'

const cache = new Map()

function consistentReadAsync(filename, callback) {
  if (cache.has(filename)) {
    // deferred callback invocation
    process.nextTick(() => callback(cache.get(filename)))
  } else {
    // asynchronous function
    readFile(filename, 'utf8', (_err, data) => {
      cache.set(filename, data)
      callback(data)
    })
  }
}
```

现在，借助 `process.nextTick()`，无论在什么情况下，这个函数都能保证以异步方式调用其回调函数。你可以试着用它替换 `inconsistentRead()`，验证 Zalgo 确实已经被彻底根除了。

> [!note]
>
> **模式**
>
> 使用 `process.nextTick()` 延迟回调函数的执行，即可保证它一定会被异步调用。
>
> You can guarantee that a callback is invoked asynchronously by deferring its execution using `process.nextTick()`.

你可能还见过另一个用于延迟代码执行的 API：**`setImmediate()`**。尽管从名字上看，它似乎会"立即"执行回调，但这其实颇具误导性。

实际上，`setImmediate()` 赋予回调的优先级低于 `process.nextTick()`，甚至低于 `setTimeout(callback, 0)`。没错，起名字确实是件难事！

通过 `process.nextTick()` 延迟执行的回调被称为**微任务（microtasks）**，它们会在当前操作刚一结束时就立即执行，甚至早于任何其他 I/O 事件的触发。

相反，`setImmediate()` 会将回调排队到事件循环中**位于所有 I/O 事件处理完毕之后的一个阶段里执行**。

> [!tip]
>
> **（1）主模块中 `setTimeout(cb, 0)` 与 `setImmediate(cb)` 的顺序**：
>
> - 在 Node.js 中，如果在**主模块（非 I/O 周期内）**同时调用 `setTimeout(cb, 0)` 和 `setImmediate(cb)`，两者的执行顺序实际上是**不确定的**，受进程执行状态、启动阶段耗时及操作系统调度等因素影响。
> - Node.js 会将小于 1ms 的定时器延迟钳制为 1ms，因此 `setTimeout(cb, 0)` 实际使用的最小延迟阈值是 1ms。但这并不意味着回调一定会在 1ms 后立即执行。
> - 在首次处理定时器时，如果定时器已经到期，`setTimeout` 回调可能先执行；如果尚未到期，事件循环可以继续经过 poll 和 check 阶段，先执行 `setImmediate`。
> - 只有在 **I/O 回调内部**调用两者时，`setImmediate` 才被保证一定先于 `setTimeout(cb, 0)` 执行。这是因为当前 I/O 回调（poll阶段）执行完毕后，事件循环会进入 check 阶段执行 `setImmediate` 回调。
>
> **版本补充**：从 Node.js 20 开始，libuv 1.45.0 调整了 timers 的执行时机：每次事件循环迭代中的 timers 处理移动到了 poll 阶段之后。不过，进入事件循环前仍会进行一次 timers 检查。
>
> **（2）`process.nextTick` 与微任务队列**：
>
> - 原文将 `process.nextTick()` 归为微任务（microtasks）是为了便于概念理解；
> - 严格来说，在 Node.js 底层实现中，`nextTickQueue` 是独立于 Promise 回调和 `queueMicrotask()` 使用 V8 的标准微任务队列（microtask queue）。两者是不同的队列。且在每个阶段切换间隙排空队列时，`nextTickQueue` 的优先级还要高于标准微任务队列。
> - 在 CommonJS 的常规执行场景中，`process.nextTick()` 回调先于 Promise 微任务执行。**ES Modules 是一个重要例外**，模块求值本身处于微任务执行过程中，因此在 ES Module 顶层同时注册 Promise 微任务和 `process.nextTick()` 时，Promise 微任务会先于 `process.nextTick()` 执行。

这意味着，由 `process.nextTick()` 调度的回调总是会更早运行；但在某些场景下（例如使用递归时），这可能会引发 **I/O 饥饿（I/O starvation）**——即无限期地推迟 I/O 回调的执行。

举个例子，如果你在 `process.nextTick()` 的回调内部递归调度新的回调，队列里的回调就会不断堆积。由于事件循环赋予这个队列的优先级高于其他回调，**它就没有机会去处理文件读取这类 I/O 事件的回调**。

我们可以通过下面这个例子来直观感受这一点：

```js
import { readFile } from 'node:fs'

readFile('data.txt', 'utf8', (_err, data) => {
  console.log(`Data from file: ${data}`)
})

let scheduledNextTicks = 0
function recursiveNextTick() {
  if (scheduledNextTicks++ >= 1000) {
    return
  }
  console.log('Keeping the event loop busy')
  process.nextTick(() => recursiveNextTick())
}
recursiveNextTick()
```

在这个例子中，我们用 `readFile()` 读取文件内容，并传入一个回调以在数据就绪后打印它。

随后，我们通过 `process.nextTick()` 递归调度了 1000 个任务，人为地让事件循环一直处于忙碌状态；每个任务只是简单地向控制台打印 `Keeping the event loop busy`。

运行这段代码，输出如下所示：

```text
Keeping the event loop busy
Keeping the event loop busy
Keeping the event loop busy
…
Data from file: some data
```

这里我们省略了部分输出，但实际上，你会在看到文件内容之前，先看到 `Keeping the event loop busy` 连续打印 1000 次！这说明，`process.nextTick()` 虽然**适合用来运行高优先级回调**，但如果使用过于频繁，就会引发问题。

前面我们提到，另一种让回调尽快运行的常见方式是 `setTimeout(callback, 0)`，它的行为与 `setImmediate()` 有几分相似。不过在典型场景下，`setImmediate()` 调度的回调会在 `setTimeout(callback, 0)` 之后执行。

要理解背后的原因，我们需要看看事件循环是如何在不同阶段处理回调的。

就我们正在讨论的这几类事件而言，定时器（`setTimeout()`）先于 I/O 回调执行，而 I/O 回调又先于 `setImmediate()` 回调得到处理。

我们可以借用（略作修改）Node.js 官网上的一个精彩示例（`nodejsdp.link/next-tick`）：

```js
setImmediate(() => {
  console.log('setImmediate(cb)')
})

setTimeout(() => {
  console.log('setTimeout(cb, 0)')
}, 0)

process.nextTick(() => {
  console.log('process.nextTick(cb)')
})

console.log('Sync operation')
```

花点时间想想输出会是什么。

准备好了吗？结果如下：

```text
Sync operation
process.nextTick(cb)
setTimeout(cb, 0)
setImmediate(cb)
```

这让我们对**事件循环中各类事件的优先级顺序**有了一个清晰的认识。

> [!tip]
>
> 如果你对 JavaScript 和 Node.js 的底层运作方式仍然感到困惑，或者想知道在程序运行的不同阶段，调用栈、事件循环以及各个队列分别是如何协作的，我们推荐你体验一下这个很棒的交互式模拟器：[nodejsdp.link/js-visualizer](https://nodejsdp.link/js-visualizer)。

到了本书后面讨论如何运行同步的 CPU 密集型任务（CPU-bound tasks）时（第 11 章《Advanced Recipes》），这些 API 之间的差异还会变得更加清晰。

接下来，我们将探讨在 Node.js 中定义回调函数的相关惯例。

---

### Node.js 回调惯例（Node.js callback conventions）

在 Node.js 中，CPS 风格的 API 和回调函数遵循一套特定的惯例。这些惯例不仅贯穿于核心库，绝大多数第三方模块和应用程序也都遵守它们。**要想设计出好用的回调式异步 API，理解并严格遵循这些准则至关重要**。

#### 回调函数作为最后一个参数

在所有 Node.js 核心函数中，有一条标准惯例：如果函数接收回调函数作为输入，那么**回调函数必须放在最后一个参数的位置**。

以 Node.js 的核心 API 为例：

```js
readFile(filename, [options], callback)
```

从函数签名可以看出，即便存在像 `options` 这样的可选参数，回调函数也始终排在最后一位。这样约定的原因是，当回调函数被内联定义时，函数调用的可读性会更好。

---

#### 错误始终作为第一个参数（Any error always comes first）

在 CPS 中，错误的传播方式与其他类型的结果并无二致，同样是通过回调函数完成的。

在 Node.js 中，**CPS 函数产生的任何错误都必须作为回调函数的第一个参数传入**，而实际的操作结果则从第二个参数开始依次传递。如果操作顺利完成、没有出错，第一个参数的值将为 `null` 或 `undefined`。

下面的代码展示了如何按照这一惯例定义回调函数：

```js
readFile('foo.txt', 'utf8', (err, data) => {
  if (err) {
    handleError(err)
  } else {
    processData(data)
  }
})
```

> 始终检查是否存在错误是一项最佳实践，否则在调试代码和排查潜在故障点时会困难得多。另一条需要牢记的重要惯例是：**错误对象必须始终是 `Error` 类的实例**。这意味着绝不应该把简单的字符串或数字当作错误对象来传递。

---

#### 传播错误

在同步的直接风格函数中，错误传播（error propagation）依靠大家熟知的 `throw` 语句完成，它会让错误沿着调用栈一路向上冒泡，直到被捕获：

```js
throw new Error('Something went wrong')
```

而在异步 CPS 中，正确的错误传播方式是直接把错误传递给调用链中的下一个回调函数。典型模式如下：

```js
import { readFile } from 'node:fs'

function readJson(filename, callback) {
  readFile(filename, 'utf8', (err, data) => {
    let parsed
    if (err) {
      // error reading the file
      // propagate the error and exit the current function
      return callback(err)
    }
    try {
      // parse the file contents
      parsed = JSON.parse(data)
    } catch (err) {
      // catch parsing errors
      return callback(err)
    }
    // no errors, propagate just the data
    callback(null, parsed)
  })
}
```

注意，这里我们既没有 `throw` 错误，也没有通过返回值返回错误。第一个可能出错的环节是 `readFile()` 操作：在其回调中，收到的第一个参数 `err` 代表读取指定文件时发生的错误。我们不抛出也不返回它，而是直接带着这个错误调用 `callback`，将其传播回 `readJson()` 的调用方。这里的 `return` 语句仅仅是为了提前终止当前函数的执行，而非返回某个特定值。

下一个需要处理的潜在错误发生在调用 `JSON.parse()` 时。这是一个同步函数，因此如果我们试图解析非法的 JSON，它会采用传统的 `throw` 语句向调用方抛出错误。这意味着此处必须使用 `try/catch` 块来捕获异常。同样地，在 `catch` 分支中，我们调用 `callback(err)` 将错误传播给调用方，并用 `return` 终止函数执行。最后，如果一切顺利，就以 `null` 作为第一个参数调用 `callback`，表示没有发生错误。

还有一点值得留意：我们刻意**避免在 `try` 块内部调用 `callback`**。因为如果把 `callback` 放进 `try` 块，回调函数自身执行时抛出的任何错误也会被这个 `catch` 捕获，这通常并不是我们想要的行为。

#### 避免未捕获异常

有时，异步函数的回调内部可能会抛出错误且未被捕获。比如，如果我们忘了用 `try...catch` 包裹 `JSON.parse()`，而函数恰好在运行时解析了一段非法的 JSON，就会出现这种情况。

在异步回调内部抛出错误，会导致该错误一路向上直达事件循环，因此它永远不会被传播给下一个回调函数。在 Node.js 中，这属于不可恢复的状态，应用程序会直接以非零退出码（exit code）**终止运行**，并将堆栈跟踪（stack trace）打印到 `stderr`（标准错误输出）。

为了直观地看到这一现象，我们把前面定义的 `readJson()` 中包裹 `JSON.parse()` 的 `try...catch` 块去掉：

```js
function readJsonThrows(filename, callback) {
  readFile(filename, 'utf8', (err, data) => {
    if (err) {
      return callback(err)
    }
    callback(null, JSON.parse(data))
  })
}
```

在这个新定义的函数里，已经没有任何机制能捕获 `JSON.parse()` 可能抛出的异常了。现在我们用下面的代码去解析一个非法的 JSON 文件：

```js
readJsonThrows('invalid_json.json', (err) => console.error(err))
```

尽管我们传入了一个本应能够处理错误的回调函数，但由于 `readJsonThrows()` 的实现并没有把错误传给回调，而是直接抛出了异常，程序最终会被强制中止，并在控制台打印出类似下面这样的堆栈跟踪：

```text
SyntaxError: Unexpected token h in JSON at position 1
    at JSON.parse (<anonymous>)
    at file:///.../03-callbacks-and-events/10-uncaught-errors/index.js:8:25
    at FSReqCallback.readFileAfterClose [as oncomplete] (internal/fs/read/context.js:68:3)
```

如果你从下往上看这段堆栈跟踪，会发现它始于内置的 `fs` 模块内部，具体位置正是底层原生 API 完成文件读取并通过事件循环将结果返回给 `fs.readFile()` 的那一刻。这清楚地表明：异常从我们的回调出发，沿着调用栈一路向上，径直冲进了事件循环，最终在那里被捕获并输出到了控制台。

这同时意味着，用 `try...catch` 块包裹 `readJsonThrows()` 的调用并不能帮我们捕获这个错误，因为 `try...catch` 所在的调用栈与回调函数执行时的调用栈根本不是同一个。下面这段代码展示的就是这种**反模式（anti-pattern）**：

```js
try {
  readJsonThrows('invalid_json.json', (err) => console.error(err))
} catch (err) {
  console.log('This will NOT catch the JSON parsing exception')
}
```

上面的 `catch` 语句永远不会收到 JSON 解析错误，因为错误只会沿着它被抛出时所处的调用栈向上传播——也就是传播到事件循环中，而不会回到当初发起该异步操作的函数里。

如前所述，一旦异常抵达事件循环，应用程序就会中止。不过，在进程彻底退出之前，我们仍然有机会做一些清理或日志记录工作。实际上，当异常落入事件循环时，Node.js 会在退出进程之前触发一个名为 **`uncaughtException`** 的特殊事件。下面是一段示例用法：

```js
process.on('uncaughtException', (err) => {
  console.error(`This will catch at last the JSON parsing exception: ` +
    `${err.message}`)
  // Terminates the application with 1 (error) as exit code.
  // Without the following line, the application would continue
  process.exit(1)
})
```

必须深刻理解一点：未捕获异常（uncaught exception）**会让应用程序陷入一种无法保证一致性的状态，进而引发难以预料的问题。例如，此时可能还有未完成的 I/O 请求正在运行，或者某些闭包的状态已经变得不一致。正因如此，业界始终建议（尤其是在生产环境中）：** **收到未捕获异常后，绝不要让应用继续运行**。

相反，进程应当在执行完必要的清理任务（可选）后立即退出，理想情况下再由**监控进程（supervising process）**负责重启应用。这也被称为**快速失败（fail-fast）策略**，是 Node.js 中推荐的实践方式，我们将在第 12 章《Scalability and Architectural Patterns》中对此展开更详细的讨论。

至此，关于回调模式的入门介绍就告一段落了。接下来，我们将认识**观察者模式**——它是 Node.js 这类事件驱动平台的另一项核心组件。

---

#### 补充与勘误

1. **排版修复**：已恢复各段代码的缩进，并修复了堆栈跟踪中因 PDF 换行产生的路径断裂（`(internal/fs/read/context.js: 68:3)` 还原为 `(internal/fs/read/context.js:68:3)`）。
2. **实践补充（`uncaughtExceptionMonitor`）**：如果只是想在进程因未捕获异常崩溃前记录日志或上报监控、同时不希望意外阻止 Node.js 默认的崩溃退出行为，现代 Node.js 还提供了 `process.on('uncaughtExceptionMonitor', ...)` 事件，它在记录完日志后仍会按默认机制终止进程，避免因忘记写 `process.exit(1)` 而让进程带病运行。



