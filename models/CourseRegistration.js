import mongoose from 'mongoose';

const courseRegistrationSchema = new mongoose.Schema(
  {
    registrationCode: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    studentName: {
      type: String,
      required: [true, 'Please provide student full name'],
      trim: true,
    },
    parentName: {
      type: String,
      required: [true, 'Please provide parent or guardian name'],
      trim: true,
    },
    parentPhone: {
      type: String,
      required: [true, 'Please provide parent mobile number'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Please provide email address'],
      trim: true,
      lowercase: true,
    },
    currentClass: {
      type: String,
      default: 'Class 12 / 2nd PUC',
      trim: true,
    },
    course: {
      type: String,
      required: [true, 'Please select a course'],
      trim: true,
      uppercase: true,
    },
    program: {
      type: String,
      required: [true, 'Please select a program track'],
      trim: true,
    },
    paymentType: {
      type: String,
      default: 'Seat Registration',
      trim: true,
    },
    paymentStatus: {
      type: String,
      enum: ['Pending', 'Paid', 'Failed'],
      default: 'Pending',
    },
    applicationStatus: {
      type: String,
      enum: ['New', 'Contacted', 'Confirmed', 'Cancelled'],
      default: 'New',
    },
    paymentGateway: {
      type: String,
      default: 'cashfree',
      trim: true,
    },
    paymentMode: {
      type: String,
      default: 'sandbox',
      trim: true,
    },
    paymentMethod: {
      type: String,
      default: '',
      trim: true,
    },
    orderId: {
      type: String,
      default: '',
      trim: true,
    },
    transactionId: {
      type: String,
      default: '',
      trim: true,
    },
    admissionId: {
      type: String,
      default: '',
      trim: true,
    },
    amountPaid: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalCourseFee: {
      type: Number,
      default: 0,
      min: 0,
    },
    paidAt: {
      type: String,
      default: '',
      trim: true,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

export const CourseRegistration =
  mongoose.models.CourseRegistration ||
  mongoose.model('CourseRegistration', courseRegistrationSchema);

export default CourseRegistration;
