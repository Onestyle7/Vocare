import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import ResumeComponent from '../components/ResumeComponent';

const autosaveCapture = vi.hoisted(() => ({ value: null as unknown }));
const save = vi.hoisted(() => vi.fn());
const push = vi.hoisted(() => vi.fn());
const replace = vi.hoisted(() => vi.fn());

vi.mock('next/image', () => ({
  default: () => <span data-testid="mock-image" />,
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    back: vi.fn(),
    push,
    replace,
    refresh: vi.fn(),
  }),
}));

vi.mock('sonner', () => ({
  toast: {
    error: vi.fn(),
    success: vi.fn(),
    warning: vi.fn(),
  },
}));

vi.mock('@/components/ui/hover-card', () => ({
  HoverCard: ({ children }: { children: ReactNode }) => <>{children}</>,
  HoverCardContent: ({ children }: { children: ReactNode }) => <>{children}</>,
  HoverCardTrigger: ({ children }: { children: ReactNode }) => <>{children}</>,
}));

vi.mock('@/components/ui/select', () => ({
  Select: ({ children }: { children: ReactNode }) => <>{children}</>,
  SelectContent: ({ children }: { children: ReactNode }) => <>{children}</>,
  SelectItem: ({ children }: { children: ReactNode }) => <>{children}</>,
  SelectTrigger: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  SelectValue: () => null,
}));

vi.mock('@/lib/hooks/useAutosave', async (importOriginal) => {
  const { useAutosave } = await importOriginal<typeof import('@/lib/hooks/useAutosave')>();
  return {
    useAutosave: (options: Parameters<typeof useAutosave>[0]) => {
      autosaveCapture.value = options.value;
      return useAutosave(options);
    },
  };
});

vi.mock('@/lib/hooks/useIsMobile', () => ({
  useIsMobile: () => false,
}));

vi.mock('../hooks/useResumeDetailsActions', () => ({
  useResumeDetailsActions: () => ({
    handleAutosave: save,
    handleGetCvLimits: vi.fn(),
    handleLoadFromProfile: vi.fn(),
    handleCreateTailoredCopy: vi.fn(),
    handleReplaceWithTailoredCv: vi.fn(),
  }),
}));

vi.mock('../components/CvAnalysisDrawer', () => ({
  CvAnalysisDrawer: () => null,
}));

vi.mock('../components/DatePickerWithCurrent', () => ({
  DatePickerWithCurrent: () => null,
}));

vi.mock('../components/ResumeAnalysisPromoButton', () => ({
  ResumeAnalysisPromoButton: () => null,
}));

vi.mock('../components/TailorCvFromEditorDialog', () => ({
  default: () => null,
}));

class IntersectionObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

const sectionOrder = [
  'profile',
  'education',
  'experience',
  'projects',
  'certificates',
  'skills',
  'languages',
  'hobbies',
  'privacy',
];

const experiences = [
  {
    id: 'experience-first',
    company: 'Pierwsza firma',
    position: 'Pierwsze stanowisko',
    startDate: '2022-01',
    endDate: '2023-01',
    responsibilities: ['Pierwszy zakres obowiązków'],
    isCurrent: false,
    useBulletList: true,
  },
  {
    id: 'experience-second',
    company: 'Druga firma',
    position: 'Drugie stanowisko',
    startDate: '2023-02',
    endDate: '',
    responsibilities: ['Drugi zakres obowiązków'],
    isCurrent: true,
    useBulletList: true,
  },
];

const createStorageMock = () => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => {
      store[key] = String(value);
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
    get length() {
      return Object.keys(store).length;
    },
    key: (i: number) => Object.keys(store)[i] ?? null,
  };
};

const storageMock = createStorageMock();
Object.defineProperty(window, 'localStorage', { value: storageMock, writable: true });
Object.defineProperty(globalThis, 'localStorage', { value: storageMock, writable: true });

beforeEach(() => {
  autosaveCapture.value = null;
  localStorage.clear();
  localStorage.setItem('experiences', JSON.stringify(experiences));
  localStorage.setItem(
    'education',
    JSON.stringify([
      {
        id: 'education-first',
        school: 'Politechnika',
        degree: 'Master',
        field: 'Informatyka',
        startDate: '2018-10',
        endDate: '2020-06',
        isCurrent: false,
        description: '',
      },
    ])
  );
  localStorage.setItem(
    'projects',
    JSON.stringify([
      { id: 'project-first', title: 'Projekt Alpha', url: '', description: 'Opis projektu' },
    ])
  );
  localStorage.setItem(
    'certificates',
    JSON.stringify([
      { id: 'certificate-first', name: 'Certyfikat Alpha', date: '', hasDate: false },
    ])
  );
  localStorage.setItem('skills', JSON.stringify([{ id: 'skill-first', name: 'TypeScript' }]));
  localStorage.setItem(
    'languages',
    JSON.stringify([{ id: 'language-first', name: 'Angielski', level: 'Advanced' }])
  );
  localStorage.setItem('hobbies', JSON.stringify([{ id: 'hobby-first', name: 'Fotografia' }]));
  localStorage.setItem('sectionOrder', JSON.stringify(sectionOrder));

  vi.stubGlobal('IntersectionObserver', IntersectionObserverMock);
  vi.stubGlobal(
    'requestAnimationFrame',
    vi.fn(() => 1)
  );
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: vi.fn().mockReturnValue({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }),
  });
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe('ResumeComponent item reordering', () => {
  it('moves an experience with the keyboard and preserves the section order', async () => {
    render(<ResumeComponent />);

    [
      'Pierwsze stanowisko',
      'Informatyka',
      'Projekt Alpha',
      'Certyfikat Alpha',
      'TypeScript',
      'Angielski',
      'Fotografia',
    ].forEach((label) => {
      expect(screen.getByRole('button', { name: `Zmień kolejność: ${label}` })).toBeTruthy();
    });

    (['experience', 'education', 'projects'] as const).forEach((sectionId) => {
      const card = document.querySelector(`[data-reorder-section="${sectionId}"]`);
      const rail = card?.querySelector('[data-item-action-rail="true"]');
      const railChildren = Array.from(rail?.children ?? []);

      expect(railChildren).toHaveLength(2);
      expect(railChildren[0]?.getAttribute('data-item-drag-handle')).toBe('true');
      expect(railChildren[1]?.getAttribute('data-item-delete-button')).toBe('true');
    });

    (['certificates', 'skills', 'languages', 'hobbies'] as const).forEach((sectionId) => {
      const card = document.querySelector(`[data-reorder-section="${sectionId}"]`);

      expect(card?.querySelector('[data-item-action-rail="true"]')).toBeNull();
      expect(card?.querySelector('[data-item-drag-handle="true"]')).toBeTruthy();
      expect(card?.querySelector('[data-item-delete-button="true"]')).toBeTruthy();
    });

    expect(
      screen
        .getAllByPlaceholderText('Obowiązki - każdy w osobnej linii')
        .map((element) => (element as HTMLTextAreaElement).rows)
    ).toEqual([4, 4]);
    expect(
      (
        screen.getByPlaceholderText(
          'Osiągnięcia, kursy/zajęcia, średnia ocen, ważne projekty.'
        ) as HTMLTextAreaElement
      ).rows
    ).toBe(4);

    (['languages', 'certificates'] as const).forEach((sectionId) => {
      const card = document.querySelector(`[data-reorder-section="${sectionId}"]`);
      expect(card?.firstElementChild?.classList.contains('items-center')).toBe(true);
    });

    fireEvent.keyDown(
      screen.getByRole('button', { name: 'Zmień kolejność: Pierwsze stanowisko' }),
      { key: 'ArrowDown' }
    );

    await waitFor(() => {
      const savedExperiences = JSON.parse(localStorage.getItem('experiences') ?? '[]') as Array<{
        id: string;
      }>;
      expect(savedExperiences.map(({ id }) => id)).toEqual([
        'experience-second',
        'experience-first',
      ]);
    });

    expect(
      screen.getAllByPlaceholderText('Firma').map((input) => (input as HTMLInputElement).value)
    ).toEqual(['Druga firma', 'Pierwsza firma']);

    const previewExperienceIds = Array.from(
      document.querySelectorAll('.cv-section[data-block-id="experience"] .exp-item[data-item-id]')
    ).map((item) => item.getAttribute('data-item-id'));
    expect(previewExperienceIds).toEqual(['experience-second', 'experience-first']);

    const autosaveValue = autosaveCapture.value as {
      cvData: { work: Array<{ company?: string }> };
    };
    expect(autosaveValue.cvData.work.map(({ company }) => company)).toEqual([
      'Druga firma',
      'Pierwsza firma',
    ]);

    expect(JSON.parse(localStorage.getItem('sectionOrder') ?? '[]')).toEqual(sectionOrder);
  });
});

describe('ResumeComponent section order', () => {
  it('moves a whole section by keyboard and keeps the privacy statement last', () => {
    render(<ResumeComponent />);
    const sections = () =>
      Array.from(document.querySelectorAll('[data-cv-form-section]')).map((el) =>
        el.getAttribute('data-cv-form-section')
      );
    const handle = screen.getByRole('button', { name: 'Zmień kolejność sekcji: Doświadczenie' });
    fireEvent.keyDown(handle, { key: 'ArrowUp' });
    expect(sections().slice(0, 4)).toEqual(['contact', 'profile', 'experience', 'education']);
    fireEvent.click(handle);
    fireEvent.click(screen.getByRole('button', { name: 'Przesuń sekcję Doświadczenie w dół' }));
    expect(sections()).toEqual(['contact', ...sectionOrder]);
    const last = screen.getByRole('button', { name: 'Zmień kolejność sekcji: Zainteresowania' });
    fireEvent.keyDown(last, { key: 'ArrowDown' });
    expect(sections().at(-1)).toEqual('privacy');
  });

  it('keeps the privacy clause last even when a stored order moved it up', async () => {
    localStorage.setItem(
      'sectionOrder',
      JSON.stringify(['privacy', ...sectionOrder.filter((id) => id !== 'privacy')])
    );

    render(<ResumeComponent />);

    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem('sectionOrder') ?? '[]')).toEqual(sectionOrder);
    });

    const formSectionIds = Array.from(document.querySelectorAll('[data-cv-form-section]')).map(
      (section) => section.getAttribute('data-cv-form-section')
    );
    expect(formSectionIds).toEqual(['contact', ...sectionOrder]);
    expect(
      document.querySelector('[data-cv-form-section="privacy"] [data-drag-handle="true"]')
    ).toBeNull();
  });
});

describe('CV editor navigation', () => {
  beforeEach(() => {
    save.mockReset();
    push.mockReset();
    replace.mockReset();
  });
  const cv = {
    id: 'my-cv',
    name: 'CV',
    isDefault: true,
    createdAt: '',
    lastModifiedAt: '',
    version: 1,
    cvData: {
      basics: {
        firstName: 'Ala',
        lastName: 'Kot',
        email: '',
        phoneNumber: '',
        summary: '',
        location: { city: '', country: '' },
      },
      work: [],
      education: [],
      projects: [],
      certificates: [],
      skills: [],
      social: [],
      languages: [],
      hobbies: [],
    },
  };
  it('keeps the draft on failure and waits for confirmation before leaving', async () => {
    let confirm!: () => void;
    const pending = new Promise<void>((resolve) => {
      confirm = resolve;
    });
    save.mockRejectedValueOnce(new Error('offline')).mockReturnValueOnce(pending);
    localStorage.setItem('personalInfo', '{invalid');
    render(<ResumeComponent initialCv={cv} />);
    const input = screen.getByPlaceholderText('Grzegorz') as HTMLInputElement;
    expect(input.value).toBe('Ala');
    fireEvent.change(input, { target: { value: 'Alicja' } });
    expect(screen.getByText('Niezapisane zmiany')).toBeTruthy();
    const back = screen.getByTitle('Wróć do listy CV');
    fireEvent.click(back);
    await screen.findByText('Błąd zapisu · Ponów');
    expect(input.value).toBe('Alicja');
    expect(push).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Ponów zapis i wyjdź' }));
    expect(save).toHaveBeenCalledTimes(2);
    expect(save.mock.calls[1][0].cvData.basics.firstName).toBe('Alicja');
    expect(push).not.toHaveBeenCalled();
    await act(async () => {
      confirm();
      await pending;
    });
    expect(push).toHaveBeenCalledWith('/dashboard/resume');
    expect(localStorage.getItem('personalInfo')).toBe('{invalid');
  });

  it('delays the app router on browser Back only while changes are pending', async () => {
    await import('@/instrumentation-client');
    const original = window.location.href;
    const routerListener = vi.fn();
    window.addEventListener('popstate', routerListener);
    try {
      window.history.replaceState({}, '', '/resume/my-cv');
      let confirm!: () => void;
      const pending = new Promise<void>((resolve) => {
        confirm = resolve;
      });
      save.mockReturnValueOnce(pending);
      render(<ResumeComponent initialCv={cv} />);
      fireEvent.change(screen.getByPlaceholderText('Grzegorz'), { target: { value: 'Basia' } });
      window.history.replaceState({}, '', '/dashboard/resume');
      fireEvent(window, new PopStateEvent('popstate'));
      expect(routerListener).not.toHaveBeenCalled();
      expect(replace).not.toHaveBeenCalled();
      expect(save.mock.calls[0][0].cvData.basics.firstName).toBe('Basia');
      await act(async () => {
        confirm();
        await pending;
      });
      expect(replace).toHaveBeenCalledWith(window.location.href);
      fireEvent(window, new PopStateEvent('popstate'));
      expect(routerListener).toHaveBeenCalledTimes(1);
    } finally {
      window.removeEventListener('popstate', routerListener);
      window.history.replaceState({}, '', original);
    }
  });
});
