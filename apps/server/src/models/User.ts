import { model, Schema, type HydratedDocument } from 'mongoose';

export const USER_ROLES = ['student', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export interface UserFields {
  fullName: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  branch?: string;
  semester?: number;
  college?: string;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export type UserDocument = HydratedDocument<UserFields>;

const userSchema = new Schema<UserFields>(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254
    },
    passwordHash: {
      type: String,
      required: true,
      select: false
    },
    role: {
      type: String,
      enum: USER_ROLES,
      required: true,
      default: 'student'
    },
    branch: {
      type: String,
      trim: true,
      maxlength: 100
    },
    semester: {
      type: Number,
      min: 1,
      max: 12
    },
    college: {
      type: String,
      trim: true,
      maxlength: 160
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

userSchema.index({ role: 1, isActive: 1 });

export const User = model<UserFields>('User', userSchema);
