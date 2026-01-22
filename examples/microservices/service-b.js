const express = require('express');
const http = require('http');

const app = express();
app.use(express.json());

async function callServiceA(data) {
    return new Promise((resolve, reject) => {
        const postData = JSON.stringify(data);
        
        const options = {
            hostname: 'localhost',
            port: 3001,
            path: '/api/process',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(postData),
                'X-Service-Id': 'service-b'
            }
        };

        const req = http.request(options, (res) => {
            let responseData = '';
            res.on('data', chunk => responseData += chunk);
            res.on('end', () => {
                resolve({
                    statusCode: res.statusCode,
                    data: JSON.parse(responseData)
                });
            });
        });

        req.on('error', reject);
        req.write(postData);
        req.end();
    });
}

app.get('/api/trigger', async (req, res) => {
    try {
        const result = await callServiceA({ source: 'service-b' });
        res.json({
            service: 'B',
            calledServiceA: true,
            response: result
        });
    } catch (error) {
        res.status(500).json({
            service: 'B',
            error: error.message
        });
    }
});

app.listen(3002, () => {
    console.log('Service B running on http://localhost:3002');
});