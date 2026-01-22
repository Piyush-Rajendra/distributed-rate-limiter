const http = require('http');

async function makeRequest(tier) {
    return new Promise((resolve) => {
        const options = {
            hostname: 'localhost',
            port: 3003,
            path: '/api/data',
            headers: { 'X-User-Tier': tier }
        };
        
        http.get(options, (res) => {
            resolve({
                statusCode: res.statusCode,
                remaining: res.headers['x-ratelimit-remaining']
            });
        }).on('error', () => resolve({ statusCode: 0 }));
    });
}

async function test() {
    console.log('Testing FREE tier (10 req/min):');
    for (let i = 1; i <= 12; i++) {
        const result = await makeRequest('free');
        console.log(`Request ${i}: ${result.statusCode} - Remaining: ${result.remaining}`);
        await new Promise(r => setTimeout(r, 100));
    }
    
    console.log('\nTesting PRO tier (100 req/min):');
    for (let i = 1; i <= 12; i++) {
        const result = await makeRequest('pro');
        console.log(`Request ${i}: ${result.statusCode} - Remaining: ${result.remaining}`);
        await new Promise(r => setTimeout(r, 100));
    }
}

test();