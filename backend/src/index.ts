import { createApp } from './app';
import { env } from './config/env';

const app = createApp();

app.listen(env.port, () => {
  // eslint-disable-next-line no-console
  console.log(`MediQueue backend listening on http://localhost:${env.port}`);
  // eslint-disable-next-line no-console
  console.log(`Environment: ${env.nodeEnv}`);
});

export default app;
