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
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col max-w-md mx-auto w-full px-4 py-8">
      {step > 0 && step < totalSteps && (
        <div className="mb-8">
          <Progress value={progress} className="h-2" />
          <p className="text-xs text-muted-foreground mt-2 text-center font-medium">
            Step {step} of 3
          </p>
        </div>
      )}

      <div className="flex-1 flex flex-col justify-center gap-6">
        {step === 0 && (
          <div className="text-center space-y-6">
            <div className="relative h-64 rounded-2xl overflow-hidden shadow-xl border-4 border-white">
              <Image 
                src={currentImg?.imageUrl || ''} 
                alt="Welcome" 
                fill 
                className="object-cover"
                data-ai-hint={currentImg?.imageHint}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-6">
                <h1 className="text-3xl font-bold text-white text-left leading-tight">
                  Your journey to <span className="text-primary">connection</span> starts here.
                </h1>
              </div>
            </div>
            <div className="space-y-4">
              <p className="text-muted-foreground text-lg">
                Join the community where intentionality meets playfulness.
              </p>
              <Button size="lg" className="w-full text-lg h-14 rounded-full shadow-lg hover:scale-[1.02] transition-transform" onClick={handleStart}>
                Get Started
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
             <div className="space-y-2">
              <div className="flex items-center gap-2 text-primary">
                <CreditCard className="w-5 h-5" />
                <span className="font-semibold uppercase tracking-wider text-xs">Vitals</span>
              </div>
              <h2 className="text-2xl font-bold">Who pays on the first date?</h2>
            </div>
            
            <RadioGroup onValueChange={(v) => saveStep('whoPays', v)} className="grid gap-4">
              {['Me', 'My Date', 'Split', 'We\'ll see'].map((opt) => (
                <div key={opt}>
                  <RadioGroupItem value={opt} id={opt} className="peer sr-only" />
                  <Label
                    htmlFor={opt}
                    className="flex items-center justify-between p-4 rounded-xl border-2 border-muted bg-popover hover:bg-accent hover:border-primary/50 cursor-pointer peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 transition-all text-lg font-medium"
                  >
                    {opt}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-primary">
                <Target className="w-5 h-5" />
                <span className="font-semibold uppercase tracking-wider text-xs">Intentions</span>
              </div>
              <h2 className="text-2xl font-bold">What are you looking for?</h2>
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
                    className="flex flex-col gap-1 p-4 rounded-xl border-2 border-muted bg-popover hover:bg-accent hover:border-primary/50 cursor-pointer peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 transition-all"
                  >
                    <span className="text-lg font-bold">{opt.label}</span>
                    <span className="text-sm text-muted-foreground">{opt.sub}</span>
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-primary">
                <Clock className="w-5 h-5" />
                <span className="font-semibold uppercase tracking-wider text-xs">Availability</span>
              </div>
              <h2 className="text-2xl font-bold">How much time do you have?</h2>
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
                    className="flex items-center gap-4 p-4 rounded-xl border-2 border-muted bg-popover hover:bg-accent hover:border-primary/50 cursor-pointer peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 transition-all text-lg font-bold"
                  >
                    <span className="text-2xl">{opt.icon}</span>
                    {opt.label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>
        )}

        {isAnalyzing && (
          <div className="flex flex-col items-center justify-center gap-4 text-center">
            <div className="relative">
              <Sparkles className="w-16 h-16 text-primary animate-pulse" />
              <Loader2 className="absolute inset-0 w-16 h-16 text-accent animate-spin opacity-50" />
            </div>
            <h3 className="text-xl font-bold">Analyzing your vibe...</h3>
            <p className="text-muted-foreground">Consulting the dating stars (and AI).</p>
          </div>
        )}

        {step === totalSteps && vibeResult && (
          <Card className="border-none shadow-none bg-transparent space-y-6 animate-in zoom-in-95 duration-700">
            <CardHeader className="p-0 text-center">
              <div className="mx-auto bg-primary/10 w-20 h-20 rounded-full flex items-center justify-center mb-4">
                <Sparkles className="w-10 h-10 text-primary" />
              </div>
              <CardTitle className="text-3xl font-black">{vibeResult.vibeTitle}</CardTitle>
              <CardDescription className="text-lg font-medium text-accent">
                Compatibility Match: {vibeResult.compatabilityScore}%
              </CardDescription>
            </CardHeader>
            <CardContent className="bg-white/50 backdrop-blur-sm rounded-3xl p-6 border-2 border-primary/20 shadow-inner">
              <p className="text-lg leading-relaxed italic text-foreground/80">
                "{vibeResult.analysis}"
              </p>
            </CardContent>
            <CardFooter className="p-0 flex flex-col gap-4">
              <Button size="lg" className="w-full rounded-full h-14 text-lg shadow-lg" onClick={() => window.location.reload()}>
                Create Full Profile
              </Button>
              <p className="text-xs text-muted-foreground text-center">
                User ID: {user?.uid.slice(0, 8)}...
              </p>
            </CardFooter>
          </Card>
        )}
      </div>
    </div>
  );
}
