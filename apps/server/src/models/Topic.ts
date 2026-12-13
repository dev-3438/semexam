import { model, Schema, Types, type HydratedDocument } from 'mongoose';

export interface TopicFields {
  subject: Types.ObjectId;
  unit: Types.ObjectId;
  title: string;
  description?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export type TopicDocument = HydratedDocument<TopicFields>;

const topicSchema = new Schema<TopicFields>(
  {
    subject: { type: Schema.Types.ObjectId, ref: 'Subject', required: true, immutable: true },
    unit: { type: Schema.Types.ObjectId, ref: 'Unit', required: true, immutable: true },
    title: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 2000 }
  },
  { timestamps: true, versionKey: false }
);

topicSchema.index({ subject: 1, unit: 1 });

export const Topic = model<TopicFields>('Topic', topicSchema);
