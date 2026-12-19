// biome-ignore lint/style/noDefaultExport: showcases default exports
export default function log(message: string): void {
  console.log(message);
}

export function info(message: string): void {
  log(`info: ${message}`);
}
