function createAnalyticsController(analyticsService) {
  return {
    async getSummary(req, res, next) {
      try {
        const summary = await analyticsService.getSummary(req.userId);
        res.json(summary);
      } catch (err) {
        next(err);
      }
    },

    async getTasksByStatus(req, res, next) {
      try {
        const data = await analyticsService.getTasksByStatus(req.userId);
        res.json(data);
      } catch (err) {
        next(err);
      }
    }
  };
}

module.exports = { createAnalyticsController };
