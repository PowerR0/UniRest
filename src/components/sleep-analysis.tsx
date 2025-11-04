'use client';

import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Bed, Mic, MicOff, AlertTriangle, Loader2, Play } from 'lucide-react';
import type { SleepLog } from '@/lib/types';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import { LineChart, Line, XAxis, YAxis, CartesianGrid } from 'recharts';

interface SleepAnalysisProps {
  onAddLog: (log: Omit<SleepLog, 'id'>) => void;
}

interface SoundEvent {
  startTime: number;
  snippetUrl: string;
}

interface ChartData {
  time: string;
  db: number;
}

const NOISE_THRESHOLD_DB = -40; // dB level to consider a sound as a notable event
const SNORING_THRESHOLD_DB = -35;
const MOVEMENT_THRESHOLD_DB = -25;

const chartConfig = {
  db: {
    label: "dB",
    color: "hsl(var(--chart-1))",
  },
} satisfies ChartConfig

export default function SleepAnalysis({ onAddLog }: SleepAnalysisProps) {
  const { toast } = useToast();
  const [isRecording, setIsRecording] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [soundEvents, setSoundEvents] = useState<SoundEvent[]>([]);
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  const mediaRecorder = useRef<MediaRecorder | null>(null);
  const audioChunks = useRef<Blob[]>([]);
  const audioContext = useRef<AudioContext | null>(null);
  const stream = useRef<MediaStream | null>(null);
  
  const recordingStartTime = useRef<number>(0);

  useEffect(() => {
    return () => {
      // Cleanup on unmount
      if (stream.current) {
        stream.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const requestMicPermission = async () => {
    try {
      const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.current = audioStream;
      setHasPermission(true);
      toast({
        title: 'Microphone Enabled',
        description: 'You can now start recording your sleep.',
      });
    } catch (error) {
      console.error('Mic permission denied', error);
      setHasPermission(false);
      toast({
        variant: 'destructive',
        title: 'Microphone Access Denied',
        description: 'Please enable microphone access in your browser settings to use this feature.',
      });
    }
  };

  const startRecording = async () => {
    if (!hasPermission) {
      await requestMicPermission();
      // If permission is still not granted after request, exit.
      if (!stream.current) return;
    }

    setIsRecording(true);
    setSoundEvents([]);
    setChartData([]);
    setAudioUrl(null);
    audioChunks.current = [];

    mediaRecorder.current = new MediaRecorder(stream.current!);
    mediaRecorder.current.ondataavailable = (event) => {
      if (event.data.size > 0) {
        audioChunks.current.push(event.data);
      }
    };

    mediaRecorder.current.onstop = async () => {
      const recordingStopTime = Date.now();
      const audioBlob = new Blob(audioChunks.current, { type: 'audio/webm' });
      const url = URL.createObjectURL(audioBlob);
      setAudioUrl(url);
      analyzeRecording(audioBlob, recordingStopTime - recordingStartTime.current);
    };

    mediaRecorder.current.start();
    recordingStartTime.current = Date.now();
  };

  const stopRecording = () => {
    if (mediaRecorder.current && isRecording) {
      mediaRecorder.current.stop();
      setIsRecording(false);
    }
  };

  const analyzeRecording = async (audioBlob: Blob, recordingDurationMs: number) => {
    setIsAnalyzing(true);
    try {
      if (!audioContext.current) {
        audioContext.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const buffer = await audioContext.current.decodeAudioData(await audioBlob.arrayBuffer());
      
      const events: SoundEvent[] = [];
      const newChartData: ChartData[] = [];
      const totalDuration = buffer.duration;
      const sampleRate = buffer.sampleRate;
      const interval = 0.5; // seconds
      
      let quietEvents = 0;
      let noiseEvents = 0;
      let snoringEvents = 0;
      let awakeningEvents = 0;

      for (let time = 0; time < totalDuration; time += interval) {
        const offset = Math.floor(time * sampleRate);
        const endOffset = Math.floor((time + interval) * sampleRate);
        if (endOffset > buffer.length) break;

        const frameData = buffer.getChannelData(0).slice(offset, endOffset);
        let sum = 0;
        for (let i = 0; i < frameData.length; i++) {
          sum += frameData[i] * frameData[i];
        }
        const rms = Math.sqrt(sum / frameData.length);
        const db = 20 * Math.log10(rms);
        
        const currentDb = db > -Infinity ? Math.max(-60, db) : -60
        newChartData.push({ time: formatTime(time, false), db: currentDb });

        let eventType = 'quiet';
        if (currentDb > MOVEMENT_THRESHOLD_DB) {
            eventType = 'awakening';
            awakeningEvents++;
        } else if (currentDb > SNORING_THRESHOLD_DB) {
            eventType = 'snoring';
            snoringEvents++;
        } else if (currentDb > NOISE_THRESHOLD_DB) {
            eventType = 'noise';
            noiseEvents++;
        } else {
            quietEvents++;
        }

        if (eventType !== 'quiet') {
          // Avoid adding too many events close to each other
          if (events.length === 0 || time - events[events.length - 1].startTime > 5) {
              events.push({
                  startTime: time,
                  snippetUrl: '' // will point to the main audio URL
              });
          }
        }
      }
      setSoundEvents(events);
      setChartData(newChartData);

      // --- Sleep Score Calculation ---
      const totalSleepTimeHours = recordingDurationMs / (1000 * 60 * 60);
      const totalEvents = quietEvents + noiseEvents + snoringEvents + awakeningEvents;
      
      const eventProportion = (count: number) => totalEvents > 0 ? count / totalEvents : 0;

      // Duration score
      const IDEAL_DURATION_HRS = 8;
      const durationScore = Math.max(0, 100 - Math.abs(totalSleepTimeHours - IDEAL_DURATION_HRS) * 12.5);

      // Deep sleep (quiet) score
      const quietRatio = eventProportion(quietEvents);
      const deepSleepRatio = Math.min(0.25, quietRatio * 0.25);
      const idealDeepSleep = 0.175;
      const deepSleepScore = Math.max(0, 100 - Math.abs(deepSleepRatio - idealDeepSleep) * 400);

      // Awakenings score
      const awakeningsPerHour = totalSleepTimeHours > 0 ? awakeningEvents / totalSleepTimeHours : 0;
      const awakeningsScore = Math.max(0, 100 - (awakeningsPerHour * 15));

      // Snoring score
      const snoringRatio = eventProportion(snoringEvents);
      const snoringScore = Math.max(0, 100 - (snoringRatio * 100));

      // Noise score
      const noiseScore = Math.max(0, 100 - (eventProportion(noiseEvents) * 50));
      
      const weightedScore = 
        (durationScore * 0.25) +
        (deepSleepScore * 0.30) +
        (awakeningsScore * 0.25) +
        (snoringScore * 0.10) +
        (noiseScore * 0.10);

      onAddLog({
        date: new Date(),
        totalSleepTime: totalSleepTimeHours,
        sleepQualityScore: weightedScore,
        deepSleepRatio,
        awakenings: awakeningEvents,
        snoringEvents: snoringEvents,
        noiseDisturbances: noiseEvents,
      });


    } catch (e) {
      console.error("Error analyzing audio:", e);
      toast({
        variant: "destructive",
        title: "Analysis Failed",
        description: "Could not process the recorded audio.",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };
  
  const playSnippet = (startTime: number) => {
    if (audioUrl) {
        const audio = new Audio(audioUrl);
        audio.currentTime = startTime;
        audio.play();
        setTimeout(() => audio.pause(), 5000); // Play for 5 seconds
    }
  }

  const formatTime = (seconds: number, showHours = true) => {
    const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
    const s = Math.floor(seconds % 60).toString().padStart(2, '0');
    return showHours ? `${h}:${m}:${s}` : `${m}:${s}`;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Sleep Sound Recorder & Analyzer</CardTitle>
        <CardDescription>
          Record your sleep audio. After stopping, we'll identify notable sound events and generate a sleep score.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6 text-center">
        {hasPermission === false && (
            <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Microphone Access Required</AlertTitle>
                <AlertDescription>
                    This feature needs microphone access. Please grant permission to start recording.
                </AlertDescription>
            </Alert>
        )}
        
        {isRecording && (
            <div className="space-y-4 flex flex-col items-center justify-center h-48">
                <div className="flex items-center text-primary">
                    <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse mr-2"></div>
                    <p className="text-lg font-medium">Recording...</p>
                </div>  
                <p className="text-sm text-muted-foreground">Press Stop when you wake up.</p>
            </div>
        )}

        {!isRecording && isAnalyzing && (
             <div className="space-y-4 flex flex-col items-center justify-center h-48">
                <Loader2 className="h-10 w-10 animate-spin text-primary" />
                <p className="text-lg font-medium">Analyzing audio...</p>
                <p className="text-sm text-muted-foreground">Calculating your sleep score.</p>
            </div>
        )}

        {!isRecording && !isAnalyzing && (
            <div className="space-y-6">
                {soundEvents.length > 0 && audioUrl ? (
                    <div className="text-left space-y-8">
                        <div>
                            <h3 className="text-xl font-bold mb-4 text-center">Analysis Complete</h3>
                            <p className="text-center text-muted-foreground mb-4">We found {soundEvents.length} notable sound events. Click to play a snippet. View your full score on the Dashboard.</p>
                            <div className="space-y-2 max-h-64 overflow-y-auto pr-4">
                                {soundEvents.map((event, index) => (
                                    <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-muted">
                                        <p className="font-mono text-sm">Event at: {formatTime(event.startTime)}</p>
                                        <Button size="sm" variant="outline" onClick={() => playSnippet(event.startTime)}>
                                            <Play className="mr-2 h-4 w-4" /> Play
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        </div>
                        
                         <div>
                            <h4 className="font-bold mb-2 text-center">Full Recording</h4>
                            <audio controls src={audioUrl} className="w-full"></audio>
                         </div>
                         
                         {chartData.length > 0 && (
                            <div>
                               <h4 className="font-bold mb-2 text-center">Audio Visualization</h4>
                               <ChartContainer config={chartConfig} className="h-[200px] w-full">
                                <LineChart data={chartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                                  <CartesianGrid vertical={false} />
                                  <XAxis 
                                    dataKey="time" 
                                    tickLine={false}
                                    axisLine={false}
                                    tickMargin={8}
                                    tickFormatter={(value, index) => {
                                        const interval = Math.floor(chartData.length / 5);
                                        if (index % interval === 0) {
                                            return value;
                                        }
                                        return "";
                                    }}
                                  />
                                  <ChartTooltip content={<ChartTooltipContent />} />
                                  <Line dataKey="db" type="monotone" stroke="var(--color-db)" strokeWidth={2} dot={false} />
                                </LineChart>
                              </ChartContainer>
                            </div>
                         )}

                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center h-48">
                         <Bed className="h-12 w-12 text-muted-foreground" />
                         <p className="text-muted-foreground mt-4">
                            {hasPermission ? "Ready to start a new sleep recording." : "Click below to enable your microphone."}
                        </p>
                    </div>
                )}
            </div>
        )}
      </CardContent>
      <CardFooter className="justify-center">
        {isRecording ? (
          <Button onClick={stopRecording} variant="destructive" className="w-full sm:w-auto">
            <MicOff className="mr-2" /> Stop Recording
          </Button>
        ) : (
          <Button onClick={startRecording} className="w-full sm:w-auto" disabled={isAnalyzing}>
            <Mic className="mr-2" /> {hasPermission ? 'Start New Recording' : 'Enable Microphone'}
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
