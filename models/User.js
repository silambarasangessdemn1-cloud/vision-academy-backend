import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide full name'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    phone: {
      type: String,
      required: [true, 'Please provide mobile phone number'],
      unique: true,
      trim: true,
      match: [/^[0-9]{10}$/, 'Phone number must be a valid 10-digit number'],
    },
    password: {
      type: String,
      required: [true, 'Please provide password or PIN'],
      minlength: [4, 'Password or PIN must be at least 4 characters'],
      select: true,
    },
    role: {
      type: String,
      enum: ['user', 'student'],
      default: 'user',
    },
  },
  {
    timestamps: true,
  }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

export const User = mongoose.models.User || mongoose.model('User', userSchema);
export default User;
