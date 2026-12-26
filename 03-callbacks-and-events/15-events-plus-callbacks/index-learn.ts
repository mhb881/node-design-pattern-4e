import { get } from "node:https";
import { EventEmitter } from "node:events";

type DownloadEvents = {
  progress: [downloaded: number, total: number];
};

type DownloadCallBack = (err: Error | null, data?: Buffer) => void;

// 1
function download(url: string | URL, cb: DownloadCallBack) {
  const eventEmitter = new EventEmitter<DownloadEvents>(); // 2

  // 3
  const req = get(url, (resp) => {
    const chunks: Buffer[] = []; // 4
    let downloadedBytes = 0;
    const fileSize = Number.parseInt(resp.headers["content-length"] ?? "", 10);

    resp
      // 5
      .on("error", (err) => {
        cb(err);
      })
      // 6
      .on("data", (chunk: Buffer) => {
        chunks.push(chunk);
        downloadedBytes += chunk.length;
        eventEmitter.emit("progress", downloadedBytes, fileSize);
      })
      // 7
      .on("end", () => {
        const data = Buffer.concat(chunks);
        cb(null, data);
      });
  });

  // 8
  req.on("error", (err) => {
    cb(err);
  });

  return eventEmitter;
}

download(
  "https://www.nodejsdesignpatterns.com/img/node-js-design-patterns.jpg",
  (err, data) => {
    if (err) {
      return console.error(`Download failed: ${err.message}`);
    }
    console.log("Download completed", data);
  },
).on("progress", (downloaded, total) => {
  console.log(
    `${downloaded}/${total} ` + `(${((downloaded / total) * 100).toFixed(2)}%)`,
  );
});
