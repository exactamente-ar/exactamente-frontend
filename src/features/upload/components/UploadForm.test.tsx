import { beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('@/features/auth/components/GoogleLoginButton', () => ({
  GoogleLoginButton: () => null,
}));

import UploadForm from './UploadForm';
import type { UploadFormProps, UploadFormState } from '../types/form';

// cmdk (dentro de FilterCombobox) usa APIs de layout que jsdom no implementa.
beforeAll(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  Element.prototype.scrollIntoView = () => {};
});

const FORM: UploadFormState = {
  facultyId: 'exactas',
  careerId: '',
  planId: '',
  subjectId: '',
  type: 'resumen',
  title: '',
  subtype: '',
  examYear: '',
  examMonth: '',
  examDay: '',
  topic: '',
  notes: '',
  file: null,
  imageFiles: [],
  fileMode: 'pdf',
};

function renderForm(overrides: Partial<UploadFormProps> = {}) {
  const noop = () => {};
  const props: UploadFormProps = {
    formData: FORM,
    errors: {},
    faculties: [
      { value: 'exactas', label: 'Ciencias Exactas' },
      { value: 'economicas', label: 'Ciencias Económicas' },
    ],
    careers: [],
    plans: [],
    subjects: [],
    tiposRecurso: [{ value: 'resumen', label: 'Resumen' }],
    uploading: false,
    uploadError: undefined,
    duplicateWarning: null,
    onFacultyChange: noop,
    onCareerChange: noop,
    onPlanChange: noop,
    onSubjectChange: noop,
    onTypeChange: noop,
    onTitleChange: noop,
    onSubtypeChange: noop,
    onExamYearChange: noop,
    onExamMonthChange: noop,
    onExamDayChange: noop,
    onTopicChange: noop,
    onNotesChange: noop,
    onFileChange: noop,
    onImagesChange: noop,
    onFileModeChange: noop,
    onDuplicateConfirm: noop,
    onSubmit: noop,
    isAuthenticated: true,
    isAuthLoading: false,
    ...overrides,
  };
  return render(<UploadForm {...props} />);
}

describe('UploadForm — campo Facultad', () => {
  it('muestra Facultad antes que Carrera, con la facultad actual seleccionada', () => {
    renderForm();

    const facultad = screen.getByText('Facultad');
    const carrera = screen.getByText('Carrera');
    expect(
      facultad.compareDocumentPosition(carrera) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    const [facultyCombobox] = screen.getAllByRole('combobox');
    expect(facultyCombobox).toHaveTextContent('Ciencias Exactas');
  });

  it('elegir otra facultad avisa con su id', async () => {
    const onFacultyChange = vi.fn();
    renderForm({ onFacultyChange });

    const [facultyCombobox] = screen.getAllByRole('combobox');
    await userEvent.click(facultyCombobox);
    await userEvent.click(await screen.findByText('Ciencias Económicas'));

    expect(onFacultyChange).toHaveBeenCalledWith('economicas');
  });

  it('sin facultad la carrera queda deshabilitada', () => {
    renderForm({ formData: { ...FORM, facultyId: '' } });

    const [, careerCombobox] = screen.getAllByRole('combobox');
    expect(careerCombobox).toBeDisabled();
    expect(careerCombobox).toHaveTextContent('Primero seleccioná una facultad');
  });
});
