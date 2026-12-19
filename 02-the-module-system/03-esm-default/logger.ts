// biome-ignore lint/style/noDefaultExport: demonstrating default export syntax
export default class Logger {
  name: string;

  constructor(name: string) {
    this.name = name;
  }

  log(message: string): void {
    console.log(`[${this.name}] ${message}`);
  }
}
