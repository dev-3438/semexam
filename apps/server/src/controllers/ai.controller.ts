import type { Request, Response } from 'express';
import { geminiConfigured } from '../config/gemini.js';
import { Subject } from '../models/Subject.js';
import { Unit, type UnitDocument } from '../models/Unit.js';
import { doubtQuestionSchema } from '../schemas/ai.schemas.js';
import { generateTutorAnswer } from '../services/gemini.service.js';
import { retrieveStudyContext } from '../services/study-context.service.js';
import { HttpError } from '../utils/http.js';

export async function askAcademicDoubt(req: Request, res: Response): Promise<void> {
  const student = req.currentUser;
  if (!student || student.role !== 'student') throw new HttpError(403, 'Student access is required.');

  const input = doubtQuestionSchema.parse(req.body);
  const subject = await Subject.findById(input.subjectId);
  if (!subject || subject.semester !== student.semester) {
    throw new HttpError(404, 'Subject not found.');
  }

  let unit: UnitDocument | null = null;
  if (input.unitId) {
    unit = await Unit.findOne({ _id: input.unitId, subject: subject._id });
    if (!unit) throw new HttpError(404, 'Unit not found.');
  }

  if (!geminiConfigured) {
    throw new HttpError(503, 'The AI tutor is not configured. Ask an administrator to add the server-side Gemini API key.');
  }

  const studyContext = await retrieveStudyContext({ subject, unit, question: input.question });
  const answer = await generateTutorAnswer({
    question: input.question,
    history: input.history,
    subjectName: subject.name,
    subjectCode: subject.code,
    unitName: unit?.name ?? null,
    noteDocuments: studyContext.documents,
    retrievalStatus: studyContext.status
  });

  res.status(200).json({
    answer,
    context: studyContext.status === 'available' ? 'notes' : 'general',
    contextNotice: studyContext.status === 'no_notes'
      ? 'No course PDFs are available for this selection; the answer uses general academic knowledge.'
      : studyContext.status === 'unavailable'
        ? 'Course PDFs could not be loaded; the answer uses general academic knowledge.'
        : null,
    sources: studyContext.documents.map((document) => document.source)
  });
}
