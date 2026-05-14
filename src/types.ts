import { Timestamp } from 'firebase/firestore';

export interface Baby {
  id: string;
  name: string;
  dob: Timestamp;
  gender: 'boy' | 'girl';
  userId: string;
  createdAt: Timestamp;
}

export interface WeightRecord {
  id: string;
  babyId: string;
  weight: number;
  date: Timestamp;
  userId: string;
}

export interface Vaccination {
  id: string;
  babyId: string;
  type: string;
  dueDate: Timestamp;
  status: 'pending' | 'completed';
  userId: string;
}
