import { inject, beforeAll } from 'vitest';
import mongoose from 'mongoose';

// Local runs: globalSetup starts an in-memory MongoDB and provides its URI here.
// CI runs: TEST_MONGO_URI is already set via env; inject() returns undefined — no-op.
const memUri = inject('TEST_MONGO_URI');
if (memUri) process.env.TEST_MONGO_URI = memUri;

const uri = process.env.TEST_MONGO_URI;

// Open one shared mongoose connection before the first test file and leave it
// open for the entire suite. Never disconnect here — the globalSetup teardown
// stops the MongoDB server after all files have finished, which cleanly closes
// all connections. Disconnecting between files caused User.findById() to return
// null on reconnection, making valid JWTs produce spurious 401s.
beforeAll(async () => {
  if (uri && mongoose.connection.readyState === 0) {
    await mongoose.connect(uri);
  }
});
