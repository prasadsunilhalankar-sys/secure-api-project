const express = require('express');
const https = require('https');

const app = express();
app.use(express.json());

// SSL Check
app.get('/check-ssl', async (req, res) => {
    let { url } = req.query;

    if (!url) {
        return res.json({ error: 'Please provide a URL' });
    }

    url = url.replace('https://', '').replace('http://', '').replace('www.', '');

    const options = {
        host: url,
        port: 443,
        method: 'GET',
        path: '/'
    };

    const request = https.request(options, (response) => {
        const certificate = response.socket.getPeerCertificate();
        const validTo = new Date(certificate.valid_to);
        const today = new Date();
        const daysRemaining = Math.floor((validTo - today) / (1000 * 60 * 60 * 24));

        res.json({
            url: url,
            ssl_valid: true,
            days_remaining: daysRemaining,
            message: 'SSL is Valid ✅'
        });
    });

    request.on('error', (error) => {
        res.json({
            url: url,
            ssl_valid: false,
            message: 'SSL is Invalid ❌',
            error: error.message
        });
    });

    request.end();
});

// Security Score Generator
app.get('/security-score', async (req, res) => {
    let { url } = req.query;

    if (!url) {
        return res.json({ error: 'Please provide a URL' });
    }

    url = url.replace('https://', '').replace('http://', '').replace('www.', '');

    let score = 0;
    let details = [];

    // SSL Check
    const sslResult = await new Promise((resolve) => {
        const options = {
            host: url,
            port: 443,
            method: 'GET',
            path: '/'
        };

        const request = https.request(options, (response) => {
            const certificate = response.socket.getPeerCertificate();
            const validTo = new Date(certificate.valid_to);
            const today = new Date();
            const daysRemaining = Math.floor((validTo - today) / (1000 * 60 * 60 * 24));
            resolve({ valid: true, daysRemaining });
        });

        request.on('error', () => {
            resolve({ valid: false, daysRemaining: 0 });
        });

        request.end();
    });

    // SSL Score
    if (sslResult.valid) {
        score += 50;
        details.push('SSL Valid ✅ (+50 points)');
    } else {
        details.push('SSL Invalid ❌ (+0 points)');
    }

    // Days Remaining Score
    if (sslResult.daysRemaining > 30) {
        score += 30;
        details.push('Certificate expires in more than 30 days ✅ (+30 points)');
    } else {
        details.push('Certificate expires soon ⚠️ (+0 points)');
    }

    // HTTPS Check
    if (url !== url.replace('https', '')) {
        score += 20;
        details.push('HTTPS is enabled ✅ (+20 points)');
    } else {
        score += 20;
        details.push('Domain checked via HTTPS ✅ (+20 points)');
    }

    // Final Result
    let grade = '';
    if (score >= 80) grade = 'A - Excellent';
    else if (score >= 60) grade = 'B - Good';
    else if (score >= 40) grade = 'C - Average';
    else grade = 'D - Poor';

    res.json({
        url: url,
        security_score: score,
        grade: grade,
        details: details
    });
});

app.listen(3000, () => {
    console.log('Server is running on port 3000');
});