import { model, Schema, Types, type HydratedDocument } from 'mongoose';

export const EXAM_TYPES = ['end_semester', 'internal', 'practical', 'viva', 'other'] as const;
export type ExamType = (typeof EXAM_TYPES)[number];

export interface ExamScheduleFields {
  subject: Types.ObjectId;
  title: string;
  examType: ExamType;
  startAt: Date;
  durationMinutes: number;
  venue?: string;
  description?: string;
  createdBy: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

export type ExamScheduleDocument = HydratedDocument<ExamScheduleFields>;

const examScheduleSchema = new Schema<ExamScheduleFields>(
  {
    subject: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
    title: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 },
    examType: { type: String, enum: EXAM_TYPES, required: true },
    startAt: { type: Date, required: true },
    durationMinutes: { type: Number, required: true, min: 1, max: 600, default: 180 },
    venue: { type: String, trim: true, maxlength: 240 },
    description: { type: String, trim: true, maxlength: 2000 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true }
  },
  { timestamps: true, versionKey: false }
);

examScheduleSchema.index({ subject: 1, startAt: 1 });

export const ExamSchedule = model<ExamScheduleFields>('ExamSchedule', examScheduleSchema);
