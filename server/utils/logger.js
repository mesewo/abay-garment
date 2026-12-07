const write = (level, message) => {
  const text =
    typeof message === "string"
      ? message
      : message instanceof Error
        ? message.name
        : "Log event";
  const output = `[${level}] ${text}\n`;
  if (level === "ERROR") process.stderr.write(output);
  else process.stdout.write(output);
};

const logger = {
  info: (message) => write("INFO", message),
  error: (message) => write("ERROR", message),
};

export default logger;
