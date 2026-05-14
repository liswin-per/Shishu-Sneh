import { addDays, differenceInMonths } from 'date-fns';

export interface Milestone {
  name: string;
  dueDate: Date;
}

export const VACCINATION_MILESTONES = [
  { name: 'BCG, HepB0, OPV0', daysAfterBirth: 0 },
  { name: 'OPV1, Pentavalent1, Rotavirus1, fIPV1, PCV1', daysAfterBirth: 42 }, // 6 weeks
  { name: 'OPV2, Pentavalent2, Rotavirus2', daysAfterBirth: 70 }, // 10 weeks
  { name: 'OPV3, Pentavalent3, Rotavirus3, fIPV2, PCV2', daysAfterBirth: 98 }, // 14 weeks
  { name: 'Measles-Rubella 1, JE 1, Vitamin A', daysAfterBirth: 270 }, // 9 months
  { name: 'DPT Booster 1, OPV Booster, Measles-Rubella 2, JE 2, Vitamin A', daysAfterBirth: 480 }, // 16-24 months
  { name: 'DPT Booster 2', daysAfterBirth: 1825 }, // 5 years
  { name: 'Td 1', daysAfterBirth: 3650 }, // 10 years
  { name: 'Td 2', daysAfterBirth: 5840 }, // 16 years
];

export function calculateMilestones(dob: Date): Milestone[] {
  return VACCINATION_MILESTONES.map(m => ({
    name: m.name,
    dueDate: addDays(dob, m.daysAfterBirth)
  }));
}

export const VACCINE_INFO: Record<string, string> = {
  'BCG': 'Tuberculosis',
  'HepB': 'Hepatitis B',
  'OPV': 'Polio',
  'DPT': 'Diphtheria, Pertussis, Tetanus',
  'Hib': 'Haemophilus Influenzae Type B',
  'Rotavirus': 'Diarrhea caused by Rotavirus',
  'PCV': 'Pneumonia and Meningitis',
  'MR': 'Measles and Rubella',
  'Measles-Rubella': 'Measles and Rubella',
  'Vitamin A': 'Vitamin A Deficiency & Blindness',
  'JE': 'Japanese Encephalitis',
  'fIPV': 'Polio (Inactivated)',
  'Pentavalent1': 'Diphtheria, Pertussis, Tetanus, Hepatitis B, and Hib',
  'Pentavalent2': 'Diphtheria, Pertussis, Tetanus, Hepatitis B, and Hib',
  'Pentavalent3': 'Diphtheria, Pertussis, Tetanus, Hepatitis B, and Hib',
  'Rotavirus1': 'Diarrhea caused by Rotavirus',
  'Rotavirus2': 'Diarrhea caused by Rotavirus',
  'Rotavirus3': 'Diarrhea caused by Rotavirus',
  'PCV1': 'Pneumonia and Meningitis',
  'PCV2': 'Pneumonia and Meningitis',
  'JE 1': 'Japanese Encephalitis',
  'JE 2': 'Japanese Encephalitis',
  'Td 1': 'Tetanus and Diphtheria',
  'Td 2': 'Tetanus and Diphtheria',
  'DPT Booster 1': 'Diphtheria, Pertussis, Tetanus',
  'DPT Booster 2': 'Diphtheria, Pertussis, Tetanus',
};

export function getBabyAgeInMonths(dob: Date): number {
  return differenceInMonths(new Date(), dob);
}
