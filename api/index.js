const { createApp } = require('../apps/backend/dist/app.js');

let app;

module.exports = (req, res) => {
  if (!app) {
    app = createApp();
  }
  return app(req, res);
};
