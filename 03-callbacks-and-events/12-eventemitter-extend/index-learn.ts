import EventEmitter from "node:events";
import { readFile } from "node:fs";
import { Server } from "node:http";

type FindRegexEvents = {
  fileread: [file: string | URL];
  found: [file: string | URL, match: string];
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
  .on("fileread", (file) => console.log(`${file} was read\n`))
  .on("found", (file, match) =>
    console.log(`Matched "${match}" in file ${file}\n`),
  )
  .on("error", (err) => console.error(`Error emitted ${err.message}\n`));
