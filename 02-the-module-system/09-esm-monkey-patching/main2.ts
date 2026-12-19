import loggerModule from "./logger.ts";
import "./replaceLogger3.ts";

loggerModule.logger.info("Hello, World!");
loggerModule.logger.warn("Free disk space is running low");
loggerModule.logger.error("Failed to connect to database");
loggerModule.logger.debug("main() is starting");
