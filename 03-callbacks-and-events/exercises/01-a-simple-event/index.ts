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
