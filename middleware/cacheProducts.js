const NodeCache = require("node-cache");

// cache for 10 seconds
const cache = new NodeCache({ stdTTL: 10 });

module.exports = function cacheProducts(req, res, next) {
  // cache key based on full URL (includes query params)
  const key = req.originalUrl;

  const cached = cache.get(key);
  if (cached) {
    return res.json(cached);
  }

  const originalJson = res.json.bind(res);

  res.json = (body) => {
    // cache only successful responses
    if (body?.success) {
      cache.set(key, body);
    }
    return originalJson(body);
  };

  next();
};
