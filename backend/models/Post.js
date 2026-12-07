const mongoose = require('mongoose');

const postSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 90 },
    category: { type: String, default: 'Learning', trim: true, maxlength: 30 },
    body: { type: String, required: true, trim: true },
    author: { type: String, required: true },
    authorId: { type: String, required: true },
    date: { type: String, default: () => new Date().toISOString().slice(0, 10) }
  },
  { timestamps: true }
);

// Send "id" to the frontend instead of "_id"
postSchema.set('toJSON', {
  versionKey: false,
  transform: (doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.createdAt;
    delete ret.updatedAt;
    return ret;
  }
});

module.exports = mongoose.model('Post', postSchema);
