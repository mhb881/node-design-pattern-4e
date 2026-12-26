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

> [!note]
>
> **始终检查是否存在错误是一项最佳实践**，否则在调试代码和排查潜在故障点时会困难得多。
>
> 另一条需要牢记的重要惯例是：**错误对象必须始终是 `Error` 类的实例**。这意味着绝不应该把简单的字符串或数字当作错误对象来传递。

---

#### 传播错误（Propagating errors）

在同步的直接风格函数中，错误传播（error propagation）依靠大家熟知的 `throw` 语句完成，它会让错误沿着调用栈一路向上冒泡，直到被捕获：

```js
throw new Error('Something went wrong')
```

而在**异步 CPS** 中，正确的错误传播方式是**直接把错误传递给调用链中的下一个回调函数**。典型模式如下：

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

注意，这里我们既没有 `throw` 错误，也没有通过返回值返回错误。

第一个可能出错的环节是 `readFile()` 操作：

- 在其回调中，收到的第一个参数 `err` 代表读取指定文件时发生的错误。
- 我们不抛出也不返回它，而是直接带着这个错误调用 `callback`，将其传播回 `readJson()` 的调用方。
- 这里的 `return` 语句仅仅是为了提前终止当前函数的执行，而非返回某个特定值。

下一个需要处理的潜在错误发生在调用 `JSON.parse()` 时。**这是一个同步函数**，因此如果我们试图解析非法的 JSON，它会采用传统的 `throw` 语句向调用方抛出错误。这意味着此处必须使用 `try/catch` 块来捕获异常。

同样地，在 `catch` 分支中，我们调用 `callback(err)` 将错误传播给调用方，并用 `return` 终止函数执行。最后，如果一切顺利，就以 `null` 作为第一个参数调用 `callback`，表示没有发生错误。

还有一点值得留意：我们刻意**避免在 `try` 块内部调用 `callback`**。因为如果把 `callback` 放进 `try` 块，回调函数自身执行时抛出的任何错误也会被这个 `catch` 捕获，这通常并不是我们想要的行为。

---

#### 避免未捕获异常（Avoiding uncaught exceptions）

有时，**异步函数的回调内部可能会抛出错误且未被捕获**。比如，如果我们忘了用 `try...catch` 包裹 `JSON.parse()`，而函数恰好在运行时解析了一段非法的 JSON，就会出现这种情况。

**在异步回调内部抛出错误，会导致该错误一路向上直达事件循环，因此它永远不会被传播给下一个回调函数**。

在 Node.js 中，这属于**不可恢复的状态**，应用程序会直接以非零退出码（exit code）**终止运行**，并将堆栈跟踪（stack trace）打印到 `stderr`（标准错误输出）。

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

尽管我们传入了一个本应能够处理错误的回调函数，但由于 `readJsonThrows()` 的实现并没有把错误传给回调，而是直接抛出了异常，**程序最终会被强制中止**，并在控制台打印出类似下面这样的**堆栈跟踪**：

```text
SyntaxError: Unexpected token h in JSON at position 1
    at JSON.parse (<anonymous>)
    at file:///.../03-callbacks-and-events/10-uncaught-errors/index.js:8:25
    at FSReqCallback.readFileAfterClose [as oncomplete] (internal/fs/read/context.js:68:3)
```

如果你从下往上看这段堆栈跟踪，会发现它**始于**内置的 `fs` 模块内部，具体位置正是底层原生 API 完成文件读取并通过事件循环将结果返回给 `fs.readFile()` 的那一刻。

这清楚地表明：

- **异常从我们的回调出发，沿着调用栈一路向上，径直冲进了事件循环，最终在那里被捕获并输出到了控制台**。
- 这同时意味着，用 `try...catch` 块包裹 `readJsonThrows()` 的调用并不能帮我们捕获这个错误，**因为 `try...catch` 所在的调用栈与回调函数执行时的调用栈根本不是同一个**。

下面这段代码展示的就是这种**反模式（anti-pattern）**：

```js
try {
  readJsonThrows('invalid_json.json', (err) => console.error(err))
} catch (err) {
  console.log('This will NOT catch the JSON parsing exception')
}
```

上面的 `catch` 语句永远不会收到 JSON 解析错误，因为**错误只会沿着它被抛出时所处的调用栈向上传播**——也就是传播到事件循环中，而**不会回到当初发起该异步操作的函数里**。

如前所述，一旦异常抵达事件循环，应用程序就会中止。不过，在进程彻底退出之前，我们仍然有机会做一些清理或日志记录工作。

实际上，当异常落入事件循环时，Node.js 会在退出进程之前触发一个名为 **`uncaughtException`** 的特殊事件。下面是一段示例用法：

```js
process.on('uncaughtException', (err) => {
  console.error(`This will catch at last the JSON parsing exception: ` +
    `${err.message}`)
  // Terminates the application with 1 (error) as exit code.
  // Without the following line, the application would continue
  process.exit(1)
})
```

> [!tip]
>
> 如果只是想在进程因未捕获异常崩溃前记录日志或上报监控、同时不希望意外阻止 Node.js 默认的崩溃退出行为，现代 Node.js 还提供了 `process.on('uncaughtExceptionMonitor', ...)` 事件，它在记录完日志后仍会按默认机制终止进程，避免因忘记写 `process.exit(1)` 而让进程带病运行。

必须深刻理解一点：**未捕获异常（uncaught exception）会让应用程序陷入一种无法保证一致性的状态，进而引发难以预料的问题**。✨✨

例如，此时可能还有未完成的 I/O 请求正在运行，或者某些闭包的状态已经变得不一致。正因如此，业界始终建议（尤其是在生产环境中）：**收到未捕获异常后，绝不要让应用继续运行**。

相反，进程应当在执行完必要的清理任务（可选）后立即退出，理想情况下再由**监控进程（supervising process）**负责重启应用。这也被称为**快速失败（fail-fast）策略**，是 Node.js 中推荐的实践方式，我们将在第 12 章《Scalability and Architectural Patterns》中对此展开更详细的讨论。

至此，关于回调模式的入门介绍就告一段落了。接下来，我们将认识**观察者模式**——它是 Node.js 这类事件驱动平台的另一项核心组件。

---

### 观察者模式（Observer pattern）

观察者模式是 Node.js 中另一个重要且基础的设计模式。它与 **Reactor 模式（Reactor Pattern）** 和 **回调函数（Callbacks）** 一起，构成了掌握 Node.js 异步编程不可或缺的基础。

观察者模式非常适合描述 Node.js 的响应式特征（Reactive Nature），也是对回调函数的一种理想补充。

它的正式定义如下：

> [!note]
>
> **观察者模式**定义了一个称为**主题（subject）**的对象，当该对象的**状态（state）**发生变化时，它可以通知一组**观察者（observer）**（或称为**监听器（listener）**）。

观察者模式与回调模式（Callback Pattern）的主要区别在于：

- **观察者模式**：一个主题可以通知多个观察者。
- **回调模式**：传统的 CPS（Continuation-Passing Style，续延传递风格）回调通常**只会将执行结果传递给一个监听者，也就是回调函数本身**。

---

#### EventEmitter

在传统的**面向对象编程（object-oriented programming）**中，观察者模式需要**接口（interface）**、**具体类（concrete class）**以及相应的类**层次结构（hierarchy）**。

而在 Node.js 中，这一切都简单得多：观察者模式已经内置于核心之中，通过 **`EventEmitter` 类**即可使用。

`EventEmitter` 类允许我们将一个或多个函数注册为**监听器（Listener）**，当特定事件类型（event type）被触发时，这些函数就会被调用。

图 3.2 直观地展示了这一概念：

![image-20261219221714630](./03-callbacks-and-events-part1.assets/image-20261219221714630.png)

> 图 3.2：监听器从 `EventEmitter` 接收事件
>

`EventEmitter` 由核心模块 **`node:events`** 导出。下面的代码展示了如何获取它的引用：

```js
import { EventEmitter } from 'node:events'
const emitter = new EventEmitter()
```

`EventEmitter` 的核心方法如下：

* `on(event, listener)`：为指定的事件类型（字符串）注册一个新的监听器（函数）。
* `once(event, listener)`：注册一个新的监听器，该监听器会在事件**首次触发后被移除**。
* `removeListener(event, listener)`：移除指定事件类型下的某个监听器。注意，该方法还有一个别名：`off(event, listener)`。
* `removeAllListeners(event)`：移除指定事件类型下注册的所有监听器。
* `emit(event, [arg1], [...])`：**触发**一个新事件，并提供额外的参数，这些参数会传递给相应的监听器。

除了 `emit()` 返回布尔值之外，其他方法都会返回同一个 `EventEmitter` 实例，以支持**链式调用（chaining）**。

> **`emit(event, [arg1], [...])` 并不返回 `EventEmitter` 实例，而是返回一个布尔值（`boolean`）**——如果该事件有已注册的监听器则返回 `true`，否则返回 `false`。
>
> `removeAllListeners(event)` 的 `event` 参数实际上是可选的；不传参数时会移除该实例上所有事件类型的全部监听器。

监听器函数的签名（signature）为：

```ts
function([arg1], [...])
```

因此，监听器只需要接收普通参数即可，这些参数由 `emit()` 在触发事件时传入。

现在已经可以看出，监听器与传统的 Node.js 回调之间存在很大差别：实际上，它的**第一个参数并不是错误（error）**，而可以是调用 `emit()` 时传入的任意数据。

---

#### 创建并使用 EventEmitter

下面我们来看在实际开发中如何使用 `EventEmitter`。

最简单的方式是创建一个新的 `EventEmitter` 实例，然后立即使用它。

下面的代码定义了一个函数，它利用 `EventEmitter`，在一组文件中匹配到特定的**正则表达式（regular expression，regex）**时，实时通知它的**订阅者（subscriber）**：

```js
import { EventEmitter } from 'node:events'
import { readFile } from 'node:fs'

function findRegex(files, regex) {
  const emitter = new EventEmitter()
  for (const file of files) {
    readFile(file, 'utf8', (err, content) => {
      if (err) {
        return emitter.emit('error', err)
      }

      emitter.emit('fileread', file)
      const match = content.match(regex)
      if (match) {
        for (const elem of match) {
          emitter.emit('found', file, elem)
        }
      }
    })
  }
  return emitter
}
```

上面定义的函数会返回一个 `EventEmitter` 实例，该实例会产生三种事件：

* `fileread`：在读取文件时触发
* `found`：在找到匹配项时触发
* `error`：在读取文件过程中发生错误时触发

接下来看看如何使用 `findRegex()` 函数：

```js
const files = [
  new URL("fileA.txt", import.meta.url),
  new URL("fileB.json", import.meta.url),
];
findRegex(files, /hello [\w.]+/)
  .on("fileread", (file) => console.log(`${file} was read`))
  .on("found", (file, match) => console.log(`Matched "${match}" in ${file}`))
  .on("error", (err) => console.error(`Error emitted ${err.message}`));
```

在这段代码中，我们为 `findRegex()` 返回的 `EventEmitter` 所产生的三种事件类型分别注册了一个**监听器（listener）**。

> [!note]
>
> 这个例子刻意保持了简单，目的是展示 `EventEmitter` 类的基本用法。不过，如果要将它用于生产环境，还有一些地方值得改进。
>
> 首先，当前实现会将所有文件的内容完整加载到内存中。如果文件较大，就可能占用大量内存，甚至导致内存耗尽，使程序崩溃。
>
> 第 6 章 **《使用 Streams 编程》（Coding with Streams）** 将介绍如何更可靠地处理这类情况。
>
> 此外，我们使用了一个简单的同步 `for...of` 循环来遍历文件，并为每个文件立即发起一次 `readFile()` 操作。这意味着所有文件的读取操作会同时启动。
>
> 如果需要处理的文件数量很多，这种方式可能给系统带来过大的负担，甚至超过系统允许打开的文件描述符（File Descriptors）数量限制。
>
> 更好的解决方案是采用**分批处理（Batches）**的方式读取文件，通过**有限并行执行模式（Limited Parallel Execution Pattern）**控制同时执行的任务数量。
>
> 这一模式将在第 4 章 **《使用回调函数的异步控制流模式》（Asynchronous Control Flow Patterns with Callbacks）** 中详细讨论。

---

#### 错误传递（Propagating Errors）

与回调函数类似，当发生错误时，`EventEmitter` 不能直接抛出异常。通常的做法是触发一个名为 `error` 的特殊事件，并将一个 `Error` 对象作为参数传递给监听器。

这正是前面定义的 `findRegex()` 函数所采用的方式。

> [!note]
>
> `EventEmitter` 类对 `error` 事件有特殊处理：如果触发了 `error` 事件，却没有找到与之关联的监听器，Node.js 会自动抛出异常并退出应用程序。
>
> 因此，**建议始终为** `error` **事件注册监听器**。

---

#### 让任意对象都具备可观察能力（Making any object observable）

在 Node.js 生态中，像上一个示例那样单独使用 `EventEmitter` 的情况其实很少见。更常见的做法是让其他类继承 `EventEmitter`。

这样，任何类都可以继承 `EventEmitter` 的事件处理能力，从而成为一个**可观察对象（Observable Object）**。

为了演示这种模式，我们尝试将前面 `findRegex()` 函数的功能封装到一个类中：

```ts
import { EventEmitter } from 'node:events'
import { readFile } from 'node:fs'

class FindRegex extends EventEmitter {
  constructor(regex) {
    super()
    this.regex = regex
    this.files = []
  }

  addFile(file) {
    this.files.push(file)
    return this
  }

  find() {
    for (const file of this.files) {
      readFile(file, 'utf8', (err, content) => {
        if (err) {
          return this.emit('error', err)
        }

        this.emit('fileread', file)

        const match = content.match(this.regex)
        if (match) {
          for (const elem of match) {
            this.emit('found', file, elem)
          }
        }
      })
    }

    return this
  }
}
```

这段代码定义了一个 `FindRegex` 类，它继承自 `node:events` 模块中的 `EventEmitter` 类。

构造函数通过调用 `super()` 初始化 `EventEmitter` 内部所需的状态。同时，构造函数接收一个 `regex` 参数，并创建一个用于存储文件路径的数组 `files`。

这个类包含两个方法：`addFile()` 和 `find()`。

- `addFile()`：将文件路径添加到 `files` 数组中，并返回当前 `FindRegex` 实例，以支持链式调用（chained call）。
- `find()`：遍历 `files` 数组，使用 `readFile()` 读取每个文件的内容，然后调用 `match()`，根据构造函数传入的正则表达式在文件中查找匹配项。如果找到匹配项，就触发 `found` 事件，并将文件路径和匹配到的文本作为参数传递出去。

下面是 `FindRegex` 类的使用示例：

```ts
const findRegexInstance = new FindRegex(/hello [\w.]+/)

findRegexInstance
  .addFile('fileA.txt')
  .addFile('fileB.json')
  .find()
  .on('found', (file, match) =>
    console.log(`Matched "${match}" in file ${file}`))
  .on('error', err => console.error(`Error emitted ${err.message}`))
```

现在可以看到，`FindRegex` 对象同样提供了 `on()` 方法，因为它继承自 `EventEmitter`。

这是 Node.js 生态系统中一种常见的设计模式。

例如，Node.js 核心 HTTP 模块中的 `Server` 对象就继承自 `EventEmitter`，因此能够触发多种事件：

- `request`：收到新的请求时触发。
- `connection`：建立新的连接时触发。
- `close`：服务器 Socket 关闭时触发。

> 原文此处可能存在笔误：在 Node.js 核心 `http.Server`（继承自 `net.Server`）的 API 中，服务器关闭时触发的事件名实际为 `close`，而非原文所写的 `closed`。

另一个继承 `EventEmitter` 的典型例子是 Node.js 的**流（stream）**。我们将在第 6 章（*Coding with Streams*）中对流进行更深入的分析。

---

#### 内存泄漏的风险（The Risk of Memory Leaks）

内存泄漏（memory leak）是一种软件缺陷：不再需要的内存没有被释放，导致应用程序的内存占用无限增长。

当我们订阅生命周期较长的可观察对象（Observable）时，必须特别注意：**监听器不再需要时，应及时取消订阅并移除监听器。**

这样才能释放监听器作用域内所有对象占用的内存，防止内存泄漏。未释放的 `EventEmitter` 监听器，正是 Node.js（乃至整个 JavaScript 领域）中最主要的内存泄漏来源。

例如，看下面这段代码：

```js
const thisTakesMemory = 'A big string....'

const listener = () => {
  console.log(thisTakesMemory)
}

emitter.on('an_event', listener)
```

变量 `thisTakesMemory` 被 `listener` 引用，因此，只要该监听器仍然被 `emitter` 持有，这块内存就会一直保留。

只有在以下情况下，这块内存才有机会被释放：

- 从 `emitter` 中移除该监听器。
- `emitter` 本身被**垃圾回收（garbage collection）**。

但是垃圾回收只有在没有任何活动引用指向它、使其变为不可达（unreachable）时才会发生。

> [!tip]
>
> 你可以在 [nodejsdp.link/garbage-collection](https://nodejsdp.link/garbage-collection) 阅读关于 JavaScript 垃圾回收及可达性（reachability）概念的详细讲解。

这意味着，**如果一个 `EventEmitter` 在应用程序的整个运行期间都保持可达，它的所有监听器也会一直保持可达，连带这些监听器引用的所有内存都无法释放**。

举个例子，如果在每次收到 HTTP 请求时，我们都往一个“常驻”的 `EventEmitter` 上注册监听器，却从不释放，就会引发内存泄漏。

应用占用的内存会不断增长——有时增长较慢，有时很快，但最终必然导致应用崩溃。

在特定情况下，攻击者甚至可能利用这一点发起**拒绝服务攻击（Denial of Service，DoS）**。

为避免这种危险情况，我们可以调用 `EventEmitter` 的 `removeListener()` 方法来释放监听器：

```js
emitter.removeListener('an_event', listener)
```

`EventEmitter` 内置了一套非常简单的机制，用于向开发者预警潜在的内存泄漏：**当某个事件**上注册的监听器数量超过特定阈值（默认为 10）时，`EventEmitter` 就会发出警告。

不过，有时注册超过 10 个监听器完全是合理的，此时可以通过 `EventEmitter` 的 `setMaxListeners()` 方法调整这一上限。

> [!tip]
>
> 如果只想监听某次事件，可以使用便捷方法 `once(event, listener)` 来替代 `on(event, listener)`，它会在首次接收到事件后自动注销该监听器。
>
> 但要注意：**如果指定的事件永远没有触发，这个监听器就永远不会被释放，同样会造成内存泄漏。**

---

#### 同步事件与异步事件（Synchronous and Asynchronous Events）

与**回调（callback）**一样，相对于启动产出事件任务的时机，事件既可以**同步触发**，也可以**异步触发**。

至关重要的一点是：**切勿在同一个 `EventEmitter` 中混用这两种方式**。更重要的是，绝对不要对同一种事件类型混用同步和异步代码来触发，以免引发前文“释放 Zalgo（Unleashing Zalgo）”一节中描述的同类问题。

同步触发事件与异步触发事件的主要区别，在于**注册监听器的方式**。

---

##### 异步事件

当事件是异步触发时，即便产出事件的任务已经启动，只要当前**调用栈（stack）**尚未将控制权交还给**事件循环（event loop）**，**我们依然可以注册新的监听器**。

这是因为这些异步事件**保证**不会在事件循环的下一个周期**之前**触发。因此，只要当前调用栈尚未结束，我们就可以确保有机会注册监听器，不会错过事件。

我们之前定义的 `FindRegex()` 类，正是在调用 `find()` 方法之后异步触发事件的，它会异步执行文件读取操作，并在读取完成后触发相应事件。

正因如此，我们才能在调用 `find()` 之后再注册监听器，而不丢失任何事件，如下方代码所示：

```js
findRegexInstance
  .addFile(...)
  .find()
  .on('found', ...)
```

---

##### 同步事件

相反，如果任务启动后以同步方式触发事件，就必须在启动任务**之前**注册好所有监听器，否则就会错过全部事件。

为了看清这一过程，我们来修改前面定义的 `FindRegex` 类，将其 `find()` 方法改为同步实现：

```js
find() {
  for (const file of this.files) {
    let content
    try {
      content = readFileSync(file, 'utf8')
    } catch (err) {
      this.emit('error', err)
      continue // 这里就是下面 AI 找出的问题
    }
    this.emit('fileread', file)
    const match = content.match(this.regex)
    if (match) {
      for (const elem of match) {
        this.emit('found', file, elem)
      }
    }
  }
  return this
}
```

> [!warning]
>
> **原文代码此处可能存在问题**：在同步版 `find()` 的 `catch (err)` 块中，触发 `this.emit('error', err)` 后没有写 `continue` 或 `return`。
>
> 如果 `readFileSync` 抛出异常且外部监听了 `'error'` 事件（未导致进程直接崩溃），代码会继续向下执行 `this.emit('fileread', file)` 以及 `content.match(this.regex)`，此时 `content` 为 `undefined`，会进一步抛出 `TypeError`。

现在，我们试着在启动 `find()` 任务之前注册一个监听器，在之后再注册第二个监听器，看看会发生什么：

```js
const findRegexSyncInstance = new FindRegexSync(/hello [\w.]+/)
findRegexSyncInstance
  .addFile('fileA.txt')
  .addFile('fileB.json')
  // this listener is invoked
  .on('found', (file, match) =>
    console.log(`[Before] Matched "${match}"`))
  .find()
  // this listener is never invoked
  .on('found', (file, match) => console.log(`[After] Matched "${match}"`))
```

不出所料，在调用 `find()` 任务之后注册的监听器根本不会被调用；事实上，上述代码的输出结果如下：

```text
[Before] Matched "hello world"
[Before] Matched "hello Node.js"
```

虽然在极少数情况下，以同步方式触发事件确实合理，但 **`EventEmitter` 的本质就在于它处理异步事件的能力**。

绝大多数时候，**同步触发事件都是一个明显的信号**：要么我们根本不需要 `EventEmitter`，要么同一个可观察对象在别处正以异步方式触发另一个事件，从而可能引发类似 Zalgo 的隐患。

> [!tip]
>
> 可以使用 `process.nextTick()` 来延迟同步事件的触发，从而保证事件以异步方式发出。

---

### EventEmitter 与回调的对比

设计异步 API 时，一个常见的问题是该选用 `EventEmitter` 还是回调。

一条简单的经验法则是：

- **使用回调函数**：需要**异步返回结果**时用回调；
- **使用事件**：需要**通知某件事已经发生，并把是否处理的决定权留给调用方（consumer）时用事件**，即由 API 的使用者自行决定是否处理该事件。

之所以容易混淆，是因为这两种方式在实践中非常相似，往往能实现相同的效果。举个例子，我们来对比下面两段不同的代码。

第一段展示了基于事件的 API：

```javascript
import { EventEmitter } from 'node:events'
function helloEvents () {
  const eventEmitter = new EventEmitter()
  setTimeout(() => eventEmitter.emit('complete', 'hello world'), 100)
  return eventEmitter
}
helloEvents().on('complete', message => console.log(message))
```

第二段展示了回调的用法：

```javascript
function helloCallback (cb) {
  setTimeout(() => cb(null, 'hello world'), 100)
}
helloCallback((_err, message) => console.log(message))
```

从功能上看，`helloEvents()` 和 `helloCallback()` 可以视为等价。

两者都通过 `setTimeout()` 模拟延迟，随后产出一个结果（本例中为字符串 `hello world`）。

两者的区别在于**如何通知调用者操作已经完成**：

- `helloEvents()` 使用事件发出通知。
- `helloCallback()` 使用回调函数传递结果。

这两种方式的核心差异，体现在**可读性、语义表达，以及实现和调用所需的代码量**上。

虽然在两者之间做选择并没有死板的规定，但以下几条建议可以帮你做出判断：

1. **需要支持多种不同类型的事件时，回调会显得受限，优先考虑 EventEmitter。** 你固然可以把事件类型作为参数传给回调，或者为每种事件单独传入一个回调，但这样做往往会导致 API 不够优雅。在这种情况下，`EventEmitter` 能提供更清晰的接口和更简洁的代码。
2. **当事件可能发生多次，或者根本不会发生时，应选用 `EventEmitter`。** 无论成功还是失败，回调通常都被预期只执行一次。如果某个事件可能反复出现，那么最好将它视为需要持续通知调用者的事件，而不是一个只需要返回一次的操作结果。
3. **`EventEmitter` 允许为同一个事件注册多个监听器。** 这种灵活性在某些场景下非常有用。

---

### 结合回调与事件（Combining Callbacks and Events）

在某些场景下，你可以将 `EventEmitter` 与回调结合使用。

当你需要**用回调函数处理异步操作的最终结果**，同时又希望**在操作进行期间持续触发进度事件**时，这种模式会非常强大且实用。

它可谓**两全其美**：既能实现**细粒度的事件追踪**，也能够通过回调函数传递最终结果。

一个经典例子是从 URL 下载文件。我们可以设计一个函数，在下载完成时通过回调函数通知调用者，同时返回一个 `EventEmitter` 实例，用于跟踪下载进度。

这样就能在屏幕上实时展示诸如完成百分比之类的更新信息。

在深入代码之前，需要注意我们将构建一个遵循**请求／响应（request/response）流程**的 HTTPS 客户端。其主要步骤拆解如下：

1. **客户端请求（Client Request）**：客户端向服务器发送请求，指定请求方法（本例中为 `GET`）和路径（URL 中位于协议和域名之后的部分）。由于多字节数据是通过网络**逐步**传输的，这是一个异步操作。
2. **服务器响应（Server Response）**：服务器处理请求并返回响应。响应通常包含两部分：**响应头部（response head）**（包含状态码和响应头 headers）以及**响应体（response body）**（本例中即所下载文件的内容）。这同样是一个异步操作。
3. **关闭连接（Closing the Connection）**：完整接收响应后，双方关闭连接，整个流程结束。此外，我们还需要考虑潜在的**错误情况**，例如无法建立连接，或者**服务器在传输中途断开响应**。

   这里需要区分：

   - **HTTP 请求／响应完成**：当前这次 HTTP 交换已经完成。
   - **TCP 连接关闭**：底层网络连接被真正关闭。

   两者并不等价。在 HTTP/1.1 中，可以通过持久连接（Persistent Connection，也称 Keep-Alive）让多个 HTTP 请求复用同一个 TCP 连接。

下面我们来看看如何实现这一思路：

```javascript
import { EventEmitter } from 'node:events'
import { get } from 'node:https'

function download(url, cb) { // 1
  const eventEmitter = new EventEmitter() // 2
  const req = get(url, resp => { // 3
    const chunks = [] // 4
    let downloadedBytes = 0
    const fileSize = Number.parseInt(resp.headers['content-length'], 10)
    resp
      .on('error', err => { // 5
        cb(err)
      })
      .on('data', chunk => { // 6
        chunks.push(chunk)
        downloadedBytes += chunk.length
        eventEmitter.emit('progress', downloadedBytes, fileSize)
      })
      .on('end', () => { // 7
        const data = Buffer.concat(chunks)
        cb(null, data)
      })
  })
  req.on('error', err => { // 8
    cb(err)
  })
  return eventEmitter // 9
}
```

这段代码包含不少细节，我们按编号逐步拆解：

**（1）定义 `download()` 函数**

`download()` 接收两个参数：

- `url`：需要下载文件的 URL。
- `cb`：回调函数，用于在下载完成或发生错误时处理结果。

**（2）创建 EventEmitter 实例**

函数内部创建一个新的 `EventEmitter` 实例，用于在下载过程中触发事件。

**（3）发起 HTTPS 请求**

我们使用 Node.js 核心模块 `node:https` 中的 `get()` 函数发起 HTTPS 请求：

```js
const req = get(url, resp => {
  // ...
})
```

该函数向指定的 URL 发送 HTTPS 请求，并在服务器返回响应后开始处理响应数据。

它返回一个**请求对象（`req`）**——这也是一个 `EventEmitter`，可用于**追踪**向服务器发送请求的进度，即可以通过它监听请求过程中发生的事件。

传入的回调则会接收一个**响应对象（`resp`）**，它同样是 `EventEmitter`，用于通知我们从服务器接收响应过程中的各类事件，包括错误（`'error'`）、收到新数据（`'data'`）以及传输完成（`'end'`）。

一旦服务器成功发回响应头，响应对象便会创建，此时我们就可以读取这些响应头。

**（4）初始化数据存储与下载进度**

此时，我们初始化 `chunks` 数组，用于存储传输过程中逐步接收到的数据块（Chunks）。

同时，初始化 `downloadedBytes` 计数器，用于记录已经下载的总字节数。

通过读取 `'Content-Length'` 响应头，我们可以**获取预计接收**的数据总字节数，并将其保存到 `fileSize` 中。

> **这段代码能够接收分块传输的数据，但当响应没有提供** `Content-Length` **时，就无法根据当前实现计算下载完成百分比。**

**（5）监听响应过程中的错误**

我们在响应对象上为 `'error'` 事件添加监听器，用来捕获接收响应体期间出现的任何问题。一旦出错，就通过回调将错误**传回给调用方**。

**（6）跟踪下载进度**

通过监听 `'data'` 事件跟踪下载进度。每当接收到一个数据块时，该事件就会触发。

在监听器中，我们执行以下操作：

1. 将接收到的数据块添加到 `chunks` 数组中。
2. 根据当前数据块的大小更新（累加） `downloadedBytes`。
3. 通过 `eventEmitter` 触发 `'progress'` 事件，并传递当前已下载的字节数和文件总大小。

调用者（外部）可以利用这些数据计算下载百分比，并实时显示下载进度。

**（7）处理下载完成事件**

当响应体全部传输完毕时，`'end'` 事件触发。

在事件处理函数中，我们调用 `Buffer.concat(chunks)` 将所有数据块拼接成一个完整的 `Buffer`（即完整的文件数据），同时调用 `cb(null, data)` 通知下载完成，并将下载好的数据返回给调用方。

**（8）处理请求阶段的错误**

如果在请求阶段发生错误，就会触发 `req.on('error', err => { ... })` 监听器，并将错误传入回调。

这让我们能够捕获并向外传递请求阶段的异常。

**（9）返回 EventEmitter 实例**

函数最后返回 `eventEmitter`，让调用方可以监听 `'progress'` 事件以追踪下载进度。

---

虽然细节不少，现在来看看如何调用这个新的 `download()` 函数：

```javascript
download(
  'https:somefile.zip',
  (err, data) => {
    if (err) {
      return console.error(`Download failed: ${err.message}`)
    }
    console.log('Download completed', data)
  }
).on('progress', (downloaded, total) => {
  console.log(
    `${downloaded}/${total} ` +
    `(${((downloaded / total) * 100).toFixed(2)}%)`
  )
})
```

它的工作方式如下：

- **调用 `download()`**：传入要下载的文件 URL 和一个回调函数。该回调负责处理最终结果——要么拿到包含下载数据的 `Buffer`，要么收到一个错误对象。
- **监听进度事件**：我们还可以按需挂载 `'progress'` 事件监听器，打印目前已下载的数据量以及完成百分比。当下载耗时较长时，这能为用户提供良好的进度反馈。

实时进度更新与最终结果的示例输出如下：

```text
280/127454 (0.22%)
1649/127454 (1.29%)
…
126747/127454 (99.45%)
127454/127454 (100.00%)
Download completed <Buffer ff d8 ff e0 00 10 4a 46 49 46 00 01 01 00 00 01 00 01 00 00 ff
db 00 84 00 04 04 04 04 04 04 04 04 04 04 06 06 05 06 06 08 07 07 07 07 08 0c 09 09
09 ... 127404 more bytes>

```

> [!tip]
>
> 请注意，上述实现仅用于演示，**并不适合直接用于生产环境**。为了聚焦于“回调结合 `EventEmitter`”这一模式，代码做了大量简化，缺少多项关键功能。
>
> 当前实现存在以下局限：
>
> - **不处理分块传输（Chunked Transfers）**：没有针对这种传输方式设计专门的处理逻辑。
> - **不处理重定向（Redirects）**：服务器返回重定向响应时，不会自动跟随新的 URL。
> - **不支持普通 HTTP 请求**：当前实现只使用 HTTPS。
> - **内存占用较大**：所有数据都会被缓存在内存中，最终合并为一个 `Buffer`，处理大型文件时可能导致内存问题。
> - **HTTP 响应状态码处理不完善**：没有检查 HTTP 响应状态码，也就无法正确区分成功响应和错误响应。
> - **不支持下载/断点续传（Download Resumption）和重试（Retries）**：下载中断后，无法从中断位置继续下载，也没有自动重试机制。
>
> 在生产场景下，建议选用更完善的抽象或库，例如内置的 `fetch`，或 `axios`（[nodejsdp.link/axios](https://nodejsdp.link/axios)）等第三方方案——它们提供更高级的特性和更健壮的错误处理，更适合真实世界的应用。

这个例子充分展示了回调与 `EventEmitter` 结合使用的威力。

**核心要点（key takeaway）**在于：当你需要管理耗时较长的任务，因为我们既需要知道任务何时完成、处理最终完成状态、又要追踪实时进度时，这种模式尤为适用。

除了文件下载，这种模式还可以广泛应用于许多实际场景，例如：

- 文件上传（File Uploads）。
- 数据处理管道/流水线（Data Processing Pipelines）。
- 数据库备份与迁移（Database Backups and Migrations）。
- 端口扫描（Port Scanning）。
- 暴力破解程序（Brute-force Applications）等。

有意思的是，`node:https` 模块中的 `get()` 函数本身就采用了这种模式：它通过回调提供对**响应**的访问，同时返回一个 `EventEmitter` 来监听**请求**过程中发生的事件。

> [!tip]
>
> 虽然在 Node.js 生态系统中，结合使用回调函数和事件的模式十分常见，但它正在逐渐被**结合使用 Promise 和异步迭代器（Async Iterators）**的方式所取代。
>
> 我们将在第 9 章《行为型设计模式》（Behavioral Design Patterns）中详细介绍这些现代异步编程方式。
>
> 此外，也可以将 `EventEmitter` 与其他异步机制（例如 Promise）结合使用。
>
> 例如，一个函数可以返回同时包含 Promise 和 `EventEmitter` 的对象，调用者通过解构赋值分别获取它们：`{ promise, events } = foo()`。

---

#### 补充说明

`req` **和** `resp` **都具有 EventEmitter 能力，但职责不同**。它们的实际类型和职责如下：

| 对象   | 实际类型               | 主要职责                   |
| ------ | ---------------------- | -------------------------- |
| `req`  | `http.ClientRequest`   | 表示客户端发出的 HTTP 请求 |
| `resp` | `http.IncomingMessage` | 表示服务器返回的 HTTP 响应 |

其中：

- `req` 继承自 `OutgoingMessage`，可以监听请求相关事件，例如 `'error'`、`'finish'`。
- `resp` 继承自 `stream.Readable`，负责提供响应数据，例如可以监听 `'data'`、`'end'` 和 `'error'`。

`req` **负责请求，**`resp` **负责响应数据的读取。**参考：[Node.js HTTPS 文档](https://nodejs.org/download/release/latest-v27.x/docs/api/https.html?utm_source=chatgpt.com)、[Node.js HTTP 文档](https://nodejs.org/api/http.html?utm_source=chatgpt.com)。

---

### 小结

在本章中，我们首次从实践层面接触了异步代码的编写。我们认识了整个 Node.js 异步基础设施的两大支柱——**回调**与 **`EventEmitter`**，并深入探讨了它们的使**用场景、约定与模式**。同时，我们也剖析了处理异步代码时的常见陷阱，以及相应的规避方法。

掌握本章内容，将为学习本书后续章节中更高级的异步技术铺平道路。

在下一章中，我们将学习如何利用回调来处理复杂的**异步控制流（asynchronous control flow）**。

