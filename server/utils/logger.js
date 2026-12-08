const write = (level, ...values) => {
  const error = values.find((value) => value instanceof Error);
  const prefix = values.find((value) => typeof value === "string");
  const message = prefix || error?.message || "Log event";
  const stackLines = error?.stack?.split(/\r?\n/).slice(1, 4) || [];
  const errorMessage = error?.message && prefix && !prefix.includes(error.message) ? [error.message] : [];
  const output = `[${level}] ${[message, ...errorMessage, ...stackLines].join("\n")}\n`;
  if (level === "ERROR") process.stderr.write(output);
  else process.stdout.write(output);
};

const logger = {
  info: (message) => write("INFO", message),
  error: (...values) => write("ERROR", ...values),
};

export default logger;
