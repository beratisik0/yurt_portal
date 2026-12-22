const { MealMenu } = require('../models');
const { toDateOnly } = require('../utils/formatHelper');

function addDaysToStr(dateStr, days) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return toDateOnly(dt);
}

async function getIndex(req, res, next) {
  try {
    const todayStr = toDateOnly(new Date());
    const startParam = /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.tarih || ''))
      ? String(req.query.tarih)
      : todayStr;
    const endDateStr = addDaysToStr(startParam, 6);

    const [todayMeals, weeklyMeals] = await Promise.all([
      MealMenu.findByDate(todayStr),
      MealMenu.findBetweenDates(startParam, endDateStr),
    ]);

    const groupedByDate = {};
    for (let i = 0; i < 7; i += 1) {
      const dStr = addDaysToStr(startParam, i);
      groupedByDate[dStr] = { breakfast: null, dinner: null };
    }

    for (const meal of weeklyMeals) {
      if (!groupedByDate[meal.MenuDate]) {
        groupedByDate[meal.MenuDate] = { breakfast: null, dinner: null };
      }
      if (meal.MealType === 'Kahvaltı') {
        groupedByDate[meal.MenuDate].breakfast = meal;
      } else {
        groupedByDate[meal.MenuDate].dinner = meal;
      }
    }

    res.render('meals/index', {
      title: 'Yemek Programı | Yurt Portalı',
      activeNav: 'meals',
      todayStr,
      startParam,
      endDateStr,
      prevWeekStr: addDaysToStr(startParam, -7),
      nextWeekStr: addDaysToStr(startParam, 7),
      todayBreakfast: todayMeals.find((m) => m.MealType === 'Kahvaltı') || null,
      todayDinner: todayMeals.find((m) => m.MealType === 'Akşam Yemeği') || null,
      groupedByDate,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { getIndex };
