import { Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { LoginPage } from './features/auth/LoginPage';
import { RegisterPage } from './features/auth/RegisterPage';
import { NotFoundRoute, PublicOnlyRoute, RequireAuth, RequireRole } from './features/auth/RouteGuards';
import { AdminPage } from './pages/AdminPage';
import { AdminSubjectEditorPage } from './pages/AdminSubjectEditorPage';
import { AdminSubjectsPage } from './pages/AdminSubjectsPage';
import { DashboardPage } from './pages/DashboardPage';
import { MySubjectsPage } from './pages/MySubjectsPage';
import { ProfilePage } from './pages/ProfilePage';
import { SubjectDetailPage } from './pages/SubjectDetailPage';
import { SyllabusTrackerPage } from './pages/SyllabusTrackerPage';
import { StudyMaterialsPage } from './pages/StudyMaterialsPage';
import { PracticePage } from './pages/PracticePage';
import { MockTestAttemptPage } from './pages/MockTestAttemptPage';
import { AdminPracticePage } from './pages/AdminPracticePage';
import { AcademicDoubtPage } from './pages/AcademicDoubtPage';
import { ExamSchedulePage } from './pages/ExamSchedulePage';
import { AdminExamSchedulesPage } from './pages/AdminExamSchedulesPage';

export default function App() {
  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="materials" element={<StudyMaterialsPage />} />
          <Route path="exams" element={<RequireRole role="student"><ExamSchedulePage /></RequireRole>} />
          <Route path="tutor" element={<RequireRole role="student"><AcademicDoubtPage /></RequireRole>} />
          <Route path="practice" element={<RequireRole role="student"><PracticePage /></RequireRole>} />
          <Route path="practice/attempts/:attemptId" element={<RequireRole role="student"><MockTestAttemptPage /></RequireRole>} />
          <Route path="subjects" element={<RequireRole role="student"><MySubjectsPage /></RequireRole>} />
          <Route path="subjects/:subjectId" element={<RequireRole role="student"><SubjectDetailPage /></RequireRole>} />
          <Route path="syllabus" element={<RequireRole role="student"><SyllabusTrackerPage /></RequireRole>} />
          <Route path="admin" element={<RequireRole role="admin"><AdminPage /></RequireRole>} />
          <Route path="admin/subjects" element={<RequireRole role="admin"><AdminSubjectsPage /></RequireRole>} />
          <Route path="admin/subjects/:subjectId" element={<RequireRole role="admin"><AdminSubjectEditorPage /></RequireRole>} />
          <Route path="admin/practice" element={<RequireRole role="admin"><AdminPracticePage /></RequireRole>} />
          <Route path="admin/exams" element={<RequireRole role="admin"><AdminExamSchedulesPage /></RequireRole>} />
        </Route>
      </Route>
      <Route path="*" element={<NotFoundRoute />} />
    </Routes>
  );
}
