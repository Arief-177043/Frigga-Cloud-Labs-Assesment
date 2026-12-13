const mongoose = require('mongoose');

async function connectDB(uri) {
  if (!uri) throw new Error('MongoDB connection string is missing (set MONGO_URI in .env)');
  await mongoose.connect(uri);
  console.log(`MongoDB connected: ${mongoose.connection.name}`);
}

module.exports = connectDB;
