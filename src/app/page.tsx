'use client';

import { useState } from 'react';
import { BarChart3, Bed, Moon, Music } from 'lucide-react';
import { type SleepLog } from '@/lib/types';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import Dashboard from '@/components/dashboard';
import SoothingSounds from '@/components/soothing-sounds';
import SleepAnalysis from '@/components/sleep-analysis';

export default function Home() {
  const [sleepLogs, setSleepLogs] = useState<SleepLog[]>([]);

  const addSleepLog = (log: Omit<SleepLog, 'id'>) => {
    const newLog = { ...log, id: new Date().toISOString() };
    setSleepLogs(prevLogs => [newLog, ...prevLogs]);
  };

  return (
    <div className="flex min-h-screen w-full flex-col">
      <header className="sticky top-0 z-10 flex h-[60px] items-center justify-center gap-4 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-4">
        <div className="flex items-center gap-2">
            <Moon className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold tracking-tighter font-headline">Lullaby Insights</h1>
        </div>
      </header>
      <main className="flex flex-1 flex-col gap-4 p-4 md:gap-8 md:p-6">
        <div className="flex flex-col items-center gap-2 text-center">
            <h2 className="text-3xl font-bold tracking-tight font-headline">Your Personal Sleep Sanctuary</h2>
            <p className="max-w-[700px] text-muted-foreground">Track your nights, understand your patterns, and embrace better sleep.</p>
        </div>

        <Tabs defaultValue="dashboard" className="w-full max-w-4xl mx-auto">
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 h-auto">
            <TabsTrigger value="dashboard" className="py-2"><BarChart3 className="mr-2" />Dashboard</TabsTrigger>
            <TabsTrigger value="sleep-analysis" className="py-2"><Bed className="mr-2" />Sleep Analysis</TabsTrigger>
            <TabsTrigger value="sounds" className="py-2"><Music className="mr-2" />Sounds</TabsTrigger>
          </TabsList>
          
          <TabsContent value="dashboard">
            <Dashboard sleepLogs={sleepLogs} />
          </TabsContent>
          <TabsContent value="sleep-analysis">
            <SleepAnalysis onAddLog={addSleepLog} />
          </TabsContent>
          <TabsContent value="sounds">
             <Card>
                <CardHeader>
                    <CardTitle>Soothing Sleep Sounds</CardTitle>
                    <CardDescription>Relax your mind and body with these calming sounds. Press to play/pause.</CardDescription>
                </CardHeader>
                <SoothingSounds />
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
