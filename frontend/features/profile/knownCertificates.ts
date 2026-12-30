export type KnownCertificate = {
  name: string;
  /** Brak, gdy nie ma jednego wydawcy, np. prawo jazdy wydaje starosta właściwy dla miejsca zamieszkania. */
  issuer?: string;
};

type CertificateRow = [name: string, keywords?: string];

// Słowa kluczowe to skróty i potoczne nazwy, których nie ma w pełnej nazwie
const CERTIFICATES_BY_ISSUER: [issuer: string | undefined, rows: CertificateRow[]][] = [
  // Testowanie i analiza
  [
    'ISTQB',
    [
      ['ISTQB Certified Tester Foundation Level (CTFL)', 'tester'],
      ['ISTQB Foundation Level Agile Tester (CTFL-AT)'],
      ['ISTQB Advanced Level Test Analyst (CTAL-TA)'],
      ['ISTQB Advanced Level Technical Test Analyst (CTAL-TTA)'],
      ['ISTQB Advanced Level Test Management (CTAL-TM)', 'manager'],
      ['ISTQB Test Automation Engineering (CTAL-TAE)', 'automatyzacja engineer'],
    ],
  ],
  ['IREB', [['IREB CPRE Foundation Level', 'requirements wymagania']]],
  [
    'IIBA',
    [
      ['Entry Certificate in Business Analysis (ECBA)', 'analityk'],
      ['Certification of Capability in Business Analysis (CCBA)', 'analityk'],
      ['Certified Business Analysis Professional (CBAP)', 'analityk'],
    ],
  ],

  // Zarządzanie projektami
  [
    'Project Management Institute (PMI)',
    [
      ['Project Management Professional (PMP)'],
      ['Certified Associate in Project Management (CAPM)'],
      ['PMI Agile Certified Practitioner (PMI-ACP)'],
    ],
  ],
  [
    'PeopleCert',
    [
      ['PRINCE2 Foundation'],
      ['PRINCE2 Practitioner'],
      ['PRINCE2 Agile Foundation'],
      ['PRINCE2 Agile Practitioner'],
      ['ITIL 4 Foundation'],
    ],
  ],
  [
    'Scrum.org',
    [
      ['Professional Scrum Master I (PSM I)', 'psm1'],
      ['Professional Scrum Master II (PSM II)', 'psm2'],
      ['Professional Scrum Product Owner I (PSPO I)', 'pspo1'],
    ],
  ],
  [
    'Scrum Alliance',
    [['Certified ScrumMaster (CSM)', 'scrum master'], ['Certified Scrum Product Owner (CSPO)']],
  ],
  ['Scaled Agile', [['Certified SAFe Agilist', 'leading safe']]],
  ['APMG International', [['AgilePM Foundation'], ['AgilePM Practitioner']]],
  [
    'IPMA',
    [
      ['IPMA Level D', 'zarządzanie projektami'],
      ['IPMA Level C', 'zarządzanie projektami'],
    ],
  ],

  // Chmura
  [
    'Amazon Web Services',
    [
      ['AWS Certified Cloud Practitioner', 'clf'],
      ['AWS Certified AI Practitioner', 'aif'],
      ['AWS Certified Solutions Architect – Associate', 'saa'],
      ['AWS Certified Solutions Architect – Professional', 'sap'],
      ['AWS Certified Developer – Associate', 'dva'],
      ['AWS Certified SysOps Administrator – Associate', 'soa'],
      ['AWS Certified Data Engineer – Associate', 'dea'],
      ['AWS Certified Security – Specialty', 'scs'],
    ],
  ],
  [
    'Microsoft',
    [
      ['Microsoft Azure Fundamentals (AZ-900)', 'az900'],
      ['Microsoft Azure Administrator Associate (AZ-104)', 'az104'],
      ['Microsoft Azure Developer Associate (AZ-204)', 'az204'],
      ['Microsoft Azure Solutions Architect Expert (AZ-305)', 'az305'],
      ['Microsoft Azure AI Fundamentals (AI-900)', 'ai900'],
      ['Microsoft Azure Data Fundamentals (DP-900)', 'dp900'],
      ['Microsoft Power BI Data Analyst Associate (PL-300)', 'pl300'],
      ['Microsoft 365 Fundamentals (MS-900)', 'ms900'],
      ['Microsoft Security, Compliance, and Identity Fundamentals (SC-900)', 'sc900'],
      ['Microsoft Office Specialist: Excel (MOS)'],
      ['Microsoft Office Specialist: Word (MOS)'],
    ],
  ],
  [
    'Google Cloud',
    [
      ['Google Cloud Digital Leader', 'gcp'],
      ['Google Cloud Associate Cloud Engineer', 'gcp ace'],
      ['Google Cloud Professional Cloud Architect', 'gcp pca'],
      ['Google Cloud Professional Data Engineer', 'gcp'],
    ],
  ],
  ['HashiCorp', [['HashiCorp Certified: Terraform Associate']]],

  // Marketing i kursy Google
  [
    'Google',
    [
      ['Google Analytics Certification', 'ga4'],
      ['Google Ads Search Certification'],
      ['Google Ads Display Certification'],
      ['Google Data Analytics Professional Certificate', 'coursera analiza danych'],
      ['Google Project Management Professional Certificate', 'coursera'],
      ['Google UX Design Professional Certificate', 'coursera'],
      ['Google IT Support Professional Certificate', 'coursera'],
      ['Google Cybersecurity Professional Certificate', 'coursera'],
    ],
  ],
  ['Meta', [['Meta Certified Digital Marketing Associate', 'facebook']]],
  [
    'HubSpot Academy',
    [
      ['HubSpot Inbound Marketing Certification'],
      ['HubSpot Content Marketing Certification'],
      ['HubSpot Email Marketing Certification'],
    ],
  ],

  // Infrastruktura i bezpieczeństwo
  [
    'Cisco',
    [
      ['Cisco Certified Network Associate (CCNA)'],
      ['Cisco Certified Network Professional Enterprise (CCNP)'],
    ],
  ],
  ['CompTIA', [['CompTIA A+'], ['CompTIA Network+'], ['CompTIA Security+']]],
  [
    'ISC2',
    [
      ['Certified Information Systems Security Professional (CISSP)'],
      ['Certified in Cybersecurity (CC)'],
    ],
  ],
  [
    'ISACA',
    [
      ['Certified Information Systems Auditor (CISA)'],
      ['Certified Information Security Manager (CISM)'],
    ],
  ],
  ['EC-Council', [['Certified Ethical Hacker (CEH)']]],
  ['OffSec', [['Offensive Security Certified Professional (OSCP)', 'pentest']]],
  [
    'Cloud Native Computing Foundation (CNCF)',
    [
      ['Certified Kubernetes Administrator (CKA)'],
      ['Certified Kubernetes Application Developer (CKAD)'],
      ['Certified Kubernetes Security Specialist (CKS)'],
    ],
  ],
  [
    'Red Hat',
    [
      ['Red Hat Certified System Administrator (RHCSA)', 'linux'],
      ['Red Hat Certified Engineer (RHCE)', 'linux'],
    ],
  ],
  ['Linux Professional Institute (LPI)', [['LPIC-1: Linux Administrator', 'lpic1']]],

  // Programowanie, projektowanie, obsługa komputera
  [
    'Oracle',
    [
      ['Oracle Certified Associate: Java SE Programmer', 'oca'],
      ['Oracle Certified Professional: Java SE Developer', 'ocp'],
    ],
  ],
  [
    'OpenEDG Python Institute',
    [
      ['PCEP – Certified Entry-Level Python Programmer'],
      ['PCAP – Certified Associate Python Programmer'],
    ],
  ],
  ['Salesforce', [['Salesforce Certified Administrator', 'crm']]],
  ['Nielsen Norman Group', [['NN/g UX Certification', 'nng']]],
  [
    'Adobe',
    [
      ['Adobe Certified Professional: Photoshop'],
      ['Adobe Certified Professional: Illustrator'],
      ['Adobe Certified Professional: Premiere Pro'],
    ],
  ],
  ['Autodesk', [['Autodesk Certified Professional: AutoCAD', 'cad']]],
  ['Dassault Systèmes', [['Certified SOLIDWORKS Associate (CSWA)', 'cad']]],
  [
    'Polskie Towarzystwo Informatyczne (PTI)',
    [
      ['ECDL / ICDL Base', 'komputer'],
      ['ECDL / ICDL Advanced', 'komputer'],
    ],
  ],

  // Języki
  [
    'Cambridge English',
    [
      ['B1 Preliminary (PET)', 'cambridge angielski'],
      ['B2 First (FCE)', 'cambridge angielski'],
      ['C1 Advanced (CAE)', 'cambridge angielski'],
      ['C2 Proficiency (CPE)', 'cambridge angielski'],
    ],
  ],
  [
    'British Council / IDP',
    [
      ['IELTS Academic', 'angielski'],
      ['IELTS General Training', 'angielski'],
    ],
  ],
  [
    'ETS',
    [
      ['TOEFL iBT', 'angielski'],
      ['TOEIC Listening and Reading', 'angielski'],
    ],
  ],
  [
    'Goethe-Institut',
    [
      ['Goethe-Zertifikat B1', 'niemiecki'],
      ['Goethe-Zertifikat B2', 'niemiecki'],
      ['Goethe-Zertifikat C1', 'niemiecki'],
      ['Goethe-Zertifikat C2', 'niemiecki'],
    ],
  ],
  ['TestDaF-Institut', [['TestDaF', 'niemiecki']]],
  [
    'telc',
    [
      ['telc Deutsch B2', 'niemiecki'],
      ['telc English B2', 'angielski'],
    ],
  ],
  [
    'France Éducation international',
    [
      ['DELF B1', 'francuski'],
      ['DELF B2', 'francuski'],
      ['DALF C1', 'francuski'],
    ],
  ],
  [
    'Instituto Cervantes',
    [
      ['DELE B1', 'hiszpański'],
      ['DELE B2', 'hiszpański'],
      ['DELE C1', 'hiszpański'],
    ],
  ],
  ['Università per Stranieri di Siena', [['CILS', 'włoski']]],
  ['Università per Stranieri di Perugia', [['CELI', 'włoski']]],

  // Finanse
  [
    'ACCA',
    [
      ['ACCA Qualification', 'księgowość'],
      ['ACCA Diploma in IFRS (DipIFR)', 'mssf'],
    ],
  ],
  ['CIMA', [['CIMA Professional Qualification', 'cgma']]],
  ['CFA Institute', [['Chartered Financial Analyst (CFA)']]],
  ['GARP', [['Financial Risk Manager (FRM)']]],
  ['The Institute of Internal Auditors (IIA)', [['Certified Internal Auditor (CIA)', 'audyt']]],
  [
    'Stowarzyszenie Księgowych w Polsce (SKwP)',
    [
      ['Kurs księgowy SKwP: specjalista ds. rachunkowości', 'księgowość'],
      ['Dyplomowany księgowy', 'księgowość skwp'],
    ],
  ],

  // Uprawnienia zawodowe
  [
    'Urząd Dozoru Technicznego (UDT)',
    [
      ['Uprawnienia UDT: wózki jezdniowe podnośnikowe', 'wózek widłowy widłowe operator'],
      ['Uprawnienia UDT: podesty ruchome', 'podnośnik koszowy zwyżka operator'],
      ['Uprawnienia UDT: suwnice', 'operator'],
      ['Uprawnienia UDT: żurawie przenośne (HDS)', 'operator dźwig'],
    ],
  ],
  [
    undefined,
    [
      ['Prawo jazdy kat. A', 'kierowca motocykl'],
      ['Prawo jazdy kat. B', 'kierowca samochód'],
      ['Prawo jazdy kat. C', 'kierowca ciężarowy'],
      ['Prawo jazdy kat. C+E', 'kierowca ciężarowy ce'],
      ['Prawo jazdy kat. D', 'kierowca autobus'],
      ['Kwalifikacja zawodowa kierowcy (kod 95)'],
      ['Zaświadczenie ADR', 'kierowca materiały niebezpieczne'],
      ['Świadectwo kwalifikacyjne G1: eksploatacja', 'sep elektryk uprawnienia elektryczne'],
      ['Świadectwo kwalifikacyjne G1: dozór', 'sep elektryk uprawnienia elektryczne'],
      ['Świadectwo kwalifikacyjne G2: eksploatacja', 'cieplne uprawnienia'],
      ['Świadectwo kwalifikacyjne G3: eksploatacja', 'gazowe uprawnienia'],
      ['Certyfikat spawacza (EN ISO 9606-1)', 'spawanie mig mag tig'],
      ['Orzeczenie sanitarno-epidemiologiczne', 'sanepid książeczka'],
      ['Kurs pierwszej pomocy', 'ratownik'],
      ['Kwalifikowana pierwsza pomoc (KPP)', 'ratownik'],
      ['Kurs pedagogiczny', 'przygotowanie nauczyciel'],
      ['Lean Six Sigma Yellow Belt'],
      ['Lean Six Sigma Green Belt'],
      ['Lean Six Sigma Black Belt'],
      ['Audytor wewnętrzny ISO 9001', 'jakość'],
    ],
  ],
];

const toWords = (text: string) =>
  text
    .toLowerCase()
    .replaceAll('ł', 'l')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

const KNOWN_CERTIFICATES = CERTIFICATES_BY_ISSUER.flatMap(([issuer, rows]) =>
  rows.map(([name, keywords = '']) => ({
    certificate: { name, issuer } satisfies KnownCertificate,
    nameWords: toWords(name),
    allWords: toWords(`${name} ${keywords} ${issuer ?? ''}`),
  }))
);

const MIN_QUERY_LENGTH = 2;
const MAX_RESULTS = 6;

const matches = (words: string[], query: string[]) =>
  query.every((part) => words.some((word) => word.startsWith(part)));

/** Certyfikaty pasujące do wpisanego tekstu; trafienia w samą nazwę są pierwsze. */
export function searchCertificates(text: string): KnownCertificate[] {
  const query = toWords(text);
  if (query.join('').length < MIN_QUERY_LENGTH) return [];

  const found = KNOWN_CERTIFICATES.filter(({ allWords }) => matches(allWords, query));
  const byName = found.filter(({ nameWords }) => matches(nameWords, query));
  const byKeyword = found.filter((entry) => !byName.includes(entry));

  return [...byName, ...byKeyword].slice(0, MAX_RESULTS).map(({ certificate }) => certificate);
}

export const findCertificate = (name: string): KnownCertificate | undefined =>
  KNOWN_CERTIFICATES.find(({ certificate }) => certificate.name === name)?.certificate;
