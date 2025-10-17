import { loadConfig } from "./config";
import { createLogger } from "./logger";
import { startMonitor } from "./monitor";
import { startWebSocketMonitor } from "./websocket-monitor";
import { startHybridMonitor } from "./hybrid-monitor";
import { startDualWebSocketMonitor } from "./dual-websocket-monitor";

async function main(): Promise<void> {
  const config = loadConfig();
  const logger = createLogger(config.logLevel, config.logFile);

  const abortController = new AbortController();

  process.on("SIGINT", () => {
    logger.warn("SIGINT received. Shutting down gracefully...");
    abortController.abort();
  });

  process.on("SIGTERM", () => {
    logger.warn("SIGTERM received. Shutting down gracefully...");
    abortController.abort();
  });

  process.on("unhandledRejection", (reason) => {
    logger.error("Unhandled promise rejection.", {
      reason: reason instanceof Error ? reason.message : String(reason),
    });
  });

  process.on("uncaughtException", (error) => {
    logger.error("Uncaught exception.", {
      error: error instanceof Error ? error.message : String(error),
    });
    abortController.abort();
  });

  // Choose monitoring mode
  switch (config.monitoringMode) {
    case "dual":
      logger.info(
        "Starting in DUAL WebSocket mode (2x WebSockets + polling - ULTIMATE SECURITY)"
      );
      await startDualWebSocketMonitor(config, logger, abortController.signal);
      break;
    case "hybrid":
      logger.info(
        "Starting in HYBRID mode (WebSocket + polling fallback - RECOMMENDED FOR SECURITY)"
      );
      await startHybridMonitor(config, logger, abortController.signal);
      break;
    case "websocket":
      logger.info("Starting in WEBSOCKET mode (real-time, immediate response)");
      await startWebSocketMonitor(config, logger, abortController.signal);
      break;
    case "polling":
      logger.info("Starting in POLLING mode (traditional, slower)");
      await startMonitor(config, logger, abortController.signal);
      break;
    default:
      throw new Error(`Unknown monitoring mode: ${config.monitoringMode}`);
  }
}

main().catch((error) => {
  console.error("Fatal error starting monitor:", error);
  process.exit(1);
});
