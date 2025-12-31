// 快速检查后端服务器是否运行的脚本
const http = require('http');

const PORT = process.env.PORT || 3001;
const URL = `http://localhost:${PORT}/health`;

console.log(`Checking backend server at ${URL}...`);

const req = http.get(URL, (res) => {
  let data = '';
  
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    if (res.statusCode === 200) {
      console.log('✅ Backend server is running!');
      console.log('Response:', data);
      process.exit(0);
    } else {
      console.log(`❌ Backend server returned status ${res.statusCode}`);
      process.exit(1);
    }
  });
});

req.on('error', (error) => {
  console.log('❌ Backend server is NOT running!');
  console.log('Error:', error.message);
  console.log('\nPlease start the backend server:');
  console.log('  cd backend');
  console.log('  npm run dev');
  process.exit(1);
});

req.setTimeout(3000, () => {
  console.log('❌ Connection timeout. Backend server may not be running.');
  req.destroy();
  process.exit(1);
});

