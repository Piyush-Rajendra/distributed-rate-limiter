function createMiddleware(limiter, options = {}) {
    const {
        keyGenerator = (req) => req.ip || req.connection.remoteAddress,
        skip = () => false,
        handler = null,
        onLimitReached = null
    } = options;

    return async (req, res, next) => {
        if (skip(req)) {
            return next();
        }

        const identifier = await keyGenerator(req);

        if (!identifier) {
            console.warn('Rate limiter: No identifier found, allowing request');
            return next();
        }

        const result = await limiter.checkLimit(identifier);

        res.setHeader('X-RateLimit-Limit', result.limit || limiter.maxTokens || limiter.points);
        res.setHeader('X-RateLimit-Remaining', result.remainingTokens);

        if (!result.allowed) {
            if (onLimitReached) {
                await onLimitReached(req, res, result);
            }

            if (handler) {
                return handler(req, res, next, result);
            }

            return res.status(429).json({
                error: 'Too Many Requests',
                message: 'Rate limit exceeded. Please try again later.',
                remainingTokens: result.remainingTokens
            });
        }

        next();
    };
}

module.exports = createMiddleware;