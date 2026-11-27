import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, 'Please provide course code (e.g. NEET, JEE, KCET)'],
      trim: true,
      uppercase: true,
    },
    number: {
      type: String,
      default: 'Course',
    },
    title: {
      type: String,
      required: [true, 'Please provide course title'],
      trim: true,
    },
    subtitle: {
      type: String,
      required: [true, 'Please provide course subtitle'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Please provide course description'],
    },
    subjects: {
      type: [String],
      default: [],
    },
    highlights: {
      type: [String],
      default: [],
    },
    feeLongTerm: {
      type: Number,
      required: [true, 'Please specify Long-Term course fee'],
      min: [0, 'Fee cannot be negative'],
    },
    feeCrash: {
      type: Number,
      required: [true, 'Please specify Crash Course fee'],
      min: [0, 'Fee cannot be negative'],
    },
    registrationFee: {
      type: Number,
      default: 2000,
      min: [0, 'Registration fee cannot be negative'],
    },
    feeIncludes: {
      type: [String],
      default: ['Printed study modules', 'Periodic mock tests', 'Faculty doubt clearing'],
    },
    imageUrl: {
      type: String,
      required: [true, 'Please provide course image URL'],
    },
    cloudinaryPublicId: {
      type: String,
      default: null,
    },
    imageAlt: {
      type: String,
      default: '',
    },
    accentGradient: {
      type: String,
      default: 'from-[#B91C1C] to-[#D41922]',
    },
    accentText: {
      type: String,
      default: 'text-[#D41922] dark:text-red-400',
    },
    accentBg: {
      type: String,
      default: 'bg-red-50 dark:bg-red-950/40',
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

export const Course = mongoose.models.Course || mongoose.model('Course', courseSchema);
export default Course;
