import { model, Schema, Types, type HydratedDocument } from 'mongoose';

export const QUESTION_TYPES = ['mcq', 'short_answer', 'long_answer', 'numerical'] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];
export const QUESTION_DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
export type QuestionDifficulty = (typeof QUESTION_DIFFICULTIES)[number];

export interface QuestionFields {
  subject: Types.ObjectId;
  unit: Types.ObjectId;
  topic: Types.ObjectId;
  statement: string;
  type: QuestionType;
  options: string[];
  correctOptionIndex?: number;
  correctAnswer?: string;
  explanation: string;
  marks: number;
  difficulty: QuestionDifficulty;
  createdBy: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

export type QuestionDocument = HydratedDocument<QuestionFields>;

const questionSchema = new Schema<QuestionFields>(
  {
    subject: { type: Schema.Types.ObjectId, ref: 'Subject', required: true, index: true },
    unit: { type: Schema.Types.ObjectId, ref: 'Unit', required: true, index: true },
    topic: { type: Schema.Types.ObjectId, ref: 'Topic', required: true, index: true },
    statement: { type: String, required: true, trim: true, minlength: 5, maxlength: 5000 },
    type: { type: String, enum: QUESTION_TYPES, required: true, index: true },
    options: { type: [String], default: [] },
    correctOptionIndex: { type: Number, min: 0, max: 5 },
    correctAnswer: { type: String, trim: true, maxlength: 3000 },
    explanation: { type: String, trim: true, maxlength: 4000, default: '' },
    marks: { type: Number, required: true, min: 0.5, max: 100 },
    difficulty: { type: String, enum: QUESTION_DIFFICULTIES, required: true, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true }
  },
  { timestamps: true, versionKey: false }
);

questionSchema.index({ subject: 1, unit: 1, topic: 1, difficulty: 1, createdAt: -1 });

export const Question = model<QuestionFields>('Question', questionSchema);
