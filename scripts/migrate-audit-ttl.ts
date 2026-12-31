import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../src/lib/db';
import { Audit } from '../src/models';

const TTL_SECONDS = 60 * 60 * 24 * 60;

async function main() {
  await connectDB();
  const indexes = await Audit.collection.indexes();
  const createdAtIndex = indexes.find((index) => index.key?.createdAt === 1);

  if (!createdAtIndex) {
    await Audit.collection.createIndex({ createdAt: 1 }, { expireAfterSeconds: TTL_SECONDS });
    console.log('Created the audit log TTL index with a 60-day expiration.');
    return;
  }

  if (createdAtIndex.expireAfterSeconds === TTL_SECONDS) {
    console.log('The audit log TTL index is already set to 60 days.');
    return;
  }

  await mongoose.connection.db!.command({
    collMod: Audit.collection.collectionName,
    index: { name: createdAtIndex.name, expireAfterSeconds: TTL_SECONDS },
  });
  console.log('Updated the audit log TTL index to a 60-day expiration.');
}

main()
  .catch((error: unknown) => {
    console.error('Failed to update the audit log TTL index:', error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
