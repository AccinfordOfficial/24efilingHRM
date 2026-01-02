
const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'temp_logo.png');
try {
    const data = fs.readFileSync(filePath);
    console.log(data.toString('base64'));
} catch (e) {
    console.error(e);
}
