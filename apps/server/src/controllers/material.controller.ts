import { basename } from 'node:path';
import type { Request, Response } from 'express';
import { Types } from 'mongoose';
import { deletePdf, uploadPdf } from '../config/cloudinary.js';
import { StudyMaterial, type StudyMaterialDocument } from '../models/StudyMaterial.js';
import { Subject } from '../models/Subject.js';
import { Unit, type UnitDocument } from '../models/Unit.js';
import { objectIdSchema } from '../schemas/academic.schemas.js';
import { materialCreateSchema, materialListQuerySchema } from '../schemas/material.schemas.js';
import { HttpError } from '../utils/http.js';

function safeOriginalFileName(fileName: string): string {
  const normalized = basename(fileName.replace(/\\/g, '/')).replace(/[\u0000-\u001f\u007f]/g, '').trim();
  return (normalized || 'study-material.pdf').slice(0, 200);
}

function serializeMaterial(
  material: StudyMaterialDocument,
  subject?: { id: string; name: string; code: string } | null,
  unit?: { id: string; unitNumber: number; name: string } | null
) {
  return {
    id: material._id.toString(),
    title: material.title,
    description: material.description ?? '',
    category: material.category,
    originalFileName: material.originalFileName,
    mimeType: material.mimeType,
    sizeBytes: material.sizeBytes,
    secureUrl: material.secureUrl,
    subjectId: material.subject.toString(),
    subject: subject ?? null,
    unitId: material.unit?.toString() ?? null,
    unit: unit ?? null,
    uploadedAt: material.createdAt?.toISOString() ?? null
  };
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listMaterials(req: Request, res: Response): Promise<void> {
  const user = req.currentUser;
  if (!user) throw new HttpError(401, 'Authentication is required.');
  const query = materialListQuerySchema.parse(req.query);
  const filter: Record<string, unknown> = {};

  if (user.role === 'student') {
    const allowedSubjects = await Subject.find({ semester: user.semester ?? -1 }).select('_id');
    const allowedIds = allowedSubjects.map((subject) => subject._id);
    if (query.subjectId) {
      filter.subject = allowedIds.some((id) => id.toString() === query.subjectId)
        ? new Types.ObjectId(query.subjectId)
        : { $in: [] };
    } else {
      filter.subject = { $in: allowedIds };
    }
  } else if (query.subjectId) {
    filter.subject = new Types.ObjectId(query.subjectId);
  }

  if (query.unitId) filter.unit = new Types.ObjectId(query.unitId);
  if (query.category) filter.category = query.category;
  if (query.search) {
    const search = escapeRegex(query.search);
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
      { originalFileName: { $regex: search, $options: 'i' } }
    ];
  }

  const [materials, total] = await Promise.all([
    StudyMaterial.find(filter as never)
      .sort({ createdAt: -1, _id: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit),
    StudyMaterial.countDocuments(filter as never)
  ]);

  const subjectIds = [...new Set(materials.map((material) => material.subject.toString()))];
  const unitIds = [...new Set(materials.map((material) => material.unit?.toString()).filter((id): id is string => Boolean(id)))];
  const [subjects, units] = await Promise.all([
    subjectIds.length ? Subject.find({ _id: { $in: subjectIds } }) : Promise.resolve([]),
    unitIds.length ? Unit.find({ _id: { $in: unitIds } }) : Promise.resolve([])
  ]);
  const subjectById = new Map(subjects.map((subject) => [subject._id.toString(), subject]));
  const unitById = new Map(units.map((unit) => [unit._id.toString(), unit]));

  res.status(200).json({
    items: materials.map((material) => {
      const subject = subjectById.get(material.subject.toString());
      const unit = material.unit ? unitById.get(material.unit.toString()) : undefined;
      return serializeMaterial(
        material,
        subject ? { id: subject._id.toString(), name: subject.name, code: subject.code } : null,
        unit ? { id: unit._id.toString(), unitNumber: unit.unitNumber, name: unit.name } : null
      );
    }),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit)
    }
  });
}

export async function getMaterial(req: Request, res: Response): Promise<void> {
  const user = req.currentUser;
  if (!user) throw new HttpError(401, 'Authentication is required.');
  const materialId = objectIdSchema.parse(req.params.materialId);
  const material = await StudyMaterial.findById(materialId);
  if (!material) throw new HttpError(404, 'Study material not found.');

  const subject = await Subject.findById(material.subject);
  if (!subject || (user.role === 'student' && subject.semester !== user.semester)) {
    throw new HttpError(404, 'Study material not found.');
  }
  const unit = material.unit ? await Unit.findById(material.unit) : null;
  res.status(200).json({
    material: serializeMaterial(
      material,
      { id: subject._id.toString(), name: subject.name, code: subject.code },
      unit ? { id: unit._id.toString(), unitNumber: unit.unitNumber, name: unit.name } : null
    )
  });
}

export async function createMaterial(req: Request, res: Response): Promise<void> {
  const user = req.currentUser;
  if (!user) throw new HttpError(401, 'Authentication is required.');
  const file = req.file;
  if (!file) throw new HttpError(400, 'Choose a PDF file to upload.');
  if (file.buffer.byteLength < 5 || file.buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
    throw new HttpError(415, 'The selected file does not contain a valid PDF signature.');
  }

  const input = materialCreateSchema.parse(req.body);
  const subject = await Subject.findById(input.subjectId);
  if (!subject) throw new HttpError(404, 'Subject not found.');

  let unit: UnitDocument | null = null;
  if (input.unitId) {
    unit = await Unit.findOne({ _id: input.unitId, subject: subject._id });
    if (!unit) throw new HttpError(400, 'The selected unit does not belong to this subject.');
  }

  const cloudAsset = await uploadPdf(file.buffer);
  try {
    const material = await StudyMaterial.create({
      title: input.title,
      description: input.description,
      subject: subject._id,
      unit: unit?._id,
      category: input.category,
      originalFileName: safeOriginalFileName(file.originalname),
      mimeType: 'application/pdf',
      sizeBytes: file.size,
      secureUrl: cloudAsset.secure_url,
      cloudinaryPublicId: cloudAsset.public_id,
      uploadedBy: user._id
    });

    res.status(201).json({
      material: serializeMaterial(material, { id: subject._id.toString(), name: subject.name, code: subject.code }, unit ? {
        id: unit._id.toString(), unitNumber: unit.unitNumber, name: unit.name
      } : null)
    });
  } catch (error) {
    try {
      await deletePdf(cloudAsset.public_id);
    } catch (cleanupError) {
      console.error('Could not clean up an unlinked Cloudinary upload:', cleanupError);
    }
    throw error;
  }
}

export async function deleteMaterial(req: Request, res: Response): Promise<void> {
  const materialId = objectIdSchema.parse(req.params.materialId);
  const material = await StudyMaterial.findById(materialId);
  if (!material) throw new HttpError(404, 'Study material not found.');

  await deletePdf(material.cloudinaryPublicId);
  await material.deleteOne();
  res.status(204).send();
}
