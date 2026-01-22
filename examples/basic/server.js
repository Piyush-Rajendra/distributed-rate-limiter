const express = require('express');
const { createRateLimiter, middleware } = require('../../src');

const app = express();

// Create rate limiter (100 requests per minute)
const limiter = createRateLimiter({
    strategy: 'token-bucket',
    points: 100,
    duration: 60,
    redis: {
        host: 'localhost',
        port: 6379
    }
});

// Apply to all routes
app.use(middleware(limiter));

// Your API routes
app.get('/api/data', (req, res) => {
    res.json({ message: 'Success!', timestamp: new Date() });
});

app.listen(3000, () => {
    console.log('Server running on http://localhost:3000');
    console.log('Rate limit: 100 requests per minute');
});