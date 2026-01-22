const express = require('express');
const TokenBucket = require('./strategies/TokenBucket');

const app = express();
const PORT = 3000;

const rateLimiter = new TokenBucket({
    maxTokens: 10,
    refillRate: 10 / 60,
    redisHost: 'localhost',
    redisPort: 6379,
});

app.use(rateLimiter.middleware());

app.get('/api/data', (req, res) => {
    res.json({
        message: 'Success! This request was allowed.',
        timestamp: new Date().toISOString(),
    });
});

app.get('/health', (req, res) => {
    res.json({ status: 'OK' });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Rate limit: 10 requests per minute`);
});