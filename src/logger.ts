import { appendFileSync } from "fs";

type LogLevel = "debug" | "info" | "warn" | "error";

const levelWeights: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const defaultLevel: LogLevel = "info";

function serialiseMeta(meta: Record<string, unknown> | undefined): string {
  if (!meta) {
    return "";
  }
  try {
    const rendered = JSON.stringify(meta);
    return rendered === "{}" ? "" : ` ${rendered}`;
  } catch {
    return "";
  }
}

function getTimestamp(): string {
  return new Date().toISOString();
}

class Logger {
  private readonly level: LogLevel;
  private readonly logFile: string | undefined;

  constructor(level: LogLevel = defaultLevel, logFile?: string) {
    this.level = level;
    this.logFile = logFile;
  }

  private shouldLog(level: LogLevel): boolean {
    return levelWeights[level] >= levelWeights[this.level];
  }

  private writeToFile(logLine: string): void {
    if (this.logFile) {
      try {
        appendFileSync(this.logFile, logLine + "\n", "utf8");
      } catch (error) {
        console.error(
          `Failed to write to log file: ${error instanceof Error ? error.message : String(error)}`
        );
      }
    }
  }

  debug(message: string, meta?: Record<string, unknown>): void {
    if (this.shouldLog("debug")) {
      const logLine = `[debug] ${message}${serialiseMeta(meta)}`;
      console.debug(logLine);
      this.writeToFile(`${getTimestamp()} ${logLine}`);
    }
  }

  info(message: string, meta?: Record<string, unknown>): void {
    if (this.shouldLog("info")) {
      const logLine = `[info] ${message}${serialiseMeta(meta)}`;
      console.info(logLine);
      this.writeToFile(`${getTimestamp()} ${logLine}`);
    }
  }

  warn(message: string, meta?: Record<string, unknown>): void {
    if (this.shouldLog("warn")) {
      const logLine = `[warn] ${message}${serialiseMeta(meta)}`;
      console.warn(logLine);
      this.writeToFile(`${getTimestamp()} ${logLine}`);
    }
  }

  error(message: string, meta?: Record<string, unknown>): void {
    if (this.shouldLog("error")) {
      const logLine = `[error] ${message}${serialiseMeta(meta)}`;
      console.error(logLine);
      this.writeToFile(`${getTimestamp()} ${logLine}`);
    }
  }
}

export function createLogger(
  level?: string | null,
  logFile?: string
): Logger {
  const normalised = level?.toLowerCase() as LogLevel | undefined;
  if (normalised && levelWeights[normalised]) {
    return new Logger(normalised, logFile);
  }
  return new Logger(defaultLevel, logFile);
}

export type { Logger };
