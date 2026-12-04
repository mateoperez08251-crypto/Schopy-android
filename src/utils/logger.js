// Production-safe logger & console guard.
// Silences console.log/debug/info in production builds and redacts sensitive fields.

const isDev = typeof __DEV__ !== 'undefined' ? __DEV__ : process.env.NODE_ENV !== 'production';

const REDACT_RE = /(Bearer\s+[A-Za-z0-9\-._~+/]+=*|gsk_[A-Za-z0-9]{8,}|AIza[A-Za-z0-9_-]{12,}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,})/g;

const redactArg = (arg) => {
  if (typeof arg === 'string') {
    return arg.replace(REDACT_RE, '[REDACTED]');
  }
  if (arg instanceof Error) {
    return arg.message ? arg.message.replace(REDACT_RE, '[REDACTED]') : 'Error';
  }
  return '[Object]';
};

let installed = false;

export const installProductionConsoleGuard = () => {
  if (installed || isDev) return;
  installed = true;

  const noop = () => {};
  const origWarn = console.warn.bind(console);
  const origError = console.error.bind(console);

  console.log = noop;
  console.debug = noop;
  console.info = noop;
  console.trace = noop;

  console.warn = (...args) => origWarn(...args.map(redactArg));
  console.error = (...args) => origError(...args.map(redactArg));
};

export const logger = {
  log: (...args) => {
    if (isDev) console.log(...args);
  },
  warn: (...args) => {
    if (isDev) console.warn(...args);
    else console.warn(...args.map(redactArg));
  },
  error: (...args) => {
    if (isDev) console.error(...args);
    else console.error(...args.map(redactArg));
  },
};

