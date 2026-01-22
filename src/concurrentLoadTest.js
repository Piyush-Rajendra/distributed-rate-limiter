const http = require('http');

async function makeRequest(userId) {
    return new Promise((resolve) => {
        const req = http.get(`http://localhost:4000/api/data`, (res) => {
            resolve({
                userId,
                statusCode: res.statusCode,
                remainingTokens: res.headers['x-ratelimit-remaining']
            });
        });
        req.on('error', () => resolve({ userId, statusCode: 0, remainingTokens: 0 }));
    });
}

async function simulateConcurrentUsers() {
    console.log('Simulating 5 concurrent users...\n');
    
    const users = ['user1', 'user2', 'user3', 'user4', 'user5'];
    
    // Each user makes 15 requests rapidly
    const allRequests = users.flatMap(userId => 
        Array(15).fill(null).map(() => makeRequest(userId))
    );
    
    console.log(`Sending ${allRequests.length} total requests...\n`);
    
    const startTime = Date.now();
    const results = await Promise.all(allRequests);
    const endTime = Date.now();
    
    // Aggregate results
    const stats = {
        success: results.filter(r => r.statusCode === 200).length,
        rateLimited: results.filter(r => r.statusCode === 429).length,
        errors: results.filter(r => r.statusCode === 0).length,
        totalTime: endTime - startTime,
        requestsPerSecond: (allRequests.length / ((endTime - startTime) / 1000)).toFixed(2)
    };
    
    console.log(' Concurrent Load Test Results:');
    console.log(` Successful requests: ${stats.success}`);
    console.log(` Rate limited (429): ${stats.rateLimited}`);
    console.log(` Errors: ${stats.errors}`);
    console.log(` Total time: ${stats.totalTime}ms`);
    console.log(`Throughput: ${stats.requestsPerSecond} requests/second`);
    console.log(`\nThis simulated ${users.length} users making requests simultaneously`);
}

simulateConcurrentUsers();