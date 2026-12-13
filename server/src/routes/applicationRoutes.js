const router = require('express').Router();
const ctrl = require('../controllers/applicationController');
const protect = require('../middleware/auth');
const validateObjectId = require('../middleware/validateObjectId');

router.use(protect); // every route below requires a valid token

router.route('/').get(ctrl.list).post(ctrl.create);
router.get('/stats', ctrl.stats); // must be declared before '/:id'
router.route('/:id').all(validateObjectId).get(ctrl.getOne).put(ctrl.update).delete(ctrl.remove);

module.exports = router;
