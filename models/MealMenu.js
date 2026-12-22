const { sql, executeQuery } = require('../config/database');

const MealMenu = {
  async findByDate(dateStr) {
    const res = await executeQuery(
      `SELECT Id, CONVERT(VARCHAR(10), MenuDate, 23) AS MenuDate, MealType, Soup, MainDish, SideDish, DessertOrFruit, Calories
       FROM dbo.MealMenus
       WHERE MenuDate = @menuDate
       ORDER BY CASE WHEN MealType = N'Kahvaltı' THEN 0 ELSE 1 END`,
      { menuDate: { type: sql.Date, value: dateStr } }
    );
    return res.recordset;
  },

  async findBetweenDates(startDateStr, endDateStr) {
    const res = await executeQuery(
      `SELECT Id, CONVERT(VARCHAR(10), MenuDate, 23) AS MenuDate, MealType, Soup, MainDish, SideDish, DessertOrFruit, Calories
       FROM dbo.MealMenus
       WHERE MenuDate BETWEEN @startDate AND @endDate
       ORDER BY MenuDate ASC, CASE WHEN MealType = N'Kahvaltı' THEN 0 ELSE 1 END`,
      {
        startDate: { type: sql.Date, value: startDateStr },
        endDate: { type: sql.Date, value: endDateStr },
      }
    );
    return res.recordset;
  },

  async findAll() {
    const res = await executeQuery(
      `SELECT Id, CONVERT(VARCHAR(10), MenuDate, 23) AS MenuDate, MealType, Soup, MainDish, SideDish, DessertOrFruit, Calories
       FROM dbo.MealMenus
       ORDER BY MenuDate DESC, CASE WHEN MealType = N'Kahvaltı' THEN 0 ELSE 1 END`
    );
    return res.recordset;
  },

  async findByPk(id) {
    const res = await executeQuery(
      `SELECT Id, CONVERT(VARCHAR(10), MenuDate, 23) AS MenuDate, MealType, Soup, MainDish, SideDish, DessertOrFruit, Calories
       FROM dbo.MealMenus
       WHERE Id = @id`,
      { id: { type: sql.Int, value: Number(id) } }
    );
    return res.recordset[0] || null;
  },

  async create({ MenuDate, MealType, Soup, MainDish, SideDish, DessertOrFruit, Calories = 0 }) {
    const res = await executeQuery(
      `INSERT INTO dbo.MealMenus (MenuDate, MealType, Soup, MainDish, SideDish, DessertOrFruit, Calories)
       OUTPUT INSERTED.Id, CONVERT(VARCHAR(10), INSERTED.MenuDate, 23) AS MenuDate, INSERTED.MealType, INSERTED.Soup, INSERTED.MainDish, INSERTED.SideDish, INSERTED.DessertOrFruit, INSERTED.Calories
       VALUES (@MenuDate, @MealType, @Soup, @MainDish, @SideDish, @DessertOrFruit, @Calories)`,
      {
        MenuDate: { type: sql.Date, value: MenuDate },
        MealType: { type: sql.NVarChar(30), value: MealType },
        Soup: { type: sql.NVarChar(150), value: Soup },
        MainDish: { type: sql.NVarChar(150), value: MainDish },
        SideDish: { type: sql.NVarChar(150), value: SideDish },
        DessertOrFruit: { type: sql.NVarChar(150), value: DessertOrFruit },
        Calories: { type: sql.Int, value: Number(Calories) || 0 },
      }
    );
    return res.recordset[0];
  },

  async update(id, { MenuDate, MealType, Soup, MainDish, SideDish, DessertOrFruit, Calories = 0 }) {
    await executeQuery(
      `UPDATE dbo.MealMenus
       SET MenuDate = @MenuDate, MealType = @MealType, Soup = @Soup, MainDish = @MainDish,
           SideDish = @SideDish, DessertOrFruit = @DessertOrFruit, Calories = @Calories
       WHERE Id = @id`,
      {
        id: { type: sql.Int, value: Number(id) },
        MenuDate: { type: sql.Date, value: MenuDate },
        MealType: { type: sql.NVarChar(30), value: MealType },
        Soup: { type: sql.NVarChar(150), value: Soup },
        MainDish: { type: sql.NVarChar(150), value: MainDish },
        SideDish: { type: sql.NVarChar(150), value: SideDish },
        DessertOrFruit: { type: sql.NVarChar(150), value: DessertOrFruit },
        Calories: { type: sql.Int, value: Number(Calories) || 0 },
      }
    );
  },

  async destroy(id) {
    await executeQuery('DELETE FROM dbo.MealMenus WHERE Id = @id', {
      id: { type: sql.Int, value: Number(id) },
    });
  },

  async count() {
    const res = await executeQuery('SELECT COUNT(*) AS cnt FROM dbo.MealMenus');
    return res.recordset[0].cnt;
  },
};

module.exports = MealMenu;
