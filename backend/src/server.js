import { createApp } from './app.js';
import { config } from './config.js';

createApp().listen(config.port, () => {
  console.log(`Backend fut: http://localhost:${config.port}`);
});
