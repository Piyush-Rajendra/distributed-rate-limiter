const { spawn } = require('child_process');

function runTest(name, command, args = []) {
    return new Promise((resolve) => {
        console.log(`\n${'='.repeat(60)}`);
        console.log(`Running: ${name}`);
        console.log('='.repeat(60));
        
        const proc = spawn(command, args, { 
            shell: true,
            stdio: 'inherit'
        });
        
        proc.on('close', (code) => {
            if (code === 0) {
                console.log(`\n${name}: PASSED\n`);
            } else {
                console.log(`\n${name}: FAILED (code ${code})\n`);
            }
            resolve(code);
        });
    });
}

async function sleep(ms) {
    console.log(`\nWaiting ${ms/1000} seconds for rate limits to reset...\n`);
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function runAllTests() {
    console.log('\nDistributed Rate Limiter - Test Suite');
    console.log('Make sure server is running: node src/server.js\n');
    
    await sleep(3000);
    
    await runTest('Unit Tests', 'node', ['test/unit/token-bucket.test.js']);
    await sleep(5000);
    
    await runTest('Basic Load Test', 'node', ['src/loadTest.js']);
    await sleep(5000);
    
    await runTest('Concurrent Load Test', 'node', ['src/concurrentLoadTest.js']);
    await sleep(5000);
    
    await runTest('Stress Test', 'node', ['test/load/stress.test.js']);
    
    console.log('\n' + '='.repeat(60));
    console.log('All tests completed!');
    console.log('='.repeat(60) + '\n');
}

runAllTests().catch(console.error);