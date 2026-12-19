import { logger } from "./logger.ts";
import "./colorizeLogger.ts";

logger.info("Hello, World!");
logger.warn("Free disk space is running low");
logger.error("Failed to connect to database");
logger.debug("main() is starting");
