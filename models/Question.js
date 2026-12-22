const { sql, executeQuery } = require('../config/database');

function mapQuestionRow(row) {
  return {
    Id: row.Id,
    UserId: row.UserId,
    Title: row.Title,
    Slug: row.Slug,
    Body: row.Body,
    IsApproved: Boolean(row.IsApproved),
    CreatedAt: row.CreatedAt,
    author: row.AuthorFullName
      ? {
          Id: row.UserId,
          FullName: row.AuthorFullName,
          StudentNo: row.AuthorStudentNo || null,
          RoomNumber: row.AuthorRoomNumber || null,
          role: row.AuthorRoleName ? { RoleName: row.AuthorRoleName } : null,
        }
      : null,
    answers: [],
  };
}

async function attachAnswers(questions, includeRole = false) {
  if (!questions || questions.length === 0) return [];
  const res = await executeQuery(
    `SELECT a.Id, a.QuestionId, a.UserId, a.Body, a.IsOfficial, a.CreatedAt,
            u.FullName AS AuthorFullName, u.RoomNumber AS AuthorRoomNumber, r.RoleName AS AuthorRoleName
     FROM dbo.Answers a
     LEFT JOIN dbo.Users u ON u.Id = a.UserId
     LEFT JOIN dbo.Roles r ON r.Id = u.RoleId
     ORDER BY a.IsOfficial DESC, a.CreatedAt ASC`
  );

  const byQuestion = new Map();
  for (const row of res.recordset) {
    if (!byQuestion.has(row.QuestionId)) byQuestion.set(row.QuestionId, []);
    byQuestion.get(row.QuestionId).push({
      Id: row.Id,
      QuestionId: row.QuestionId,
      UserId: row.UserId,
      Body: row.Body,
      IsOfficial: Boolean(row.IsOfficial),
      CreatedAt: row.CreatedAt,
      author: row.AuthorFullName
        ? {
            FullName: row.AuthorFullName,
            RoomNumber: row.AuthorRoomNumber || null,
            role: includeRole && row.AuthorRoleName ? { RoleName: row.AuthorRoleName } : null,
          }
        : null,
    });
  }

  return questions.map((q) => ({
    ...q,
    answers: byQuestion.get(q.Id) || [],
  }));
}

const Question = {
  tableName: 'Questions',

  async findRecentApproved(limit = 4) {
    const res = await executeQuery(
      `SELECT TOP (${Number(limit)}) q.*, u.FullName AS AuthorFullName, u.RoomNumber AS AuthorRoomNumber
       FROM dbo.Questions q
       LEFT JOIN dbo.Users u ON u.Id = q.UserId
       WHERE q.IsApproved = 1
       ORDER BY q.CreatedAt DESC`
    );
    return attachAnswers(res.recordset.map(mapQuestionRow));
  },

  async findForForum({ user = null, search = '' } = {}) {
    const isStaffOrAdmin = user && ['Admin', 'Personel'].includes(user.RoleName);
    const conditions = [];
    const params = {};

    if (!isStaffOrAdmin) {
      if (user) {
        conditions.push('(q.IsApproved = 1 OR q.UserId = @userId)');
        params.userId = { type: sql.Int, value: Number(user.Id) };
      } else {
        conditions.push('q.IsApproved = 1');
      }
    }

    if (search) {
      conditions.push('(q.Title LIKE @search OR q.Body LIKE @search)');
      params.search = { type: sql.NVarChar(250), value: `%${search}%` };
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const res = await executeQuery(
      `SELECT q.*, u.FullName AS AuthorFullName, u.RoomNumber AS AuthorRoomNumber, r.RoleName AS AuthorRoleName
       FROM dbo.Questions q
       LEFT JOIN dbo.Users u ON u.Id = q.UserId
       LEFT JOIN dbo.Roles r ON r.Id = u.RoleId
       ${whereSql}
       ORDER BY q.CreatedAt DESC`,
      params
    );

    return attachAnswers(res.recordset.map(mapQuestionRow));
  },

  async findByUserId(userId) {
    const res = await executeQuery(
      `SELECT q.*, u.FullName AS AuthorFullName, u.RoomNumber AS AuthorRoomNumber
       FROM dbo.Questions q
       LEFT JOIN dbo.Users u ON u.Id = q.UserId
       WHERE q.UserId = @userId
       ORDER BY q.CreatedAt DESC`,
      { userId: { type: sql.Int, value: Number(userId) } }
    );
    return attachAnswers(res.recordset.map(mapQuestionRow));
  },

  async findBySlugWithDetails(slug) {
    const res = await executeQuery(
      `SELECT q.*, u.FullName AS AuthorFullName, u.RoomNumber AS AuthorRoomNumber, r.RoleName AS AuthorRoleName
       FROM dbo.Questions q
       LEFT JOIN dbo.Users u ON u.Id = q.UserId
       LEFT JOIN dbo.Roles r ON r.Id = u.RoleId
       WHERE q.Slug = @slug`,
      { slug: { type: sql.NVarChar(230), value: slug } }
    );
    if (!res.recordset[0]) return null;
    const [question] = await attachAnswers([mapQuestionRow(res.recordset[0])], true);
    return question;
  },

  async findAllForAdmin() {
    const res = await executeQuery(
      `SELECT q.*, u.FullName AS AuthorFullName, u.StudentNo AS AuthorStudentNo, u.RoomNumber AS AuthorRoomNumber
       FROM dbo.Questions q
       LEFT JOIN dbo.Users u ON u.Id = q.UserId
       ORDER BY q.IsApproved ASC, q.CreatedAt DESC`
    );
    return attachAnswers(res.recordset.map(mapQuestionRow));
  },

  async findPending(limit = 5) {
    const res = await executeQuery(
      `SELECT TOP (${Number(limit)}) q.*, u.FullName AS AuthorFullName, u.RoomNumber AS AuthorRoomNumber
       FROM dbo.Questions q
       LEFT JOIN dbo.Users u ON u.Id = q.UserId
       WHERE q.IsApproved = 0
       ORDER BY q.CreatedAt DESC`
    );
    return res.recordset.map(mapQuestionRow);
  },

  async findAllApprovedForSitemap() {
    const res = await executeQuery(
      'SELECT Title, Slug, CreatedAt FROM dbo.Questions WHERE IsApproved = 1 ORDER BY CreatedAt DESC'
    );
    return res.recordset;
  },

  async findBySlug(slug) {
    const res = await executeQuery('SELECT * FROM dbo.Questions WHERE Slug = @slug', {
      slug: { type: sql.NVarChar(230), value: slug },
    });
    return res.recordset[0] ? mapQuestionRow(res.recordset[0]) : null;
  },

  async findByPk(id) {
    const res = await executeQuery('SELECT * FROM dbo.Questions WHERE Id = @id', {
      id: { type: sql.Int, value: Number(id) },
    });
    return res.recordset[0] ? mapQuestionRow(res.recordset[0]) : null;
  },

  async create({ UserId, Title, Slug, Body, IsApproved = false }) {
    const res = await executeQuery(
      `INSERT INTO dbo.Questions (UserId, Title, Slug, Body, IsApproved, CreatedAt)
       OUTPUT INSERTED.*
       VALUES (@UserId, @Title, @Slug, @Body, @IsApproved, GETDATE())`,
      {
        UserId: { type: sql.Int, value: Number(UserId) },
        Title: { type: sql.NVarChar(200), value: Title },
        Slug: { type: sql.NVarChar(230), value: Slug },
        Body: { type: sql.NVarChar(sql.MAX), value: Body },
        IsApproved: { type: sql.Bit, value: Boolean(IsApproved) },
      }
    );
    return mapQuestionRow(res.recordset[0]);
  },

  async setApproved(id, isApproved) {
    await executeQuery('UPDATE dbo.Questions SET IsApproved = @isApproved WHERE Id = @id', {
      id: { type: sql.Int, value: Number(id) },
      isApproved: { type: sql.Bit, value: Boolean(isApproved) },
    });
  },

  async destroy(id) {
    await executeQuery('DELETE FROM dbo.Questions WHERE Id = @id', {
      id: { type: sql.Int, value: Number(id) },
    });
  },

  async count(onlyPending = false) {
    const whereSql = onlyPending ? 'WHERE IsApproved = 0' : '';
    const res = await executeQuery(`SELECT COUNT(*) AS cnt FROM dbo.Questions ${whereSql}`);
    return res.recordset[0].cnt;
  },
};

module.exports = Question;
