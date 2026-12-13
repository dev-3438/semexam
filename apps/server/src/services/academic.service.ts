import type { UserDocument } from '../models/User.js';
import { StudentProgress, type TopicProgressStatus } from '../models/StudentProgress.js';
import { Subject, type SubjectDocument } from '../models/Subject.js';
import { Topic } from '../models/Topic.js';
import { Unit } from '../models/Unit.js';
import { HttpError } from '../utils/http.js';

function percentage(completed: number, total: number): number {
  return total === 0 ? 0 : Math.round((completed / total) * 100);
}

function summarizeStatuses(statuses: TopicProgressStatus[]) {
  const totalTopics = statuses.length;
  const completedTopics = statuses.filter((status) => status === 'completed').length;
  const inProgressTopics = statuses.filter((status) => status === 'in_progress').length;
  return {
    totalTopics,
    completedTopics,
    inProgressTopics,
    completionPercentage: percentage(completedTopics, totalTopics)
  };
}

export function toSubjectDto(subject: SubjectDocument) {
  return {
    id: subject._id.toString(),
    name: subject.name,
    code: subject.code,
    semester: subject.semester,
    description: subject.description ?? '',
    createdAt: subject.createdAt?.toISOString() ?? null,
    updatedAt: subject.updatedAt?.toISOString() ?? null
  };
}

function assertStudentCanView(subject: SubjectDocument, user: UserDocument): void {
  if (user.role === 'student' && subject.semester !== user.semester) {
    // Return 404 rather than disclose that another semester's subject exists.
    throw new HttpError(404, 'Subject not found.');
  }
}

export async function getSubjectTree(subject: SubjectDocument, user: UserDocument) {
  assertStudentCanView(subject, user);
  const [units, topics, progress] = await Promise.all([
    Unit.find({ subject: subject._id }).sort({ unitNumber: 1, _id: 1 }),
    Topic.find({ subject: subject._id }).sort({ createdAt: 1, _id: 1 }),
    user.role === 'student'
      ? StudentProgress.find({ student: user._id, subject: subject._id })
      : Promise.resolve([])
  ]);

  const topicStatus = new Map<string, TopicProgressStatus>(
    progress.map((entry) => [entry.topic.toString(), entry.status])
  );
  const topicsByUnit = new Map<string, typeof topics>();
  for (const topic of topics) {
    const unitId = topic.unit.toString();
    const current = topicsByUnit.get(unitId) ?? [];
    current.push(topic);
    topicsByUnit.set(unitId, current);
  }

  const unitViews = units.map((unit) => {
    const unitTopics = topicsByUnit.get(unit._id.toString()) ?? [];
    const views = unitTopics.map((topic) => {
      const view: Record<string, unknown> = {
        id: topic._id.toString(),
        title: topic.title,
        description: topic.description ?? ''
      };
      if (user.role === 'student') {
        view.status = topicStatus.get(topic._id.toString()) ?? 'not_started';
      }
      return view;
    });
    const stats = summarizeStatuses(
      unitTopics.map((topic) => topicStatus.get(topic._id.toString()) ?? 'not_started')
    );

    return {
      id: unit._id.toString(),
      unitNumber: unit.unitNumber,
      name: unit.name,
      description: unit.description ?? '',
      topics: views,
      ...stats
    };
  });

  const summary = summarizeStatuses(
    topics.map((topic) => topicStatus.get(topic._id.toString()) ?? 'not_started')
  );

  return {
    subject: toSubjectDto(subject),
    units: unitViews,
    summary: user.role === 'student' ? summary : null
  };
}

export async function getSubjectTreeById(subjectId: string, user: UserDocument) {
  const subject = await Subject.findById(subjectId);
  if (!subject) throw new HttpError(404, 'Subject not found.');
  return getSubjectTree(subject, user);
}

export async function getStudentProgressOverview(user: UserDocument) {
  if (user.role !== 'student' || !user.semester) {
    throw new HttpError(403, 'Student access is required.');
  }

  const subjects = await Subject.find({ semester: user.semester }).sort({ name: 1, code: 1 });
  if (subjects.length === 0) {
    return {
      overall: {
        totalSubjects: 0,
        totalTopics: 0,
        completedTopics: 0,
        inProgressTopics: 0,
        completionPercentage: 0
      },
      subjects: []
    };
  }

  const subjectIds = subjects.map((subject) => subject._id);
  const [units, topics, progress] = await Promise.all([
    Unit.find({ subject: { $in: subjectIds } }).sort({ unitNumber: 1, _id: 1 }),
    Topic.find({ subject: { $in: subjectIds } }).sort({ createdAt: 1, _id: 1 }),
    StudentProgress.find({ student: user._id, subject: { $in: subjectIds } })
  ]);

  const topicsBySubject = new Map<string, typeof topics>();
  const topicsByUnit = new Map<string, typeof topics>();
  for (const topic of topics) {
    const subjectKey = topic.subject.toString();
    const subjectTopics = topicsBySubject.get(subjectKey) ?? [];
    subjectTopics.push(topic);
    topicsBySubject.set(subjectKey, subjectTopics);

    const unitKey = topic.unit.toString();
    const unitTopics = topicsByUnit.get(unitKey) ?? [];
    unitTopics.push(topic);
    topicsByUnit.set(unitKey, unitTopics);
  }

  const unitsBySubject = new Map<string, typeof units>();
  for (const unit of units) {
    const subjectKey = unit.subject.toString();
    const subjectUnits = unitsBySubject.get(subjectKey) ?? [];
    subjectUnits.push(unit);
    unitsBySubject.set(subjectKey, subjectUnits);
  }

  const topicStatus = new Map<string, TopicProgressStatus>(
    progress.map((entry) => [entry.topic.toString(), entry.status])
  );

  let overallTopicCount = 0;
  let overallCompleted = 0;
  let overallInProgress = 0;

  const subjectViews = subjects.map((subject) => {
    const subjectTopics = topicsBySubject.get(subject._id.toString()) ?? [];
    const subjectStats = summarizeStatuses(
      subjectTopics.map((topic) => topicStatus.get(topic._id.toString()) ?? 'not_started')
    );
    overallTopicCount += subjectStats.totalTopics;
    overallCompleted += subjectStats.completedTopics;
    overallInProgress += subjectStats.inProgressTopics;

    const unitViews = (unitsBySubject.get(subject._id.toString()) ?? []).map((unit) => {
      const unitTopics = topicsByUnit.get(unit._id.toString()) ?? [];
      const unitStats = summarizeStatuses(
        unitTopics.map((topic) => topicStatus.get(topic._id.toString()) ?? 'not_started')
      );
      return {
        id: unit._id.toString(),
        unitNumber: unit.unitNumber,
        name: unit.name,
        ...unitStats
      };
    });

    return {
      ...toSubjectDto(subject),
      ...subjectStats,
      units: unitViews
    };
  });

  return {
    overall: {
      totalSubjects: subjects.length,
      totalTopics: overallTopicCount,
      completedTopics: overallCompleted,
      inProgressTopics: overallInProgress,
      completionPercentage: percentage(overallCompleted, overallTopicCount)
    },
    subjects: subjectViews
  };
}
