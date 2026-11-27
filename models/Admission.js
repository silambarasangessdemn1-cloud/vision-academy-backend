import mongoose from 'mongoose';

const admissionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please provide admission announcement title'],
      trim: true,
    },
    academicYear: {
      type: String,
      default: '2026-27',
      trim: true,
    },
    badgeText: {
      type: String,
      default: 'Admissions Open 2026-27',
    },
    description: {
      type: String,
      required: [true, 'Please provide admission description'],
    },
    eligibilityCriteria: {
      type: [String],
      default: [],
    },
    importantDates: [
      {
        title: {type: String, required: true},
        date: {type: String, required: true},
      },
    ],
    instructions: {
      type: [String],
      default: [],
    },
    contactPhone: {
      type: String,
      default: '+91 87924 18789',
    },
    contactEmail: {
      type: String,
      default: 'visionacademycta@gmail.com',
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

export const Admission = mongoose.models.Admission || mongoose.model('Admission', admissionSchema);
export default Admission;
