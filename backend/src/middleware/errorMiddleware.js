import { D1Error } from "../config/d1.js";

/** Global last-resort error handler. Converts thrown errors to { ok: false }. */
export function errorMiddleware(logger) {
  return (err, req, res, _next) => {
    const status =
      err?.status ?? (err instanceof D1Error && err.status ? 502 : 500);
    logger?.error({ err, requestId: req.requestId }, "unhandled error");
    if (res.headersSent) return;
    res.status(status).json({ ok: false, error: "Server error." });
  };
}

