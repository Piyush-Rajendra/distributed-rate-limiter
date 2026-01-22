const express = require('express');
const { createRateLimiter } = require('./src');

async function testStrategy(strategyName, port) {
    const app = express();
    
    const limiter = createRateLimiter({
        strategy: strategyName,
        points: 10,
        duration: 60,
        redis: { host: 'localhost', port: 6379 }
    });

    app.use(limiter.middleware());

    app.get('/api/data', (req, res) => {
        res.json({
            strategy: strategyName,
            message: 'Success',
            timestamp: new Date().toISOString()
        });
    });

    return new Promise((resolve) => {
        const server = app.listen(port, () => {
            console.log(`${strategyName} server started on port ${port}`);
            resolve(server);
        });
    });
}

async function runTests() {
    console.log('Starting all three strategies...\n');
    
    const servers = await Promise.all([
        testStrategy('token-bucket', 4000),
        testStrategy('sliding-window', 4001),
        testStrategy('fixed-window', 4002)
    ]);

    console.log('\nAll servers running!');
    console.log('Test them:');
    console.log('  curl http://localhost:4000/api/data  (Token Bucket)');
    console.log('  curl http://localhost:4001/api/data  (Sliding Window)');
    console.log('  curl http://localhost:4002/api/data  (Fixed Window)');
    console.log('\nPress Ctrl+C to stop all servers');
}

runTests().catch(console.error);