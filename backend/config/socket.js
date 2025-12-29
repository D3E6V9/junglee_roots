const socketIO = require('socket.io');

let io;

module.exports = {
  init: (server) => {
    const allowedOrigins = [
      process.env.FRONTEND_URL || "http://localhost:3000",
      "http://localhost:3001",
      "http://localhost:5001"
    ];

    // Configure Socket.IO with explicit CORS origins for the frontend dev hosts.
    // Using an array here ensures Socket.IO sets Access-Control-Allow-Origin correctly.
    io = socketIO(server, {
      cors: {
        origin: allowedOrigins,
        methods: ["GET", "POST"],
        credentials: true
      },
      // Allow older Engine.IO clients if needed
      allowEIO3: true
    });

    io.on('connection', (socket) => {
      console.log('Client connected');

      socket.on('disconnect', () => {
        console.log('Client disconnected');
      });
    });

    return io;
  },
  getIO: () => {
    if (!io) {
      throw new Error('Socket.io not initialized!');
    }
    return io;
  }
};
