import { describe, expect, it } from 'vitest';

import { analysisDateLabel, exportDateLabel, salaryTable, workTable } from '../report';

describe('Raport rynku', () => {
  it('rozdziela datę analizy i eksportu według czasu polskiego', () => {
    expect(analysisDateLabel('2026-03-31T23:10:00Z')).toBe('Analiza z 1 kwietnia 2026');
    expect(exportDateLabel(new Date('2026-05-04T15:00:00Z'))).toBe('Eksport z 4 maja 2026');
  });

  it.each([undefined, null, '', 'nieznana'])(
    'nie przypisuje daty odczytu do analizy z datą %s',
    (timestamp) => {
      expect(analysisDateLabel(timestamp)).toBe('Data analizy niedostępna');
    }
  );

  it('opisuje wszystkie trzy serie wynagrodzeń i oznacza brakujące kwoty', () => {
    const { rows } = salaryTable([
      {
        careerLevel: 'Junior',
        yearsOfExperience: '0–2 lata',
        minSalary: 6000,
        averageSalary: 7300,
        maxSalary: NaN,
      },
    ]);
    expect(rows).toEqual([['Junior\n0–2 lata', 'Min. 6000 PLN\nŚrednia 7300 PLN\nMaks. —']]);
  });

  it('zachowuje prawdziwe zera, pomija brakujące cechy i nie tworzy fikcyjnych danych', () => {
    expect(workTable().rows).toEqual([]);
    const { rows } = workTable({
      stressLevel: 0,
      analyticalThinking: 8,
      creativity: 7,
      teamwork: 5,
      independence: 7,
      routineVsDynamic: 5,
      customerFacing: NaN,
      technicalDepth: 8,
    });
    expect(rows).toHaveLength(7);
    expect(rows[0]).toEqual(['Stres', '0/10']);
  });
});
