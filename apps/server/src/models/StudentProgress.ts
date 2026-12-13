import { model, Schema, Types, type HydratedDocument } from 'mongoose';

export const TOPIC_PROGRESS_STATUSES = ['not_started', 'in_progress', 'completed'] as const;
export type TopicProgressStatus = (typeof TOPIC_PROGRESS_STATUSES)[number];

export interface StudentProgressFields {
  student: Types.ObjectId;
  subject: Types.ObjectId;
  unit: Types.ObjectId;
  topic: Types.ObjectId;
  status: TopicProgressStatus;
  createdAt?: Date;
  updatedAt?: Date;
}

export type StudentProgressDocument = HydratedDocument<StudentProgressFields>;

const studentProgressSchema = new Schema<StudentProgressFields>(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
    subject: { type: Schema.Types.ObjectId, ref: 'Subject', required: true, immutable: true },
    unit: { type: Schema.Types.ObjectId, ref: 'Unit', required: true, immutable: true },
    topic: { type: Schema.Types.ObjectId, ref: 'Topic', required: true, immutable: true },
    status: { type: String, enum: TOPIC_PROGRESS_STATUSES, required: true, default: 'not_started' }
  },
  { timestamps: true, versionKey: false }
);

studentProgressSchema.index({ student: 1, topic: 1 }, { unique: true });
studentProgressSchema.index({ student: 1, subject: 1 });

export const StudentProgress = model<StudentProgressFields>('StudentProgress', studentProgressSchema);
