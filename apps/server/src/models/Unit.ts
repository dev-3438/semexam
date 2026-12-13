import { model, Schema, Types, type HydratedDocument } from 'mongoose';

export interface UnitFields {
  subject: Types.ObjectId;
  unitNumber: number;
  name: string;
  description?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export type UnitDocument = HydratedDocument<UnitFields>;

const unitSchema = new Schema<UnitFields>(
  {
    subject: { type: Schema.Types.ObjectId, ref: 'Subject', required: true, immutable: true },
    unitNumber: { type: Number, required: true, min: 1, max: 50 },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 1500 }
  },
  { timestamps: true, versionKey: false }
);

unitSchema.index({ subject: 1, unitNumber: 1 }, { unique: true });
unitSchema.index({ subject: 1, unitNumber: 1, name: 1 });

export const Unit = model<UnitFields>('Unit', unitSchema);
