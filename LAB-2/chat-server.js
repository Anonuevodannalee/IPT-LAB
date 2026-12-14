// chat-server.js
const net = require('net');

// Store connected clients: { socket, nickname, room, isAdmin }
const clients = [];

// Store the last 10 messages for message history
const messageHistory = [];

// Helper function to get current timestamp in [HH:MM:SS] format
function getTimestamp() {
    return `[${new Date().toLocaleTimeString('en-GB')}]`;
}

// Helper function to save a message to history (max 10 messages)
function addToHistory(formattedMessage) {
    messageHistory.push(formattedMessage);
    if (messageHistory.length > 10) {
        messageHistory.shift();
    }
}

// Broadcast helper function (filters by room if provided)
function broadcast(message, excludeSocket = null, room = null) {
    clients.forEach(client => {
        const sameRoom = room === null || client.room === room;
        if (client.socket !== excludeSocket && sameRoom) {
            client.socket.write(message + '\n');
        }
    });
}

const server = net.createServer((socket) => {
    console.log(`New connection from ${socket.remoteAddress}:${socket.remotePort}`);

    let clientObj = null;

    socket.write('Welcome to the chat server!\n');
    socket.write('Please enter your nickname: ');

    socket.on('data', (data) => {
        const message = data.toString().trim();

        // STEP 1: Handle Nickname Setup & Uniqueness (Task 4)
        if (clientObj === null) {
            const chosenName = message || `User${clients.length + 1}`;

            // Check if nickname is already taken (case-insensitive)
            const isTaken = clients.some(
                c => c.nickname.toLowerCase() === chosenName.toLowerCase()
            );

            if (isTaken) {
                socket.write(`Nickname "${chosenName}" is already taken. Please choose another: `);
                return;
            }

            // Task 6: First client with nickname "admin" becomes admin
            const isAdmin =
                chosenName.toLowerCase() === 'admin' &&
                !clients.some(c => c.isAdmin);

            clientObj = {
                socket,
                nickname: chosenName,
                room: 'general', // Task 2: Default room
                isAdmin
            };

            clients.push(clientObj);

            // Task 3: Send last 10 messages before entering chat
            if (messageHistory.length > 0) {
                messageHistory.forEach(histMsg => {
                    socket.write(`[History] ${histMsg}\n`);
                });
            }

            socket.write(`Hello, ${clientObj.nickname}! You are now in room: ${clientObj.room}.\n`);
            if (clientObj.isAdmin) {
                socket.write('You have admin privileges. Use /kick <nickname> to remove a user.\n');
            }

            broadcast(
                `${getTimestamp()} ${clientObj.nickname} has joined room: ${clientObj.room}.`,
                socket,
                clientObj.room
            );
            return;
        }

        if (!message) return;

        // STEP 2: Handle Commands
        // Command: /users (Task 2: List users in the same room)
        if (message === '/users') {
            const roomUsers = clients
                .filter(c => c.room === clientObj.room)
                .map(c => c.nickname)
                .join(', ');
            socket.write(`Online users in ${clientObj.room}: ${roomUsers}\n`);
            return;
        }

        // Command: /quit
        if (message === '/quit') {
            socket.write('Goodbye!\n');
            socket.end();
            return;
        }

        // Command: /msg <nickname> <message> (Task 1: Private Messaging)
        if (message.startsWith('/msg ')) {
            const parts = message.split(' ');
            const targetNickname = parts[1];
            const privateText = parts.slice(2).join(' ');

            if (!targetNickname || !privateText) {
                socket.write('Usage: /msg <nickname> <message>\n');
                return;
            }

            if (targetNickname.toLowerCase() === clientObj.nickname.toLowerCase()) {
                socket.write('Error: You cannot send a private message to yourself.\n');
                return;
            }

            const targetClient = clients.find(
                c => c.nickname.toLowerCase() === targetNickname.toLowerCase()
            );

            if (!targetClient) {
                socket.write(`User ${targetNickname} not found\n`);
                return;
            }

            targetClient.socket.write(
                `${getTimestamp()} [Private] ${clientObj.nickname}: ${privateText}\n`
            );
            socket.write(
                `${getTimestamp()} [Private to ${targetClient.nickname}]: ${privateText}\n`
            );
            return;
        }

        // Command: /join <room> (Task 2: Chat Rooms)
        if (message.startsWith('/join ')) {
            const newRoom = message.split(' ')[1];
            if (!newRoom) {
                socket.write('Usage: /join <room>\n');
                return;
            }

            const oldRoom = clientObj.room;
            if (oldRoom === newRoom) {
                socket.write(`You are already in room: ${newRoom}\n`);
                return;
            }

            broadcast(
                `${getTimestamp()} ${clientObj.nickname} has left room ${oldRoom}`,
                socket,
                oldRoom
            );

            clientObj.room = newRoom;
            socket.write(`You have joined room: ${newRoom}\n`);

            broadcast(
                `${getTimestamp()} ${clientObj.nickname} has joined room ${newRoom}`,
                socket,
                newRoom
            );
            return;
        }

        // Command: /kick <nickname> (Task 6: Admin Command)
        if (message.startsWith('/kick ')) {
            if (!clientObj.isAdmin) {
                socket.write('Error: Only admin can use the /kick command.\n');
                return;
            }

            const targetNickname = message.split(' ')[1];
            if (!targetNickname) {
                socket.write('Usage: /kick <nickname>\n');
                return;
            }

            const targetIndex = clients.findIndex(
                c => c.nickname.toLowerCase() === targetNickname.toLowerCase()
            );

            if (targetIndex === -1) {
                socket.write(`User ${targetNickname} not found\n`);
                return;
            }

            const targetClient = clients[targetIndex];
            if (targetClient.socket === socket) {
                socket.write('Error: You cannot kick yourself.\n');
                return;
            }

            targetClient.socket.write('You have been kicked by admin.\n');
            clients.splice(targetIndex, 1);
            broadcast(`${getTimestamp()} ${targetClient.nickname} has been kicked by admin.`);
            targetClient.socket.end();
            return;
        }

        // STEP 3: Broadcast regular chat message to the same room & save history
        const historyEntry = `${clientObj.nickname}: ${message}`;
        const formattedMsg = `${getTimestamp()} ${historyEntry}`;

        addToHistory(historyEntry);
        broadcast(formattedMsg, socket, clientObj.room);
    });

    socket.on('end', () => {
        const index = clients.findIndex(c => c.socket === socket);
        if (index !== -1) {
            const departed = clients[index];
            clients.splice(index, 1);
            broadcast(
                `${getTimestamp()} ${departed.nickname} has left the chat.`,
                null,
                departed.room
            );
        }
        console.log('Client disconnected');
    });

    socket.on('error', (err) => {
        console.error('Socket error:', err.message);
    });
});

const PORT = 4000;
server.listen(PORT, () => {
    console.log(`Chat server running on port ${PORT}`);
    console.log('Waiting for clients to connect...');
});

server.on('error', (err) => {
    console.error('Server error:', err.message);
});
