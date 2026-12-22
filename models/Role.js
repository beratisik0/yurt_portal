const { sql, executeQuery } = require('../config/database');

const Role = {
  async findAll() {
    const res = await executeQuery('SELECT Id, RoleName FROM dbo.Roles ORDER BY Id ASC');
    return res.recordset;
  },

  async findByPk(id) {
    const res = await executeQuery('SELECT Id, RoleName FROM dbo.Roles WHERE Id = @id', {
      id: { type: sql.Int, value: Number(id) },
    });
    return res.recordset[0] || null;
  },

  async findOrCreateByName(roleName) {
    const existing = await executeQuery('SELECT Id, RoleName FROM dbo.Roles WHERE RoleName = @roleName', {
      roleName: { type: sql.NVarChar(30), value: roleName },
    });
    if (existing.recordset[0]) return existing.recordset[0];

    const created = await executeQuery(
      'INSERT INTO dbo.Roles (RoleName) OUTPUT INSERTED.Id, INSERTED.RoleName VALUES (@roleName)',
      { roleName: { type: sql.NVarChar(30), value: roleName } }
    );
    return created.recordset[0];
  },

  async count() {
    const res = await executeQuery('SELECT COUNT(*) AS cnt FROM dbo.Roles');
    return res.recordset[0].cnt;
  },
};

module.exports = Role;
