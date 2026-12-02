import { createApp } from './app.js';
import { openStore } from './storage/database.js';

const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 3000);
const store = openStore(process.env.DB_PATH || 'data/auth.sqlite');
const server = createApp(store);
server.listen(port, host, () => console.log(`API listening on http://${host}:${server.address().port}`));
server.on('close', () => store.close());
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => server.close());
