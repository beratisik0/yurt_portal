const express = require('express');
const router = express.Router();
const mealController = require('../controllers/mealController');

router.get('/yemek-programi', mealController.getIndex);

module.exports = router;
