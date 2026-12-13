import { model, Schema, Types, type HydratedDocument } from 'mongoose';

export interface SubjectFields {
  name: string;
  code: string;
  semester: number;
  description?: string;
  createdBy: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

export type SubjectDocument = HydratedDocument<SubjectFields>;

const subjectSchema = new Schema<SubjectFields>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    code: { type: String, required: true, trim: true, uppercase: true, minlength: 2, maxlength: 20 },
    semester: { type: Number, required: true, min: 1, max: 12 },
    description: { type: String, trim: true, maxlength: 2000 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true }
  },
  { timestamps: true, versionKey: false }
);

subjectSchema.index({ code: 1, semester: 1 }, { unique: true });
subjectSchema.index({ semester: 1, name: 1 });

export const Subject = model<SubjectFields>('Subject', subjectSchema);
