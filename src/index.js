const TokenBucket = require('./strategies/TokenBucket');
const SlidingWindow = require('./strategies/SlidingWindow');
const FixedWindow = require('./strategies/FixedWindow');
const middleware = require('./middleware');

/**
 * Create a rate limiter instance
 * @param {Object} options - Configuration options
 * @param {string} options.strategy - 'token-bucket' | 'sliding-window' | 'fixed-window'
 * @param {Object} options.redis - Redis connection options
 * @param {number} options.points - Max requests allowed
 * @param {number} options.duration - Time window in seconds
 * @returns {Object} Rate limiter instance
 */
function createRateLimiter(options = {}) {
    const {
        strategy = 'token-bucket',
        redis = {},
        points = 100,
        duration = 60,
        ...strategyOptions
    } = options;

    let limiter;
    
    switch (strategy) {
        case 'token-bucket':
            limiter = new TokenBucket({
                redis,
                maxTokens: points,
                refillRate: points / duration,
                ...strategyOptions
            });
            break;
        case 'sliding-window':
            limiter = new SlidingWindow({
                redis,
                points,
                duration,
                ...strategyOptions
            });
            break;
        case 'fixed-window':
            limiter = new FixedWindow({
                redis,
                points,
                duration,
                ...strategyOptions
            });
            break;
        default:
            throw new Error(`Unknown strategy: ${strategy}`);
    }

    return limiter;
}

module.exports = {
    createRateLimiter,
    TokenBucket,
    SlidingWindow,
    FixedWindow,
    middleware
};