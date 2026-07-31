function entry(level, event, details) {
  return {
    level,
    event,
    timestamp: new Date().toISOString(),
    ...details,
  };
}

export const logger = {
  info(event, details = {}) {
    console.log(JSON.stringify(entry('info', event, details)));
  },
  warn(event, details = {}) {
    console.warn(JSON.stringify(entry('warn', event, details)));
  },
  error(event, details = {}) {
    console.error(JSON.stringify(entry('error', event, details)));
  },
};
