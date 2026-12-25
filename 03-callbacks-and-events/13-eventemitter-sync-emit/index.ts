import { EventEmitter } from "node:events";
import { readFileSync } from "node:fs";

type FindRegexEvents = {
  fileread: [file: string | URL];
  found: [file: string | URL, match: string];
  error: [err: NodeJS.ErrnoException];
};

class FindRegexSync extends EventEmitter<FindRegexEvents> {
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
    for (const file of this.files) {
      let content: string;
      try {
        // 这里是同步的
        content = readFileSync(file, "utf8");
      } catch (err) {
        this.emit("error", err as NodeJS.ErrnoException);
        continue;
      }

      this.emit("fileread", file);
      const match = content.match(this.regex);
      if (match) {
        for (const elem of match) {
          this.emit("found", file, elem);
        }
      }
    }
    return this;
  }
}

// 因为代码是同步的，所以下面这边也要提前注册好监听器
const findRegexSyncInstance = new FindRegexSync(/hello [\w.]+/);
findRegexSyncInstance
  .addFile(new URL("fileA.txt", import.meta.url))
  .addFile(new URL("fileB.json", import.meta.url))
  // this listener is invoked
  .on("found", (_file, match) => console.log(`[Before] Matched "${match}"`))
  .find()
  // this listener is never invoked
  .on("found", (_file, match) => console.log(`[After] Matched "${match}"`));
