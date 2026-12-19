import { count, increment } from "./counter.ts";

console.log(count); // prints 0
increment();
console.log(count); // prints 1
// count++; // TypeError: Assignment to constant variable!
/**
 * 这证明，当一个实体被导入到当前作用域时，指向其原始值的绑定是无法更改的（只读绑定），
 * 除非被绑定的值在原模块自身的作用域内发生变化（实时绑定）
 * ——而这超出了调用方代码的直接控制范围
 */
