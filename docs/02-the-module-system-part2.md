# 模块系统（Module System）

## CommonJS 模块

正如本章前面反复提到的，CommonJS 正在逐步被 ES 模块取代，目前也建议在新项目和新库中优先使用 ES 模块。不过，CommonJS 并未被官方**弃用（deprecated）**，而且鉴于它在 JavaScript 生态中长期扮演着重要角色，对它有基本的了解依然很有必要。掌握这些知识，能让你在维护旧代码库和旧依赖库时更加游刃有余。

我们来看看 CommonJS 的基本语法。

CommonJS 规范中有两个核心概念：

* `require`：一个函数，用于从本地文件系统导入模块。
* `exports` 和 `module.exports`：两个特殊变量，用于从当前模块导出对外公开的功能。

一个简单的 CommonJS 模块大致如下所示：

```js
// math.cjs
'use strict'
function add(a, b) {
  return a + b
}
module.exports = { add } // or `exports.add = add`
```

随后，我们可以像这样使用该模块：

```js
'use strict'
const { add } = require('./math.cjs')
console.log(add(2, 3)) // 5
```

这两段代码展示了使用 `module.exports` 变量（或简写为 `exports`）导出功能有多么直白，以及在另一个模块中用 `require()` 函数导入这些功能有多么方便。

需要注意的是，我们在代码中显式使用了 `'use strict'` 来开启**严格模式（strict mode）**，因为 CommonJS 默认并不运行在严格模式下。关于这一细节，我们将在下一节进一步探讨。

另一个至关重要的细节是，CommonJS 中的 `require()` 函数既是**同步的（synchronous）**，也是**动态的（dynamic）**。

它的工作方式非常直接：一旦执行，`require()` 就会解析指定模块、加载对应文件并立即运行其中的内容，完全不需要回调函数。

这种同步特性直接影响了我们定义模块的方式——**它通常限制我们在模块初始化阶段只能使用同步代码**。这也是为什么许多 Node.js 核心库在提供异步 API 的同时，往往还会配套提供同步版本（例如 `node:fs` 中的 `readFile` 和 `readFileSync`）。

如果某个模块确实需要异步初始化，一种做法是先定义并导出一个尚未初始化的模块，之后再以异步方式完成初始化。但这种做法无法保证模块在加载完毕后就能立即可用。我们将在第 11 章《Advanced Recipes》中深入探讨这一问题，并给出几种优雅的解决方案。

> Node.js 早期其实曾包含一个异步版本的 `require()`，但很快就被移除了。因为它让原本仅用于初始化阶段的流程变得过于复杂，而在初始化阶段引入异步 I/O 往往弊大于利。

---

## ES 模块与 CommonJS：差异与互操作性

接下来，我们讨论 ES 模块与 CommonJS 之间的一些重要差异，以及在必要时如何让这两种模块系统协同工作。

### 严格模式

与 CommonJS 不同，ES 模块会隐式运行在**严格模式**下，因此我们不必在每个文件开头显式添加 `'use strict'` 语句。严格模式无法关闭，这意味着我们不能使用未声明的变量、`with` 语句，以及其他仅在非严格模式下才可用的特性。不过这绝对是件好事，因为严格模式是一种更安全的执行模式。

> 如果你想深入了解这两种模式之间的具体区别，可以查阅 MDN Web Docs 上的一篇详尽文章（[nodejsdp.link/strict-mode](https://nodejsdp.link/strict-mode)）。

---

### 顶层 `await`（Top-level `await`）

**顶层 `await`（top-level `await`）**允许开发者直接在模块的顶层使用 `await`，无需将其包裹在 `async` 函数中，从而简化了异步代码。在 ES 模块中，`await` 可以直接在顶层使用，如下所示：

```js
// main.mjs
import { loadData } from 'someModule'
console.log(await loadData())
```

然而在 CommonJS 模块中，不能直接在顶层使用 `await`，而必须将其放在 `async` 函数内部：

```js
// main.cjs
'use strict'
const { loadData } = require('someModule')

async function main() {
  console.log(await loadData())
}

main()
```

如果试图在 `async` 函数之外调用 `await loadData()`，就会抛出 `SyntaxError`。正是这项限制，使得在 ES 模块中使用 `async/await` 比在 CommonJS 中更加方便。

---

### `this` 的行为

ES 模块与 CommonJS 之间另一个颇有意思的差异，在于 `this` 关键字的行为。

在 ES 模块的全局作用域中，`this` 的值为 **`undefined`**；而在 CommonJS 中，`this` 指向的是 **`exports`** 的引用：

```js
// main.mjs - ES modules
console.log(this) // undefined

// main.cjs – CommonJS
console.log(this === exports) // true
```

> [!tip]
>
> 请注意，在两种模块系统中，**`globalThis`** 变量的行为是一致的，它始终指向一个包含全局平台工具（例如 `setInterval` 或 `structuredClone`）的对象。
>
> 如果你想进一步了解 `globalThis`，可以访问 [nodejsdp.link/global-this](https://nodejsdp.link/global-this)。

---

### ES 模块中缺失的引用

如果你习惯了使用 CommonJS，可能会惊讶地发现 ES 模块中缺少一些熟悉的引用，例如 `require`、`exports`、`module.exports`、`__filename` 和 `__dirname`。

如果在 ES 模块中尝试使用它们中的任何一个，由于 ES 模块同样运行在严格模式下，程序会抛出 **`ReferenceError`**：

```js
console.log(exports) // ReferenceError: exports is not defined
console.log(module) // ReferenceError: module is not defined
console.log(__filename) // ReferenceError: __filename is not defined
console.log(__dirname) // ReferenceError: __dirname is not defined
```

> 严格来说，**读取**未声明的标识符（如 `console.log(exports)`）无论在严格模式还是非严格模式下都会抛出 `ReferenceError`；严格模式在这里的差异主要体现在**赋值**（如 `exports = {}`）时——非严格模式会隐式创建全局变量，而严格模式则会抛出 `ReferenceError`。

`__filename` 和 `__dirname` 分别代表当前模块文件的**绝对路径**及其所在父目录的**绝对路径**。当我们需要基于当前文件构建相对路径时，这两个特殊变量非常有用。

在 ES 模块中，**`import.meta`** 是一个非常实用的对象。虽然我们之前已经讨论过 `import.meta.resolve()`，但这个对象上还有其他很有意思的属性。

例如，你可以分别通过 **`import.meta.filename`** 和 **`import.meta.dirname`** 来获取与 `__filename` 和 `__dirname` 等价的值：

```js
// main.js
const __filename = import.meta.filename // /path/to/project/main.js
const __dirname = import.meta.dirname // /path/to/project
```

这两个属性还比较新（它们是在 2024 年 1 月发布的 Node.js v20.11.0 中引入的）。如果你使用的是更早的版本，可以改用 **`import.meta.url`**，它指向当前模块文件，格式类似于 `file:///path/to/current_module.js`。

下面我们来看看如何利用这个值，重新构造出当前文件路径及其父目录的绝对路径：

```js
// main.js
import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'
const __filename = fileURLToPath(import.meta.url) // /path/to/project/main.js
const __dirname = dirname(__filename) // /path/to/project
```

之所以可行，是因为 `import.meta.url` 会返回一个表示当前文件的 URL，形如 `"file:///path/to/project/main.js"`。

工具函数 `fileURLToPath()` 会接收这个 `"file://..."` 格式的 URL，并将其转换为对应的文件路径 `"/path/to/project/main.js"`。

最后，`dirname()` 接收该文件路径，并返回其所在的目录路径 `"/path/to/project"`。

---

### 导入互操作性（Import interoperability）

有时，你可能需要在 CommonJS 模块中导入 ES 模块，或者反过来在 ES 模块中导入 CommonJS 模块。处理这类跨模块系统的导入时，有几个重要细节和注意事项需要留意。下面我们快速梳理一下哪些做法可行，以及在不同场景下该如何处理这些导入。

#### 在 ES 模块中导入 CommonJS 模块

在 ES 模块中，可以直接使用 `import` 语句来加载 CommonJS 模块。

来看一个简短的例子：

```js
// someModule.cjs
'use strict'
module.exports = {
  someFeature: 'someFeature',
}
```

这个 CommonJS 模块通过 `module.exports` 导出了一个带有 `someFeature` 属性的对象。

现在来看看**如何在 ES 模块中导入它**：

```js
// main.js
import someModule from './someModule.cjs'
console.log(someModule)
```

这段代码可以按预期运行，输出结果如下：

```text
{ someFeature: 'someFeature' }
```

但如果只想导入其中的 `someFeature` 呢？我们来试试：

```js
// main2.mjs
import { someFeature } from './someModule.cjs'
console.log(someFeature)
```

运行这段代码，会看到一条相当冗长的错误信息：

```text
import { someFeature } from './someModule.cjs'
         ^^^^^^^^^^^
SyntaxError: Named export 'someFeature' not found. The requested module './someModule.cjs' is a CommonJS module, which may not support all module.exports as named exports.
CommonJS modules can always be imported via the default export, for example using:

import pkg from './someModule.cjs';
const { someFeature } = pkg;
```

之所以会出现这个问题，是因为 `someFeature` 并没有直接通过 `exports.someFeature` 导出，因此在 ES 模块中导入时，它无法作为命名导出使用。

如果你可以修改这个 CommonJS 模块，把 `someFeature` 赋值给 `exports.someFeature` 就能解决。

但如果你无法改动源模块（例如它是通过 npm 安装的第三方模块），还有两种变通方案可以使用。

第一种方案正是上面报错信息里推荐的做法：先通过默认导入（default import）语法导入整个模块，再利用**解构赋值（destructuring assignment）**语法从导入的对象中提取 `someFeature`：

```js
// main3.mjs
import someModule from './someModule.cjs'
const { someFeature } = someModule // destructuring assignment
console.log(someFeature)
```

> [!note]
>
> 在上面的代码片段中，解构赋值是一种简洁的写法，用于从 `someModule` 中提取 `someFeature` 属性并赋值给同名的局部变量 `someFeature`。它实际上等价于：
>
> ```js
> const someFeature = someModule.someFeature
> ```

另一种方案是在 ES 模块中借助 Node.js 核心模块 `node:module` 提供的 `createRequire()` 函数，重新构造出一个 `require()` 函数：

```js
// main4.mjs
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { someFeature } = require('./someModule.cjs')
console.log(someFeature)
```

这里创建出来的 `require()` 函数，其行为与 CommonJS 模块中的 `require()` 完全一致，因此用起来基本不必担心兼容性问题。

本章后面我们还会看到**如何用它在 ES 模块的上下文中导入 JSON 文件**。

---

#### 在 CommonJS 中导入 ES 模块

在本书撰写时，如果尝试在 CommonJS 模块中导入 ES 模块，可能会遇到一些障碍。来看这个例子：

```js
// someModule.mjs
export const someFeature = 'someFeature'
```

```js
// main.cjs
'use strict'
const { someFeature } = require('./someModule.mjs')
```

根据你使用的 Node.js 版本，运行 `main.cjs` 时可能会抛出以下错误：

```text
Error [ERR_REQUIRE_ESM]: require() of ES Module […]/someModule.mjs not supported.
Instead change the require of […]/someModule.mjs to a dynamic import() which is available in all CommonJS modules.
```

这条错误信息表达得很清楚：不能在 CommonJS 模块中使用 `require()` 来**导入 ES 模块**。不过，你可以改用**动态 `import()`（dynamic `import()`）**，所有 CommonJS 模块都支持它。

修改后的代码如下：

```js
// main2.cjs
'use strict'
async function main() {
  const { someFeature } = await import('./someModule.mjs')
  console.log(someFeature)
}
main()
```

这段代码可以正常运行：执行时会动态导入 `someModule.mjs`，并在控制台打印出 `"someFeature"`。

但请记住，由于动态导入是异步的，而你当前处于 CommonJS 模块中，无法使用顶层 `await`，因此必须把逻辑包裹进一个 `async` 函数里再调用它，这会增加一些**样板代码（boilerplate）**。

好在 Node.js 提供了一个实验性标志 `--experimental-require-module`，允许在 CommonJS 模块中直接导入 ES 模块。也就是说，只要像下面这样运行文件，我们最初的实现就能正常工作：

```bash
node --experimental-require-module main.cjs
```

这项特性大大简化了 CommonJS 与 ES 模块之间的互操作性，让开发者和库维护者可以更轻松地向 ES 模块迁移，而不必为 CommonJS 的兼容性发愁。等你读到这本书时，这个标志说不定已经稳定并默认启用，完全不再需要这些变通写法了。

> [!tip]
>
> 需要注意的是，在本书撰写时，`--experimental-require-module` 标志还不支持使用了顶层 `await` 的 ES 模块。

---

### 导入 JSON 文件（Importing JSON files）

JSON 是 Web 开发中广泛使用的数据格式，在程序中加载 JSON 文件的数据非常常见。在 CommonJS 中，这非常直接：

```js
// main.cjs
'use strict'
const data = require('./sample.json')
console.log(data)
```

借助 `require()`，只需一行代码就能加载并解析 JSON 文件。该函数会自动读取文件内容、将其解析为 JSON 并返回结果。这等价于手动调用 `readFileSync()` 读取文件再用 `JSON.parse()` 解析，但省去了大量样板代码。

现在来看看在 ES 模块中如何实现同样的功能：

```js
// main.mjs
import data from './sample.json'
console.log(data)
```

这种写法看似顺理成章，但实际上行不通。运行这段代码会抛出如下错误：

```text
TypeError [ERR_IMPORT_ATTRIBUTE_MISSING]: Module "[…]/sample.json" needs an import attribute of "type: json"
```

这条错误信息其实给出了非常明确的提示：我们需要添加一个**导入属性（import attribute）**，以此指明正在导入的是 JSON 文件。具体写法如下：

```js
// main2.mjs
import data from './sample.json' with { type: 'json' }
console.log(data)
```

这样写就能正常运行，不过在本书撰写时，你还会看到一条警告，提示 Node.js 对 JSON 模块的支持仍处于实验阶段。

> [!tip]
>
> 采用这种特殊语法的原因在于**安全性**。通过显式声明类型，ES 模块加载器（ES module loader）就能明确当前处理的是 JSON 数据，而不会尝试执行模块中的任何代码。
>
> 这就避免了这样一种风险：**即使文件以 `.json` 为扩展名，其内部仍可能夹带 JavaScript 代码并被执行，从而形成潜在的攻击向量**。
>
> 如果你想进一步了解这一特性，可以查看导入属性提案的仓库：[nodejsdp.link/proposal-import-attributes](https://nodejsdp.link/proposal-import-attributes)。

只需在语法上做些微调，这种机制同样适用于动态 ES 模块导入：

```js
// main3.mjs
const { default: data } = await import('./sample.json', {
  with: { type: 'json' },
})
console.log(data)
```

这里唯一的区别在于，导入结果被包装在了一个 `default` 属性中，因此需要通过该属性来访问 JSON 数据。与静态导入一样，这段代码同样会触发实验性特性警告。

如果你不放心使用实验性特性，还有其他替代方案。**最直接的做法是手动读取并解析 JSON 文件**：

```js
// main4.js
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

const jsonPath = join(import.meta.dirname, 'sample.json')
try {
  const dataRaw = await readFile(jsonPath, 'utf-8')
  const data = JSON.parse(dataRaw)
  console.log(data)
} catch (error) {
  console.error(error)
}
```

这种方法虽然可行，但代码量更多。更简洁的选择是利用我们前面讨论过的 `createRequire()` 工具函数，在 ES 模块中使用 `require()`：

```js
// main5.mjs
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const data = require('./sample.json')
console.log(data)
```

在 Node.js 中导入 JSON 文件究竟是简单直接还是略显繁琐，取决于你使用的是 CommonJS 还是 ES 模块。CommonJS 凭借 `require()` 让这件事变得非常轻松，而 ES 模块则为了确保安全性，通过一套特殊语法增加了一点复杂度。

尽管在 ES 模块中导入 JSON 的新语法仍处于实验阶段，但它的设计初衷是为了防范潜在风险。无论你更青睐 CommonJS 的简洁，还是希望拥抱 ES 模块的安全特性，都可以根据项目的实际需求做出最合适的选择。

---

## 在 TypeScript 中使用模块

在 TypeScript 中使用不同的模块系统时，首先要明确一点：TypeScript 是 JavaScript 的**超集（superset）**，其设计初衷就是为了顺畅融入各种生态与平台，包括浏览器、Node.js 以及其他 JavaScript 运行环境。

作为**编译器（compiler）**（或**转译器（transpiler）**），TypeScript 处理模块主要涉及两个层面：

- 开发阶段你如何用模块组织代码（即**输入模块**或**检测到的模块**，input / detected modules），
- 以及 TypeScript 代码编译为 JavaScript 后的模块格式（即**输出模块**或**生成的模块**，output / emitted modules）。

TypeScript 甚至可以在不同模块系统之间进行转换——例如，允许你用 ES 模块语法编写代码，然后将其编译为 CommonJS。

TypeScript 的具体行为会因项目而异，由 `tsconfig.json` 配置文件决定。这个文件提供了极为丰富且灵活的配置项，但有时也正因如此，容易让人无所适从，难以配出理想的效果。

本节将介绍 TypeScript 处理模块的底层逻辑，并梳理其中最核心的相关配置项。这些选项能帮你搭建符合需求的配置；如果你接手的是一个已有的 TypeScript 代码库，也能借此看懂该项目原本是如何规划模块使用的。

---

### TypeScript 编译器的职责

TypeScript 编译器的核心目标，是在**编译时（compile time）**提前捕获潜在的运行时错误。

无论代码是否涉及模块，编译器都必须了解预期**运行环境（runtime environment）**（即**宿主系统（host system）**）的具体特征，例如哪些全局变量是可用的。

而引入模块后，编译器还需要应对一些额外的挑战。我们结合一个例子来讨论这些问题：

```ts
// hello.ts
import sayHello from 'greetings'
sayHello('world')
```

为了准确编译 `hello.ts`，TypeScript 编译器需要判断输入代码的结构以及执行编译后代码的目标环境特征，具体涉及以下几个关键因素：

* **模块加载（Module loading）**：假设 `greetings` 模块最初是用 TypeScript 编写的，那么模块系统最终加载的会是 TypeScript 文件（例如 `greetings.ts`），还是同一个包里可能已经提供的预编译 JavaScript 文件（例如 `greetings.js`）？
* **模块类型与模块解析（Module type and module resolution）**：根据文件名和位置，目标系统期望的是哪种模块格式？这通常基于约定。在上面的例子中，**模块说明符（module specifier）**只有 `"greetings"`，因此它很可能指向 `node_modules` 目录下安装的第三方库。但仅凭这一信息，并不能明确指明具体该加载哪一个文件。此外，TypeScript 还支持**路径别名（path aliases）**（或称**路径重映射（path remapping）**），允许开发者**自定义路径前缀**来导入当前项目中的文件（[nodejsdp.link/ts-path-aliases](https://nodejsdp.link/ts-path-aliases)）。这个特性很实用，但它同样会影响模块解析，因此在编译阶段必须妥善配置并纳入考量。一旦定位并加载了模块文件，下一个问题随之而来：被加载的文件使用的是哪种模块类型？尽管我们在导入 `greetings` 模块时用了 ES 模块语法，但这并不意味着被加载的文件就一定是 ES 模块——它实际上很可能是个 CommonJS 模块。
* **输出转换（Output transformation）**：在输出过程中，模块语法应该如何转换？例如，是否需要将所有导入和导出从 ES 模块转换为 CommonJS？
* **兼容性（Compatibility）**：在经过语法转换后，检测到的各类模块能否正常协同工作？
* **绑定（Binding）**：`sayHello` 绑定到的究竟是 `greetings` 模块中的哪一个导出？

上述问题高度依赖于最终消费输出 JavaScript（或原始 TypeScript）的宿主系统特性——通常是 Node.js 这样的运行时，或是 Webpack 这样的**打包工具（bundler）**。

尽管 ECMAScript 规范规定了 ES 模块的导入和导出应当如何链接，但它既没有定义模块解析的具体过程，也没有涵盖 CommonJS 等其他模块系统。这意味着运行时和打包工具在制定各自规则时拥有很大的自由度。

因此，TypeScript 应对这些问题的方式会随代码的运行环境而变化，不存在唯一正确的答案，必须对编译器进行恰当配置。

综上，TypeScript 在模块处理方面的职责可以概括为以下三点：

* **适配宿主系统**：充分理解宿主系统（如 Node.js）的规则，将文件编译为合法的输出模块格式。
* **确保兼容性**：保证输出文件中的导入语句能够正确解析。
* **类型分配**：为导入的实体赋予准确的类型。

> 如需了解更多细节与示例，可查阅 TypeScript 官方网站的 *Modules (theory)* 章节：[nodejsdp.link/ts-modules-theory](https://nodejsdp.link/ts-modules-theory)。

---

### 配置模块输出格式（Configuring the module output format）

**`module`** 编译选项用于告知编译器期望输出的 JavaScript 模块格式。虽然它的主要职责是控制输出格式，但它同时也会指导编译器如何检测模块类型、处理不同模块类型之间的导入，以及支持 `import.meta` 和顶层 `await` 等特性。即使你的 TypeScript 项目并不输出 JavaScript 文件（即启用了 `noEmit`），正确选择 `module` 配置依然至关重要，因为它直接影响类型检查和 IntelliSense 的准确性。

> [!tip]
>
> 关于如何为项目选择合适的 `module` 配置，完整的指导请查阅 TypeScript 官方手册的 *Modules* 章节：[nodejsdp.link/tsmodules](https://nodejsdp.link/ts-modules)

在 Node.js 环境下开发时，我们建议将 `module` 选项设为 **`NodeNext`**，以对应最新的 Node.js 模块系统。

---

### 输入模块语法与输出生成（Input module syntax and output emission）

必须明白一点：TypeScript 文件中编写的**输入模块语法**，并不总是与输出 JavaScript 文件中的**输出模块语法**一一对应。

例如，一个使用 ES 模块导入语法的文件，最终既可能被输出为 ES 模块，也可能被转换为 CommonJS——具体取决于 `module` 编译选项以及相关的检测规则。

这种灵活性意味着，**单靠查看输入文件本身**，并不足以判断它究竟是 ES 模块还是 CommonJS 模块。

TypeScript 能够在不同模块系统之间自动转换，这项能力虽然强大，但有时也会引发意料之外的结果和互操作性问题。TypeScript 5.0 引入了 **`verbatimModuleSyntax`** 选项，用来帮助开发者清晰地掌握导入和导出语句最终会如何输出。

启用该标志后，输入文件中的导入和导出语句必须以"输出前经历最少转换"的形式来编写。例如，如果文件最终要输出为 ES 模块，那么其中的导入和导出就必须采用 ES 模块语法。

当目标环境是 Node.js 时，我们建议启用 `verbatimModuleSyntax`，以保证输出结果的一致性与可预测性。

---

### 模块解析（Module resolution）

尽管 ECMAScript 规范定义了 `import` 和 `export` 语句的解析与解释方式，但它将模块解析（module resolution）的具体细节留给了宿主系统自行决定。

为了确保 TypeScript 以兼容 Node.js 的方式解释这些语句，你应当在 `tsconfig.json` 中配置 **`moduleResolution`** 选项。

针对 Node.js 项目，我们建议将其设为 **`NodeNext`**——它与 `module` 选项相辅相成，且**在未显式指定时会默认取与 `module` 相同的值**。`NodeNext` 旨在持续支持 Node.js 未来推出的模块解析特性。

> [!tip]
>
> 要为项目写出恰到好处的 TypeScript 配置文件，需要对你的具体场景以及 TypeScript 编译器的工作原理有扎实的了解。
>
> 希望本节内容已经为你打下了基础。如果你正在寻找可直接套用于不同场景的现成配置，这个仓库是非常值得参考的资源：[nodejsdp.link/totaltypescript-tsconfig](https://nodejsdp.link/total-typescript-tsconfig)
>
> 这个链接是 Matt Pocock的 Total TS。

---

## 小结

在本章中，我们探讨了 JavaScript 为什么需要模块，以及 Node.js 中模块系统的演进历程，重点聚焦于 CommonJS 和 ES 模块。我们涵盖了**命名导出**与**默认导出**、**静态导入**与**动态导入**，以及**模块解析算法（module resolution algorithm）**等核心概念。此外，我们还讨论了**循环依赖（circular dependencies）**的影响、模块加载阶段，以及模块如何修改其他模块。

随后，我们对比了 CommonJS 与 ES 模块之间的差异，涉及互操作性挑战、严格模式以及缺失的引用。同时，我们也分析了猴子补丁对 TypeScript 项目类型安全的影响。

我们还研究了在两种模块系统中导入 JSON 文件的方法，以及应对各自局限性的变通方案。最后，我们讨论了在使用 TypeScript 时如何充分利用 ES 模块。

掌握了这些知识后，你现在已经能够高效地运用 ES 模块和 CommonJS，这也为下一章学习 JavaScript 中的**异步编程（asynchronous programming）**打下了坚实基础。准备好深入探索**回调函数（callbacks）**、事件（events）及其相关模式吧！