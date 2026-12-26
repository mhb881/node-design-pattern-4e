import { EventEmitter } from "node:events";

type HelloEvents = {
  complete: [message: string];
};

type HelloCallback = (err: Error | null, message: string) => void;

function helloEvents(): EventEmitter<HelloEvents> {
  const eventEmitter = new EventEmitter<HelloEvents>();
  setTimeout(() => eventEmitter.emit("complete", "hello world"), 100);
  return eventEmitter;
}

function helloCallback(cb: HelloCallback): void {
  setTimeout(() => cb(null, "hello world"), 100);
}

helloEvents().on("complete", (message) => console.log(message));
helloCallback((_err, message) => console.log(message));
