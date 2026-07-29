export function getRequestContext(req) {
  return {
    requestId: req.id,
    ipAddress: req.ip,
    userAgent: req.get?.('user-agent'),
  };
}
