const http = require('http');

async function makeRequest() {
    return new Promise((resolve) => {
        console.log('Attempting request to http://localhost:3000/api/data');
        
        const req = http.get('http://localhost:3000/api/data', (res) => {
            let remainingTokens = res.headers['x-ratelimit-remaining'];
            console.log(`Response: ${res.statusCode}`);
            resolve({ statusCode: res.statusCode, remainingTokens });
        });
        
        req.on('error', (error) => {
            console.error('Request error:', error.message);
            resolve({ statusCode: 0, remainingTokens: 0, error: error.message });
        });
        
        req.setTimeout(5000, () => {
            console.error('Request timeout');
            req.destroy();
            resolve({ statusCode: 0, remainingTokens: 0, error: 'timeout' });
        });
    });
}

async function runLoadTest() {
    console.log('Starting load test...');
    console.log('Testing connection first...\n');
    
    const testResult = await makeRequest();
    
    if (testResult.statusCode === 0) {
        console.error('\nERROR: Cannot connect to server!');
        console.error('Error:', testResult.error);
        console.error('\nPossible issues:');
        console.error('1. Server not running (run: node src/server.js)');
        console.error('2. Server crashed on startup');
        console.error('3. Port 3000 is blocked');
        return;
    }
    
    console.log('Connection successful!\n');
    console.log('Request | Status | Remaining Tokens');
    console.log('--------|--------|------------------');
    
    const results = { success: 0, rateLimited: 0, errors: 0 };
    const totalRequests = 11;

    for (let i = 1; i <= totalRequests; i++) {
        const { statusCode, remainingTokens, error } = await makeRequest();
        
        let statusEmoji = 'ERROR';
        if (statusCode === 200) {
            results.success++;
            statusEmoji = 'OK';
        } else if (statusCode === 429) {
            results.rateLimited++;
            statusEmoji = 'RATE_LIMITED';
        } else {
            results.errors++;
            if (error) console.log(`   Error on request ${i}: ${error}`);
        }

        console.log(`   ${i.toString().padStart(2)}   | ${statusEmoji} ${statusCode} | ${remainingTokens || 'N/A'}`);

        await new Promise(resolve => setTimeout(resolve, 100));
    }

    console.log('\nLoad Test Results:');
    console.log(`Successful requests: ${results.success}`);
    console.log(`Rate limited (429): ${results.rateLimited}`);
    console.log(`Errors: ${results.errors}`);
}

runLoadTest();