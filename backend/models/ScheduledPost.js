const mongoose = require('mongoose');

// Publication programmée : publiée automatiquement par le serveur au nom d'un compte admin
const scheduledPostSchema = mongoose.Schema({
  content: { type: String, required: true },
  slot: { type: String, enum: ['morning', 'evening', 'custom'], default: 'custom' },
  scheduledFor: { type: Date, required: true, index: true },
  status: { type: String, enum: ['pending', 'publishing', 'published', 'missed', 'failed'], default: 'pending', index: true },
  notify: { type: Boolean, default: true },
  parish: { type: mongoose.Schema.Types.ObjectId, ref: 'Parish' },
  postId: { type: mongoose.Schema.Types.ObjectId, ref: 'Post' },
  publishedAt: Date,
  notifiedCount: { type: Number, default: 0 },
  error: String
}, { timestamps: true });

module.exports = mongoose.model('ScheduledPost', scheduledPostSchema);
