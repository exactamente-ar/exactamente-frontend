import { useUploadForm } from '@/features/upload/hooks/useUploadForm';
import SuccessModal from './SuccesModal';
import UploadForm from './UploadForm';
import { useEffect, useRef, useState } from 'react';
import { AuthProvider } from '@/features/auth/context/AuthContext';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { useCurrentFaculty } from '@/features/upload/hooks/useCurrentFaculty';
import { useUploadCatalog } from '@/features/upload/hooks/useUploadCatalog';
import { readInitialUploadValues } from '@/features/upload/utils/uploadDraft';

const tiposRecurso = [
  { value: 'resumen', label: 'Resumen' },
  { value: 'parcial', label: 'Parcial' },
  { value: 'final', label: 'Final' },
];

function parseInitialValues() {
  if (typeof window === 'undefined') return {};
  return readInitialUploadValues(window.location.search);
}

function UploadSectionInner() {
  const { token, loading: authLoading } = useAuth();
  // Se lee una sola vez: el borrador se consume al leerlo.
  const [initialValues] = useState(parseInitialValues);
  const {
    formData,
    errors,
    showSuccess,
    uploading,
    uploadError,
    duplicateWarning,
    onFacultyChange,
    preselectFaculty,
    onCareerChange,
    onPlanChange,
    onSubjectChange,
    onTypeChange,
    onTitleChange,
    onSubtypeChange,
    onExamYearChange,
    onExamMonthChange,
    onExamDayChange,
    onTopicChange,
    onNotesChange,
    onFileChange,
    onImagesChange,
    onFileModeChange,
    onDuplicateConfirm,
    handleSubmit,
    closeSuccess,
  } = useUploadForm(initialValues);

  const currentFaculty = useCurrentFaculty();

  useEffect(() => {
    const skeleton = document.getElementById('upload-skeleton');
    if (skeleton) skeleton.style.display = 'none';
  }, []);

  const appliedFacultyRef = useRef('');
  useEffect(() => {
    const facultyId = currentFaculty?.facultyId;
    if (!facultyId) return;
    // First time, only fill an empty field so the draft wins. After that it is
    // the user changing faculty from the header, which replaces the choice.
    if (appliedFacultyRef.current) onFacultyChange(facultyId);
    else preselectFaculty(facultyId);
    appliedFacultyRef.current = facultyId;
  }, [currentFaculty?.facultyId]);

  const { faculties, careers, plans, subjects } = useUploadCatalog({
    universityId: currentFaculty?.universityId ?? '',
    facultyId: formData.facultyId,
    careerId: formData.careerId,
    planId: formData.planId,
    onAutoSelectPlan: onPlanChange,
    onInvalidCareer: () => onCareerChange(''),
  });

  // Ingreso subjects only take summaries and midterms. A link or a draft can
  // still ask for a final.
  const isIngreso = subjects.some((s) => s.value === formData.subjectId && s.isIngreso);
  useEffect(() => {
    if (isIngreso && formData.type === 'final') onTypeChange('resumen');
  }, [isIngreso, formData.type]);

  return (
    <>
      <SuccessModal showSuccess={showSuccess} closeSuccess={closeSuccess} />
      <div className='max-w-4xl mx-auto pt-12'>
        <UploadForm
          formData={formData}
          errors={errors}
          faculties={faculties}
          careers={careers}
          plans={plans}
          subjects={subjects}
          tiposRecurso={isIngreso ? tiposRecurso.filter((t) => t.value !== 'final') : tiposRecurso}
          uploading={uploading}
          uploadError={uploadError}
          duplicateWarning={duplicateWarning}
          onFacultyChange={onFacultyChange}
          onCareerChange={onCareerChange}
          onPlanChange={onPlanChange}
          onSubjectChange={onSubjectChange}
          onTypeChange={onTypeChange}
          onTitleChange={onTitleChange}
          onSubtypeChange={onSubtypeChange}
          onExamYearChange={onExamYearChange}
          onExamMonthChange={onExamMonthChange}
          onExamDayChange={onExamDayChange}
          onTopicChange={onTopicChange}
          onNotesChange={onNotesChange}
          onFileChange={onFileChange}
          onImagesChange={onImagesChange}
          onFileModeChange={onFileModeChange}
          onDuplicateConfirm={onDuplicateConfirm}
          onSubmit={handleSubmit}
          isAuthenticated={!!token}
          isAuthLoading={authLoading}
        />
      </div>
    </>
  );
}

export default function UploadSection() {
  return (
    <AuthProvider>
      <UploadSectionInner />
    </AuthProvider>
  );
}
