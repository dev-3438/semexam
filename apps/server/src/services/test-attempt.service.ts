import type { TestAttemptDocument } from '../models/TestAttempt.js';
import { HttpError } from '../utils/http.js';

export type FinalAttemptStatus = 'submitted' | 'expired';

function gradeAttempt(attempt: TestAttemptDocument) {
  const answerById = new Map(attempt.answers.map((answer) => [answer.questionId.toString(), answer]));
  let obtainedMarks = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let unattemptedCount = 0;

  const questionResults = attempt.questionSnapshot.map((question) => {
    const answer = answerById.get(question.questionId.toString());
    const selectedOptionIndex = answer?.selectedOptionIndex ?? null;
    const outcome = selectedOptionIndex === null
      ? 'unattempted'
      : selectedOptionIndex === question.correctOptionIndex
        ? 'correct'
        : 'incorrect';
    const awardedMarks = outcome === 'correct' ? question.marks : 0;

    if (outcome === 'correct') correctCount += 1;
    else if (outcome === 'incorrect') incorrectCount += 1;
    else unattemptedCount += 1;
    obtainedMarks += awardedMarks;

    return {
      questionId: question.questionId.toString(),
      topicId: question.topic.toString(),
      statement: question.statement,
      options: question.options,
      selectedOptionIndex,
      correctOptionIndex: question.correctOptionIndex,
      outcome,
      marks: question.marks,
      awardedMarks,
      explanation: question.explanation,
      markedForReview: answer?.markedForReview ?? false
    };
  });

  return {
    totalMarks: attempt.questionSnapshot.reduce((sum, question) => sum + question.marks, 0),
    obtainedMarks,
    correctCount,
    incorrectCount,
    unattemptedCount,
    questionResults
  };
}

export async function finalizeAttempt(
  attempt: TestAttemptDocument,
  status: FinalAttemptStatus
): Promise<TestAttemptDocument> {
  if (attempt.status !== 'in_progress') return attempt;
  const grade = gradeAttempt(attempt);
  attempt.status = status;
  attempt.submittedAt = new Date();
  attempt.totalMarks = grade.totalMarks;
  attempt.obtainedMarks = grade.obtainedMarks;
  attempt.correctCount = grade.correctCount;
  attempt.incorrectCount = grade.incorrectCount;
  attempt.unattemptedCount = grade.unattemptedCount;
  return attempt.save();
}

export function serializeAttempt(attempt: TestAttemptDocument) {
  const core = {
    id: attempt._id.toString(),
    mockTestId: attempt.mockTest.toString(),
    subjectId: attempt.subject.toString(),
    testTitle: attempt.testTitle,
    status: attempt.status,
    durationMinutes: attempt.durationMinutes,
    startedAt: attempt.startedAt.toISOString(),
    expiresAt: attempt.expiresAt.toISOString(),
    submittedAt: attempt.submittedAt?.toISOString() ?? null
  };

  if (attempt.status === 'in_progress') {
    const answerById = new Map(attempt.answers.map((answer) => [answer.questionId.toString(), answer]));
    return {
      attempt: core,
      summary: null,
      questions: attempt.questionSnapshot.map((question) => {
        const answer = answerById.get(question.questionId.toString());
        return {
          questionId: question.questionId.toString(),
          topicId: question.topic.toString(),
          statement: question.statement,
          options: question.options,
          marks: question.marks,
          selectedOptionIndex: answer?.selectedOptionIndex ?? null,
          markedForReview: answer?.markedForReview ?? false
        };
      })
    };
  }

  const grade = gradeAttempt(attempt);
  return {
    attempt: core,
    summary: {
      totalMarks: attempt.totalMarks,
      obtainedMarks: attempt.obtainedMarks,
      correctCount: attempt.correctCount,
      incorrectCount: attempt.incorrectCount,
      unattemptedCount: attempt.unattemptedCount,
      percentage: attempt.totalMarks === 0 ? 0 : Math.round((attempt.obtainedMarks / attempt.totalMarks) * 100)
    },
    questions: grade.questionResults
  };
}

export function assertAttemptOwner(attempt: TestAttemptDocument | null, studentId: string): TestAttemptDocument {
  if (!attempt || attempt.student.toString() !== studentId) {
    throw new HttpError(404, 'Test attempt not found.');
  }
  return attempt;
}
