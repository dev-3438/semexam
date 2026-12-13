import { model, Schema, Types, type HydratedDocument } from 'mongoose';

export const MATERIAL_CATEGORIES = ['notes', 'pyq'] as const;
export type MaterialCategory = (typeof MATERIAL_CATEGORIES)[number];

export interface StudyMaterialFields {
  title: string;
  description?: string;
  subject: Types.ObjectId;
  unit?: Types.ObjectId;
  category: MaterialCategory;
  originalFileName: string;
  mimeType: 'application/pdf';
  sizeBytes: number;
  secureUrl: string;
  cloudinaryPublicId: string;
  uploadedBy: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

export type StudyMaterialDocument = HydratedDocument<StudyMaterialFields>;

const studyMaterialSchema = new Schema<StudyMaterialFields>(
  {
    title: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 2000 },
    subject: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
    unit: { type: Schema.Types.ObjectId, ref: 'Unit' },
    category: { type: String, enum: MATERIAL_CATEGORIES, required: true, index: true },
    originalFileName: { type: String, required: true, trim: true, maxlength: 200 },
    mimeType: { type: String, required: true, enum: ['application/pdf'] },
    sizeBytes: { type: Number, required: true, min: 1 },
    secureUrl: { type: String, required: true },
    cloudinaryPublicId: { type: String, required: true, unique: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true }
  },
  { timestamps: true, versionKey: false }
);

studyMaterialSchema.index({ subject: 1, category: 1, createdAt: -1 });
studyMaterialSchema.index({ subject: 1, unit: 1, createdAt: -1 });

export const StudyMaterial = model<StudyMaterialFields>('StudyMaterial', studyMaterialSchema);
