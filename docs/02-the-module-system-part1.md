# 模块系统（Module System）

在第 1 章《Node.js 平台》中，我们简要介绍了模块在 Node.js 中的重要性，探讨了它们如何在奠定 Node.js 设计哲学的核心支柱以及塑造其编程体验方面发挥基础性作用。不过，当我们谈论“模块”时，指的究竟是什么？它们又为何如此重要？

从广义上讲，**模块（module）**是构建复杂应用程序的基石。它让你能够将代码库拆分为可独立开发和测试的小型单元。模块也是实现**信息隐藏（information hiding）**的主要机制——所有未显式标记为导出的函数和变量都会保持私有。此外，模块还让跨项目共享和复用代码变得更加容易。

由于历史原因，Node.js 拥有两种不同的**模块系统（module system）**：ECMAScript 模块（ECMAScript modules，ES modules）和 **CommonJS**。鉴于 ES modules 目前已成为 Node.js 的主要模块系统，且在 Web 领域得到广泛应用，本章将重点聚焦于它。我们也会简要讨论 CommonJS，因为它在较早的代码库和库中仍然常见，了解如何在必要时同时使用这两种模块系统会很有帮助。读完本章后，你应该能够做出明智的判断，高效地使用和编写模块。

扎实掌握 Node.js 的模块系统与模块模式（module pattern）至关重要，因为本书其余所有章节都会依赖这些知识。

简而言之，本章将主要探讨以下主题：

* 为什么需要模块
* Node.js 中可用的不同模块系统
* **揭示模块模式（revealing module pattern）**
* Node.js 中的 ES modules
* CommonJS 模块
* CommonJS 与 ES modules 的**互操作性（interoperability）**
* 如何在 TypeScript 中使用模块

让我们先从“为什么需要模块”开始。

---

## 为什么需要模块

我们先厘清**模块**与**模块系统**的区别。**模块**是具体的软件单元，而**模块系统**则是让我们能够在项目中定义和使用模块的**语法与工具**。

无论使用何种编程语言或平台，一个优秀的模块系统都应当满足软件工程中的几项基本需求：

* **组织代码**：允许将代码库拆分为多个文件。这能让代码更有条理、更易于理解，也支持对不同部分进行独立开发与测试。
* **代码复用与依赖管理（dependency management）**：优秀的模块系统应当让跨项目共享和复用功能变得简单，同时以直观的方式处理依赖关系。开发者应能够基于现有模块（包括第三方模块）进行构建，而使用者也能无障碍（without friction）地导入某个模块及其所需的全部内容。
* **封装（encapsulation）与信息隐藏**：应当有助于隐藏实现细节，**仅对外暴露清晰、简洁的接口**。大多数模块系统都允许将代码中的部分内容保持私有，同时向模块使用者提供公开的函数、类或对象。

---

## JavaScript 与 Node.js 中的模块系统

并非所有编程语言都内置了模块系统，JavaScript 在诞生后的很长一段时间内就一直缺乏这一特性。

在为浏览器编写 JavaScript 代码时，可以将代码库拆分成多个文件，再通过不同的 `` `<script>` `` 标签把它们引入页面。多年来，这种方式足以满足构建简单交互式网站的需求，JavaScript 开发者在没有完善模块系统的情况下也照样能完成工作。

直到浏览器端的 JavaScript 应用变得愈发复杂，且 jQuery、Backbone、AngularJS 等框架开始主导生态时，JavaScript 社区才提出了一系列方案，试图定义一种能在项目中有效落地的模块系统。

其中最成功的是由 RequireJS（[nodejsdp.link/requirejs](https://nodejsdp.link/requirejs)）推广普及的**异步模块定义（asynchronous module definition，AMD）**，以及后来出现的**通用模块定义（universal module definition，UMD）**（[nodejsdp.link/umd](https://nodejsdp.link/umd)）。

Node.js 创立之初，其定位是一个能够直接访问底层文件系统的 JavaScript **服务端运行时（server runtime）**，这为引入一种截然不同的模块管理方式创造了独特契机。它的思路是不再依赖 HTML 的 `` `<script>` `` 标签和通过 URL 获取的资源，而是纯粹基于本地文件系统中的 JavaScript 文件来运作。

在模块系统的实现上，Node.js 采用了 **CommonJS 规范**（[nodejsdp.link/commonjs](https://nodejsdp.link/commonjs)），该规范旨在为无浏览器环境下的 JavaScript 提供一套模块系统。值得注意的是，**CommonJS 并非官方 ECMAScript 标准的一部分**，而是一项旨在推动浏览器之外 JavaScript 标准化的独立倡议。

多年来，CommonJS 一直是 Node.js 中占主导地位的模块系统。它如此流行，以至于借助 Browserify（[nodejsdp.link/browserify](https://nodejsdp.link/commonjs)）和 Webpack（[nodejsdp.link/webpack](https://nodejsdp.link/webpack)）等**模块打包工具（module bundler）**，开发者甚至开始用它来编写可在浏览器应用中使用的模块。

2015 年，随着 ECMAScript 2015（ES2015）的发布，官方正式提出了 JavaScript 标准模块系统的方案——**ES modules**。ES modules 为 JavaScript 生态带来了诸多创新，其中很重要的一点，便是试图弥合浏览器端与服务端在模块管理方式上的差异。

不过，ES2015 仅在语法和语义层面定义了 ES modules 的正式规范，并未提供任何实现细节。浏览器厂商和 Node.js 社区花费了数年时间才打磨出成熟可靠的实现——Node.js 直到 2019 年发布的 13.2 版本才开始提供对 ES modules 的稳定支持。因此，从 CommonJS 向 ES modules 的过渡显得有些缓慢；在这段过渡期内，开发者一直借助各种技巧来发布**双模式库（dual-mode library）**，以同时兼容 ES modules 和 CommonJS。

如今，**ES modules 已成为 JavaScript 和 Node.js 广泛认可的标准模块系统**。尽管 CommonJS 在遗留代码库和较早的库中依然常见，但大多数新项目现在都使用 ESM 编写，CommonJS 的使用率预计也将随时间推移而逐渐下降。本书的所有代码示例都将采用 ES modules，但我们也会分析一些 CommonJS 代码，以了解这两种模块系统如何协同工作。

---

## 揭示模块模式（The revealing module pattern）

在直接深入 ES modules 之前，我们不妨先稍作铺垫，探讨一种基础的 JavaScript 模式——**揭示模块模式**。这种模式有助于实现信息隐藏，并且可以用来构建一个原始的模块系统。

了解这一背景不仅能加深我们对 ES modules 和 CommonJS 等成熟（fully-fledged）模块系统的理解，也为我们提供了一个绝佳的视角，**去窥探这些模块系统在底层是如何实现的**。因此，该模式将成为一项基础知识，帮助我们透彻理解 ES modules。

如前所述，模块是构建复杂应用程序的基石，也是**实现信息隐藏的主要机制**——所有未显式标记为导出的函数和变量都会**保持私有**。

浏览器端 JavaScript 的一大痛点在于缺乏**命名空间（namespacing）**。由于每个脚本都在全局作用域（global scope）中运行，应用自身的内部代码和第三方依赖都会将各自的函数与变量暴露出来，从而污染全局作用域。这可能会引发严重问题。

例如，如果某个第三方库创建了一个名为 `utils` 的全局变量，而另一个库或应用代码本身不小心覆盖或修改了 `utils`，依赖它的代码就可能以难以预料的方式崩溃。同样，如果其他库或应用代码误调用了某个原本仅供其他库内部使用的函数，也会导致类似问题。

依赖全局作用域极具风险，随着应用规模不断扩大、对他人代码的依赖日益增多，这种风险会愈发突出。

解决这类问题的一种常见技巧就是**揭示模块模式**，其写法如下：

```javascript
const myModule = (() => {
  const privateFoo = () => {}
  const privateBar = []
  console.log('Inside:', privateFoo, privateBar)
  const exported = {
    publicFoo: () => {},
    publicBar: () => {},
  }
  return exported
})() // once the parenthesis here are parsed
// the function will be invoked
// and the returned value assigned to myModule
console.log('Outside:', myModule.privateFoo, myModule.privateBar)
console.log('Module:', myModule)
```

这种模式利用了**自调用函数（self-invoking function）**——这类函数有时也被称为**立即调用函数表达式（immediately invoked function expression，IIFE）**——以此创建一个**私有作用域（private scope）**，并仅导出预期对外公开的部分。

> JS 里单独 `function () {}` 会被解析成函数声明，语法报错； 用括号把它包起来，告诉引擎：这是**表达式**，不是声明，后面就可以加 `()` 执行。

在 JavaScript 中，函数内部创建的变量无法从**外部作用域（outer scope）**（即函数外部）访问。**函数可以通过 `return` 语句，有选择地将信息传递到外部作用域**。

揭示模块模式本质上正是利用了这些特性，将私有信息隐藏起来，仅对外暴露公共 API。

在上面的代码中，`myModule` 变量仅包含导出的 API，而模块的其余内容实际上都无法从外部访问。

上述日志语句的输出大致如下：

```text
Inside: [Function: privateFoo] []
Outside: undefined undefined
Module: { publicFoo: [Function: publicFoo], publicBar: [Function: publicBar] }
```

这段输出展示了几个重要细节：

* 私有变量 `privateFoo` 和 `privateBar` 可以在立即调用函数内部访问。
* 打印 `myModule` 时，对象的成员中并未出现 `privateFoo` 和 `privateBar`，我们在立即调用函数外部也无从获取它们的值。如果尝试访问 `myModule.privateFoo` 和 `myModule.privateBar`，得到的结果都是 `undefined`。
* 只有导出的属性 `publicFoo` 和 `publicBar` 可以直接通过 `myModule` 访问。

揭示模块模式可用于构建一个基础的模块系统，这一理念实际上也是 **CommonJS 模块系统的基石**。

在本章中，揭示模块模式有助于展示如何借助 JavaScript 自身的某些固有特性，以模块化的方式组织代码并实现信息隐藏。不过在实际开发中，你并不需要从零搭建自己的模块系统，直接使用 ES modules 即可。

---

## ES modules

ES modules 作为 ES2015 规范的一部分被引入，旨在为 JavaScript 提供一套适用于不同**执行环境（execution environment）**的官方模块系统。

ES modules 规范试图汲取 CommonJS 和 AMD 等既有模块系统的优点：语法极其简洁紧凑，不仅支持**循环依赖（cyclic dependency）**，还支持异步加载模块。

> 当两个或多个模块以环形方式相互依赖时，模块系统中就会出现**循环依赖**。例如，模块 A 导入模块 B，而模块 B 反过来又导入模块 A。这会形成一个依赖闭环，由于模块间相互依赖而无法完全解析，可能会导致模块加载不完整、运行时错误或不可预期的行为等问题。

---

### 在 Node.js 中使用 ES modules

如前所述，当 ES modules 引入 Node.js 时，CommonJS 早已长期作为默认模块系统存在。因此，Node.js 在添加对 ES modules 的支持时必须格外谨慎，以保持**向后兼容（backward compatibility）**。这意味着 **ES modules 并非默认启用，而必须显式开启**。

要在项目中采用 ES modules，需要通过特定步骤向 Node.js 表明某个文件或模块应使用 ES modules 语法，使其成为一项需要开发者显式启用（opt-in）的特性。

默认情况下，Node.js 会将所有 `.js` 文件都视为使用 CommonJS 语法编写。例如，假设我们有一个名为 `index.js` 的文件，内容如下：

```javascript
import { someFeature } from './someModule.js'
console.log(someFeature)
```

如果尝试用以下命令运行它：

```bash
node index.js
```

你可能会看到类似下面的报错信息：

```text
(node:69441) Warning: To load an ES module, set "type": "module" in the package.json or
use the .mjs extension.
(Use `node --trace-warnings ...` to show where the warning was created)
index.js:1
import { someFeature } from './someModule.js'
^^^^^^
SyntaxError: Cannot use import statement outside a module
```

这条信息表明，我们的 `index.js` 文件没有被识别为 ES module，因此无法使用 ES modules 语法。

Node.js 同时给出了实用的修复建议：我们需要明确告知 Node.js 将该文件作为 ES module 来加载。可以通过以下几种方式实现：

* 为模块文件使用 `.mjs` 扩展名（另外，你也可以使用 `.cjs` 扩展名来强制将模块解析为 CommonJS 模块）。
* 在最近的父级 `package.json` 文件中添加 `"type"` 字段，并将其值设为 `"module"`，示例如下：

```json
{
  "name": "sample-esm-project",
  "version": "1.0.0",
  "main": "index.js",
  "type": "module"
}
```

* 使用 `--experimental-default-type="module"` 标志（flag）。该标志会将默认模块系统设为 ES modules，效果等同于在 `package.json` 中添加 `"type": "module"`。不过，每次运行 `node` 执行 ES module 时，你都需要显式指定这个标志。
* 使用 `--experimental-detect-module` 标志。当未显式指定模块系统时，该标志会指示 Node.js 对类型不明确的文件（例如带有 `.js` 扩展名的文件）进行分析。Node.js 会扫描文件中是否包含 `import`、`export` 等通常代表 ES module（而非 CommonJS）的关键字，以此推断模块类型。

> 我们目前的建议是在 `package.json` 中使用 `"type": "module"`，这样你就可以继续沿用 `.js` 扩展名——它是各类文本编辑器支持最广泛的扩展名。
>
> 未来 Node.js 很可能会默认采用 ES modules，或自动检测应使用哪种模块系统来加载文件（在撰写本书时，Node.js 23 已默认启用了**模块检测（module detection）**，因此这很可能成为未来的默认行为）。
>
> 全书的大多数示例都将采用我们推荐的这种做法，因此如果你直接从书中复制粘贴代码，请务必同时创建一个包含 `"type": "module"` 配置项的 `package.json` 文件。

接下来，我们来看看 ES modules 的语法。

---

### ES modules 语法

在本节中，我们将重点介绍 ES modules 的语法，涵盖其核心要素，例如**命名导出（named export）**与**默认导出（default export）**、**混合导出（mixed export）**以及**模块标识符（module identifier）**。我们还将了解 ES modules 语法如何同时支持**静态导入（static import）**（在程序开始执行时加载）和**动态导入（dynamic import）**（可按条件加载或异步加载）。

#### 命名导出与命名导入（Named exports and imports）

ES modules 允许我们通过 `export` 关键字从模块中导出常量、函数和类。

默认情况下，ES module 中的所有内容都是私有的，只有显式导出的实体才能被其他模块公开访问。

我们可以将 `export` 关键字放在希望暴露给模块使用者的实体前面。来看一个示例：

```javascript
// logger.js
// exports a function as `log`
export function log(message) {
  console.log(message)
}
// exports a constant as `DEFAULT_LEVEL`
export const DEFAULT_LEVEL = 'info'
// exports an object as `LEVELS`
export const LEVELS = {
  error: 0,
  debug: 1,
  warn: 2,
  data: 3,
  info: 4,
  verbose: 5
}
// exports a class as `Logger`
export class Logger {
  constructor(name) {
    this.name = name
  }
  log(message) {
    console.log(`[${this.name}] ${message}`)
  }
}
```

如果想要从模块中导入实体，可以使用 `import` 关键字。它的语法非常灵活，支持导入一个或多个实体，甚至可以对导入的内容重命名。来看几个示例：

```javascript
import * as loggerModule from './logger.js'
console.log(loggerModule)
```

在这个示例中，我们使用了 `*` 语法（也称为**命名空间导入（namespace import）**）来导入模块的所有成员，并将它们赋值给局部的 `loggerModule` 变量。这段代码的输出大致如下：

```text
[Module] {
  DEFAULT_LEVEL: 'info',
  LEVELS: { error: 0, debug: 1, warn: 2, data: 3, info: 4, verbose: 5 },
  Logger: [Function: Logger],
  log: [Function: log]
}
```

可以看到，模块中导出的所有实体现在都可以通过 `loggerModule` 命名空间访问。例如，我们可以通过 `loggerModule.log` 来引用 `log()` 函数。

通常**建议保持显式导入，避免导入整个模块**，而是只导入当前上下文中确实需要的特定实体：

```javascript
import { log } from './logger.js'
log('Hello World')
```

如果需要导入多个实体，可以这样写：

```javascript
import { Logger, log } from './logger.js'
log('Hello World')
const logger = new Logger('DEFAULT')
logger.log('Hello world')
```

使用这种导入语句时，实体会被直接引入当前作用域，**因此存在发生命名冲突（name clash）的风险**。例如，下面这段代码就无法正常运行：

```javascript
import { log } from './logger.js'
const log = console.log
```

如果尝试运行上述代码片段，解释器会报错并中止执行，错误信息如下：

```text
SyntaxError: Identifier 'log' has already been declared
```

遇到这种情况时，我们可以使用 `as` 关键字对导入的实体进行重命名，从而解决冲突：

```javascript
import { log as log2 } from './logger.js'
const log = console.log
log('message from log')
log2('message from log2')
```

当从**不同模块导入两个同名实体**而引发冲突时（此时调用方无法修改它们的原始名称），这种做法尤为实用；此外，当你希望为导入的实体使用更简短、更清晰的名称时，它也很有帮助。

> 需要注意的是，如果你尝试导入一个并未导出的模块成员，运行时（runtime）将会抛出语法错误。例如，假设我们尝试执行以下代码：
>
> ```javascript
> import { something } from './logger.js'
> ```
>
> 此时就会得到如下报错：
>
> ```text
> SyntaxError: The requested module './logger.js' does not provide an export named 'something'
> ```

---

#### 默认导出与默认导入（Default exports and imports）

有时，你可能只想导出一个未命名的单一实体。在 ES modules 中，可以通过**默认导出**来实现。默认导出使用 `export default` 关键字，写法如下：

```javascript
// logger.js
export default class Logger {
  constructor(name) {
    this.name = name
  }
  log(message) {
    console.log(`[${this.name}] ${message}`)
  }
}
```

在这种情况下，`Logger` 这个名称会被忽略，导出的实体会以 `default` 为名进行注册。该导出实体可以按如下方式导入：

```javascript
// main.js
import MyLogger from './logger.js'
const logger = new MyLogger('info')
logger.log('Hello World')
```

与 ES modules 的命名导入不同，**由于默认导出被视为未命名的，我们可以在导入的同时，为其指定任意一个本地名称**。

在这个例子中，你可以将 `MyLogger` 替换为任何符合当前上下文语义的名称。另外请注意，此时既不需要用花括号包裹导入名称，重命名时也无需使用 `as` 关键字。

在内部机制上，默认导出等价于一个名称为 `default` 的命名导出。运行下面这段代码就能轻松验证这一点：

```javascript
// showDefault.js
import * as loggerModule from './logger.js'
console.log(loggerModule.default)
```

执行上述代码，会输出类似如下内容：

```text
[class Logger]
```

不过有一点我们**做不到**，那就是直接显式导入 `default` 实体。事实上，下面这种写法会执行失败：

```javascript
import { default } from './logger.js'
```

执行时会抛出 `SyntaxError: Unexpected reserved word` 错误。原因在于 `default` 关键字不能用作变量名。

**作为对象属性它是合法的**——因此前一个示例中的 `loggerModule.default` 可以正常使用——但我们不能直接在当前作用域中拥有一个名为 `default` 的变量。

---

#### 混合导出（Mixed Exports）

在同一个 ES module 中，可以将**命名导出和默认导出混合使用**。来看一个示例：

```javascript
// logger.js
export default function log(message) {
  console.log(message)
}
export function info(message) {
  log(`info: ${message}`)
}
```

上述代码将 `log()` 函数作为默认导出，同时以命名导出的方式导出了 `info()` 函数。

> 请注意，`info()` 可以在模块内部直接引用 `log()`。这里不能将 `log()` 的调用替换为 `default()`，否则会触发语法错误（`unexpected token default`）。

如果希望同时导入默认导出和一个或多个命名导出，可以采用如下语法：

```javascript
import mylog, { info } from './logger.js'
```

在这个示例中，我们从 `logger.js` 导入了默认导出（命名为 `mylog`）以及命名导出 `info`。

> 请注意，使用这种语法时，**默认导出成员必须始终放在最前面**。下面这种写法会导致语法错误：
>
> ```javascript
> import { info }, mylog from './logger.js'
> ```

下面我们来探讨默认导出与命名导出之间的一些关键细节与差异：

* **默认导出**是一种便捷的机制，**能够清晰传达一个模块最核心的单一功能**。此外，从使用者的角度来看，无需记住绑定（binding）的确切名称，就能更轻松地导入这项显而易见的功能。
* **命名导出**则是显式的。拥有预先确定的名称后，IDE 就能为开发者提供自动导入、自动补全以及重构工具支持。例如，当我们输入 `writeFileSync` 时，编辑器可能会自动在当前文件顶部添加 `import { writeFileSync } from 'node:fs'`。相反，默认导出会让这些辅助功能变得复杂得多——同一个功能在不同文件中可能拥有完全不同的名称，因此仅凭名称很难推断出某个功能是由哪个模块提供的。
* 在某些情况下，**默认导出**可能会妨碍**死代码消除（dead code elimination，即 tree shaking）**。例如，某个模块可能只提供一个默认导出，它是一个对象，所有功能都作为该对象的属性暴露出来。当我们导入这个默认对象时，大多数模块打包工具都会认为整个对象都被用到了，从而无法剔除导出功能中未被使用的代码。

在 JavaScript 中，使用**默认导出的弊端往往大于收益**，**因此社区普遍倾向于避免使用它**。如今，一些代码检查工具（linter）也内置了相应规则，用于检测默认导出并发出警告。

> JavaScript 的 linter 与**格式化工具（formatter）** Biome（[nodejsdp.link/biome](https://nodejsdp.link/biome)）就默认启用了一条禁止使用默认导出的检查规则。
>
> 该规则的文档页面进一步阐述了为何这一做法被视为最佳实践：[nodejsdp.link/no-defaultexport](https://nodejsdp.link/no-default-export)

当然，这并非铁律，也存在不少值得注意的例外情况。例如，所有 Node.js 核心模块（core module）都同时提供了默认导出和多个命名导出；React（[nodejsdp.link/react](https://nodejsdp.link/react)）同样采用了混合导出。

请结合具体模块的场景，审慎权衡最合适的方案，并思考你希望为模块使用者提供怎样的**开发者体验（developer experience）**。

---

#### 模块标识符（Module identifiers）

**模块标识符**（也称**模块说明符（module specifier）**）是指我们在 `import` 语句中用来指定待加载模块位置的各类值。

到目前为止，我们只接触过**相对路径**，但除此之外还有几种其他形式，以及一些需要留意的细节。下面列出所有可能的类型：

* **相对说明符（relative specifier）**：例如 `./logger.js` 或 `../logger.js`，用于引用相对于当前导入文件位置的路径。
* **绝对说明符（absolute specifier）**：例如 `file:///opt/nodejs/config.js` 或 `/opt/nodejs/config.js`，直接且显式地指向完整路径。
* **裸说明符（bare specifier）**：例如 `fastify` 或 `http` 这类标识符。它们代表位于 `node_modules` 文件夹中的模块（通常通过 npm 等包管理器安装），或是 Node.js 的核心模块。
  
  > 为避免 Node.js 核心模块与第三方模块之间产生歧义，Node.js 支持使用可选的 `node:` 前缀（例如 `node:http`）。这也是推荐的 Node.js 核心模块导入方式。
* **深度导入说明符（deep import specifier）**：例如 `fastify/lib/logger.js`，指向 `node_modules` 中某个包（在此例中为 `fastify`）内部的具体路径。

在**浏览器环境**中，可以直接通过指定模块的 URL 来导入模块，例如 `https://unpkg.com/lodash`。但 Node.js **不支持**这一特性。

---

#### 静态导入与动态导入（Static and dynamic imports）

ES modules 是**静态的（static）**，这意味着导入语句必须声明在每个模块的**顶层（top level）**，且位于任何控制流语句之外。此外，被导入模块的名称不能在运行时通过表达式动态生成，而只能使用**常量字符串（constant string）**。

例如，下面这段代码在 ES modules 中是**无效的**：

```javascript
if (condition) {
  import module1 from 'module1'
} else {
  import module2 from 'module2'
}
```

乍一看，ES modules 的这些特性似乎是不必要的限制，但静态导入实际上开启了许多极具价值的应用场景。例如，静态导入使得工具能够对**依赖树（dependency tree）**进行**静态分析（static analysis）**，进而实现诸如死代码消除（tree shaking）之类的优化。

那么，这是否意味着使用 ES modules 时，我们就无法在运行时构造模块标识符，也无法按条件导入模块了呢？

比如，如果我们只想在用户访问某项功能时，才加载它所需的特定模块（可能是一个体积庞大的模块）该怎么办？

又或者，如果我们需要根据用户的语言导入特定的翻译模块，或根据用户的操作系统加载不同版本的模块，又该如何处理？

幸运的是，ES modules 提供了一项名为**动态导入**（又称**异步导入（async import）**）的特性来应对这些场景。

异步导入可以在运行时通过特殊的 `import()` 运算符（operator）来执行。

`import()` 运算符在语法上**等价于一个以模块标识符为参数的函数**。它会返回一个 **Promise**，该 Promise 在兑现后会得到一个模块对象。

> 我们将在第 5 章《使用 Promise 与 Async/Await 的异步控制流模式》中深入学习 Promise，因此现阶段不必过于纠结具体 Promise 语法的所有细节。

这里的模块标识符可以是上一节讨论过的、静态导入所支持的任意一种模块标识符。下面我们通过一个简单的示例来看看如何使用动态导入。

假设我们要构建一个**命令行应用程序，用于以不同语言打印 “Hello World”**。考虑到未来可能需要支持更多短语和语言，比较合理的做法是为每种支持的语言单独创建一个文件，用来存放所有面向用户的翻译字符串。

先为部分计划支持的语言创建几个示例模块，例如：

```javascript
// strings-el.js
export const HELLO = 'Γεια σου κόσμε'
// strings-en.js
export const HELLO = 'Hello World'
// strings-es.js
export const HELLO = 'Hola mundo'
```

接下来创建主脚本，它从命令行接收一个语言代码，并以所选语言打印 “Hello World”：

```javascript
// main.js
const SUPPORTED_LANGUAGES = ['el', 'en', 'es', 'it', 'pl'] // 1
const selectedLanguage = process.argv[2] // 2
if (!selectedLanguage) { // 3
  console.error(
    `Please specify a language
Usage: node ${process.argv[1]} <language_code>
Supported languages: ${SUPPORTED_LANGUAGES.join(', ')}`
  )
  process.exit(1)
}
if (!SUPPORTED_LANGUAGES.includes(selectedLanguage)) { // 4
  console.error('The specified language is not supported')
  process.exit(1)
}
const translationModule = `./strings-${selectedLanguage}.js` // 5
const strings = await import(translationModule) // 6
console.log(strings.HELLO) // 7
```

脚本的前半部分相当简单，所做的事情如下：

1. 定义一个包含所有受支持语言的列表。
2. 从命令行传入的第一个参数中读取所选语言。
3. 校验用户是否传入了该参数；若未传入，则输出清晰的错误提示信息。
4. 最后，处理所选语言不受支持的情况。

代码的后半部分才是真正使用动态导入的地方：

5. 首先，根据所选语言动态拼接出需要导入的模块名称。注意，**模块名必须是相对于当前模块文件的相对路径**，因此我们在文件名前加上了 `./`。
6. 使用 `import()` 运算符触发该模块的动态导入。这一导入过程是**异步执行**的，会返回一个 Promise。我们通过 `await` 等待该 Promise 兑现，并将结果存入 `strings` 变量。
7. 此时，我们就可以访问 `strings.HELLO` 并将其值打印到控制台。

我们可以这样运行这个脚本：

```bash
node main.js it
```

随后，控制台应该会输出 `Ciao mondo`。

---

### 模块解析算法（The module resolution algorithm）

**依赖地狱（dependency hell）**一词描述了这样一种场景：**程序中的两个或多个依赖项都依赖同一个共享库，但各自需要该库的不同且不兼容的版本**。这是许多编程语言中常见且往往难以解决的问题。

Node.js 优雅地解决了这一问题——它会根据模块的加载位置，加载该模块的不同版本。这种能力很大程度上归功于 Node.js 包管理器（如 npm 或 pnpm）组织应用依赖的方式，以及将模块说明符映射到文件系统具体文件的**解析算法（resolving algorithm）**。

例如，该算法会将 `'fastify/lib/logger.js'` 这样的**标识符**转换为一个指向文件系统可加载文件的 URL，如 `file:///Users/luciano/projects/example_web_server/node_modules/fastify/lib/logger.js`，从而使文件得以正确加载。

Node.js 实现了 ES module 的 `import.meta.resolve()` 函数，**我们可以用它来查看某个模块说明符在当前上下文中是如何被解析的**。

下面我们来从**宏观**上了解模块解析算法的工作原理。该算法可以划分为以下三个主要分支：

* **文件模块（File module）**：如果模块说明符以 `/` 开头，它会被视为文件系统中模块文件的绝对路径；该路径会经过规范化处理，并转换为带有 `file://` 前缀的 URL。如果它以 `./` 或 `../` 开头，则被视为相对路径，从引用该模块的所在目录开始计算。
* **Node.js 核心模块**：如果模块说明符不以 `/`、`./` 或 `../` 开头，算法会首先尝试在 Node.js 核心模块中进行搜索。如果该说明符匹配某个 Node.js 核心模块，则为其加上 `node:` 前缀并返回；如果提供的说明符本身已带有 `node:` 前缀，则原样返回。
* **包模块（Package module）**：如果未找到匹配的 Node.js 核心模块，搜索会继续进行——从导入模块所在目录出发，**沿目录结构向上查找**遇到的第一个 `node_modules` 目录，并在其中寻找匹配的模块。算法会不断沿目录树向上搜索下一个 `node_modules` 目录，直到抵达文件系统的根目录为止。

> 除此之外，算法还支持其他一些类型的说明符，例如 `data:` 前缀。关于该解析算法的完整正式文档，可参阅 [nodejsdp.link/resolve_esm](https://nodejsdp.link/resolve_esm)。

我们可以通过以下代码观察该算法的实际运行效果：

```javascript
// relative import
console.log(import.meta.resolve('./utils/example.js'))
// -> file://<project_path>/utils/example.js

// Node.js core module import
console.log(import.meta.resolve('assert'))
// -> node:assert
console.log(import.meta.resolve('node:assert'))
// -> node:assert

// Third-party library import (with fastify@5.1.0 installed)
console.log(import.meta.resolve('fastify/lib/logger.js'))
// -> file://<project_path>/node_modules/fastify/lib/logger.js
```

`node_modules` 目录实际上就是包管理器安装各个包依赖项的地方。这意味着，基于我们刚才描述的算法，**每个包都可以拥有各自私有的依赖项**。例如，来看下面这个目录结构：

```text
myApp
├── foo.js
└── node_modules
    ├── depA
    │   └── index.js
    ├── depB
    │   ├── bar.js
    │   └── node_modules
    │       └── depA
    │           └── index.js
    └── depC
        ├── foobar.js
        └── node_modules
            └── depA
                └── index.js
```

在上述示例中，`myApp`、`depB` 和 `depC` 都依赖 `depA`。但**它们各自都拥有属于自己的私有依赖版本**！

按照解析算法的规则，导入 `depA` 时实际加载哪个文件，**取决于发起引用的模块是哪一个**。来看几个例子：

* 在 `/myApp/foo.js` 中导入 `depA`，会加载 `/myApp/node_modules/depA/index.js`。
* 在 `/myApp/node_modules/depB/bar.js` 中导入 `depA`，会加载 `/myApp/node_modules/depB/node_modules/depA/index.js`。
* 在 `/myApp/node_modules/depC/foobar.js` 中导入 `depA`，会加载 `/myApp/node_modules/depC/node_modules/depA/index.js`。

这套解析算法正是 Node.js 依赖管理健壮性的核心所在——它让一个应用程序能够同时容纳成百上千个包，而不会在已安装的包之间引发冲突或版本兼容性问题。

---

### 深入理解模块加载（Module loading in depth）

要理解 ES modules 的工作原理，以及它们为何能妥善处理依赖乃至循环依赖，我们必须更深入地探究：在使用 ES modules 时，JavaScript 代码是如何被解析和求值的。

本节将介绍 **ES modules 的加载方式**，引入**只读实时绑定（read-only live binding）**的概念，最后通过一个循环依赖的示例展开讨论。

#### 加载阶段（Loading phases）

Node.js 借助**依赖图（dependency graph）**来按正确顺序加载模块。解释器会构建一张包含所有必需模块的依赖图。通过合理处理依赖关系，该依赖图可以避免出错，并确保每个模块在需要时都能正常可用。

![image-20261216234652798](./02-the-module-system-part1.assets/image-20261216234652798.png)

> 图 2.1：使用 Fastify 的 Web 服务器应用依赖图示例
>

图 2.1 展示了一个依赖图示例。图中的每个节点代表一个模块，箭头则表示模块间的依赖关系。

- 主模块 `server.js`（也称为**入口点（entry point）**）依赖于 `fastify`；
- Fastify 本身又依赖多个模块：`node:http`、`node:diagnostics_channel` 以及一个内部模块（`fastify/lib/server.js`）；而这个内部模块又进一步依赖于 `node:os` 和 `node:dns`。

请注意，该图仅为示意性的局部展示；在真实的 Fastify 项目中，实际的依赖数量通常会多得多。

> 从广义上讲，**依赖图**可以定义为一种表示一组对象之间依赖关系的**有向图（directed graph）**（[nodejsdp.link/directed-graph](https://nodejsdp.link/directed-graph)）。在本节的语境中，我们所说的依赖图**特指 ES modules 之间的依赖关系**。
>
> 接下来我们会看到，借助依赖图，我们能够确定项目中所有必需模块的加载顺序。

本质上，解释器需要依赖图来理清模块之间的依赖关系，并确定代码的执行顺序。

启动 `node` 解释器时，会向其传入一段待执行的代码（通常是一个 JavaScript 文件）。这个文件是依赖解析的起点，称为**入口点**。

从入口点出发，解释器会以**深度优先（depth-first）**的方式递归查找并追踪所有的 `import` 语句，直至遍历完所有必需的代码，然后再对其进行求值。

这一过程分为三个独立的阶段：

* **阶段 1——构建（construction，或称解析 parsing）**：解释器**识别出所有导入语句**，并从各自对应的文件中**递归加载每个模块**的内容。
* **阶段 2——实例化（instantiation）**：解释器为**每个模块中导出的每个实体**在**内存**中创建一个**具名引用（named reference）**，但此时尚**未为其赋值**。同时，它会为所有 `import` 和 `export` 语句建立引用，以追踪它们之间的依赖关系（即**链接（linking）**）。**此阶段不会执行任何 JavaScript 代码。**
* **阶段 3——求值（evaluation）**：Node.js 解释器执行代码，**使此前实例化的所有实体获得实际的值**。至此，所有空缺都已填补完毕，便可以从入口点开始运行代码了。

形象地说，阶段 1 是在"找出所有的点"，阶段 2 是"将这些点连成路径"，而阶段 3 则是"沿着这些路径按正确顺序走一遍"。

> 阶段 1 和阶段 2 是在构建图，然后阶段 3 是执行这个图里面的 JS 代码。

由于这三个阶段彼此分离，**在整个依赖图完全构建完成之前，不会有任何代码被执行**。正因如此，**模块的导入和导出必须是静态的**。在后续讨论 ES modules 如何处理循环依赖时，我们会更深入地剖析这一过程，因此如果现在对某些细节还不够清楚，也不必担心。

> 这一过程与 CommonJS 管理依赖的方式大相径庭。CommonJS 是动态的：每当一个模块被 `require` 时，其内容会被立即加载并执行。这种灵活性使得 `require` 可以在 `if` 语句或循环中使用，模块标识符也可以通过变量动态生成。
>
> 然而，这种动态方式也让 **CommonJS 难以妥善处理循环依赖**——而正如我们稍后将看到的，ES modules 在应对这一难题时要高效得多。

---

#### 只读实时绑定（Read-only live bindings）

ES modules 另一项有助于处理循环依赖的核心特性在于：导入的模块本质上是指向其导出值的**只读实时绑定**。

我们通过一个简单的示例来说明这意味着什么：

```javascript
// counter.js
export let count = 0
export function increment() {
  count++
}
```

这个模块导出了两个值：一个简单的整数计数器 `count`，以及一个将计数器加 1 的 `increment` 函数。

下面编写一段使用该模块的代码：

```javascript
// main.js
import { count, increment } from './counter.js'
console.log(count) // prints 0
increment()
console.log(count) // prints 1
count++ // TypeError: Assignment to constant variable!
```

从这段代码中可以看到，我们随时都可以读取 `count` 的值，也可以通过 `increment()` 函数来修改它。

但只要尝试直接修改 `count` 变量，就会立刻报错，就像试图修改（mutate）一个 `const` 绑定一样。

这证明，当一个实体被导入到**当前作用域**时，指向其**原始值的绑定是无法更改**的（**只读绑定**），除非**被绑定的值在原模块自身的作用域内发生变化**（**实时绑定**）——而这超出了调用方代码的直接控制范围。

> 这种机制与 CommonJS 有着本质区别。
>
> 实际上，在 CommonJS 中，当模块被 `require` 引入时，整个 `exports` 对象会被复制（**浅拷贝（shallow copy）**）。
>
> 这意味着，如果数字、字符串等原始类型（primitive）变量的值在之后发生了变化，引入该模块的调用方将无法看到这些变更。即不是实时绑定的。

---

#### 循环依赖（Circular dependencies）

许多人将**循环依赖**视为一种固有的设计问题，但它在真实项目中确实可能会出现，因此了解其工作机制很有必要。

我们一起通过一个示例，来看看 ES modules 在面对循环依赖时是如何表现的。假设我们遇到如图 2.2 所示的场景：

![image-20261217011513155](./02-the-module-system-part1.assets/image-20261217011513155.png)

> 图 2.2：循环依赖示例
>

名为 `main.js` 的模块导入了 `a.js` 和 `b.js`。接着，`a.js` 导入了 `b.js`；然而 `b.js` 同样依赖 `a.js`！

显然，这里构成了循环依赖，因为 `a.js` 模块依赖 `b.js` 模块，而 `b.js` 模块反过来也依赖 `a.js` 模块。

我们先来实现 `a.js` 和 `b.js` 这两个模块：

```javascript
// a.js
import * as bModule from './b.js'
export let loaded = false
export const b = bModule
loaded = true

// b.js
import * as aModule from './a.js'
export let loaded = false
export const a = aModule
loaded = true
```

请注意，`a.js` 和 `b.js` 都导出了一个名为 `loaded` 的绑定，我们可以借此观察每个模块在加载过程中的状态变化。它的初始值为 `false`，一旦模块执行，就会立即更新为 `true`。同样值得注意的是，`a.js` 导入了 `b.js`，而 `b.js` 反过来也导入了 `a.js`，从而形成了循环依赖。

接下来，看看如何在 `main.js` 文件（入口点）中导入这两个模块：

```javascript
// main.js
import * as a from './a.js'
import * as b from './b.js'
console.log('a ->', a)
console.log('b ->', b)
```

运行 `main.js` 时，我们会看到如下输出：

```text
a -> <ref *1> [Module: null prototype] {
  b: [Module: null prototype] { a: [Circular *1], loaded: true },
  loaded: true
}
b -> <ref *1> [Module: null prototype] {
  a: [Module: null prototype] { b: [Circular *1], loaded: true },
  loaded: true
}
```

这里有意思的地方在于，**`a.js` 和 `b.js` 都能看到彼此的完整视图**。可以看到，在所有指向 `a` 和 `b` 的引用中，`loaded` 的值都是 `true`。只要意识到 `a` 内部的 `b` 和 `b` 内部的 `a` 都是指向对应模块的**真实引用**而非拷贝，这一点就不难理解了。在模块的导入和执行过程中，并不存在任何数据复制。即便我们调换 `main.js` 中两条导入语句的顺序，输出结果依然保持不变。

> [!tip]
>
> 如果用 CommonJS 实现同一个示例，结果将会大不相同：内部的 `loaded` 值会是 `false`。此外，如果在 CommonJS 中调换导入顺序，输出结果也会随之改变。**这些差异源于 CommonJS 的动态特性，以及导入实体时发生的浅拷贝机制**。

为了透彻理解 ES modules 是**如何做到支持循环依赖**的，我们有必要多花一点时间，针对这个具体示例，观察模块解析的**三个阶段（解析、实例化与求值）**中究竟发生了什么。

---

##### 阶段 1——解析（parsing）

在解析阶段，解释器会从入口点（`main.js`）开始遍历代码。

它只关注 `import` 语句，以此找出所有必需的模块，并从对应的模块文件中加载源代码。

依赖图采用**深度优先**的方式进行遍历，且**每个模块只会被访问一次**。这样一来，解释器就能构建出一种类似树形结构的依赖视图，如图 2.3 所示：

![image-20261217014830985](./02-the-module-system-part1.assets/image-20261217014830985.png)

> 图 2.3：ES modules 对循环依赖的解析过程

结合图 2.3 中的示例，我们来看看解析阶段的各个步骤：

1. 从 `main.js` 出发，遇到的第一条 `import` 语句直接将我们引向 `a.js`。
2. 在 `a.js` 中，我们发现了一条指向 `b.js` 的 `import` 语句。
3. 在 `b.js` 中，同样有一条指向回 `a.js` 的 `import` 语句（即我们的循环依赖）；**但由于 `a.js` 此前已被访问过，这条路径不会再次探索**。
4. 此时，**遍历开始折返（因为是深度递归执行）**：`b.js` 中没有其他 `import` 语句了，因此回到 `a.js`；`a.js` 中也没有其他 `import` 语句，于是回到 `main.js`。在 `main.js` 中，我们发现了另一条指向 `b.js` 的 `import` 语句，但同样因为该模块已被探索过，这条路径会被忽略。

> [!note]
>
> 为了更清楚地说明深度优先的方式，不妨假设 `main.js` 在 `a.js` 之后还导入了一个名为 `c.js` 的模块。在这种结构下，只有当 `a.js` 和 `b.js` 都完全处理完毕、解析过程返回 `main.js` 继续处理剩余导入时，才会开始解析 `c.js`。
>
> **深度优先遍历（depth-first traversal）**的核心思想是：在**回溯（backtracking）**到父节点去探索其他路径之前，**先尽可能深入地探索当前分支**。
>
> 如果对这个概念仍不太清晰，可以参考这篇关于**深度优先搜索（depth-first search，DFS）**的资料，里面有更多示例与图解：[nodejsdp.link/dfs](https://nodejsdp.link/dfs)。

至此，我们对依赖图的深度优先遍历已经完成，并得到了一个**线性的模块视图**，如图 2.4 所示：

![image-20261217015334082](./02-the-module-system-part1.assets/image-20261217015334082.png)

> 图 2.4：移除循环后的模块图线性视图
>

这个特定的视图相当简单。在包含更多模块的真实场景中，该视图会更像一个**树形结构**。

---

##### 阶段 2——实例化（instantiation）

在实例化阶段，解释器会**自底向上**遍历上一阶段得到的树形视图。对于每个模块，**解释器会先查找所有导出的属性**，并在**内存**中**构建一张导出名称的映射表**：

![image-20261217015623836](./02-the-module-system-part1.assets/image-20261217015623836.png)

> 图 2.5：实例化阶段的可视化表示
>

图 2.5 描述了各个模块的实例化顺序：

1. 解释器从 `b.js` 开始，发现该模块导出了 `loaded` 和 `a`。
2. 接着，解释器移动到 `a.js`，该模块导出了 `loaded` 和 `b`。
3. 最后，解释器移动到 `main.js`，该模块没有导出任何功能。

> [!note]
>
> 请注意，在这一阶段，导出映射表**仅记录导出的名称**；它们对应的值目前均被视为**未初始化（uninitialized）**。

完成这一系列步骤后，**解释器会进行另一轮遍历，将导出的名称链接到导入它们的模块**，如图 2.6 所示：

![image-20261217040811085](./02-the-module-system-part1.assets/image-20261217040811085.png)

> 图 2.6：跨模块链接导出与导入
>

我们可以通过以下步骤来描述图 2.6 中的过程：

1. 模块 `b.js` 会**链接**来自 `a.js` 的导出，并将其引用为 `aModule`。
2. 接着，`a.js` 会**链接**来自 `b.js` 的所有导出，并将其引用为 `bModule`。
3. 最后，`main.js` 会导入 `b.js` 中的所有导出，并将其引用为 `b`；同样地，它也会导入 `a.js` 中的所有内容，并将其引用为 `a`。

> [!note]
>
> 再次强调，此时所有的值仍然处于**未初始化**状态。在这一阶段，我们只是建立指向这些值的引用，而这些值要到下一阶段结束时才会可用。

---

##### 阶段 3——求值（evaluation）

最后一步是**求值阶段**。在这一阶段，每个文件中的所有代码终于开始执行。执行顺序依然是**自底向上**的，遵循**原始依赖图的后序深度优先遍历（post-order depth-first visit）顺序**。

![image-20261217041332032](./02-the-module-system-part1.assets/image-20261217041332032.png)

> 图 2.7：求值阶段的可视化表示
>

对照图 2.7 中的示意图，具体执行过程如下：

1. 执行从 `b.js` 开始，第一行被求值的代码将该模块导出的 `loaded` 初始化为 `false`。
2. 同样地，导出属性 `a` 在此处完成求值。这一次，它会被求值为一个指向代表 `a.js` 模块的模块对象的引用。
3. `loaded` 属性的值被修改为 `true`。至此，我们已经完成了对 `b.js` 模块导出状态的全部求值。
4. 随后，执行流程转向 `a.js`。同样地，我们先将 `loaded` 设为 `false`。
5. 此时，导出的 `b` 被求值为指向 `b.js` 模块的引用。
6. 最后，`loaded` 属性的值被修改为 `true`。至此，`a.js` 的所有导出也终于全部求值完毕。

完成上述所有步骤后，`main.js` 中的代码便可以开始执行，此时所有导出属性都已完全求值。由于导入的模块是以引用的形式进行追踪的，因此即便存在循环依赖，**我们也能确保每个模块看到的其他模块状态也都是最新的**。

---

### 修改其他模块的模块（Modules that modify other modules）

有时我们会遇到不提供任何导出的模块。这乍看之下有些反常，但必须认识到，**模块依然可以通过修改全局作用域（global scope）或其中的对象（包括其他模块）来提供功能**。尽管这种做法通常不被提倡，但在**测试等特定场景**下，它既实用又安全，在实际项目中也偶有应用。

> 我经常做这种事情，例如 proxy 代理文件。因为要在文件顶部运行这个代码，所以要导入该文件，而不需要 proxy 文件导出任何东西。

这种**由一个模块去修改其他模块或全局作用域中对象的技术**，称为**猴子补丁（monkey patching）**。所谓猴子补丁，指的是**在运行时（runtime）修改已有对象，以改变或扩展其行为，或者打上临时修复补丁的做法**。

我们来看一个猴子补丁的示例。

假设有一个模块提供了基础的控制台日志记录器（logger）实现，接着我们可以用另一个可能由第三方维护的模块，通过添加 **ASCII 颜色代码**来增强原有的日志记录器。

这种修改会根据日志级别为终端中的日志输出着色：info 信息显示为绿色，warning 显示为黄色，error 显示为红色。这个着色模块是可选的，用户只有在主动导入它时才会启用彩色输出：

```js
// logger.js
export const logger = {
  info(message) {
    console.log(`[INFO]\t${message}`)
  },
  error(message) {
    console.log(`[ERROR]\t${message}`)
  },
  warn(message) {
    console.log(`[WARN]\t${message}`)
  },
  debug(message) {
    console.log(`[DEBUG]\t${message}`)
  },
}
```

这是一个基础的日志记录器实现，它导出了一个全局的 `logger` 对象，包含 `info()`、`error()`、`warn()` 等方法。每个方法在打印消息时都会加上表示具体日志级别的前缀标签，方便用户轻松检索和过滤应用产生的日志。

现在，我们来实现 `colorizeLogger.js` 模块，为这个日志记录器加上 ASCII 颜色支持：

```js
// colorizeLogger.js
import { logger } from './logger.js'

const RED = '\x1b[31m'
const YELLOW = '\x1b[33m'
const GREEN = '\x1b[32m'
const WHITE = '\x1b[37m'
const RESET = '\x1b[0m'

const originalInfo = logger.info
const originalWarn = logger.warn
const originalError = logger.error
const originalDebug = logger.debug

logger.info = message => originalInfo(`${GREEN}${message}${RESET}`)
logger.warn = message => originalWarn(`${YELLOW}${message}${RESET}`)
logger.error = message => originalError(`${RED}${message}${RESET}`)
logger.debug = message => originalDebug(`${WHITE}${message}${RESET}`)
```

`colorizeLogger.js` 导入了原始的 `logger.js` 模块，并重写了 `info`、`warn`、`error` 和 `debug` 方法的实现。

不过，这些新实现仍然会调用原始方法来完成实际的日志打印。`colorizeLogger.js` 只负责给输入消息加上 ASCII 颜色代码，打印日志条目的工作依然交由原方法处理。

这种设计保持了清晰的**关注点分离（separation of concerns）**：`logger` 模块负责日志如何输出到终端，而着色模块则只负责在消息交给 `logger` 之前为其着色。

最后，看看在一个假想的应用中如何配合使用这两个模块：

```js
// main.js
import { logger } from './logger.js'
import './colorizeLogger.js'

logger.info('Hello, World!')
logger.warn('Free disk space is running low')
logger.error('Failed to connect to database')
logger.debug('main() is starting')
```

在这个文件里，导入 `colorizeLogger.js` 是**可选**的——你可以将其注释掉来关闭彩色输出，而不会影响应用功能。此外，**由于 `colorizeLogger.js` 没有导出任何实体**，我们**使用了省略 `from` 关键字的简化导入语法**。

> 我经常做这种事情，例如 proxy 代理文件。因为要在文件顶部运行这个代码，所以要导入该文件，而不需要 proxy 文件导出任何东西。

这个例子展示了如何利用 **ES 模块（ES modules）**让一个模块给另一个模块打补丁。

但这种技术存在风险：修改全局命名空间或其他模块会引入**副作用（side effects）**，影响预期作用域之外的实体状态。**这可能引发难以预料的后果，尤其是当多个模块同时操作同一批实体时**。

例如，如果两个不同的模块都试图设置同一个全局变量，或者修改某个模块的同一个属性，最终结果就会变得不确定（比如，究竟以哪个模块的修改为准？）。这种不可预测性可能会波及整个应用。

因此，使用这项技术时务必谨慎，在动手实现之前要充分了解所有**潜在的副作用**。

> [!tip]
>
> 此处的日志记录器实现仅用于演示，不适用于生产环境。
>
> 如果你正在为 Node.js 应用寻找日志库，可以考虑 **pino**（[nodejsdp.link/pino](https://nodejsdp.link/pino)），它是一款高效、全面且可扩展的日志库。
>
> pino 在设计之初就注重可扩展性，生态中也提供了像 **pino-colada**（[nodejsdp.link/pino-colada](https://nodejsdp.link/pino-colada)）这样的扩展，用于增强日志输出的格式化与着色效果。

我们之前学过，通过 ES 模块导入的实体是**只读实时绑定（read-only live bindings）**，这意味着我们无法在外部模块中对其进行重新赋值。

不过这里有一个需要注意（caveat）的例外情况：虽然我们不能在另一个模块中修改已有模块的默认导出（default export）**或**命名导出（named exports）的绑定本身，但**如果其中一个绑定指向的是对象，我们仍然可以通过重新赋值该对象的某些属性来改变对象本身**。

我们在上面的 `logger` 示例中正是这么做的。因为 `logger.js` 导出的 `logger` 绑定是一个对象，所以我们能够修改该对象内部的属性；但我们无法像下面这样直接对整个 `logger` 绑定重新赋值：

```js
// replaceLogger.js
import { logger } from './logger.js'

const GREEN = '\x1b[32m'
// ...
const RESET = '\x1b[0m'

// replacing the logger binding with a new object
// this will fail with a TypeError: Assignment to constant variable.
logger = {
  info: message => {
    console.log(`INFO: ${GREEN}${message}${RESET}`)
  },
  // ...
}
```

这个未完整实现的示例展示了一种用来实现日志着色器的备选思路，但它是行不通的。由于该实现试图直接覆盖整个 `logger` 绑定，运行这个模块会抛出错误：`TypeError: Assignment to constant variable`。

不过需要强调的是，虽然无法重新赋值 `logger` 对象本身，但我们依然可以对 `logger` 实例上的各个方法逐一打补丁。

另一种（同样行不通的）试图对整个 `logger` 绑定打猴子补丁的写法如下：

```js
// replaceLogger2.js
import * as loggerModule from './logger.js'

const GREEN = '\x1b[32m'
// ...
const RESET = '\x1b[0m'

// replacing the logger binding inside the loggerModule with a new object
// this will fail with a TypeError: Cannot assign to read only property
loggerModule.logger = {
  info: message => {
    console.log(`INFO: ${GREEN}${message}${RESET}`)
  },
  // ...
}
```

这种写法的关键区别在于，我们改用**命名空间导入（namespace import）**导入了整个 `logger.js` 模块，随后试图重新赋值其中的 `logger` 成员。

然而这种做法同样会失败，因为模块成员是只读绑定。运行这段代码会抛出一条明确指出问题的错误信息：`TypeError: Cannot assign to read only property 'logger' of object '[object Module]'`。

同样地，即便在这种情况下，虽然不能对 `logger` 对象本身重新赋值，我们仍然可以对 `logger` 实例的各个方法打补丁。

其实还有另一种可以尝试的方案，但它要求我们先对 `logger.js` 模块做一点改动：

```js
// logger.js
export const logger = {
  // …
}

export default {
  logger,
}
```

我们没有改动模块的具体实现，只是新增了一个默认导出，将模块的所有成员（这里具体指 `logger` 绑定）包装进了一个对象中。

这样一来，**默认导出就成了一个对象**：虽然我们依然无法重新赋值整个默认绑定，但却可以修改这个对象内部的各个成员。

这种做法为我们提供了一种可行的替代方案，用来编写替换 `logger` 的模块：

```js
// replaceLogger3.js
import loggerModule from './logger.js'

const GREEN = '\x1b[32m'
// …
const RESET = '\x1b[0m'

loggerModule.logger = {
  info: message => {
    console.log(`INFO: ${GREEN}${message}${RESET}`)
  },
  // …
}
```

这种实现与之前的 `replaceLogger2.js` 非常相似，但有一个至关重要的区别：**这里没有使用命名空间导入，而是导入了 `logger.js` 模块的默认导出**。

使用命名空间导入时，我们拿到的是**一个成员只读的模块实例**，因此无法重新赋值 `logger` 成员；而使用默认导入时，我们拿到的是**一个普通对象**，这就允许我们按预期修改它的成员（包括 `logger` 成员）。

因此，这段代码能够顺利执行，不会报错。

下面来使用这个新的猴子补丁模块。不过，这里有个需要注意的坑。假设我们编写了如下代码：

```js
// main2Broken.js
import { logger } from './logger.js'
import './replaceLogger3.js'

logger.info('Hello, World!')
```

这样写会导致日志输出无法按预期着色。原因在于，这里导入的是 `logger.js` 的命名导出 `logger`，而 `replaceLogger3.js` **只给 `logger.js` 默认导出的那个对象打了补丁**。

我们可以用图 2.8 来直观展示 `replaceLogger3.js` 施加猴子补丁的效果：

![image-20261217050747162](./02-the-module-system-part1.assets/image-20261217050747162.png)

> 图 2.8：`replaceLogger3.js` 如何对默认导出的成员打猴子补丁
>

在这个例子中，`replaceLogger3.js` 导入了 `logger.js` 作为默认导出的对象，然后只对该对象内部的 `logger` 绑定打了补丁。这意味着**补丁仅作用于默认导出，而不影响命名导出**。因此，要使用打过补丁的 `logger` 版本，我们**必须确保主模块导入的也是默认导出**。

下面我们把代码改成这样：

```js
// main2.js
import loggerModule from './logger.js'
import './replaceLogger3.js'

loggerModule.logger.info('Hello, World!')
loggerModule.logger.warn('Free disk space is running low')
loggerModule.logger.error('Failed to connect to database')
loggerModule.logger.debug('main() is starting')
```

在这个修正后的版本中，我们导入了 `logger.js` 的默认导出。如此一来，`replaceLogger3.js` 修改的正是后续代码所使用的同一个对象引用，最终就能按预期输出彩色日志。

这种方案有些**脆弱（fragile）**，因为它需要同时满足以下几项条件：

* **目标模块**（本例中的 `logger.js`）必须将包含其所有成员的对象作为默认导出。
* **补丁模块**（本例中的 `replaceLogger3.js`）必须导入该默认导出，并按需修改其成员。
* **调用方模块**（本例中的 `main2.js`）必须导入并使用目标模块的默认导出，而不能直接使用其命名导出。

如果目标模块或补丁模块来自第三方，我们可能无法控制这些条件，从而导致这种技术无法落地。不过，正如我们将在第 10 章《Testing: Patterns and Best Practices》中看到的，这项技术可以应用于 Node.js 核心模块，**在编写单元测试时非常有用**。届时我们会探讨如何用这种打补丁的技术在单元测试中 **mock** 文件系统模块。

> [!note]
>
> 猴子补丁有时也可能被用作**攻击向量（attack vector）**。
>
> 例如，如果攻击者设法在应用中植入恶意代码，这段代码可能会对特定模块打猴子补丁，借此窃取敏感数据、实施**权限提升（privilege escalation）**，或篡改应用的关键行为。
>
> 正因如此，Node.js 团队将猴子补丁归类到了 **CWE-349** 中。通用弱点枚举（Common Weakness Enumeration，CWE）是一个由社区维护的列表，收录了可能演变为安全漏洞的软件与硬件弱点。
>
> 如果你希望加固应用，Node.js 团队还提供了一些彻底防范猴子补丁的建议：[nodejsdp.link/cwe-349](https://nodejsdp.link/cwe-349)

---

#### 猴子补丁如何影响 TypeScript 项目的类型安全

如果你在使用 TypeScript，就需要明白：在 TypeScript 中使用猴子补丁会带来一些额外的挑战，必须慎重考量。

在逐一探讨这些问题之前，请先记住一个前提：TypeScript 会在代码执行前完成**类型检查（type checks）**并将其编译为纯 JavaScript，而猴子补丁发生在**运行时**——也就是说，它只在 TypeScript 完成本职工作之后才会生效。

我们来看看这会带来哪些具体挑战：

* **类型安全（type safety）问题**：TypeScript 的设计初衷是通过确保变量、函数和对象严格按照其定义的类型来使用，从而提供类型安全保障。而使用猴子补丁时，你通常是在运行时修改现有对象或模块的结构与行为，这可能会导致某些类型被改写，进而与原始类型定义产生冲突。试想一下，如果你无意间将某个成员的类型从 `number` 改成了 `string`，就可能在运行时引发意料之外的类型错误。一旦代码在某处调用了 `toFixed()` 方法，就会导致运行时报错，因为新的类型（`string`）并没有这个方法。如果你是在同一个 TypeScript 项目中打猴子补丁，TypeScript 或许还能在打补丁的位置给出错误提示（通常是类似 `"Type 'string' is not assignable to type 'number'"` 的报错），向你发出警告。但如果补丁发生在第三方库或纯 JavaScript 文件中，绝大多数情况下 TypeScript 都无法察觉这一类型安全隐患，你的代码也就面临着在运行时触发类型错误的风险。
* **类型声明文件（type declaration files）带来的挑战**：一旦涉及猴子补丁，处理 TypeScript 声明文件（`.d.ts`）就会变得更加复杂。你可能需要扩展现有的类型或模块定义，这不仅颇为棘手，而且极易出错，面对复杂的类型结构时尤其如此。
* **失去 IntelliSense 与自动补全（autocompletion）**：TypeScript 的一大核心优势，是能够基于类型提供智能代码补全与提示。当你使用猴子补丁时，可能会改变函数签名或对象成员。IDE 未必能准确捕捉到这些改动，因此当自动补全提示弹出时，这些变化可能无法得到正确呈现。如果你是通过补丁添加了额外功能——例如给某个类新增了一个方法——这个方法甚至可能完全不会出现在自动补全列表中。所有这些细小的问题都会带来开发摩擦、拖慢开发进度，并提高出错的概率。

鉴于上述挑战，在 TypeScript 项目中使用猴子补丁之前务必慎重权衡。如果你看重类型安全，还应当留意所引入的第三方模块是否可能使用了猴子补丁，因为这同样会带来前面讨论的不良副作用。尽管猴子补丁在测试场景下很有用，但在绝大多数其他情况下，它都只应被视为扩展模块的**最后手段（last resort）**。

---















