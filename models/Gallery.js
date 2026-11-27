import mongoose from 'mongoose';

const gallerySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please provide image title'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Please provide category'],
      enum: ['Classrooms', 'Faculty & Mentoring', 'Student Activities', 'Academic Sessions', 'Campus'],
      default: 'Classrooms',
    },
    caption: {
      type: String,
      default: '',
    },
    imageUrl: {
      type: String,
      required: [true, 'Please provide image URL'],
    },
    cloudinaryPublicId: {
      type: String,
      default: null,
    },
    aspectClass: {
      type: String,
      default: 'aspect-[4/3]',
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

export const Gallery = mongoose.models.Gallery || mongoose.model('Gallery', gallerySchema);
export default Gallery;
