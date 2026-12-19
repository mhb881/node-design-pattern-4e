# Node.js 平台

过去十年间，Node.js 已成为现代 Web 开发的基石（cornerstone），彻底改变了各类规模的企业构建可扩展、高性能应用的方式。其处理异步操作的能力，使开发团队能够打造出实时、高响应性的解决方案，从而高效应对海量**并发连接（concurrent connections）**。同时，Node.js 提供了一个统一的环境，让 JavaScript 能够在客户端和服务端无缝运行，极大地简化了开发流程。

掌握 Node.js 远不止学习它的语法和类库；事实上，有一系列核心理念与模式，深刻塑造着开发者使用 Node.js 及其生态系统的方式。它的异步本质意味着我们必须拥抱**回调函数（callbacks）**、**Promise** 以及 `async/await` 等**异步原语（asynchronous primitives）**，而这些原语本身又伴随着独特的挑战与模式。

在这第一章中，我们将深入探究 Node.js 为何以这种方式运转。这绝非纸上谈兵的纯理论：理解 Node.js 的底层工作机制，将为你打下坚实的基础，帮助你透彻理解本书后续更复杂主题与设计模式背后的深层逻辑。

Node.js 的另一大鲜明特征，是它**极具主见的设计哲学（opinionated philosophy）**。拥抱 Node.js，就意味着融入一种深刻影响我们设计应用以及与整个生态系统协作的文化与社区。

本章将带你探索：

* Node.js 哲学，即所谓的“Node 之道”（the “Node way”）；
* **反应器模式（reactor pattern）**——位于 Node.js 异步事件驱动架构最核心的运转机制；
* 与在浏览器中相比，在服务端运行 JavaScript 究竟意味着什么。

> 为了凸显这一设计哲学的重要性，不妨由我（Luciano）分享一段自己与 Node.js 结缘的经历。作为一名 Web 开发者，我原本有着扎实的前端 JavaScript 功底（没错，写过大量的 jQuery！），所以当我接触到当时还处于 0.12 版本的 Node.js 时，想到能用 JavaScript 开发后端，从而替代自己当时正在使用的 PHP、Java 和 .NET 等其他语言，内心非常激动。
>
> 我是从 Mario 独立撰写的本书第一版开始学习 Node.js 的。读完之后，我迫不及待地想动手做点什么，于是开启了一个个人项目：从 Flickr（当时颇受欢迎的图片托管网站）批量下载整个相册。由于 Flickr 当时并没有提供一键打包下载所有照片的功能，我便决定结合它的 API 和自己刚学到的 Node.js 技能，写一个专门解决这一需求的 CLI 工具。
>
> 这个项目正是发挥 Node.js 异步特性的绝佳契机。从 URL 批量下载数百个文件天生适合**并发（concurrency）**处理——既然可以同时下载多个文件，就**没理由一个接一个地串行拉取**。不过，要想高效完成这项任务，还必须对**并发数加以限制**，以免耗尽内存、网络带宽等系统资源。工具开发完成后，我将项目发布到了 GitHub（[nodejsdp.link/flickr-set-get](https://nodejsdp.link/flickr-set-get)），并向各大 Node.js 社区征求反馈。结果，我收到了大量建议！许多人指出，虽然我的代码能正常跑通，但并没有真正领会并贯彻“Node 之道”。我的实现方式里仍残留着浓重的 PHP 风格，这使得它很难与更广泛的 Node.js 生态系统顺畅集成。
>
> 这些反馈弥足珍贵——它们不仅帮我精进了 Node.js 技能，更让我深刻认识到遵循其设计原则的重要性。更有趣的是，当年给我提建议的人当中，竟然就有 Mario！正是那次互动让我们结下了缘分，最终促成我在几年后加入进来，与他合著了本书的第二版。
>
> 由此或许也能得出一条经验：**不要害怕分享自己的作品，也不要害怕向他人寻求坦诚的反馈**。Node.js 社区非常友善且乐于助人，为你提供了无数学习与成长的契机。**谁知道这些机缘最终会把你引向何方呢**？

励志故事就先讲到这里——下面正式进入学习环节。

---

## Node.js 哲学/理念（The Node.js philosophy）

每个编程平台都有其自身的哲学——一套为社区普遍认可的原则与准则，或者说一种行事理念，它既影响着平台本身的演进，也塑造着应用的开发与设计方式。这些原则有些源自技术本身，有些得益于其生态系统的支撑，有些仅仅是社区中的流行趋势，还有些则是从其他平台借鉴并演进而来的理念。

在 Node.js 中，部分原则直接出自其创始人 Ryan Dahl 之手，另一些则来自核心代码贡献者或社区中富有感召力的领军人物，最后还有一些承袭自更广泛的 JavaScript 运动。

这些准则并非死板的教条，应当秉持**务实精神**灵活运用。不过，当你在设计软件、寻找灵感时，它们往往能提供莫大的帮助。

> 如果你好奇还有哪些软件开发哲学的例子，可以在 Wikipedia 上查看一份详尽的列表：[nodejsdp.link/dev-philosophies](https://nodejsdp.link/dev-philosophies)。

---

### 精简核心（Small core）

从历史上看，Node.js 核心——包括**运行时（runtime）**和**内置模块（built-in modules）**——一直被刻意保持在极简状态，而将绝大多数功能留给"用户空间"（userland，亦称 userspace），即核心之外的模块生态系统。

这种做法使社区能够快速开展实验并开发出新方案，而不必受制于单一且演进缓慢的核心实现。保持核心精简不仅更易于维护，还通过鼓励用户空间模块的创新，为整个社区带来了积极影响。

不过，近年来保持 Node.js 核心极简的原则不再像过去那样严格。

社区对内置更多功能表现出了浓厚兴趣，因此多项重要能力被直接纳入了核心，包括**命令行参数解析（command-line argument parsing）**、**WebSockets**、**单元测试框架（unit testing framework）**、**文件监听能力（file watch capability）**、**文件通配符匹配（file globbing）**、**Web `fetch` API** 等等。

这一转变并未动摇 Node.js 社区的核心原则，而是反映了它的自然演进：许多通用接口如今已经成熟稳定，将它们纳入核心，让开发者无需借助第三方库即可便捷调用，实属顺理成章之举。

---

### 小模块（Small modules）

Node.js 将**模块（module）**概念作为组织程序代码的基本手段，它是构建应用程序与可复用类库的基石。在 Node.js 中，最受推崇的原则之一便是设计**小模块**（以及小软件包）——这不仅指代码体积小巧，更重要的是职责范围（scope）足够聚焦。

这一原则根植于 **Unix 哲学（Unix philosophy）**，尤其源于其中的两条箴言：

* “小即是美。”（Small is beautiful.）
* “让每个程序只做好一件事。”（Make each program do one thing well.）

Node.js 将这些理念提升到了一个全新高度。借助其**模块管理器（module managers）**——其中最流行的是 **npm**、**pnpm** 和 **yarn**——Node.js 通过确保依赖同一软件包不同版本的两个（或多个）包各自使用独立安装的版本，有效化解了依赖地狱（dependency hell）问题，从而避免了版本冲突。这一特性使得软件包可以放心依赖大量小巧且职责明确的依赖项，而无需担心引发冲突。

举例来说，假设我们有一个项目使用了两个依赖：`depA` 和 `depB`。两者都依赖第三个库 `depC`，但所需版本不同——`depA` 需要 `depC@1.0.0`，而 `depB` 需要 `depC@2.0.0`。Node.js 通过如下方式组织依赖目录，从而毫无冲突地处理这一情况：

```text
.
└── node_modules
    ├── depA@1.0.0
    │   └── node_modules
    │       └── depC@1.0.0
    └── depB@1.0.0
        └── node_modules
            └── depC@2.0.0
```

在这里，系统中同时安装了 `depC` 的两个版本：`depA` 下安装的是 `1.0.0` 版本，`depB` 下安装的是 `2.0.0` 版本。通过这种方式，Node.js 确保当 `depA` 需要 `depC` 时加载 `1.0.0` 版本，而 `depB` 需要 `depC` 时加载 `2.0.0` 版本，彻底避免了版本冲突。

这种做法在其他平台上或许显得不切实际甚至完全不可行，但在 Node.js 中却是司空见惯的常态（this practice is the norm）。它带来了**极致的代码复用性**——事实上，极致到我们有时会看到整个软件包仅由一个寥寥几行代码的模块构成，例如用于检查数组是否已排序的库 `is-sorted`（[nodejsdp.link/is-sorted](https://nodejsdp.link/is-sorted)）。

除了在复用性上的显著优势外，小模块还具备以下优点：

* 更易于理解和使用；
* 更便于测试和维护；
* 体积轻巧（以 KB 计），既非常适合在浏览器端使用（因为 **npm 仓库（npm registry）**同时服务于 Node.js 与前端应用），也十分契合 **AWS Lambda** 这类对启动速度有严格要求的**无服务器环境（serverless environments）**。

拥有更小巧、更聚焦的模块，让每个人都能共享或复用哪怕最微小的代码片段；这正是将“不要重复自己”（Don't Repeat Yourself，DRY）原则践行到了一个全新的境界。

> 尽管小模块原则依然适用，但近年来**供应链漏洞（supply chain vulnerabilities）**（[nodejsdp.link/supply-chain](https://nodejsdp.link/supply-chain)）的频发，已让整个软件行业在引入第三方依赖时变得更加审慎，Node.js 项目也不例外。在引入新依赖之前，务必仔细评估该第三方模块是否维护良好，以及添加它是否确有必要。第三方依赖越多，其中某个依赖遭到入侵并波及项目安全的风险就越高。

---

### 小接口面（Small surface area）

除了代码体积小、职责范围聚焦之外，Node.js 模块的另一大理想特质，是**向外界暴露尽可能少的功能**。这样做打造出的 API 不仅使用起来更清晰明了，也更不容易被误用。事实上，绝大多数时候，组件的使用者只关心其中非常有限且聚焦的一组功能，既不需要扩展它的能力，也无需触及更高级的特性。

在 Node.js 中，定义模块时一种非常常见的模式是**只暴露单一功能（one functionality）**（例如一个函数或一个类），原因很简单：它提供了一个**唯一且毫无歧义的清晰入口点**。

许多 Node.js 模块的另一个特点在于，**它们的设计初衷是供人使用，而非供人扩展**。通过禁止扩展来锁定模块内部实现，乍看之下似乎不够灵活，但实际上它能简化实现逻辑、降低维护难度，并提升易用性。落到实践中，这意味着优先暴露函数而非类，并确保不向外界泄露任何内部实现细节。

---

### 简洁与务实（Simplicity and pragmatism）

你听说过 KISS 原则（Keep It Simple, Stupid）吗？著名计算机科学家 Richard P. Gabriel 曾提出**“越差越好”（worse is better）**这一术语，用来描述这样一种模型：在软件设计中，更少、更简单的功能反而是更好的设计选择。他在论文《“越差越好”的崛起》（*The Rise of "Worse is Better"*）中写道：

> [!note]
>
> “设计必须简洁，无论是在实现上还是在接口上都是如此。实现简洁甚至比接口简洁更重要。简洁性是设计中最核心的考量。”
>
> “The design must be simple, both in implementation and interface. It is more important for the implementation to be simple than the interface. Simplicity is the most important consideration in a design.”

相较于追求完美、功能大而全的软件，设计简洁的软件之所以是一项良好实践，原因有以下几点：

* 实现起来投入的精力更少（It takes less effort to implement）；
* 能够以更少的资源实现更快的交付（It allows shipping faster with fewer resources）；
* 更易于调整和适应变化（It’s easier to adapt）；
* 更易于维护和理解（It’s easier to maintain and understand）。

这些因素带来的积极效应能够鼓励社区参与贡献，并推动软件本身持续成长与完善。

在 Node.js 中，JavaScript 务实的语言特质为这一原则提供了有力支撑。在这里，你很少见到复杂的**类继承体系（class hierarchies）**，取而代之的通常是简洁的类、函数与**闭包（closures）**。

纯粹的面向对象设计（object-oriented designs）往往试图借助数学概念来为现实世界建模，却容易忽略现实世界本身的不完美与复杂性。

事实上，**软件永远只是对现实世界的一种近似**。与其耗费大量精力、编写海量代码去维护近乎完美的软件抽象，不如专注于在可控的复杂度下快速交付可用功能——这样做往往更容易取得成功。

贯穿全书，你会频繁看到这一原则的身影。例如，像**单例模式（Singleton）**或**装饰器模式（Decorator）**这类传统设计模式，在 Node.js 中都可以采用非常简洁的方式来实现——**它们或许不够完美，但在实际开发中通常足够实用**。

在 Node.js 中，我们更偏爱**直截了当、切实可行的方案**，而非复杂却号称无懈可击的设计。这并不意味着我们在降低标准；恰恰相反，我们是在**广泛的功能覆盖及随之而来的复杂度**，与**简洁性及清晰的边界**之间，审慎地权衡取舍。

接下来，我们将深入 Node.js 核心内部，揭开其内部模式与事件驱动架构（event-driven architecture）的面纱。

---

## Node.js 的工作原理（How Node.js works）

在本节中，你将了解 Node.js 的内部运作机制，并认识处于其异步特性最核心位置的**反应器模式（reactor pattern）**。我们将探讨单线程架构（single-threaded architecture）与**非阻塞 I/O（non-blocking I/O）**等关键概念，并展示这些要素如何共同构成 Node.js 平台的基石。

理解 Node.js 的工作原理，对于掌握这一运行时以及编写整洁、高效的代码至关重要。

> 尽管由于 Node.js 能够在单个线程上并发处理异步任务，我们通常将其描述为"单线程"，但这并不意味着它在执行某些操作时无法借助**后台线程（background threads）**。Node.js 使用单一线程来运行**事件循环（event loop）**，但在需要时，它也可以将 **CPU 密集型任务（CPU-intensive tasks）** 放到独立线程上执行，从而更高效地处理复杂运算。
>
> 在第 11 章《进阶实战方案》（*Advanced Recipes*）中，我们将探讨如何利用**工作线程（worker threads）** 并行执行这类高 CPU 负载的任务，以此展示 Node.js 在必要时如何突破其单线程特性的限制。

---

### I/O 往往是性能瓶颈（I/O is often the bottleneck）

无论你选择哪种编程语言，**I/O**（input/output，即**输入/输出**的简称）无疑都是计算机各项基础操作中最慢的一环。

- 访问 **RAM** 的耗时在纳秒量级（10E-9 秒），而访问磁盘或网络数据则在毫秒量级（10E-3 秒）。
- 带宽（bandwidth）方面也是如此：RAM 的传输速率稳定在 GB/s 量级，而磁盘或网络则在 MB/s 到（乐观情况下）GB/s 之间波动。
- 从 CPU 开销来看，I/O 通常并不昂贵，但它会在请求发送至设备到操作完成之间引入一段延迟。

> 你可以在《操作系统》和《计算机组成原理》中建立对这种开销的直觉。

除此之外，我们还必须考虑**人为因素**。事实上，在许多场景下，应用的输入直接来自真实用户——例如一次鼠标点击——因此，**I/O 的速度与频率并不仅仅取决于技术层面**，它甚至可能比磁盘或网络慢上好几个数量级。

尽管 I/O 天生缓慢，Node.js 在设计上却能以极高的效率应对它。其**非阻塞、事件驱动架构（non-blocking, event-driven architecture）**使系统即便在等待 I/O 操作完成期间也能保持高响应性；对于需要执行大量 I/O 且不能牺牲性能的应用而言，这让 Node.js 成为了绝佳选择。

不过，要理解 Node.js 的**非阻塞模型（non-blocking model）**是如何运作的，我们需要先简要探讨一下**阻塞 I/O（blocking I/O）**的概念。

---

### 阻塞 I/O

在传统的**阻塞 I/O** 编程中，发起 I/O 请求对应的函数调用会阻塞当前线程的执行，直到该操作完成为止。这段阻塞时间短则几毫秒（例如磁盘访问），长则可能达到数分钟甚至更久（例如等待用户按键等交互操作产生的数据）。

下面的伪代码展示了一个针对**套接字（socket）**执行的典型阻塞线程：

```ts
// blocks the thread until the data is available
data = socket.read()
// data is available
print(data)
```

有一点必须清楚：采用阻塞 I/O 实现的 Web 服务器，无法在同一个线程中处理多个连接。这是因为在任意一个套接字上执行的 I/O 操作，都会阻塞对其他所有连接的处理。

解决这一问题的传统做法，是**为每个并发连接分配一个独立的线程（或进程）**。这样一来，即便某个线程因 I/O 操作而被阻塞，也不会影响其他连接的可用性，因为它们运行在各自独立的线程中。

下图展示了这一场景：

![image-20261215020009371](./01-the-nodejs-platform.assets/image-20261215020009371.png)

> 图 1.1：使用多线程处理多个连接
>
> **idle time（线程空闲时间）**

图 1.1 重点凸显了每个线程处于空闲状态、等待对应连接传来新数据所耗费的大量时间。

如果再考虑到任何类型的 I/O 都可能阻塞请求（例如与数据库或文件系统交互时），我们很快就会意识到，**一个线程为了等待 I/O 操作的结果，不得不频繁陷入阻塞**。遗憾的是，从系统资源的角度来看，**线程的开销**并不低廉——它不仅会占用内存，还会引发**上下文切换（context switches）**。

因此，为每个连接维持一个长期运行的线程，却让它在绝大部分时间里闲置不用，无疑是在浪费宝贵的内存和 **CPU 周期（CPU cycles）**。

这里的核心结论在于：**通过传统的阻塞方式实现并发通常需要依赖多线程，而这在系统资源上的代价十分高昂。** 相比之下，Node.js 采用的**非阻塞、单线程**方式，在处理 I/O 操作时能够高效得多。

> 如需进一步深入了解上述概念，建议查阅 Wikipedia 上关于计算机线程的词条：[nodejsdp.link/thread](https://nodejsdp.link/thread)。

---

#### 复习一下 socket

套接字（socket）是**主机上应用进程与运输层之间的接口**，是应用进程用来标识一条通信的端点。它是操作系统提供给应用程序、用来收发网络数据的一套接口，是应用层和传输层（TCP/UDP）之间的桥梁。

套接字 = **IP 地址：端口号**。一个套接字唯一标识主机上应用进程的**一个通信端点**。

一条 TCP 连接由五元组唯一确定： `协议 + 本地IP + 本地端口 + 对端IP + 对端端口`

- IP：定位是哪一台机器
- 端口：定位这台机器上具体哪个进程 / 服务（比如 80、443、3000）
- 单个套接字（地址）只是二元组 `IP:端口`

两类最常见：

- **TCP socket**：面向连接。先握手，可靠、有序，HTTP、数据库连接都用它。每一条 TCP 连接对应一个连接 socket。

  流程：服务端 bind → listen → accept 拿到新 socket 和客户端通话。

  1. 服务器先创建**监听 socket**（bind + listen），负责等待连接请求；
  2. 三次握手完成后，服务器得到一个新的**连接 socket**，专门用于和这个客户端传输数据；
  3. 监听 socket 继续等待下一个客户端。

- **UDP socket**：无连接。UDP socket 可以直接收发报文，不需要建立连接；一个 UDP socket 可以和多个对端通信。直接发数据包，不保证送达，DNS、一些直播用。

需要区分的概念：

- **服务端 socket（监听 socket）**：只负责等客户端来连接，不传输业务数据（`listen` 的那个）。
- **连接 socket**：`accept` 返回出来的，专门用来和这一个客户端收发数据。Node、Java 的 Web 服务器拿到的连接本质就是这种 socket。

高频考点：

1. **端口的作用**：区分同一主机上不同进程；IP 区分主机。合起来 `IP:port` 就是 socket，区分进程。
2. 在同一协议、同一 IP（主机） 下，**默认情况下**不同进程不能绑定同一个端口。
3. 一台服务器可以同时存在很多 socket：一个监听 socket + 多条连接对应的多个连接 socket。
4. 区分：
   - 套接字地址：`IP:port`；
   - 套接字接口：系统调用（socket、bind、listen、accept、connect、send、recv、close），是编程层面的。
5. 关闭 socket：本质**释放运输层资源**（释放端口、断开连接等）。在 TCP 中，调用 `close()` 触发四次挥手后，主动关闭的一方会进入 **`TIME_WAIT`** 状态（持续 2MSL），此时端口并没有立刻彻底释放；另外，关闭 socket 释放的不仅是运输层资源，还包括操作系统内核里的文件描述符（fd）和收发缓冲区内存。

总结：套接字是应用进程和运输层之间的接口，由 IP 地址和端口号组成（IP: 端口），标识通信的一个端点。TCP 连接由一对套接字唯一确定。应用进程通过套接字向运输层交付数据或者接收来自运输层的数据。

---

### 非阻塞 I/O（Non-blocking I/O）

除了阻塞 I/O 之外，大多数现代操作系统还支持另一种访问资源的机制，称为**非阻塞 I/O**。在这种工作模式下，**系统调用（system call）总会立即返回**，而**不会等待数据完成读取或写入**。如果调用发生时还没有可用结果，函数只会返回一个预定义常量，表明当前暂无数据可供返回。

例如，在 Unix 操作系统中，可以使用 `fcntl()` 函数来修改现有的**文件描述符（file descriptor）**，即指向本地文件或网络套接字的引用，通过传入 `O_NONBLOCK` 标志将其工作模式切换为非阻塞模式。当资源处于非阻塞模式时，如果没有就绪的数据可供读取，任何读操作都会返回错误码 `EAGAIN`。

处理非阻塞 I/O **最简单的方式**，是**在循环中主动检查资源，直到有数据可用为止**——这种方法称为**忙等待（busy-waiting）**。

下面的伪代码演示了如何结合非阻塞 I/O 与**主动轮询循环（active polling loop）**，从多个资源中读取数据：

```js
resources = [socketA, socketB, fileA]
while (!resources.isEmpty()) {
  for (resource of resources) {
    // try to read
    data = resource.read()
    if (data === NO_DATA_AVAILABLE) {
      // there is no data to read at the moment
      continue
    }
    if (data === RESOURCE_CLOSED) {
      // the resource was closed, remove it from the list
      resources.remove(i)
    } else {
      //some data was received, process it
      consumeData(data)
    }
  }
}
```

> 从上下文语义来看，此处本意应是移除当前的 `resources.remove(resource)` 。

可以看到，借助这种简单的技术，我们已经能够在同一个线程中处理不同的资源，但**它的效率依然不高**。

事实上，在上面的示例中，这个循环会不断遍历那些绝大部分时间都无数据可用的资源，从而白白消耗宝贵的 CPU 周期。**轮询算法**通常会造成大量 CPU 时间的浪费。接下来，我们来看看如何以更高效的方式实现非阻塞 I/O。

---

### 事件多路分解（Event demultiplexing）

忙等待显然不是处理非阻塞资源的理想技术，但幸运的是，大多数现代操作系统都提供了一种原生机制，能够高效地处理并发的非阻塞资源。

这就是**同步事件多路分解器（synchronous event demultiplexer）**，亦称为**事件通知接口（event notification interface）**。

> 如果你对这个术语不太熟悉，在电信领域中，**多路复用（multiplexing）**指的是将多路信号合并为一路信号的方法，**以便在容量有限的传输介质上轻松传输**。
>
> **多路分解（demultiplexing）**则是相反的操作，指**将合并后的信号重新拆分回原来的各个组成信号**。这两个术语在其他领域（例如视频处理）中也常被用来泛指"将不同事物合而为一"以及相反的拆分操作。

这种事件多路分解器会**监控多个资源**，并在**其中某个资源的读或写操作完成时**生成一个事件（或一组事件）。

其优势在于，**同步事件多路分解器会一直阻塞，直到有新事件需要处理为止**。

> 对比上面的阻塞 I/O 那张图：它不再让每个连接单独开一个线程 idle 等待，而是用这一个多路分解器统一等事件。

下面的伪代码演示了如何使用通用的同步事件多路分解器从两个不同资源中读取数据：

```js
watchList.add(socketA, FOR_READ) // 1
watchList.add(fileB, FOR_READ)
while (events = demultiplexer.watch(watchList)) { // 2
  // event loop
  for (event of events) { // 3
    // This read will never block and will always return data
    data = event.resource.read()
    if (data === RESOURCE_CLOSED) {
      // the resource was closed, remove it from the watched list
      demultiplexer.unwatch(event.resource)
    } else {
      // some actual data was received, process it
      consumeData(data)
    }
  }
}
```

我们来逐步拆解上述伪代码的执行过程：

1. 将各个资源添加到一个数据结构中，并将**每个资源与特定操作**（在本例中为 `read`）关联起来。
2. 用这组待监控的资源初始化多路分解器。`demultiplexer.watch()` 的调用是**同步且阻塞**的，**不占用 CPU**，直到任意一个被监控资源触发我们关心的事件（可读，即 `read`）。一旦发生这种情况，事件多路分解器便会从该调用返回，此时便得到了一组可供处理的新事件，即函数才返回事件集合。
3. 逐一处理事件多路分解器返回的每个事件。此时，与每个事件关联的资源都已确保处于可读状态，在读取过程中绝不会发生阻塞。
4. 当所有事件处理完毕后，程序执行流会再次阻塞在事件多路分解器上，等待新事件的到来。这一机制就称为**事件循环（event loop）**。

值得注意的是，借助这一模式，我们现在无需使用忙等待技术，就能在单个线程内处理多个 I/O 操作。

至此，我们为何称之为"多路分解"也就不言自明了：**仅凭单个线程，我们就能同时应对多个资源**。图 1.2 将帮助你直观理解，使用同步事件多路分解器与单线程处理多个并发连接的 Web 服务器内部是如何运转的：

![image-20261215050431359](./01-the-nodejs-platform.assets/image-20261215050431359.png)

> 图 1.2：使用单线程处理多个连接
>

如图所示，仅使用单个线程并不会削弱我们并发执行多个 I/O 密集型任务（I/O-bound tasks）的能力。**这些任务是在时间维度上错开排布的，而不是分散到多个线程中去执行**。正如在图 1.2 中清晰看到的那样，这样做有一个显而易见的优势：**将线程的总空闲时间降到了最低**。

但这并不是选择该 I/O 模型的唯一原因。事实上，单线程模型还对程序员处理并发的整体方式产生了积极影响。

在阅读本书的过程中，你会看到，由于不存在**进程内竞态条件（in-process race conditions）**，也无需在多线程之间进行同步，我们得以采用简单得多的并发策略。

---

### 阻塞（Blocking）：阶段性总结

在这段内容里，**"阻塞"（Blocking）指的是：当代码执行到某个 I/O 调用时，当前线程会停下来"原地干等"，后面的代码无法继续执行，直到这个操作完成（例如数据到达或读取完毕）才会恢复运行。**

具体可以从三个层面来理解：

**（1）代码层面：执行流卡住**

看文中的伪代码：

```javascript
data = socket.read() // 如果对方还没发数据，程序就停在这一行
print(data)          // 上一行没返回结果，这一行永远不会执行
```

只要 `socket.read()` 没拿到数据，这个线程就什么都干不了，既不能执行 `print(data)`，也不能去处理别的用户的连接。

**（2）操作系统层面：线程被挂起（休眠）**

阻塞并不是让 CPU 疯狂空转，而是操作系统把当前线程**挂起（移出 CPU 执行队列）**，让它进入休眠/空闲状态（文中提到的 `idle time`），直到网卡或磁盘把数据准备好、通知操作系统后，操作系统才会重新唤醒这个线程继续往下跑。

**（3）文中两种"阻塞"的区别**

文章前后其实提到了两次"阻塞"，但效果完全不同：

| 模式                | 等待方式 / 阻塞点                                     | 线程状态                                   | 优缺点                                             |
| ------------------- | ----------------------------------------------------- | ------------------------------------------ | -------------------------------------------------- |
| **传统阻塞 I/O**    | 卡在**单个连接**的 `socket.read()` 上                 | 只能等这一个连接，干等期间无法服务其他连接 | 并发高时必须开大量线程，内存和上下文切换开销极大   |
| **非阻塞 + 忙等待** | **不阻塞**，`read()` 没数据立刻返回 `EAGAIN`          | 线程在 `while` 循环里不停询问，永不停歇    | 单线程能管多个连接，但疯狂空转浪费 CPU             |
| **事件多路分解**    | 阻塞在 `demultiplexer.watch()` 上，**统一等所有连接** | 无事可做时休眠，任一资源就绪即唤醒         | 既不浪费 CPU（无事可做时才休眠），又能单线程高并发 |

简单来说，**"阻塞"本身不是坏事，坏的是"一对一死等"**。

所以 Node.js 的“异步非阻塞”并不等于“线程从不阻塞”——它只是把阻塞**从每个连接各自阻塞**，收敛为**事件循环统一阻塞等待**。这也是它能在单线程下处理海量并发连接的关键。

---

### 反应器模式（The reactor pattern）

现在我们可以正式介绍**反应器模式**了——它是前面几节所述算法的一种变体，也是 Node.js 在底层所采用的核心机制。

反应器模式的核心思想，是为每个 I/O 操作关联一个**处理器（handler）**。在 Node.js 中，处理器由回调（`callback`）函数（常简写为 `cb`）来表示。

**一旦事件产生并被事件循环处理，对应的处理器就会立即被调用**。反应器模式的结构如图 1.3 所示：

![image-20261215143509179](./01-the-nodejs-platform.assets/image-20261215143509179.png)

> 图 1.3：反应器模式

在采用反应器模式的应用中，整个执行流程如下：

1. **Application → Event Demultiplexer（事件多路分发器）**：
   应用向**事件多路分解器（Event Demultiplexer）**提交请求，从而**发起一个新的 I/O 操作**，同时**指定一个处理器**，用于在操作完成时调用。向事件多路分解器提交新请求是一个**非阻塞调用**，会**立即将控制权交还给应用**。
2. **Event Demultiplexer → Event Queue（事件队列）**：
   内核监控这些资源；当一组 I/O 操作完成时，事件多路分解器会将**对应的一组事件**推入**事件队列（Event Queue）**。
3. **Event Queue → Event Loop（事件循环）**
   此时，事件循环开始遍历事件队列中的各项事件。
4. **Event Loop → Execute Handler（执行处理器）**：
   针对每个事件，调用其关联的处理器。
5. **处理器本身属于应用代码**（回调函数属于应用程序上的代码），在其执行完毕后，会将控制权交还给事件循环（5a）。
   在处理器执行期间，它也可以请求新的异步操作（5b），从而将新的任务项添加到事件多路分解器中（1）。
6. **Event Loop → Event Demultiplexer（第 6 步）**：
   当事件队列中的所有条目都处理完毕后，事件循环会再次阻塞在事件多路分解器上；待有新事件就绪时，再触发新一轮循环。

至此，这种异步行为的脉络已经十分清晰：**应用在某一时刻表达访问某项资源的意图（且不发生阻塞），并提供一个处理器；等到该操作在未来的另一时刻完成时，再由系统调用该处理器。**

> [!note]
>
> 当事件循环判定不再有任何待处理的操作或事件时，Node.js 应用就会退出。具体而言，当事件多路分解器中不再存在任何活跃句柄（active handles）或请求（例如定时器、打开的套接字或文件系统操作）时，事件循环便会停止。
>
> 不过，某些特定资源——如运行中的 HTTP 服务器、打开的网络套接字或挂起的 I/O 操作——会通过持续注册事件来保持事件循环处于活跃状态。例如，对于 HTTP 服务器而言，调用 `http.createServer()` 会创建一个在指定端口上进行监听的服务器。
>
> 这个处于监听状态的套接字会被事件循环视为一个活跃句柄。只要服务器仍在监听，Node.js 就会一直维持该套接字以接收传入连接，从而使进程持续运行。只有当该套接字被显式关闭，且系统中不再残留其他活跃句柄时，事件循环才会退出。

现在，我们终于可以为处于 Node.js 核心地位的**反应器模式**下一个明确定义了：**它通过阻塞等待一组被监控资源产生新事件来处理 I/O；先阻塞等待，直到被监控的一组资源上出现新事件，随后做出响应（react），将每个事件分发给其关联的处理器。**

> We can finally define the reactor pattern, the pattern at the heart of Node.js: it handles I/O by blocking until new events are available from a set of observed resources and then **reacts** by dispatching each event to an associated handler.

> [!note]
>
> 切勿将**反应器模式**与前摄器模式（proactor pattern）混为一谈，尽管两者的目标都是并发管理多个 I/O 操作。虽然目标相似，但它们在事件处理方式上存在显著差异：
>
> - 在反应器模式中，应用对 I/O 操作何时执行以及如何执行拥有更高的控制权，因为它响应的是“I/O 已就绪”的信号；
> - 相比之下，前摄器模式将整个 I/O 过程抽象了出来，仅在操作彻底完成后才通知应用。由于 Node.js 采用的是反应器模式，这里就不深入展开前摄器模式了。
>
> 如果你感兴趣，可以访问 [nodejsdp.link/proactor](https://nodejsdp.link/proactor) 了解更多详情。

---

### libuv：Node.js 的 I/O 引擎

每个操作系统都有各自专属的事件多路分解器接口：Linux 上是 `epoll`，macOS 上是 `kqueue`，Windows 上则是 **I/O 完成端口（I/O completion port，IOCP）** API。

不仅如此，即便在同一个操作系统内部，不同类型资源上的各类 I/O 操作，其行为表现也可能大相径庭。例如，在 Unix 操作系统中，普通的文件系统文件并不支持非阻塞操作；因此，为了模拟非阻塞行为，必须在事件循环之外借助独立线程来处理。

不同操作系统之间以及同一操作系统内部的种种不一致性，**要求我们为事件多路分解器构建一层更高层级的抽象**。这正是 Node.js 核心团队打造名为 **libuv** 的原生库（native library）的原因——其目标在于**让 Node.js 兼容所有主流操作系统，并将不同类型资源的非阻塞行为统一规范化**。**libuv 是 Node.js 的底层 I/O 引擎**，或许也是构建 Node.js 所依赖的最核心组件。

除了对底层系统调用进行抽象之外，libuv 还实现了反应器模式，从而提供了一套 API，用于创建事件循环、管理事件队列、执行异步 I/O 操作以及将其他类型的任务加入队列。

> 若想深入了解 libuv，Nikhil Marathe 编写的免费在线图书是一份极佳的学习资料，访问地址为 [nodejsdp.link/uvbook](https://nodejsdp.link/uvbook)。

---

### Node.js 的完整配方

理解了反应器模式与 libuv 之后，我们已经揭开了驱动 Node.js 运转的部分核心组件。不过，要拼齐构建 Node.js 平台的完整配方，还需要另外三个关键要素：

* 一组**绑定（bindings）**，负责将 libuv 以及其他底层功能（low-level functionalities）封装并暴露给 JavaScript。
* **V8**，最初由 Google 为 Chrome 浏览器开发的 **JavaScript 引擎**。这也是 Node.js 如此快速高效的原因之一。V8 凭借其革命性的设计、卓越的执行速度以及高效的内存管理而备受赞誉。
* 一个**核心 JavaScript 库**，用于实现高层级的 Node.js API。

以上便是构建 Node.js 的完整配方，下图展示了它的最终架构：

![image-20261215175020098](./01-the-nodejs-platform.assets/image-20261215175020098.png)

> 图 1.4：Node.js 内部组件
>

至此，我们探索 Node.js 内部机制的旅程告一段落。接下来，我们将探讨在 Node.js 中使用 JavaScript 时需要重点考量的几个方面。

---

## Node.js 中的 JavaScript

刚才分析的这套架构带来了一个重要结果：我们在 Node.js 中使用的 JavaScript，与在浏览器中使用的 JavaScript 存在一定差异。

在浏览器（客户端）和 Node.js（服务端）中运行 JavaScript 的主要区别，在于它们的**执行环境（execution environments）**。

- 在浏览器中，JavaScript 是在用户访问网页时运行的，因此**必须处于一个安全受限的环境中**，以防止代码无限制地访问用户系统并引发潜在的安全漏洞。（浏览器本身就是一个沙箱）
- 而在服务端，我们拥有更高的控制权，并且通常需要访问数据库、文件系统、网络以及其他系统资源，才能构建出功能完备的应用。正因如此，Node.js 能够访问操作系统提供的所有服务。

尽管 Node.js 和浏览器都能执行 JavaScript，但**两者不同的使用场景与安全需求，导致它们的 API 存在显著差异**。其中最关键的一点在于：**在 Node.js 中没有 DOM，也不存在 `window` 或 `document` 对象。**

在本节概览中，我们将梳理在 Node.js 中使用 JavaScript 时需要牢记的几个关键事实。

---

### 放心运行最新的 JavaScript

在浏览器中使用 JavaScript 的一大主要挑战，在于我们的代码必须在形形色色的设备与浏览器上运行。不同浏览器之间可能存在细微差异，并且未必支持语言本身或 Web 平台的最新特性。这在过去曾是个老大难问题——如果你曾有过适配 Internet Explorer 6 的经历，肯定深有体会。

幸运的是，如今的浏览器在遵循标准方面做得好得多，而且更新频繁，这大大减少了意料之外的兼容性问题。如果你想使用最新特性，通常可以借助转译器（transpilers）和 **polyfill** 来确保它们正常运行。然而，这些工具会增加项目的复杂度，况且并非所有特性都能通过 polyfill 来模拟实现。

> **转译器**是一种将代码从一种编程语言或版本转换为另一种的工具，通常用于兼容旧环境。例如，转译器可以将现代 JavaScript（ES2025）语法转换为等价的 ES5 语法，使其能够在旧版浏览器或旧版 Node.js 中运行。
>
> **polyfill** 是一段代码（通常是一个库或函数），用于为原生不支持新特性的旧环境补充相应功能。它通过模拟新特性的行为，让开发者在不破坏兼容性的前提下使用这些特性。

在使用 Node.js 开发应用时，上述挑战都不复存在。

我们的 Node.js 应用通常运行在预先确定的操作系统与 Node.js 运行时之上。这带来了巨大的不同：我们可以针对特定的 JavaScript 和 Node.js 版本编写代码，从而确保代码在生产机器上运行时不会出现任何意外。

再加上新版 Node.js 内置了较新版本的 V8 引擎，这意味着我们**无需任何额外的转译步骤，就能放心使用绝大多数最新的 ECMAScript（ES）特性**。（ES 是 JavaScript 语言所基于的标准。）

不过需要牢记，如果我们正在开发一个供第三方使用的类库，仍然必须考虑到代码可能会运行在不同版本的 Node.js 上。在这种情况下，通行做法是以当前仍处于活跃维护期、最早的**长期支持（long-term support，LTS）版本**为目标，并在 `package.json` 中配置 `engines` 字段。这样一来，当用户尝试安装与其当前 Node.js 版本不兼容的软件包时，包管理器就会发出警告。

> 你可以访问 [nodejsdp.link/node-releases](https://nodejsdp.link/node-releases) 深入了解 Node.js 的发布周期；关于 `package.json` 中 `engines` 字段的参考文档，可查阅 [nodejsdp.link/package-engines](https://nodejsdp.link/package-engines)；最后，如果你想了解各个 Node.js 版本分别支持哪些 ES 特性，可以查看 [nodejsdp.link/node-green](https://nodejsdp.link/node-green)。

---

### 模块系统

Node.js 自诞生之日起就内置了一套模块系统，即便当时 JavaScript 语言本身尚未提供官方支持。Node.js 最初的模块系统称为 **CommonJS**，它使用 `require` 关键字，从内置模块或设备文件系统上的其他模块中导入函数、变量和类。

> 严格来说，在 CommonJS 中 `require` 并非 JavaScript 语言层面的关键字（不同于 ES 模块的 `import`），而是一个由 Node.js 模块封装器注入的普通函数。

CommonJS 对整个 JavaScript 世界而言具有革命性意义，甚至在客户端也广受欢迎——在前端开发中，它常与 **Webpack** 或 **Rollup** 等**模块打包工具（module bundlers）**配合使用，将代码构建为易于浏览器执行的**代码包（code bundles）**。

对 Node.js 而言，CommonJS 更是至关重要，它使开发者能够构建出结构清晰的大型应用，足以与其他服务端平台上的同类应用相媲美。

> **模块打包工具**是一种将多个 JavaScript 文件及其依赖合并为单个或少数几个文件（通常称为 **bundle**）的工具。这一过程有助于优化加载时间，并降低依赖管理的复杂度。
>
> 模块打包工具会分析各个模块之间的关系、解析依赖，并将其输出为可在浏览器或其他运行环境中高效执行的格式。

如今，JavaScript 已经拥有了 **ES 模块（ES modules）**语法（使用 `import` 关键字）。

不过，Node.js 只是在语法层面采纳了它，**其底层实现与浏览器有所不同**：浏览器主要处理**远程模块（remote modules）**，而 Node.js（至少目前为止）只处理位于本地文件系统上的模块。

在下一章中，我们将结合 Node.js 的语境，更详细地探讨模块。

---

### 全面访问操作系统服务

如前所述，尽管 Node.js 使用 JavaScript，但它并非运行在浏览器的边界之内。这使得 Node.js 能够为底层操作系统提供的所有主要服务建立**绑定（bindings）**。

例如，借助 `fs` 模块，我们可以访问文件系统上的任意文件（受操作系统级权限限制）；借助 `net` 和 `dgram` 模块，我们可以编写使用底层 TCP 或 UDP 套接字的应用。

我们还可以创建 HTTP(S) 服务器（通过 `http` 和 `https` 模块），或使用 OpenSSL 的标准**加密与哈希算法**（通过 `crypto` 模块）。

此外，我们也能访问部分 **V8 内部机制**（`v8` 模块），或在不同的 V8 上下文（V8 context）中运行代码（通过 `vm` 模块）。

我们还可以运行其他进程（通过 `child_process` 模块），或利用 `process` 全局变量获取当前应用自身的进程信息。具体来说，从 `process` 全局变量中，我们可以获取分配给该进程的**环境变量（environment variables）**列表（通过 `process.env`），或是应用启动时传入的**命令行参数**（通过 `process.argv`）。

在阅读本书的过程中，你将有机会用到这里介绍的许多模块；若需查阅完整参考，可访问 Node.js 官方文档：[nodejsdp.link/node-docs](https://nodejsdp.link/node-docs)。

---

### 运行原生代码

Node.js 提供的最强大能力之一，无疑是允许开发者创建能够绑定到**原生编译代码（native compiled code）**（例如使用 C、C++ 或 Rust 等编译型语言编写的代码）的用户空间模块。这为平台带来了巨大优势——它使我们既能复用已有组件，也能使用新编写的高性能编译型语言（如 C/C++）组件。借助 **Node-API** 接口，Node.js 官方为实现原生模块（native modules）提供了出色的支持。

那么这样做有什么好处呢？首先，它让我们几乎不费吹灰之力就能复用海量现有的开源库；更重要的是，企业可以直接复用自家的 C/C++ **遗留代码（legacy code）**，而无需对其进行迁移。

另一个重要考量在于，要访问底层特性（low-level features）——例如与**硬件驱动（hardware drivers）**或**硬件端口**（如 USB 或串口）通信——原生代码依然不可或缺。事实上，正是得益于链接原生代码的能力，Node.js 在**物联网（Internet of Things，IoT）**和自制机器人领域广受欢迎。

最后，尽管 V8 执行 JavaScript 的速度已经非常（非常）快，但与直接执行原生代码相比，仍然存在一定的性能损耗。在日常计算场景中，这很少会成为问题；但对于 **CPU 密集型应用**（例如涉及大量数据处理与操作的应用），**将这部分工作委托给原生代码往往非常合理**。

同样值得一提的是，如今大多数 **JavaScript 虚拟机（JavaScript virtual machines，VMs）**（也包括 Node.js）都已经支持 **WebAssembly（Wasm）**。这是一种**底层指令格式（low-level instruction format）**，允许我们将 JavaScript 以外的语言（如 C++ 或 Rust）编译为可由 JavaScript 虚拟机"执行"的格式。它能带来上述诸多优势，且无需直接与原生代码对接。

> 你可以在该项目的官方网站上了解更多关于 Wasm 的信息：[nodejsdp.link/webassembly](https://nodejsdp.link/webassembly)。

---

### Node.js 与 TypeScript

**TypeScript** 是由 Microsoft 开发的开源语言，旨在为 JavaScript 引入一套**强静态类型系统（strong static type system）**。

你可以将 TypeScript 视为带有额外特性的增强版 JavaScript。例如，借助 TypeScript，开发者可以指定函数接收的参数类型、返回值类型或对象的结构。这些类型会在代码运行前接受检查，从而及早发现访问不存在的属性或传入错误参数等问题。这能让代码更加安全、健壮，在代码上线前就拦截大量 Bug。

有一点必须明确：**TypeScript 代码无法直接在 Node.js 等 JavaScript 平台上运行。** 相反，TypeScript 用于**静态分析（static analysis）**，必须经过编译（或称"转译"）转换为纯 JavaScript 后才能执行。这一过程会将 TypeScript 转换为可在支持 JavaScript 的环境中运行的 JavaScript 文件。

尽管这一额外步骤看似增加了工作量，但尽早捕获错误与提升代码质量所带来的收益非常可观，在大型项目中尤为如此。

---

#### 在 Node.js 中使用 TypeScript

如果你想在 Node.js 中使用 TypeScript，有多种方案可供选择。

第一种方案是使用官方的 TypeScript 编译器，将 TypeScript 文件转换为可由 Node.js 执行的等价 JavaScript 文件。要在项目中安装 TypeScript，可运行：

```bash
npm install --save-dev typescript
```

例如，如果你有一个名为 `example.ts` 的 TypeScript 文件，可以使用以下命令将其转译为 JavaScript：

```bash
npx tsc example.ts
```

该命令会先检查 `example.ts` 中是否存在类型错误；如果一切正常，便会将其转换为纯 JavaScript，生成一个名为 `example.js` 的文件。随后，你就可以用 Node.js 执行 `example.js`：

```bash
node example.js
```

在开发应用的过程中，每次运行代码前都手动转译一遍会非常繁琐。所幸，社区已有 `ts-node` 和 `tsx` 等工具可以自动帮你完成这一步。

要安装 `ts-node` 或 `tsx`，可运行：

```bash
npm install --save-dev ts-node
# or
npm install --save-dev tsx
```

之后，你就可以直接执行 `example.ts`：

```bash
npx ts-node example.ts
# or
npx tsx example.ts
```

此外，`tsx` 还可以作为 **Node.js 加载器（loader）**使用——当你需要直接调用 `node` CLI 时（例如在执行代码时需要传递额外的命令行选项参数），这种方式会非常方便：

```bash
node --import=tsx example.ts
```

> [!note]
>
> 加载器（Loaders）是一种允许开发者自定义 Node.js 模块加载与处理方式的机制。
>
> 默认情况下，Node.js 使用其内置的模块加载系统（CommonJS 或 ES 模块），但借助自定义加载器，你可以拦截并修改原有的加载行为。
>
> 使用像 `tsx` 这样的自定义 TypeScript 加载器，就能在加载过程中拦截 TypeScript 模块，将其转译为 JavaScript，再把生成的代码交给 Node.js 执行。这省去了单独的构建步骤，让开发工作流更加顺畅、灵活。

> [!tip]
>
> 请注意，使用 `ts-node` 和 `tsx` 这类工具直接运行 TypeScript 代码时，代码是即时（on the fly）转译的。这意味着每次运行代码都会产生转译的时间开销。尽管这种方式在开发阶段非常便利，但在部署到生产环境之前，**预先转译代码**会高效得多——这能避免运行时的转译开销，确保更佳的性能表现。

Node.js 核心团队正在投入大量精力，致力于将 TypeScript 打造为平台的**一等公民（first-class citizen）**，因此可以预见，未来无需安装第三方工具就能直接运行 TypeScript 代码将变得越来越容易。

事实上，从 **Node.js 24** 开始，你已经可以通过**内置类型剥离（built-in type stripping）**机制，直接使用 `node` CLI 执行 TypeScript 文件。不过，该机制仅支持**可擦除的 TypeScript 语法（erasable TypeScript syntax）**，且 Node 会忽略 `tsconfig.json`，因此实际使用效果可能因场景而异。

如果需要使用完整的 TypeScript 特性，借助专门的运行器（runner）仍是最佳选择。如需了解最新指南，请参阅 [nodejsdp.link/node-ts](https://nodejsdp.link/node-ts)。

---

#### `@types/node` 包

在 Node.js 环境中开发 TypeScript 应用时，你应当引入 `@types/node` 包以获得流畅的开发体验。该包为 TypeScript 提供了 Node.js 所需的**类型定义（type definitions）**，从而在你的 IDE 中启用**强类型检查（strong typing）**与增强的**自动补全（autocompletion）**功能。

Node.js 本身是用 JavaScript 编写的，天生不包含类型定义。因此，如果没有 `@types/node`，TypeScript 就无法获知 Node.js 特有的全局对象、模块与 API，进而难以编写**类型安全（type-safe）**的代码。

`@types/node` 包涵盖了整个 Node.js API 的类型定义，从 `fs`、`http`、`path` 等核心模块，到 `process` 和 `Buffer` 等全局对象，无一遗漏。将该包引入项目后，你就能充分利用 TypeScript 强大的静态类型检查能力，在开发早期捕获潜在 Bug。

此外，它还能在代码编辑器中提供全面的自动补全，不仅加快了开发速度，还降低了因方法误用或参数配置错误而引发问题的概率。

你可以使用 npm 安装 `@types/node` 包：

```bash
npm install --save-dev @types/node
```

该命令会将 `@types/node` 包添加为**开发依赖（development dependency）**（即仅在开发阶段安装，而不会安装到生产环境中）。

> 尽管 TypeScript 优势众多，但它并非本书的讲解重点。在有助于阐明特定主题时，我们会提供相应的 TypeScript 示例与技巧。
>
> 但如果你希望系统全面地入门 TypeScript，建议访问其官方网站：[nodejsdp.link/ts](https://nodejsdp.link/ts)。如果你已经熟悉 TypeScript，本书依然对你大有裨益——书中探讨的设计模式与技术均可轻松应用到任何 TypeScript 项目中。

---

