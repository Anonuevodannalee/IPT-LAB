// chat-client.js
const net = require('net');
const readline = require('readline');

const nickname = process.argv[2] || 'Anonymous';

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: '> '
});

const client = net.createConnection({ port: 4000 }, () => {
    console.log('Connected to chat server');
    setTimeout(() => {
        client.write(nickname + '\n');
        rl.prompt();
    }, 100);
});


client.on('data', (data) => {
    process.stdout.clearLine(0);
    process.stdout.cursorTo(0);
    console.log(data.toString().trimEnd());
    rl.prompt();
});

client.on('end', () => {
    console.log('\nDisconnected from server');
    rl.close();
    process.exit(0);
});

client.on('error', (err) => {
    console.error('Connection error:', err.message);
    rl.close();
});

rl.on('line', (input) => {
    const trimmed = input.trim();
    if (trimmed === '/quit') {
        client.write('/quit\n');
        return;
    }
    client.write(input + '\n');
    rl.prompt();
});
