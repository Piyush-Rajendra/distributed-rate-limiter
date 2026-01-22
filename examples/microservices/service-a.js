const express = require('express');
const { createRateLimiter, middleware } = require('../../src');

const app = express();
app.use(express.json());

const limiter = createRateLimiter({
    strategy: 'token-bucket',
    points: 50,
    duration: 60,
    redis: { host: 'localhost', port: 6379 }
});

app.use(middleware(limiter, {
    keyGenerator: (req) => {
        return req.headers['x-service-id'] || req.ip;
    }
}));

app.post('/api/process', (req, res) => {
    console.log('Service A: Processing request from', req.headers['x-service-id']);
    res.json({
        service: 'A',
        message: 'Request processed',
        timestamp: new Date().toISOString()
    });
});

app.listen(3001, () => {
    console.log('Service A running on http://localhost:3001');
});