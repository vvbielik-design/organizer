const express = require('express');
const cors = require('cors');
const path = require('path');

const { createAuthService } = require('./services/authService');
const { createEventService } = require('./services/eventService');
const { createTaskService } = require('./services/taskService');
const { createNoteService } = require('./services/noteService');
const { createAnalyticsService } = require('./services/analyticsService');
const { createReminderService } = require('./services/reminderService');
const { createAdminService } = require('./services/adminService');

const { createAuthController } = require('./controllers/authController');
const { createEventController } = require('./controllers/eventController');
const { createTaskController } = require('./controllers/taskController');
const { createNoteController } = require('./controllers/noteController');
const { createAnalyticsController } = require('./controllers/analyticsController');
const { createReminderController } = require('./controllers/reminderController');
const { createAdminController } = require('./controllers/adminController');

const { createAuthRoutes } = require('./routes/authRoutes');
const { createEventRoutes } = require('./routes/eventRoutes');
const { createTaskRoutes } = require('./routes/taskRoutes');
const { createNoteRoutes } = require('./routes/noteRoutes');
const { createAnalyticsRoutes } = require('./routes/analyticsRoutes');
const { createReminderRoutes } = require('./routes/reminderRoutes');
const { createAdminRoutes } = require('./routes/adminRoutes');

const { createAuthMiddleware } = require('./middleware/auth');
const { adminAuth } = require('./middleware/adminAuth');
const errorHandler = require('./middleware/errorHandler');

function createApp({ userRepo, eventRepo, taskRepo, noteRepo, reminderRepo }) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  const auth = createAuthMiddleware();

  const authService = createAuthService(userRepo);
  const eventService = createEventService(eventRepo, reminderRepo);
  const taskService = createTaskService(taskRepo);
  const noteService = createNoteService(noteRepo);
  const analyticsService = createAnalyticsService(taskRepo, eventRepo, noteRepo);
  const reminderService = createReminderService(reminderRepo);
  const adminService = createAdminService(userRepo, taskRepo, eventRepo, noteRepo);

  const authCtrl = createAuthController(authService);
  const eventCtrl = createEventController(eventService);
  const taskCtrl = createTaskController(taskService);
  const noteCtrl = createNoteController(noteService);
  const analyticsCtrl = createAnalyticsController(analyticsService);
  const reminderCtrl = createReminderController(reminderService);
  const adminCtrl = createAdminController(adminService);

  app.use('/api/auth', createAuthRoutes(authCtrl));
  app.use('/api/events', auth, createEventRoutes(eventCtrl));
  app.use('/api/tasks', auth, createTaskRoutes(taskCtrl));
  app.use('/api/notes', auth, createNoteRoutes(noteCtrl));
  app.use('/api/analytics', auth, createAnalyticsRoutes(analyticsCtrl));
  app.use('/api/reminders', auth, createReminderRoutes(reminderCtrl));
  app.use('/api/admin', auth, adminAuth, createAdminRoutes(adminCtrl));

  app.use(errorHandler);

  return app;
}

module.exports = { createApp };

if (require.main === module) {
  require('dotenv').config({ path: path.join(__dirname, '../.env') });

  const { pool } = require('./config/database');
  const { createUserRepository } = require('./repositories/userRepository');
  const { createEventRepository } = require('./repositories/eventRepository');
  const { createTaskRepository } = require('./repositories/taskRepository');
  const { createNoteRepository } = require('./repositories/noteRepository');
  const { createReminderRepository } = require('./repositories/reminderRepository');

  const app = createApp({
    userRepo: createUserRepository(pool),
    eventRepo: createEventRepository(pool),
    taskRepo: createTaskRepository(pool),
    noteRepo: createNoteRepository(pool),
    reminderRepo: createReminderRepository(pool)
  });

  const FRONTEND = path.join(__dirname, '../../frontend');
  app.use(express.static(FRONTEND));
  app.get('*', (req, res) => {
    res.sendFile(path.join(FRONTEND, 'login.html'));
  });

  const PORT = process.env.PORT || 3001;
  app.listen(PORT, () => {
    console.log(`Organizer запущено: http://localhost:${PORT}`);
  });
}
