import { model, Schema, Types, type HydratedDocument } from 'mongoose';

export const TEST_ATTEMPT_STATUSES = ['in_progress', 'submitted', 'expired'] as const;
export type TestAttemptStatus = (typeof TEST_ATTEMPT_STATUSES)[number];

export interface AttemptQuestionSnapshot {
  questionId: Types.ObjectId;
  topic: Types.ObjectId;
  statement: string;
  options: string[];
  correctOptionIndex: number;
  explanation: string;
  marks: number;
}

export interface AttemptAnswer {
  questionId: Types.ObjectId;
  selectedOptionIndex: number | null;
  markedForReview: boolean;
}

export interface TestAttemptFields {
  student: Types.ObjectId;
  mockTest: Types.ObjectId;
  subject: Types.ObjectId;
  testTitle: string;
  durationMinutes: number;
  startedAt: Date;
  expiresAt: Date;
  submittedAt?: Date;
  status: TestAttemptStatus;
  questionSnapshot: AttemptQuestionSnapshot[];
  answers: AttemptAnswer[];
  totalMarks: number;
  obtainedMarks: number;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export type TestAttemptDocument = HydratedDocument<TestAttemptFields>;

const snapshotSchema = new Schema<AttemptQuestionSnapshot>(
  {
    questionId: { type: Schema.Types.ObjectId, ref: 'Question', required: true },
    topic: { type: Schema.Types.ObjectId, ref: 'Topic', required: true },
    statement: { type: String, required: true },
    options: { type: [String], required: true },
    correctOptionIndex: { type: Number, required: true },
    explanation: { type: String, default: '' },
    marks: { type: Number, required: true, min: 0 }
  },
  { _id: false }
);

const answerSchema = new Schema<AttemptAnswer>(
  {
    questionId: { type: Schema.Types.ObjectId, ref: 'Question', required: true },
    selectedOptionIndex: { type: Number, default: null, min: 0, max: 5 },
    markedForReview: { type: Boolean, default: false, required: true }
  },
  { _id: false }
);

const testAttemptSchema = new Schema<TestAttemptFields>(
  {
    student: { type: Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
    mockTest: { type: Schema.Types.ObjectId, ref: 'MockTest', required: true, immutable: true },
    subject: { type: Schema.Types.ObjectId, ref: 'Subject', required: true, immutable: true },
    testTitle: { type: String, required: true },
    durationMinutes: { type: Number, required: true, min: 1 },
    startedAt: { type: Date, required: true, default: Date.now },
    expiresAt: { type: Date, required: true },
    submittedAt: { type: Date },
    status: { type: String, enum: TEST_ATTEMPT_STATUSES, required: true, default: 'in_progress' },
    questionSnapshot: { type: [snapshotSchema], required: true },
    answers: { type: [answerSchema], required: true },
    totalMarks: { type: Number, required: true, default: 0 },
    obtainedMarks: { type: Number, required: true, default: 0 },
    correctCount: { type: Number, required: true, default: 0 },
    incorrectCount: { type: Number, required: true, default: 0 },
    unattemptedCount: { type: Number, required: true, default: 0 }
  },
  { timestamps: true, versionKey: false }
);

testAttemptSchema.index({ student: 1, createdAt: -1 });
testAttemptSchema.index(
  { student: 1, mockTest: 1 },
  { unique: true, partialFilterExpression: { status: 'in_progress' } }
);

export const TestAttempt = model<TestAttemptFields>('TestAttempt', testAttemptSchema);
