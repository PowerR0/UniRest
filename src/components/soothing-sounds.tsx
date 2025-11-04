'use client';

import { useState, useEffect, useRef } from 'react';
import * as Tone from 'tone';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CloudRain, Waves, Wind, Volume2, VolumeX } from 'lucide-react';
import { cn } from '@/lib/utils';

type SoundType = 'rain' | 'ocean' | 'wind';

const soundConfig = {
    rain: { icon: CloudRain, label: 'Rain' },
    ocean: { icon: Waves, label: 'Ocean Waves' },
    wind: { icon: Wind, label: 'Wind' },
};

const SoothingSounds = () => {
  const [activeSound, setActiveSound] = useState<SoundType | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const players = useRef<Record<string, Tone.Noise | Tone.Player>>({});

  useEffect(() => {
    // This effect initializes the audio players.
    // It runs only once.
    const rainNoise = new Tone.Noise("pink").toDestination();
    const rainFilter = new Tone.AutoFilter("4n").toDestination().start();
    rainNoise.connect(rainFilter);
    rainNoise.volume.value = -12;
    
    // Using a placeholder for a real audio file, simulating with filtered noise
    const oceanNoise = new Tone.Noise("brown").toDestination();
    const oceanFilter = new Tone.AutoFilter({
      frequency: "8m",
      baseFrequency: 200,
      octaves: 4
    }).toDestination().start();
    oceanNoise.connect(oceanFilter);
    oceanNoise.volume.value = -10;

    const windNoise = new Tone.Noise("white").toDestination();
    const windFilter = new Tone.AutoFilter({
      frequency: "2n",
      baseFrequency: 400,
      octaves: 8
    }).toDestination().start();
    windNoise.connect(windFilter);
    windNoise.volume.value = -20;

    players.current = { rain: rainNoise, ocean: oceanNoise, wind: windNoise };

    // Cleanup function to stop and dispose of players when the component unmounts.
    return () => {
      Object.values(players.current).forEach(player => {
        if (player.state === 'started') {
          player.stop();
        }
        player.dispose();
      });
      if (rainFilter) rainFilter.dispose();
      if (oceanFilter) oceanFilter.dispose();
      if (windFilter) windFilter.dispose();
    };
  }, []);

  const handlePlayPause = async (sound: SoundType) => {
    if (!isInitialized) {
      await Tone.start();
      setIsInitialized(true);
    }

    const player = players.current[sound];
    if (!player) return;

    if (activeSound === sound) {
      // If the clicked sound is already active, stop it.
      if (player.state === 'started') player.stop();
      setActiveSound(null);
    } else {
      // If a different sound is playing, stop it first.
      if (activeSound && players.current[activeSound] && players.current[activeSound].state === 'started') {
        (players.current[activeSound] as Tone.Source<any>).stop();
      }
      // Start the new sound.
      if (player.state !== 'started') player.start();
      setActiveSound(sound);
    }
  };

  return (
    <CardContent>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {(Object.keys(soundConfig) as SoundType[]).map((sound) => {
          const { icon: Icon, label } = soundConfig[sound];
          const isActive = activeSound === sound;
          return (
            <div
              key={sound}
              onClick={() => handlePlayPause(sound)}
              className={cn(
                "relative flex flex-col items-center justify-center p-6 rounded-lg border cursor-pointer transition-all duration-300",
                isActive ? 'bg-primary/20 border-primary ring-2 ring-primary' : 'hover:bg-accent'
              )}
            >
              <Icon className={cn("h-12 w-12 mb-2 transition-transform", isActive && 'scale-110')} />
              <span className="text-sm font-medium">{label}</span>
              <div className="absolute top-2 right-2">
                {isActive ? <Volume2 className="h-5 w-5 text-primary" /> : <VolumeX className="h-5 w-5 text-muted-foreground" />}
              </div>
            </div>
          );
        })}
      </div>
    </CardContent>
  );
};

export default SoothingSounds;
