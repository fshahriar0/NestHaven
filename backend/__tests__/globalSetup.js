import { MongoMemoryServer } from 'mongodb-memory-server';

let mongod;

export async function setup({ provide }) {
  // CI already supplies TEST_MONGO_URI via its MongoDB service container — skip.
  if (process.env.TEST_MONGO_URI) return;

  mongod = await MongoMemoryServer.create();
  provide('TEST_MONGO_URI', mongod.getUri());
}

export async function teardown() {
  await mongod?.stop();
}
