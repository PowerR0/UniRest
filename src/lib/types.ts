export interface SleepLog {
  id: string;
  date: Date;
  totalSleepTime: number; // in hours
  deepSleepRatio: number; // 0-1
  awakenings: number;
  snoringEvents: number; 
  noiseDisturbances: number;
  sleepQualityScore: number; // 0-100
}
