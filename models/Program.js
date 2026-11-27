import mongoose from 'mongoose';

const programSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Please provide program code (e.g. Long-Term, Crash Course)'],
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Please provide program title'],
      trim: true,
    },
    subtitle: {
      type: String,
      required: [true, 'Please provide program subtitle'],
      trim: true,
    },
    summary: {
      type: String,
      required: [true, 'Please provide program summary'],
    },
    points: {
      type: [String],
      default: [],
    },
    imageUrl: {
      type: String,
      default: '',
    },
    cloudinaryPublicId: {
      type: String,
      default: null,
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

export const Program = mongoose.models.Program || mongoose.model('Program', programSchema);
export default Program;
