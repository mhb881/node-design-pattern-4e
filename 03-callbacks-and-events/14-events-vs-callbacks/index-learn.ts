import { EventEmitter } from "node:events";

type HelloEvents = {
  complete: [msg: string];
  error: [err: Error];
};

// EventEmitter
function helloEvents() {
  const emitter = new EventEmitter<HelloEvents>();
  setTimeout(() => emitter.emit("complete", "hello world event"), 100);
  return emitter;
}

helloEvents().on("complete", (msg) => console.log(msg));

// 回调函数
function helloCallback(cb: (_err: Error | null, msg?: string) => void) {
  setTimeout(() => cb(null, "hello world cb"), 100);
}

helloCallback((_err, message) => console.log(message));
