const express = require('express');
const { createRateLimiter, middleware } = require('../../src');

const app = express();

const limiter = createRateLimiter({
    strategy: 'token-bucket',
    points: 1000,
    duration: 60
});

// Rate limit by API key
app.use(middleware(limiter, {
    keyGenerator: (req) => {
        // Extract API key from header
        const apiKey = req.headers['x-api-key'];
        if (!apiKey) {
            throw new Error('API key required');
        }
        return `api:${apiKey}`;
    },
    skip: (req) => {
        // Skip rate limiting for health checks
        return req.path === '/health';
    },
    onLimitReached: async (req, res, result) => {
        // Log rate limit exceeded
        console.log(`Rate limit exceeded for API key: ${req.headers['x-api-key']}`);
    }
}));

app.get('/api/data', (req, res) => {
    res.json({ message: 'Success!' });
});

app.get('/health', (req, res) => {
    res.json({ status: 'OK' });
});

app.listen(3000);