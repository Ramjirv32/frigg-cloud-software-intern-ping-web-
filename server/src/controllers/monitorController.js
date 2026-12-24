const monitorService = require('../services/monitorService');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const create = asyncHandler(async (req, res) => {
  const monitor = await monitorService.create(req.user._id, req.body);
  return sendSuccess(res, { statusCode: 201, message: 'Monitor created', data: { monitor } });
});

const list = asyncHandler(async (req, res) => {
  const data = await monitorService.list(req.user._id, req.query);
  return sendSuccess(res, { message: 'Monitors retrieved', data });
});

const getById = asyncHandler(async (req, res) => {
  const monitor = await monitorService.getById(req.user._id, req.params.id);
  return sendSuccess(res, { message: 'Monitor retrieved', data: { monitor } });
});

const update = asyncHandler(async (req, res) => {
  const monitor = await monitorService.update(req.user._id, req.params.id, req.body);
  return sendSuccess(res, { message: 'Monitor updated', data: { monitor } });
});

const remove = asyncHandler(async (req, res) => {
  const data = await monitorService.remove(req.user._id, req.params.id);
  return sendSuccess(res, { message: 'Monitor deleted', data });
});

const clone = asyncHandler(async (req, res) => {
  const monitor = await monitorService.clone(req.user._id, req.params.id);
  return sendSuccess(res, { message: 'Monitor cloned', data: { monitor } });
});

const bulkPause = asyncHandler(async (req, res) => {
  const data = await monitorService.bulkSetPaused(req.user._id, req.body.ids, true);
  return sendSuccess(res, { message: 'Monitors paused', data });
});

const bulkResume = asyncHandler(async (req, res) => {
  const data = await monitorService.bulkSetPaused(req.user._id, req.body.ids, false);
  return sendSuccess(res, { message: 'Monitors resumed', data });
});

module.exports = {
  create,
  list,
  getById,
  update,
  remove,
  clone,
  bulkPause,
  bulkResume,
};
