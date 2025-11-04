// Utility script to generate a secure JWT_SECRET
const crypto = require('crypto');

const jwtSecret = crypto.randomBytes(64).toString('hex');

console.log('\n🔐 Generated JWT_SECRET:');
console.log('─'.repeat(80));
console.log(`JWT_SECRET=${jwtSecret}`);
console.log('─'.repeat(80));
console.log('\n📝 Copy the above line and add it to your .env file\n');

