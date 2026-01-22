const Redis = require('ioredis');
const fs = require('fs');
const path = require('path');

const luaScript = fs.readFileSync(
    path.join(__dirname, '../lua/slidingWindow.lua'),
    'utf8'
);

class SlidingWindow {
    constructor(options = {}) {
        const {
            redis = {},
            points = 100,
            duration = 60,
            keyPrefix = 'rate_limit_sw'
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

        this.redis.defineCommand('slidingWindow', {
            numberOfKeys: 1,
            lua: luaScript,
        });
    }

    _getKey(identifier) {
        return `${this.keyPrefix}:${identifier}`;
    }

    async checkLimit(identifier) {
        const key = this._getKey(identifier);
        const now = Date.now();

        try {
            const result = await this.redis.slidingWindow(
                key,
                this.points,
                this.duration,
                now,
                1
            );

            const allowed = result[0] === 1;
            const currentPoints = result[1];
            const remainingPoints = this.points - currentPoints;

            return {
                allowed,
                remainingTokens: Math.max(0, remainingPoints),
                resetTime: this.duration,
                limit: this.points
            };
        } catch (error) {
            console.error('SlidingWindow error:', error);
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

module.exports = SlidingWindow;