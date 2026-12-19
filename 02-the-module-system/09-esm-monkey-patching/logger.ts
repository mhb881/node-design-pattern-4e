export interface Logger {
  info(message: string): void;
  error(message: string): void;
  warn(message: string): void;
  debug(message: string): void;
}

export const logger: Logger = {
  info(message) {
    console.log(`[INFO]\t${message}`);
  },
  error(message) {
    console.log(`[ERROR]\t${message}`);
  },
  warn(message) {
    console.log(`[WARN]\t${message}`);
  },
  debug(message) {
    console.log(`[DEBUG]\t${message}`);
  },
};

// biome-ignore lint/style/noDefaultExport: useful for monkey patching
export default {
  logger,
};
