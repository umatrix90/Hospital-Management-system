const fs = require('fs');
const path = require('path');

const value = process.env.HMS_API_BASE;
if (!value) {
  throw new Error('Set the HMS_API_BASE Netlify environment variable to your Render API URL ending in /api.');
}

let apiUrl;
try {
  apiUrl = new URL(value);
} catch {
  throw new Error('HMS_API_BASE must be a valid absolute URL.');
}
if (apiUrl.protocol !== 'https:' || apiUrl.username || apiUrl.password || !apiUrl.pathname.replace(/\/+$/, '').endsWith('/api')) {
  throw new Error('HMS_API_BASE must be an HTTPS Render URL ending in /api, without embedded credentials.');
}

const destination = path.join(__dirname, '..', 'Frontend', 'js', 'api-config.js');
fs.writeFileSync(destination, `window.HMS_API_BASE = ${JSON.stringify(value.replace(/\/+$/, ''))};\n`, 'utf8');
console.log('Frontend API configuration generated for the Netlify build.');
