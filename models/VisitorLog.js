const { sql, executeQuery } = require('../config/database');

function normalizeIp(rawIp) {
  let ip = String(rawIp || '').trim();
  if (ip.includes(',')) {
    ip = ip.split(',')[0].trim();
  }
  if (ip.startsWith('::ffff:')) {
    ip = ip.slice(7);
  }
  if (ip === '::1' || ip === '0:0:0:0:0:0:0:1') {
    ip = '127.0.0.1';
  }
  // IPv4:port biçiminden port numarasını temizle
  if (/^\d{1,3}(\.\d{1,3}){3}:\d+$/.test(ip)) {
    ip = ip.split(':')[0];
  }
  return (ip || '127.0.0.1').slice(0, 64);
}

const VisitorLog = {
  normalizeIp,

  async logIfNew(sessionId, rawIpAddress) {
    const ipAddress = normalizeIp(rawIpAddress);
    const safeSessionId = String(sessionId || `ip-${ipAddress}`).slice(0, 128);

    await executeQuery(
      `BEGIN TRY
         IF NOT EXISTS (SELECT 1 FROM dbo.VisitorLogs WHERE IpAddress = @ipAddress)
         BEGIN
           INSERT INTO dbo.VisitorLogs (SessionId, IpAddress, VisitDate)
           VALUES (@sessionId, @ipAddress, GETDATE())
         END
       END TRY
       BEGIN CATCH
         IF ERROR_NUMBER() NOT IN (2601, 2627)
           THROW;
       END CATCH`,
      {
        sessionId: { type: sql.NVarChar(128), value: safeSessionId },
        ipAddress: { type: sql.NVarChar(64), value: ipAddress },
      }
    );
  },

  async getStats() {
    const res = await executeQuery(`
      SELECT
        COUNT(DISTINCT IpAddress) AS totalVisitors,
        COUNT(DISTINCT CASE WHEN CAST(VisitDate AS DATE) = CAST(GETDATE() AS DATE) THEN IpAddress END) AS todayVisitors
      FROM dbo.VisitorLogs
    `);
    const row = res.recordset[0] || {};
    return {
      totalVisitors: Number(row.totalVisitors) || 0,
      todayVisitors: Number(row.todayVisitors) || 0,
    };
  },

  async count() {
    const res = await executeQuery('SELECT COUNT(DISTINCT IpAddress) AS cnt FROM dbo.VisitorLogs');
    return Number(res.recordset[0].cnt) || 0;
  },
};

module.exports = VisitorLog;
