const http = require('http');

async function callServiceB() {
    return new Promise((resolve) => {
        http.get('http://localhost:3002/api/trigger', (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                resolve({
                    statusCode: res.statusCode,
                    data: JSON.parse(data)
                });
            });
        }).on('error', () => resolve({ statusCode: 0 }));
    });
}

async function testMicroservices() {
    console.log('Testing microservices rate limiting\n');
    
    let success = 0;
    let rateLimited = 0;
    const totalRequests = 60;

    for (let i = 1; i <= totalRequests; i++) {
        const result = await callServiceB();
        
        if (result.statusCode === 200) {
            success++;
            console.log(`Request ${i}: SUCCESS`);
        } else if (result.statusCode === 429) {
            rateLimited++;
            console.log(`Request ${i}: RATE LIMITED`);
        } else {
            console.log(`Request ${i}: ERROR`);
        }
        
        await new Promise(resolve => setTimeout(resolve, 50));
    }

    console.log('\nResults:');
    console.log(`Success: ${success}`);
    console.log(`Rate Limited: ${rateLimited}`);
}

testMicroservices().then(() => process.exit(0));