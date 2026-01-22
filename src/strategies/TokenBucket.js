const Redis = require('ioredis');
const fs = require('fs');
const path = require('path');

const luaScript = fs.readFileSync(
    path.join(__dirname, '../lua/tokenBucket.lua'),
    'utf8'
);

class TokenBucket {
    constructor(options = {}) {
        this.redis = new Redis({
            host: options.redisHost || options.redis?.host || 'localhost',
            port: options.redisPort || options.redis?.port || 6379,
            password: options.redis?.password,
            db: options.redis?.db || 0,
        });

        this.maxTokens = options.maxTokens || 100;
        this.refillRate = options.refillRate || 100 / 60;
        this.keyPrefix = options.keyPrefix || 'rate_limit';
        
        this.redis.defineCommand('tokenBucket', {
            numberOfKeys: 1,
            lua: luaScript,
        });
    }

    _getKey(identifier) {
        return `${this.keyPrefix}:${identifier}`;
    }

    async checkLimit(identifier) {
        const key = this._getKey(identifier);
        const now = Math.floor(Date.now() / 1000);

        try {
            const result = await this.redis.tokenBucket(
                key,
                this.maxTokens,
                this.refillRate,
                now
            );

            const allowed = result[0] === 1;
            const remainingTokens = Math.floor(result[1]);

            return {
                allowed,
                remainingTokens,
                limit: this.maxTokens
            };
        } catch (error) {
            console.error('Rate limiter error:', error);
            return {
                allowed: true,
                remainingTokens: this.maxTokens,
                limit: this.maxTokens
            };
        }
    }

    middleware() {
        return async (req, res, next) => {
            const identifier = req.ip || req.connection.remoteAddress;
            const { allowed, remainingTokens } = await this.checkLimit(identifier);

            res.setHeader('X-RateLimit-Limit', this.maxTokens);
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

module.exports = TokenBucket;