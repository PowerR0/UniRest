'use client';

import { TrendingUp, Clock, AlertTriangle, Waves, Wind, History } from 'lucide-react';
import type { SleepLog } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

interface DashboardProps {
  sleepLogs: SleepLog[];
}

export default function Dashboard({ sleepLogs }: DashboardProps) {
  const formatDuration = (hours: number) => {
    if (isNaN(hours) || hours < 0) return '0h 0m';
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return `${h}h ${m}m`;
  };

  const latestLog = sleepLogs[0];
  const previousLogs = sleepLogs.slice(1);

  return (
    <div className="grid gap-6">
      {latestLog ? (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Latest Sleep Analysis
              </CardTitle>
              <CardDescription>
                Here's a summary of your last recorded sleep session from {new Date(latestLog.date).toLocaleDateString()}.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-col items-center justify-center space-y-4">
                <div className="relative h-32 w-32 text-blue-800">
                  <Progress value={latestLog.sleepQualityScore} className="absolute h-full w-full rounded-full" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-4xl font-bold">{Math.round(latestLog.sleepQualityScore)}</span>
                  </div>
                </div>
                <p className="text-xl font-semibold">Sleep Quality Score</p>
              </div>

              <div className="grid grid-cols-2 gap-4 text-center sm:grid-cols-4">
                <div className="flex flex-col items-center justify-center rounded-lg bg-muted p-4">
                  <Clock className="h-8 w-8 text-muted-foreground" />
                  <p className="mt-2 text-lg font-bold">{formatDuration(latestLog.totalSleepTime)}</p>
                  <p className="text-sm text-muted-foreground">Total Sleep</p>
                </div>
                <div className="flex flex-col items-center justify-center rounded-lg bg-muted p-4">
                  <AlertTriangle className="h-8 w-8 text-muted-foreground" />
                  <p className="mt-2 text-lg font-bold">{latestLog.awakenings}</p>
                  <p className="text-sm text-muted-foreground">Awakenings</p>
                </div>
                <div className="flex flex-col items-center justify-center rounded-lg bg-muted p-4">
                   <Waves className="h-8 w-8 text-muted-foreground" />
                  <p className="mt-2 text-lg font-bold">{latestLog.snoringEvents}</p>
                  <p className="text-sm text-muted-foreground">Snoring Events</p>
                </div>
                <div className="flex flex-col items-center justify-center rounded-lg bg-muted p-4">
                  <Wind className="h-8 w-8 text-muted-foreground" />
                  <p className="mt-2 text-lg font-bold">{latestLog.noiseDisturbances}</p>
                  <p className="text-sm text-muted-foreground">Noise Events</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          {previousLogs.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <History className="h-5 w-5" />
                  Previous Records
                </CardTitle>
                <CardDescription>
                  Review your past sleep analysis history.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  {previousLogs.map((log) => (
                    <AccordionItem value={log.id} key={log.id}>
                      <AccordionTrigger>
                        <div className="flex justify-between w-full pr-4">
                           <span>{new Date(log.date).toLocaleDateString()}</span>
                           <span className="font-bold">Score: {Math.round(log.sleepQualityScore)}</span>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent>
                        <div className="grid grid-cols-2 gap-4 text-center sm:grid-cols-4 p-4 rounded-lg bg-muted/50">
                            <div className="flex flex-col items-center justify-center">
                              <p className="font-bold">{formatDuration(log.totalSleepTime)}</p>
                              <p className="text-xs text-muted-foreground">Total Sleep</p>
                            </div>
                            <div className="flex flex-col items-center justify-center">
                              <p className="font-bold">{log.awakenings}</p>
                              <p className="text-xs text-muted-foreground">Awakenings</p>
                            </div>
                            <div className="flex flex-col items-center justify-center">
                              <p className="font-bold">{log.snoringEvents}</p>
                              <p className="text-xs text-muted-foreground">Snoring</p>
                            </div>
                            <div className="flex flex-col items-center justify-center">
                              <p className="font-bold">{log.noiseDisturbances}</p>
                              <p className="text-xs text-muted-foreground">Noise</p>
                            </div>
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </CardContent>
            </Card>
          )}

        </>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>No Sleep Data Yet</CardTitle>
            <CardDescription>
              Go to the 'Sleep Analysis' tab to start recording your sleep. Your results will appear here.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-center rounded-lg border border-dashed p-8 text-center">
              <p className="text-muted-foreground">Waiting for your first sleep analysis...</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
