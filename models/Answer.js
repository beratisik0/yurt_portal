const { sql, executeQuery } = require('../config/database');

const Answer = {
  async create({ QuestionId, UserId, Body, IsOfficial = false }) {
    const res = await executeQuery(
      `INSERT INTO dbo.Answers (QuestionId, UserId, Body, IsOfficial, CreatedAt)
       OUTPUT INSERTED.*
       VALUES (@QuestionId, @UserId, @Body, @IsOfficial, GETDATE())`,
      {
        QuestionId: { type: sql.Int, value: Number(QuestionId) },
        UserId: { type: sql.Int, value: Number(UserId) },
        Body: { type: sql.NVarChar(sql.MAX), value: Body },
        IsOfficial: { type: sql.Bit, value: Boolean(IsOfficial) },
      }
    );
    return res.recordset[0];
  },
};

module.exports = Answer;
