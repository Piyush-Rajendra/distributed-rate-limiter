const express = require('express');
const { createRateLimiter, middleware } = require('../../src');

const app = express();

// Create limiters for different tiers
const limiters = {
    free: createRateLimiter({ points: 10, duration: 60 }),      // 10/min
    pro: createRateLimiter({ points: 100, duration: 60 }),      // 100/min
    enterprise: createRateLimiter({ points: 1000, duration: 60 }) // 1000/min
};

// Middleware to select limiter based on user tier
app.use((req, res, next) => {
    // In production: get from JWT, session, or database
    const userTier = req.headers['x-user-tier'] || 'free';
    const limiter = limiters[userTier] || limiters.free;
    
    return middleware(limiter, {
        keyGenerator: (req) => {
            // Use user ID instead of IP
            return req.headers['x-user-id'] || req.ip;
        }
    })(req, res, next);
});

app.get('/api/data', (req, res) => {
    res.json({ message: 'Success!', tier: req.headers['x-user-tier'] });
});

app.listen(3003, () => {
    console.log('Multi-tier rate limiting example');
    console.log('Try: curl -H "X-User-Tier: pro" http://localhost:3003/api/data');
});