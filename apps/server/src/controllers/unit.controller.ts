import type { Request, Response } from 'express';
import { StudentProgress } from '../models/StudentProgress.js';
import { StudyMaterial } from '../models/StudyMaterial.js';
import { Question } from '../models/Question.js';
import { Subject } from '../models/Subject.js';
import { Topic } from '../models/Topic.js';
import { Unit, type UnitDocument } from '../models/Unit.js';
import { objectIdSchema, unitCreateSchema, unitUpdateSchema } from '../schemas/academic.schemas.js';
import { HttpError } from '../utils/http.js';

function toUnitDto(unit: UnitDocument | null) {
  if (!unit) return null;
  return {
    id: unit._id.toString(),
    subjectId: unit.subject.toString(),
    unitNumber: unit.unitNumber,
    name: unit.name,
    description: unit.description ?? ''
  };
}

export async function createUnit(req: Request, res: Response): Promise<void> {
  const subjectId = objectIdSchema.parse(req.params.subjectId);
  const input = unitCreateSchema.parse(req.body);
  const subject = await Subject.findById(subjectId);
  if (!subject) throw new HttpError(404, 'Subject not found.');

  const unit = await Unit.create({ subject: subject._id, ...input });
  res.status(201).json({ unit: toUnitDto(unit) });
}

export async function updateUnit(req: Request, res: Response): Promise<void> {
  const unitId = objectIdSchema.parse(req.params.unitId);
  const input = unitUpdateSchema.parse(req.body);
  const unit = await Unit.findByIdAndUpdate(unitId, input, {
    returnDocument: 'after',
    runValidators: true
  });
  if (!unit) throw new HttpError(404, 'Unit not found.');
  res.status(200).json({ unit: toUnitDto(unit) });
}

export async function deleteUnit(req: Request, res: Response): Promise<void> {
  const unitId = objectIdSchema.parse(req.params.unitId);
  const unit = await Unit.findById(unitId);
  if (!unit) throw new HttpError(404, 'Unit not found.');
  if (await Question.exists({ unit: unit._id })) {
    throw new HttpError(409, 'Remove or relocate this unit’s questions before deleting the unit.');
  }

  await StudentProgress.deleteMany({ unit: unit._id });
  await Topic.deleteMany({ unit: unit._id });
  // Keep subject-level materials when a unit is removed; clear only the unit link.
  await StudyMaterial.updateMany({ unit: unit._id }, { $unset: { unit: 1 } });
  await unit.deleteOne();
  res.status(204).send();
}
