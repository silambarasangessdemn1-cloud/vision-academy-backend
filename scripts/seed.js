import 'dotenv/config';
import mongoose from 'mongoose';
import {connectDB} from '../config/db.js';
import {Course} from '../models/Course.js';
import {Program} from '../models/Program.js';
import {Gallery} from '../models/Gallery.js';
import {Admission} from '../models/Admission.js';
import {memoryStore} from '../utils/memoryStore.js';

async function seedDatabase() {
  try {
    console.log('[Seed] Connecting to MongoDB...');
    await connectDB();

    if (mongoose.connection.readyState !== 1) {
      console.error('[Seed] Database not connected. Aborting seed.');
      process.exit(1);
    }

    console.log('[Seed] Seeding Courses...');
    for (const c of memoryStore.courses) {
      const {_id, ...data} = c;
      await Course.findOneAndUpdate({code: data.code}, data, {upsert: true, new: true});
    }

    console.log('[Seed] Seeding Programs...');
    for (const p of memoryStore.programs) {
      const {_id, ...data} = p;
      await Program.findOneAndUpdate({code: data.code}, data, {upsert: true, new: true});
    }

    console.log('[Seed] Seeding Gallery...');
    for (const g of memoryStore.gallery) {
      const {_id, ...data} = g;
      await Gallery.findOneAndUpdate({title: data.title}, data, {upsert: true, new: true});
    }

    console.log('[Seed] Seeding Admission Announcements...');
    for (const a of memoryStore.admission) {
      const {_id, ...data} = a;
      await Admission.findOneAndUpdate({title: data.title}, data, {upsert: true, new: true});
    }

    console.log('[Seed] Database successfully populated with initial Vision Academy content!');
    process.exit(0);
  } catch (error) {
    console.error('[Seed Error]', error);
    process.exit(1);
  }
}

seedDatabase();
