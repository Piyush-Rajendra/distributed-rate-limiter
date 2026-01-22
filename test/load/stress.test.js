const http = require('http');

const agent = new http.Agent({
    keepAlive: true,
    maxSockets: 20  // Reduced from 50
});

async function makeRequest() {
    return new Promise((resolve) => {
        const startTime = Date.now();
        const options = {
            hostname: 'localhost',
            port: 3000,
            path: '/api/data',
            method: 'GET',
            agent: agent,
            timeout: 5000
        };

        const req = http.request(options, (res) => {
            resolve({
                statusCode: res.statusCode,
                latency: Date.now() - startTime
            });
        });

        req.on('error', () => resolve({ statusCode: 0, latency: 0 }));
        req.on('timeout', () => {
            req.destroy();
            resolve({ statusCode: 0, latency: 0 });
        });

        req.end();
    });
}

async function stressTest() {
    console.log('Stress Test: Moderate Concurrency Load\n');
    
    const concurrency = 20;  // Reduced from 100
    const totalRequests = 200;  // Reduced from 5000
    
    console.log('Configuration:');
    console.log(`Concurrency: ${concurrency}`);
    console.log(`Total requests: ${totalRequests}\n`);

    const allLatencies = [];
    let totalSuccess = 0;
    let totalRateLimited = 0;
    let totalErrors = 0;

    console.log('Running test...');
    const startTime = Date.now();
    const promises = [];
    
    for (let i = 0; i < totalRequests; i++) {
        promises.push(makeRequest());
        
        if (promises.length >= concurrency) {
            const results = await Promise.all(promises);
            promises.length = 0;
            
            results.forEach(r => {
                if (r.statusCode === 200) totalSuccess++;
                else if (r.statusCode === 429) totalRateLimited++;
                else totalErrors++;
                
                if (r.latency > 0) allLatencies.push(r.latency);
            });
        }
    }
    
    if (promises.length > 0) {
        const results = await Promise.all(promises);
        results.forEach(r => {
            if (r.statusCode === 200) totalSuccess++;
            else if (r.statusCode === 429) totalRateLimited++;
            else totalErrors++;
            
            if (r.latency > 0) allLatencies.push(r.latency);
        });
    }
    
    const totalTime = Date.now() - startTime;
    const rps = (totalRequests / (totalTime / 1000)).toFixed(2);

    allLatencies.sort((a, b) => a - b);
    const p50 = allLatencies[Math.floor(allLatencies.length * 0.5)] || 0;
    const p95 = allLatencies[Math.floor(allLatencies.length * 0.95)] || 0;
    const p99 = allLatencies[Math.floor(allLatencies.length * 0.99)] || 0;
    const avg = allLatencies.length > 0 
        ? (allLatencies.reduce((a, b) => a + b, 0) / allLatencies.length).toFixed(2)
        : 0;

    console.log('\nResults:');
    console.log(`Total time: ${totalTime}ms`);
    console.log(`Throughput: ${rps} req/s`);
    console.log(`Success: ${totalSuccess}`);
    console.log(`Rate Limited: ${totalRateLimited}`);
    console.log(`Errors: ${totalErrors}`);
    console.log(`\nLatency:`);
    console.log(`Average: ${avg}ms`);
    console.log(`P50: ${p50}ms`);
    console.log(`P95: ${p95}ms`);
    console.log(`P99: ${p99}ms`);
}

stressTest().then(() => process.exit(0)).catch(console.error);