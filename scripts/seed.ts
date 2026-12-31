/**
 * Seeds the essentials only — no fake products, reviews or FAQ answers.
 *   npm run seed
 * Safe to re-run: everything is upserted by email/slug.
 */
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../src/lib/db';
import { slugify } from '../src/lib/api';
import { Category, City, Setting, User } from '../src/models';
import { CATEGORIES, CITIES } from './content/base';

async function main() {
  await connectDB();

  // 1. Owner account
  const email = (process.env.SEED_ADMIN_EMAIL || '').toLowerCase().trim();
  const password = process.env.SEED_ADMIN_PASSWORD || '';
  if (!email || password.length < 10) throw new Error('Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (10+ chars) in .env');
  const existing = await User.findOne({ email });
  if (existing) console.log(`• Super Admin ${email} already exists — password unchanged`);
  else {
    await User.create({ name: process.env.SEED_ADMIN_NAME || 'Store Owner', email, passwordHash: await bcrypt.hash(password, 12), role: 'superadmin' });
    console.log(`✓ Super Admin created: ${email}`);
  }

  // 2. Collections
  let order = 0;
  for (const c of CATEGORIES) {
    const parent = await Category.findOneAndUpdate(
      { slug: slugify(c.name) },
      { $setOnInsert: { name: c.name, slug: slugify(c.name), intro: c.intro, isActive: true, showInMenu: true, sortOrder: (order += 10) } },
      { upsert: true, returnDocument: 'after' }
    );
    for (const [i, child] of (c.children ?? []).entries()) {
      await Category.updateOne({ slug: slugify(child) }, { $setOnInsert: { name: child, slug: slugify(child), parent: parent._id, isActive: true, showInMenu: true, sortOrder: i } }, { upsert: true });
    }
  }
  console.log(`✓ ${await Category.countDocuments()} collections`);

  // 3. Store settings
  const s = await Setting.getStore();
  if (!s.tagline) {
    s.set({ storeName: 'Huez Living', tagline: 'Curated Home Décor', shipping: { flatRate: 99, freeAbove: 1999 }, cod: { enabled: true, fee: 49, maxOrder: 15000 }, returns: { windowDays: 7 } });
    await s.save();
  }
  console.log('✓ Store settings (review them in Admin → Settings)');

  // 4. City pages — created hidden; `npm run seed:content` fills their local content and publishes them
  for (const [name, state] of CITIES) {
    await City.updateOne({ slug: slugify(name) }, { $setOnInsert: { name, state, slug: slugify(name), isActive: false } }, { upsert: true });
  }
  console.log(`✓ ${await City.countDocuments()} city pages (hidden until each has unique local content)`);
}

main()
  .then(() => mongoose.disconnect())
  .catch(async (e) => {
    console.error('✗ Seed failed:', e.message);
    await mongoose.disconnect();
    process.exit(1);
  });
