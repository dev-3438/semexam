import { model, Schema, Types, type HydratedDocument } from 'mongoose';

export interface MockTestFields {
  subject: Types.ObjectId;
  title: string;
  description?: string;
  instructions: string;
  durationMinutes: number;
  questionIds: Types.ObjectId[];
  totalMarks: number;
  isPublished: boolean;
  createdBy: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

export type MockTestDocument = HydratedDocument<MockTestFields>;

const mockTestSchema = new Schema<MockTestFields>(
  {
    subject: { type: Schema.Types.ObjectId, ref: 'Subject', required: true, index: true },
    title: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 2000 },
    instructions: { type: String, required: true, trim: true, minlength: 2, maxlength: 4000 },
    durationMinutes: { type: Number, required: true, min: 1, max: 240 },
    questionIds: { type: [{ type: Schema.Types.ObjectId, ref: 'Question' }], required: true, validate: [(items: Types.ObjectId[]) => items.length > 0 && items.length <= 100, 'A mock test needs 1 to 100 questions.'] },
    totalMarks: { type: Number, required: true, min: 0 },
    isPublished: { type: Boolean, default: false, required: true, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true }
  },
  { timestamps: true, versionKey: false }
);

mockTestSchema.index({ subject: 1, isPublished: 1, createdAt: -1 });

export const MockTest = model<MockTestFields>('MockTest', mockTestSchema);
