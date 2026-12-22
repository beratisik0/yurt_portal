const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const app = require('./app');
const { ensureDatabaseAndSchema, getPool } = require('./config/database');
const { seedDatabase } = require('./config/seed');
const { ensureSampleAssets } = require('./utils/sampleAssets');

const PORT = Number(process.env.PORT) || 3000;

const server = http.createServer(app);
const io = new Server(server);

// Express oturumunu Socket.io ile paylaş (aktif login kullanıcı sayacı için)
const sessionMiddleware = app.get('sessionMiddleware');
if (sessionMiddleware) {
  io.use((socket, next) => {
    sessionMiddleware(socket.request, {}, next);
  });
}

// userId -> Set<socketId>
const activeUserSockets = new Map();
const pendingDisconnectTimers = new Map();

function getOnlineCount(includeUserId = null) {
  if (includeUserId && !activeUserSockets.has(Number(includeUserId))) {
    return activeUserSockets.size + 1;
  }
  return activeUserSockets.size;
}

function broadcastOnlineCount() {
  io.emit('onlineCount', activeUserSockets.size);
}

function clearPendingDisconnect(userId) {
  const timer = pendingDisconnectTimers.get(userId);
  if (timer) {
    clearTimeout(timer);
    pendingDisconnectTimers.delete(userId);
  }
}

app.set('getOnlineCount', getOnlineCount);

app.set('onUserLogout', (userId) => {
  if (!userId) return;
  const uid = Number(userId);
  clearPendingDisconnect(uid);
  activeUserSockets.delete(uid);
  broadcastOnlineCount();
});

io.on('connection', (socket) => {
  const rawUserId = socket.request?.session?.userId;
  const userId = rawUserId ? Number(rawUserId) : null;

  if (userId) {
    clearPendingDisconnect(userId);
    if (!activeUserSockets.has(userId)) {
      activeUserSockets.set(userId, new Set());
    }
    activeUserSockets.get(userId).add(socket.id);
    broadcastOnlineCount();
  } else {
    socket.emit('onlineCount', activeUserSockets.size);
  }

  socket.on('disconnect', () => {
    if (!userId) return;
    const sockets = activeUserSockets.get(userId);
    if (!sockets) return;

    sockets.delete(socket.id);
    if (sockets.size === 0) {
      // Sayfa geçişlerinde anlık düşüşü önlemek için kısa bekleme; sekme kapatılırsa düşer
      clearPendingDisconnect(userId);
      const timer = setTimeout(() => {
        pendingDisconnectTimers.delete(userId);
        const latest = activeUserSockets.get(userId);
        if (!latest || latest.size === 0) {
          activeUserSockets.delete(userId);
          broadcastOnlineCount();
        }
      }, 1500);
      pendingDisconnectTimers.set(userId, timer);
    }
  });
});

async function startServer() {
  try {
    ensureSampleAssets();
    await ensureDatabaseAndSchema();
    await getPool();
    console.log('MSSQL veritabanı bağlantısı ve tablo kontrolü başarılı.');

    if (process.env.AUTO_SEED !== 'false') {
      const seeded = await seedDatabase();
      if (seeded) {
        console.log('İlk kurulum başlangıç verileri (seed) MSSQL veritabanına otomatik eklendi.');
      }
    }

    server.listen(PORT, () => {
      console.log(`Yurt Yaşam ve Yönetim Portalı http://localhost:${PORT} adresinde çalışıyor.`);
    });
  } catch (err) {
    console.error('Uygulama başlatılırken hata oluştu:', err.message);
    process.exit(1);
  }
}

startServer();
