const express = require('express');
const monitorController = require('../controllers/monitorController');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const {
  createMonitorSchema,
  updateMonitorSchema,
  monitorIdSchema,
  listMonitorsSchema,
  bulkMonitorSchema,
} = require('../validators/monitorValidator');

const router = express.Router();

router.use(requireAuth);

router.post('/bulk-pause', validate(bulkMonitorSchema), monitorController.bulkPause);
router.post('/bulk-resume', validate(bulkMonitorSchema), monitorController.bulkResume);

router.post('/', validate(createMonitorSchema), monitorController.create);
router.get('/', validate(listMonitorsSchema), monitorController.list);
router.get('/:id', validate(monitorIdSchema), monitorController.getById);
router.put('/:id', validate(updateMonitorSchema), monitorController.update);
router.patch('/:id', validate(updateMonitorSchema), monitorController.update);
router.delete('/:id', validate(monitorIdSchema), monitorController.remove);
router.post('/clone/:id', validate(monitorIdSchema), monitorController.clone);

module.exports = router;
