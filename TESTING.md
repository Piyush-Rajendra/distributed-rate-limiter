# Testing Guide

This document explains how to test the distributed rate limiter.

## Prerequisites
```bash
# Start Redis
docker-compose up -d

# Verify Redis is running
docker ps | findstr redis
```

---

## Quick Tests

### 1. Basic Functionality Test

**Terminal 1:**
```bash
node src/server.js
```

**Terminal 2:**
```bash
node src/loadTest.js
```

**Expected Result:**
```
Success: 10
Rate Limited: 2
Errors: 0
```

---

### 2. Concurrent Load Test

**Terminal 1:**
```bash
node src/server.js
```

**Terminal 2:**
```bash
node src/concurrentLoadTest.js
```

**Expected Result:**
```
Success: 10
Rate Limited: 65
Throughput: 1600+ req/s
```

---

## Compare All Strategies

**Terminal 1:**
```bash
node test-all-strategies.js
```

Should start three servers:
- Token Bucket on port 4000
- Sliding Window on port 4001
- Fixed Window on port 4002

**Terminal 2:**
```bash
node test-strategy-comparison.js
```

**Expected Output:**
```
Strategy         | Success | Rate Limited | Avg Latency
-----------------|---------|--------------|------------
Token Bucket     |    10    |      2       | 4.25ms
Sliding Window   |    10    |      2       | 3.33ms
Fixed Window     |    10    |      2       | 4.75ms
```

---

## Unit Tests
```bash
node test/unit/token-bucket.test.js
```

**Expected Output:**
```
Test 1: PASS
Test 2: PASS
Test 3: PASS
Test 4: PASS
Test 5: PASS
```

---

## Load Tests

### Stress Test

**Terminal 1:**
```bash
node src/server.js
```

**Terminal 2:**
```bash
node test/load/stress.test.js
```

Tests 200 requests with moderate concurrency.

---

## Example Tests

### Basic Example
```bash
# Terminal 1
node examples/basic/server.js

# Terminal 2
curl http://localhost:3000/api/data
```

---

### Multi-Tier Example
```bash
# Terminal 1
node examples/multi-tier/server.js

# Terminal 2 - Test FREE tier
node test-multi-tier.js
```

**Expected:**
```
Testing FREE tier (10 req/min):
Request 1: 200 - Remaining: 9
...
Request 10: 200 - Remaining: 0
Request 11: 429 - Remaining: 0

Testing PRO tier (100 req/min):
Request 1: 200 - Remaining: 99
...
```

---

### API Key Example
```bash
# Terminal 1
node examples/advanced/custom-key.js

# Terminal 2
curl -H "X-Api-Key: test123" http://localhost:3000/api/data
```

---

### Microservices Example
```bash
# Terminal 1
node examples/microservices/service-a.js

# Terminal 2
node examples/microservices/service-b.js

# Terminal 3
node examples/microservices/test-services.js
```

**Expected:** Shows service-to-service rate limiting in action.

---

## Comprehensive Metrics Collection

**Terminal 1:**
```bash
node test-all-strategies.js
```

**Terminal 2:**
```bash
node collect-metrics.js
```

This will:
- Test all three strategies
- Run sequential, concurrent, and sustained load tests
- Generate `metrics-results.json` with detailed statistics
- Show memory usage
- Display comparison tables

**Output includes:**
- Average latency
- P50, P95, P99 latencies
- Throughput (req/s)
- Success/failure rates
- Memory usage

---

## Automated Test Suite
```bash
# Run all tests sequentially
node run-tests.js
```

**Note:** Requires `src/server.js` running in another terminal.

---

## Troubleshooting

### Redis Connection Failed
```bash
# Check if Redis is running
docker ps

# Start Redis
docker-compose up -d

# Test connection
docker exec -it distributed-rate-limiter-redis-1 redis-cli ping
# Should return: PONG
```

---

### Port Already in Use
```bash
# Find process using port 3000
netstat -ano | findstr :3000

# Kill process (Windows)
taskkill /PID <PID> /F

# Or use different port in code
```

---

### All Requests Fail (Status 0)

Server not running. Start the appropriate server first.

---

## Test File Organization
```
Root Files (Test Utilities):
├── test-all-strategies.js      # Start all 3 strategy servers
├── test-strategy-comparison.js # Compare strategies side-by-side
├── test-multi-tier.js          # Test multi-tier example
├── collect-metrics.js          # Comprehensive benchmarking
└── run-tests.js                # Automated test runner

Test Directory:
├── test/unit/                  # Unit tests
│   └── token-bucket.test.js
└── test/load/                  # Load tests
    ├── stress.test.js
    └── comparison.test.js

Source Tests:
├── src/loadTest.js             # Basic load test
└── src/concurrentLoadTest.js   # Concurrent load test
```

---

## Writing Custom Tests

### Example: Test Custom Strategy
```javascript
const { createRateLimiter } = require('./src');

async function testCustom() {
    const limiter = createRateLimiter({
        strategy: 'token-bucket',
        points: 5,
        duration: 10
    });

    for (let i = 1; i <= 7; i++) {
        const result = await limiter.checkLimit('test-user');
        console.log(`Request ${i}: ${result.allowed ? 'ALLOWED' : 'DENIED'}`);
    }
}

testCustom();
```

---

## CI/CD Integration

For GitHub Actions or similar:
```yaml
# .github/workflows/test.yml
name: Test Rate Limiter

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    
    services:
      redis:
        image: redis:7-alpine
        ports:
          - 6379:6379
    
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '18'
      
      - run: npm install
      - run: node test/unit/token-bucket.test.js
      - run: node src/server.js & sleep 2 && node src/loadTest.js
```

---

## Performance Baseline

Your system should achieve:
- **Sequential**: 200-400 req/s, 2-5ms avg latency
- **Concurrent**: 1500-2000 req/s, 20-25ms avg latency
- **Sustained**: 1000-1700 req/s, 5-8ms avg latency

If significantly slower, check:
- Redis connection latency
- System resources
- Network configuration