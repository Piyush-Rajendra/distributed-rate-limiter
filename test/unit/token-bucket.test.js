const TokenBucket = require('../../src/strategies/TokenBucket');

async function runUnitTests() {
    console.log('Running Token Bucket Unit Tests\n');
    
    const limiter = new TokenBucket({
        maxTokens: 10,
        refillRate: 10 / 60,
        redis: { host: 'localhost', port: 6379 }
    });

    // Test 1: Initial state
    console.log('Test 1: Initial checkLimit');
    await limiter.reset('test-user-1');
    const result1 = await limiter.checkLimit('test-user-1');
    console.log('Expected: allowed=true, remaining=9');
    console.log('Actual:', result1);
    console.log(result1.allowed === true && result1.remainingTokens === 9 ? 'PASS\n' : 'FAIL\n');

    // Test 2: Drain bucket
    console.log('Test 2: Drain bucket completely');
    for (let i = 0; i < 9; i++) {
        await limiter.checkLimit('test-user-1');
    }
    const result2 = await limiter.checkLimit('test-user-1');
    console.log('Expected: allowed=false, remaining=0');
    console.log('Actual:', result2);
    console.log(result2.allowed === false ? 'PASS\n' : 'FAIL\n');

    // Test 3: Reset
    console.log('Test 3: Reset limit');
    await limiter.reset('test-user-1');
    const result3 = await limiter.checkLimit('test-user-1');
    console.log('Expected: allowed=true, remaining=9');
    console.log('Actual:', result3);
    console.log(result3.allowed === true && result3.remainingTokens === 9 ? 'PASS\n' : 'FAIL\n');

    // Test 4: Different users
    console.log('Test 4: Different users have separate limits');
    await limiter.reset('test-user-2');
    await limiter.reset('test-user-3');
    
    for (let i = 0; i < 10; i++) {
        await limiter.checkLimit('test-user-2');
    }
    
    const result4a = await limiter.checkLimit('test-user-2');
    const result4b = await limiter.checkLimit('test-user-3');
    
    console.log('Expected: user-2=false, user-3=true');
    console.log('User 2:', result4a);
    console.log('User 3:', result4b);
    console.log(result4a.allowed === false && result4b.allowed === true ? 'PASS\n' : 'FAIL\n');

    // Test 5: Check limit property exists
    console.log('Test 5: Response contains limit property');
    await limiter.reset('test-user-4');
    const result5 = await limiter.checkLimit('test-user-4');
    console.log('Expected: limit=10');
    console.log('Actual:', result5);
    console.log(result5.limit === 10 ? 'PASS\n' : 'FAIL\n');

    await limiter.disconnect();
    console.log('All unit tests complete');
}

runUnitTests().catch(console.error);