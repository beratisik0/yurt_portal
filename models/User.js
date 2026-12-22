const { sql, executeQuery } = require('../config/database');

function mapUserWithRole(row) {
  if (!row) return null;
  return {
    Id: row.Id,
    FullName: row.FullName,
    StudentNo: row.StudentNo,
    RoomNumber: row.RoomNumber,
    Email: row.Email,
    PasswordHash: row.PasswordHash,
    RoleId: row.RoleId,
    CreatedAt: row.CreatedAt,
    role: row.RoleName ? { Id: row.RoleId, RoleName: row.RoleName } : null,
  };
}

const User = {
  async findByPk(id) {
    const res = await executeQuery(
      `SELECT u.Id, u.FullName, u.StudentNo, u.RoomNumber, u.Email, u.RoleId, u.CreatedAt, r.RoleName
       FROM dbo.Users u
       INNER JOIN dbo.Roles r ON r.Id = u.RoleId
       WHERE u.Id = @id`,
      { id: { type: sql.Int, value: Number(id) } }
    );
    return mapUserWithRole(res.recordset[0]);
  },

  async findByEmail(email) {
    const res = await executeQuery(
      `SELECT u.Id, u.FullName, u.StudentNo, u.RoomNumber, u.Email, u.PasswordHash, u.RoleId, u.CreatedAt, r.RoleName
       FROM dbo.Users u
       INNER JOIN dbo.Roles r ON r.Id = u.RoleId
       WHERE LOWER(u.Email) = LOWER(@email)`,
      { email: { type: sql.NVarChar(150), value: email } }
    );
    return mapUserWithRole(res.recordset[0]);
  },

  async findByStudentNo(studentNo) {
    const res = await executeQuery(
      'SELECT Id, FullName, StudentNo FROM dbo.Users WHERE StudentNo = @studentNo',
      { studentNo: { type: sql.NVarChar(30), value: studentNo } }
    );
    return res.recordset[0] || null;
  },

  async findAllWithRoles() {
    const res = await executeQuery(
      `SELECT u.Id, u.FullName, u.StudentNo, u.RoomNumber, u.Email, u.RoleId, u.CreatedAt, r.RoleName
       FROM dbo.Users u
       INNER JOIN dbo.Roles r ON r.Id = u.RoleId
       ORDER BY u.CreatedAt DESC`
    );
    return res.recordset.map(mapUserWithRole);
  },

  async create({ FullName, StudentNo = null, RoomNumber = null, Email, PasswordHash, RoleId }) {
    const res = await executeQuery(
      `INSERT INTO dbo.Users (FullName, StudentNo, RoomNumber, Email, PasswordHash, RoleId, CreatedAt)
       OUTPUT INSERTED.Id, INSERTED.FullName, INSERTED.StudentNo, INSERTED.RoomNumber, INSERTED.Email, INSERTED.RoleId, INSERTED.CreatedAt
       VALUES (@FullName, @StudentNo, @RoomNumber, @Email, @PasswordHash, @RoleId, GETDATE())`,
      {
        FullName: { type: sql.NVarChar(120), value: FullName },
        StudentNo: { type: sql.NVarChar(30), value: StudentNo || null },
        RoomNumber: { type: sql.NVarChar(20), value: RoomNumber || null },
        Email: { type: sql.NVarChar(150), value: Email },
        PasswordHash: { type: sql.NVarChar(255), value: PasswordHash },
        RoleId: { type: sql.Int, value: Number(RoleId) },
      }
    );
    return res.recordset[0];
  },

  async updateRole(userId, roleId) {
    await executeQuery('UPDATE dbo.Users SET RoleId = @roleId WHERE Id = @userId', {
      userId: { type: sql.Int, value: Number(userId) },
      roleId: { type: sql.Int, value: Number(roleId) },
    });
  },

  async count() {
    const res = await executeQuery('SELECT COUNT(*) AS cnt FROM dbo.Users');
    return res.recordset[0].cnt;
  },
};

module.exports = User;
