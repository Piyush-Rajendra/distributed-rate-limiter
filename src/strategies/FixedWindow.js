const Redis = require('ioredis');

class FixedWindow {
    constructor(options = {}) {
        const {
            redis = {},
            points = 100,
            duration = 60,
            keyPrefix = 'rate_limit_fw'
        } = options;

        this.redis = new Redis({
            host: redis.host || 'localhost',
            port: redis.port || 6379,
            password: redis.password,
            db: redis.db || 0,
        });

        this.points = points;
        this.duration = duration;
        this.keyPrefix = keyPrefix;
    }

    _getKey(identifier) {
        const window = Math.floor(Date.now() / 1000 / this.duration);
        return `${this.keyPrefix}:${identifier}:${window}`;
    }

    async checkLimit(identifier) {
        const key = this._getKey(identifier);

        try {
            const current = await this.redis.get(key);
            const currentPoints = parseInt(current || '0', 10);

            if (currentPoints + 1 <= this.points) {
                const newPoints = await this.redis.incrby(key, 1);
                await this.redis.expire(key, this.duration * 2);

                return {
                    allowed: true,
                    remainingTokens: this.points - newPoints,
                    resetTime: this.duration,
                    limit: this.points
                };
            } else {
                return {
                    allowed: false,
                    remainingTokens: this.points - currentPoints,
                    resetTime: this.duration,
                    limit: this.points
                };
            }
        } catch (error) {
            console.error('FixedWindow error:', error);
            return {
                allowed: true,
                remainingTokens: this.points,
                resetTime: 0,
                limit: this.points
            };
        }
    }

    middleware() {
        return async (req, res, next) => {
            const identifier = req.ip || req.connection.remoteAddress;
            const { allowed, remainingTokens } = await this.checkLimit(identifier);

            res.setHeader('X-RateLimit-Limit', this.points);
            res.setHeader('X-RateLimit-Remaining', remainingTokens);

            if (!allowed) {
                return res.status(429).json({
                    error: 'Too many requests',
                    message: 'Rate limit exceeded. Please try again later.',
                    remainingTokens: remainingTokens,
                });
            }

            next();
        };
    }

    async reset(identifier) {
        const key = this._getKey(identifier);
        await this.redis.del(key);
    }

    async disconnect() {
        await this.redis.quit();
    }
}

module.exports = FixedWindow;