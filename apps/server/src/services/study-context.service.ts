import { env } from '../config/env.js';
import { StudyMaterial } from '../models/StudyMaterial.js';
import { Unit, type UnitDocument } from '../models/Unit.js';
import type { SubjectDocument } from '../models/Subject.js';

const MAX_CONTEXT_MATERIALS = 2;
const MAX_SINGLE_PDF_BYTES = 15 * 1024 * 1024;
const MAX_CONTEXT_BYTES = 18 * 1024 * 1024;
const MAX_MATERIAL_CANDIDATES = 40;

const STOP_WORDS = new Set([
  'about', 'after', 'again', 'also', 'among', 'answer', 'because', 'before', 'being', 'between',
  'could', 'does', 'explain', 'from', 'give', 'have', 'into', 'just', 'more', 'most', 'other',
  'please', 'question', 'should', 'some', 'such', 'than', 'that', 'their', 'there', 'these',
  'they', 'this', 'those', 'through', 'under', 'using', 'what', 'when', 'where', 'which', 'with',
  'would', 'your'
]);

export interface NoteSource {
  id: string;
  title: string;
  category: 'notes' | 'pyq';
  subjectName: string;
  subjectCode: string;
  unitName: string | null;
}

export interface InlineNoteContext {
  source: NoteSource;
  pdfBase64: string;
}

export type NoteRetrievalStatus = 'available' | 'no_notes' | 'unavailable';

export interface RetrievedStudyContext {
  documents: InlineNoteContext[];
  status: NoteRetrievalStatus;
}

function tokenize(value: string): string[] {
  const tokens = value.toLocaleLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? [];
  return [...new Set(tokens.filter((token) => !STOP_WORDS.has(token)))].slice(0, 24);
}

function relevanceScore(
  material: { title: string; description?: string; originalFileName: string; category: 'notes' | 'pyq'; unit?: { toString(): string } },
  terms: string[],
  selectedUnit: UnitDocument | null
): number {
  const metadata = `${material.title} ${material.description ?? ''} ${material.originalFileName}`.toLocaleLowerCase();
  const matchedTerms = terms.reduce((count, term) => count + (metadata.includes(term) ? 1 : 0), 0);
  const unitMatch = selectedUnit && material.unit?.toString() === selectedUnit._id.toString() ? 4 : 0;
  const categoryWeight = material.category === 'notes' ? 2 : 0;
  return matchedTerms * 3 + unitMatch + categoryWeight;
}

function getTrustedCloudinaryUrl(secureUrl: string): URL | null {
  try {
    const url = new URL(secureUrl);
    const pathParts = url.pathname.split('/').filter(Boolean);
    const validPath = pathParts[1] === 'raw' && pathParts[2] === 'upload';
    const validCloud = !env.CLOUDINARY_CLOUD_NAME || pathParts[0] === env.CLOUDINARY_CLOUD_NAME;
    if (url.protocol !== 'https:' || url.hostname !== 'res.cloudinary.com' || !validPath || !validCloud) return null;
    return url;
  } catch {
    return null;
  }
}

async function downloadInlinePdf(secureUrl: string, maximumBytes: number): Promise<Buffer | null> {
  const url = getTrustedCloudinaryUrl(secureUrl);
  if (!url) return null;

  try {
    const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(12_000) });
    if (!response.ok || !response.body) return null;
    const reportedSize = Number(response.headers.get('content-length') ?? 0);
    if (reportedSize > maximumBytes) return null;

    const reader = response.body.getReader();
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        totalBytes += value.byteLength;
        if (totalBytes > maximumBytes) {
          await reader.cancel();
          return null;
        }
        chunks.push(Buffer.from(value));
      }
    } finally {
      reader.releaseLock();
    }

    const bytes = Buffer.concat(chunks, totalBytes);
    if (bytes.byteLength < 5 || bytes.subarray(0, 5).toString('ascii') !== '%PDF-') return null;
    return bytes;
  } catch {
    return null;
  }
}

export async function retrieveStudyContext(input: {
  subject: SubjectDocument;
  unit: UnitDocument | null;
  question: string;
}): Promise<RetrievedStudyContext> {
  const materialFilter: Record<string, unknown> = { subject: input.subject._id };
  if (input.unit) {
    materialFilter.$or = [
      { unit: input.unit._id },
      { unit: null }
    ];
  }

  const candidates = await StudyMaterial.find(materialFilter as never)
    .select('title description category originalFileName sizeBytes secureUrl unit createdAt')
    .sort({ createdAt: -1, _id: -1 })
    .limit(MAX_MATERIAL_CANDIDATES);

  if (candidates.length === 0) return { documents: [], status: 'no_notes' };

  const unitIds = [...new Set(candidates.map((material) => material.unit?.toString()).filter((id): id is string => Boolean(id)))];
  const referencedUnits = unitIds.length ? await Unit.find({ _id: { $in: unitIds } }).select('name') : [];
  const unitNameById = new Map(referencedUnits.map((referencedUnit) => [referencedUnit._id.toString(), referencedUnit.name]));
  const terms = tokenize(`${input.question} ${input.unit?.name ?? ''}`);
  const ranked = [...candidates].sort((left, right) => {
    const scoreDifference = relevanceScore(right, terms, input.unit) - relevanceScore(left, terms, input.unit);
    if (scoreDifference !== 0) return scoreDifference;
    return (right.createdAt?.getTime() ?? 0) - (left.createdAt?.getTime() ?? 0);
  });

  const documents: InlineNoteContext[] = [];
  let totalBytes = 0;
  for (const material of ranked) {
    if (documents.length >= MAX_CONTEXT_MATERIALS) break;
    if (material.sizeBytes <= 0 || material.sizeBytes > MAX_SINGLE_PDF_BYTES) continue;
    const remainingBytes = MAX_CONTEXT_BYTES - totalBytes;
    if (material.sizeBytes > remainingBytes) continue;

    const pdf = await downloadInlinePdf(material.secureUrl, Math.min(MAX_SINGLE_PDF_BYTES, remainingBytes));
    if (!pdf) continue;

    documents.push({
      source: {
        id: material._id.toString(),
        title: material.title,
        category: material.category,
        subjectName: input.subject.name,
        subjectCode: input.subject.code,
        unitName: material.unit
          ? input.unit && material.unit.toString() === input.unit._id.toString()
            ? input.unit.name
            : unitNameById.get(material.unit.toString()) ?? null
          : null
      },
      pdfBase64: pdf.toString('base64')
    });
    totalBytes += pdf.byteLength;
  }

  return {
    documents,
    status: documents.length > 0 ? 'available' : 'unavailable'
  };
}
