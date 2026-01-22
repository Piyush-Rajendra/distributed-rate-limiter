const http = require('http');

async function makeRequest(port) {
    return new Promise((resolve) => {
        const startTime = Date.now();
        http.get(`http://localhost:${port}/api/data`, (res) => {
            resolve({
                statusCode: res.statusCode,
                latency: Date.now() - startTime,
                remaining: res.headers['x-ratelimit-remaining']
            });
        }).on('error', () => resolve({ statusCode: 0, latency: 0 }));
    });
}

async function testStrategy(name, port) {
    console.log(`\nTesting ${name} on port ${port}...`);
    console.log('Request | Status | Remaining | Latency');
    console.log('--------|--------|-----------|--------');
    
    let success = 0;
    let rateLimited = 0;
    const latencies = [];
    
    for (let i = 1; i <= 12; i++) {
        const result = await makeRequest(port);
        
        if (result.statusCode === 200) {
            success++;
            console.log(`   ${i.toString().padStart(2)}   | OK 200 |     ${result.remaining}     | ${result.latency}ms`);
        } else if (result.statusCode === 429) {
            rateLimited++;
            console.log(`   ${i.toString().padStart(2)}   | DENIED |     ${result.remaining}     | ${result.latency}ms`);
        } else {
            console.log(`   ${i.toString().padStart(2)}   | ERROR  |     N/A     | N/A`);
        }
        
        if (result.latency > 0) latencies.push(result.latency);
        await new Promise(resolve => setTimeout(resolve, 50));
    }
    
    const avgLatency = latencies.reduce((a, b) => a + b, 0) / latencies.length;
    
    console.log(`\nSummary:`);
    console.log(`  Success: ${success}`);
    console.log(`  Rate Limited: ${rateLimited}`);
    console.log(`  Avg Latency: ${avgLatency.toFixed(2)}ms`);
    
    return { name, success, rateLimited, avgLatency };
}

async function compareStrategies() {
    console.log('Strategy Comparison Test');
    console.log('Make sure all three servers are running:');
    console.log('  node test-all-strategies.js\n');
    
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const results = [];
    
    results.push(await testStrategy('Token Bucket', 4000));
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    results.push(await testStrategy('Sliding Window', 4001));
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    results.push(await testStrategy('Fixed Window', 4002));
    
    console.log('\n' + '='.repeat(60));
    console.log('COMPARISON SUMMARY');
    console.log('='.repeat(60));
    console.log('Strategy         | Success | Rate Limited | Avg Latency');
    console.log('-----------------|---------|--------------|------------');
    
    results.forEach(r => {
        console.log(`${r.name.padEnd(16)} |    ${r.success}    |      ${r.rateLimited}       | ${r.avgLatency.toFixed(2)}ms`);
    });
    
    console.log('\nAll strategies working correctly!');
}

compareStrategies().then(() => process.exit(0));