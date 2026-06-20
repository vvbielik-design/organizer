function createAdminController(adminService) {
  return {
    async getUsers(req, res, next) {
      try {
        const users = await adminService.getUsers();
        res.json(users);
      } catch (err) {
        next(err);
      }
    },

    async deleteUser(req, res, next) {
      try {
        await adminService.deleteUser(parseInt(req.params.id), req.userId);
        res.status(204).send();
      } catch (err) {
        next(err);
      }
    },

    async getStats(req, res, next) {
      try {
        const stats = await adminService.getStats();
        res.json(stats);
      } catch (err) {
        next(err);
      }
    }
  };
}

module.exports = { createAdminController };
