'use client';

import { useState, useEffect } from 'react';
import { useUser, useFirestore, useAuth, useMemoFirebase } from '@/firebase';
import { initiateAnonymousSignIn } from '@/firebase/non-blocking-login';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { doc, serverTimestamp } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { analyzeVibe, type AnalyzeVibeOutput } from '@/ai/flows/analyze-vibe-flow';
import { Heart, CreditCard, Target, Clock, Sparkles, Loader2, ArrowRight } from 'lucide-react';
import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';

export default function OnboardingPage() {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const firestore = useFirestore();
  
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({
    whoPays: '',
    goal: '',
    time: '',
  });
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [vibeResult, setVibeResult] = useState<AnalyzeVibeOutput | null>(null);

  const totalSteps = 4;
  const progress = ((step) / (totalSteps - 1)) * 100;

  const handleStart = () => {
    if (!user) {
      initiateAnonymousSignIn(auth);
    }
    setStep(1);
  };

  const saveStep = (field: string, value: string) => {
    const newAnswers = { ...answers, [field]: value };
    setAnswers(newAnswers);
    
    if (user) {
      const userRef = doc(firestore, 'anonymousUsers', user.uid);
      setDocumentNonBlocking(userRef, {
        [field]: value,
        updatedAt: serverTimestamp(),
      }, { merge: true });
    }
    
    if (step < totalSteps - 1) {
      setStep(step + 1);
    } else {
      handleComplete(newAnswers);
    }
  };

  const handleComplete = async (finalAnswers: typeof answers) => {
    setIsAnalyzing(true);
    try {
      const result = await analyzeVibe(finalAnswers);
      setVibeResult(result);
      setStep(totalSteps); // Move to results step
    } catch (error) {
      console.error("Vibe analysis failed", error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getStepImage = () => {
    switch(step) {
      case 0: return PlaceHolderImages.find(i => i.id === 'welcome-hero');
      case 1: return PlaceHolderImages.find(i => i.id === 'payment-question');
      case 2: return PlaceHolderImages.find(i => i.id === 'relationship-goal');
      case 3: return PlaceHolderImages.find(i => i.id === 'time-commitment');
      default: return null;
    }
  };

  const currentImg = getStepImage();

  if (isUserLoading) {
    return (
      <div className="flex items-center justify-center min-h-full">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col w-full px-6 py-10">
      {step > 0 && step < totalSteps && (
        <div className="mb-10">
          <Progress value={progress} className="h-1.5" />
          <p className="text-[10px] text-muted-foreground mt-2 text-center font-bold uppercase tracking-widest">
            Question {step} of 3
          </p>
        </div>
      )}

      <div className="flex-1 flex flex-col justify-center gap-6">
        {step === 0 && (
          <div className="text-center space-y-8">
            <div className="relative h-[320px] rounded-[2.5rem] overflow-hidden shadow-2xl border-4 border-white">
              <Image 
                src={currentImg?.imageUrl || ''} 
                alt="Welcome" 
                fill 
                className="object-cover"
                data-ai-hint={currentImg?.imageHint}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex items-end p-8">
                <h1 className="text-4xl font-black text-white text-left leading-tight">
                  Find your <span className="text-primary italic">purrfect</span> match.
                </h1>
              </div>
            </div>
            <div className="space-y-6 px-2">
              <p className="text-muted-foreground text-lg font-medium">
                Intentional dating for people who know what they want.
              </p>
              <Button size="lg" className="w-full text-lg h-16 rounded-full shadow-xl hover:scale-[1.02] transition-transform bg-primary" onClick={handleStart}>
                Get Started
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
             <div className="space-y-3">
              <div className="flex items-center gap-2 text-primary bg-primary/10 w-fit px-3 py-1 rounded-full">
                <CreditCard className="w-4 h-4" />
                <span className="font-bold uppercase tracking-wider text-[10px]">The Basics</span>
              </div>
              <h2 className="text-3xl font-black leading-tight">Who pays on the first date?</h2>
            </div>
            
            <RadioGroup onValueChange={(v) => saveStep('whoPays', v)} className="grid gap-4">
              {['Me', 'My Date', 'Split', 'We\'ll see'].map((opt) => (
                <div key={opt}>
                  <RadioGroupItem value={opt} id={opt} className="peer sr-only" />
                  <Label
                    htmlFor={opt}
                    className="flex items-center justify-between p-5 rounded-2xl border-2 border-muted bg-white hover:bg-zinc-50 hover:border-primary/30 cursor-pointer peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 transition-all text-xl font-bold shadow-sm"
                  >
                    {opt}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-primary bg-primary/10 w-fit px-3 py-1 rounded-full">
                <Target className="w-4 h-4" />
                <span className="font-bold uppercase tracking-wider text-[10px]">Intentions</span>
              </div>
              <h2 className="text-3xl font-black leading-tight">What are you looking for?</h2>
            </div>

            <RadioGroup onValueChange={(v) => saveStep('goal', v)} className="grid gap-4">
              {[
                { label: 'Relationship', sub: 'Long-term partnership' },
                { label: 'Situationship', sub: 'Fun, casual, no strings' },
                { label: 'Not sure', sub: 'Going with the flow' }
              ].map((opt) => (
                <div key={opt.label}>
                  <RadioGroupItem value={opt.label} id={opt.label} className="peer sr-only" />
                  <Label
                    htmlFor={opt.label}
                    className="flex flex-col gap-1 p-5 rounded-2xl border-2 border-muted bg-white hover:bg-zinc-50 hover:border-primary/30 cursor-pointer peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 transition-all shadow-sm"
                  >
                    <span className="text-xl font-bold">{opt.label}</span>
                    <span className="text-sm text-muted-foreground font-medium">{opt.sub}</span>
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-primary bg-primary/10 w-fit px-3 py-1 rounded-full">
                <Clock className="w-4 h-4" />
                <span className="font-bold uppercase tracking-wider text-[10px]">Availability</span>
              </div>
              <h2 className="text-3xl font-black leading-tight">How much time do you have?</h2>
            </div>

            <RadioGroup onValueChange={(v) => saveStep('time', v)} className="grid gap-4">
              {[
                { label: 'Lots of time', icon: '🏃' },
                { label: 'A little', icon: '☕' },
                { label: 'It\'s complicated', icon: '🗓️' }
              ].map((opt) => (
                <div key={opt.label}>
                  <RadioGroupItem value={opt.label} id={opt.label} className="peer sr-only" />
                  <Label
                    htmlFor={opt.label}
                    className="flex items-center gap-5 p-5 rounded-2xl border-2 border-muted bg-white hover:bg-zinc-50 hover:border-primary/30 cursor-pointer peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 transition-all text-xl font-bold shadow-sm"
                  >
                    <span className="text-3xl">{opt.icon}</span>
                    {opt.label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>
        )}

        {isAnalyzing && (
          <div className="flex flex-col items-center justify-center gap-6 text-center py-10">
            <div className="relative">
              <Sparkles className="w-20 h-20 text-primary animate-pulse" />
              <Loader2 className="absolute -inset-2 w-24 h-24 text-accent animate-spin opacity-40" />
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl font-black">Analyzing your vibe...</h3>
              <p className="text-muted-foreground font-medium">Reading the digital tea leaves.</p>
            </div>
          </div>
        )}

        {step === totalSteps && vibeResult && (
          <div className="space-y-8 animate-in zoom-in-95 duration-700">
            <div className="text-center space-y-4">
              <div className="mx-auto bg-primary/10 w-24 h-24 rounded-full flex items-center justify-center mb-2 shadow-inner">
                <Sparkles className="w-12 h-12 text-primary" />
              </div>
              <h2 className="text-4xl font-black tracking-tight">{vibeResult.vibeTitle}</h2>
              <div className="inline-block px-4 py-2 bg-accent/10 rounded-full">
                 <span className="text-accent font-black text-sm uppercase tracking-widest">
                  {vibeResult.compatabilityScore}% Match Quality
                </span>
              </div>
            </div>

            <div className="bg-white p-8 rounded-[2.5rem] border-2 border-primary/10 shadow-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <Heart className="w-12 h-12 text-primary" />
              </div>
              <p className="text-xl leading-relaxed font-medium text-foreground/90 italic">
                "{vibeResult.analysis}"
              </p>
            </div>

            <div className="space-y-4 pt-4">
              <Button size="lg" className="w-full rounded-full h-16 text-lg font-bold shadow-xl bg-primary" onClick={() => window.location.reload()}>
                Create Full Profile
              </Button>
              <p className="text-[10px] text-muted-foreground text-center font-bold uppercase tracking-widest opacity-50">
                ID: {user?.uid.slice(0, 12)}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
