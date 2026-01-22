const http = require('http');
const { performance } = require('perf_hooks');

// Test configuration
const STRATEGIES = [
    { name: 'Token Bucket', port: 4000, strategy: 'token-bucket' },
    { name: 'Sliding Window', port: 4001, strategy: 'sliding-window' },
    { name: 'Fixed Window', port: 4002, strategy: 'fixed-window' }
];

const TESTS = {
    basic: { requests: 12, concurrency: 1, description: 'Sequential requests' },
    concurrent: { requests: 50, concurrency: 50, description: 'High concurrency' },
    sustained: { requests: 100, concurrency: 10, description: 'Sustained load' }
};

// Utility function to make HTTP request
async function makeRequest(port, identifier = 'default') {
    return new Promise((resolve) => {
        const startTime = performance.now();
        
        const options = {
            hostname: 'localhost',
            port: port,
            path: '/api/data',
            method: 'GET',
            headers: { 'X-User-Id': identifier }
        };

        const req = http.request(options, (res) => {
            const endTime = performance.now();
            const latency = endTime - startTime;
            
            resolve({
                success: true,
                statusCode: res.statusCode,
                latency: latency,
                remaining: res.headers['x-ratelimit-remaining'],
                limit: res.headers['x-ratelimit-limit']
            });
        });

        req.on('error', () => {
            const endTime = performance.now();
            resolve({
                success: false,
                statusCode: 0,
                latency: endTime - startTime,
                remaining: null,
                limit: null
            });
        });

        req.on('timeout', () => {
            req.destroy();
            resolve({
                success: false,
                statusCode: 0,
                latency: 5000,
                remaining: null,
                limit: null
            });
        });

        req.end();
    });
}

// Test a single strategy
async function testStrategy(strategy, testConfig) {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`Testing: ${strategy.name} - ${testConfig.description}`);
    console.log('='.repeat(60));

    const results = {
        success: 0,
        rateLimited: 0,
        errors: 0,
        latencies: []
    };

    const startTime = performance.now();
    const promises = [];

    for (let i = 0; i < testConfig.requests; i++) {
        promises.push(makeRequest(strategy.port, `user-${i % 5}`));
        
        // Batch requests based on concurrency
        if (promises.length >= testConfig.concurrency) {
            const batch = await Promise.all(promises);
            promises.length = 0;
            
            batch.forEach(r => {
                if (r.statusCode === 200) {
                    results.success++;
                    results.latencies.push(r.latency);
                } else if (r.statusCode === 429) {
                    results.rateLimited++;
                    results.latencies.push(r.latency);
                } else {
                    results.errors++;
                }
            });
        }
    }

    // Process remaining requests
    if (promises.length > 0) {
        const batch = await Promise.all(promises);
        batch.forEach(r => {
            if (r.statusCode === 200) {
                results.success++;
                results.latencies.push(r.latency);
            } else if (r.statusCode === 429) {
                results.rateLimited++;
                results.latencies.push(r.latency);
            } else {
                results.errors++;
            }
        });
    }

    const endTime = performance.now();
    const totalTime = endTime - startTime;

    // Calculate statistics
    results.latencies.sort((a, b) => a - b);
    const stats = {
        totalTime: totalTime.toFixed(2),
        throughput: ((testConfig.requests / (totalTime / 1000))).toFixed(2),
        avgLatency: (results.latencies.reduce((a, b) => a + b, 0) / results.latencies.length).toFixed(2),
        minLatency: results.latencies[0].toFixed(2),
        maxLatency: results.latencies[results.latencies.length - 1].toFixed(2),
        p50: results.latencies[Math.floor(results.latencies.length * 0.5)].toFixed(2),
        p95: results.latencies[Math.floor(results.latencies.length * 0.95)].toFixed(2),
        p99: results.latencies[Math.floor(results.latencies.length * 0.99)].toFixed(2)
    };

    // Print results
    console.log(`\nResults:`);
    console.log(`  Requests: ${testConfig.requests} total`);
    console.log(`  Success: ${results.success}`);
    console.log(`  Rate Limited: ${results.rateLimited}`);
    console.log(`  Errors: ${results.errors}`);
    console.log(`  Total Time: ${stats.totalTime}ms`);
    console.log(`  Throughput: ${stats.throughput} req/s`);
    console.log(`\nLatency Statistics:`);
    console.log(`  Average: ${stats.avgLatency}ms`);
    console.log(`  Min: ${stats.minLatency}ms`);
    console.log(`  Max: ${stats.maxLatency}ms`);
    console.log(`  P50 (Median): ${stats.p50}ms`);
    console.log(`  P95: ${stats.p95}ms`);
    console.log(`  P99: ${stats.p99}ms`);

    return {
        strategy: strategy.name,
        testType: testConfig.description,
        ...results,
        stats
    };
}

// Memory usage tracking
function getMemoryUsage() {
    const used = process.memoryUsage();
    return {
        rss: (used.rss / 1024 / 1024).toFixed(2),
        heapTotal: (used.heapTotal / 1024 / 1024).toFixed(2),
        heapUsed: (used.heapUsed / 1024 / 1024).toFixed(2),
        external: (used.external / 1024 / 1024).toFixed(2)
    };
}

// Main metrics collection
async function collectAllMetrics() {
    console.log('='.repeat(60));
    console.log('DISTRIBUTED RATE LIMITER - COMPREHENSIVE METRICS');
    console.log('='.repeat(60));
    
    console.log('\nSystem Information:');
    console.log(`  Node.js: ${process.version}`);
    console.log(`  Platform: ${process.platform}`);
    console.log(`  Architecture: ${process.arch}`);
    
    const initialMemory = getMemoryUsage();
    console.log(`\nInitial Memory Usage:`);
    console.log(`  RSS: ${initialMemory.rss} MB`);
    console.log(`  Heap Used: ${initialMemory.heapUsed} MB`);

    console.log('\nMake sure all strategy servers are running:');
    console.log('  node test-all-strategies.js');
    console.log('\nWaiting 3 seconds...\n');
    await new Promise(resolve => setTimeout(resolve, 3000));

    const allResults = [];

    // Test each strategy with each test configuration
    for (const strategy of STRATEGIES) {
        for (const [testName, testConfig] of Object.entries(TESTS)) {
            const result = await testStrategy(strategy, testConfig);
            allResults.push(result);
            
            // Wait between tests to allow rate limits to reset
            console.log('\nWaiting 5 seconds for rate limits to reset...');
            await new Promise(resolve => setTimeout(resolve, 5000));
        }
    }

    const finalMemory = getMemoryUsage();
    console.log('\n' + '='.repeat(60));
    console.log('SUMMARY COMPARISON');
    console.log('='.repeat(60));

    // Group by test type
    for (const [testName, testConfig] of Object.entries(TESTS)) {
        console.log(`\n${testConfig.description.toUpperCase()}:`);
        console.log('Strategy         | Success | Rate Limited | Avg Latency | Throughput');
        console.log('-----------------|---------|--------------|-------------|------------');
        
        allResults
            .filter(r => r.testType === testConfig.description)
            .forEach(r => {
                const name = r.strategy.padEnd(16);
                const success = r.success.toString().padEnd(7);
                const rateLimited = r.rateLimited.toString().padEnd(12);
                const avgLatency = `${r.stats.avgLatency}ms`.padEnd(11);
                const throughput = `${r.stats.throughput} req/s`;
                console.log(`${name} | ${success} | ${rateLimited} | ${avgLatency} | ${throughput}`);
            });
    }

    console.log(`\nFinal Memory Usage:`);
    console.log(`  RSS: ${finalMemory.rss} MB`);
    console.log(`  Heap Used: ${finalMemory.heapUsed} MB`);
    console.log(`  Memory Increase: ${(finalMemory.heapUsed - initialMemory.heapUsed).toFixed(2)} MB`);

    console.log('\n' + '='.repeat(60));
    console.log('METRICS COLLECTION COMPLETE');
    console.log('='.repeat(60));

    // Save results to file
    const fs = require('fs');
    fs.writeFileSync('metrics-results.json', JSON.stringify({
        timestamp: new Date().toISOString(),
        system: {
            nodeVersion: process.version,
            platform: process.platform,
            arch: process.arch
        },
        memory: {
            initial: initialMemory,
            final: finalMemory
        },
        results: allResults
    }, null, 2));

    console.log('\nResults saved to: metrics-results.json');
}

// Run metrics collection
collectAllMetrics().catch(console.error);