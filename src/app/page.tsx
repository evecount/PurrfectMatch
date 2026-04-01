'use client';

import { useState, useEffect, useRef } from 'react';
import { useUser, useFirestore, useAuth } from '@/firebase';
import { initiateAnonymousSignIn } from '@/firebase/non-blocking-login';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { doc, serverTimestamp, collection } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { analyzeVibe, type AnalyzeVibeOutput } from '@/ai/flows/analyze-vibe-flow';
import { explainAppMechanic, type ExplainAppOutput } from '@/ai/flows/explain-app-flow';
import { Heart, CreditCard, Target, Clock, Sparkles, Loader2, ArrowRight, Camera, CheckCircle2, Lock, Users } from 'lucide-react';
import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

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
  const [photo, setPhoto] = useState<string | null>(null);
  const [isExplaining, setIsExplaining] = useState(false);
  const [appExplanation, setAppExplanation] = useState<ExplainAppOutput | null>(null);
  const [dailyAnswer, setDailyAnswer] = useState('');
  const [isSavingDaily, setIsSavingDaily] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const totalSteps = 8; // Steps 0 to 7
  const progress = (step / (totalSteps - 1)) * 100;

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
    
    if (step < 3) {
      setStep(step + 1);
    } else {
      handleVibeAnalysis(newAnswers);
    }
  };

  const handleVibeAnalysis = async (finalAnswers: typeof answers) => {
    setIsAnalyzing(true);
    try {
      const result = await analyzeVibe(finalAnswers);
      setVibeResult(result);
      setStep(4); // Vibe Result Step
    } catch (error) {
      console.error("Vibe analysis failed", error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setPhoto(base64String);
        if (user) {
          const userRef = doc(firestore, 'anonymousUsers', user.uid);
          setDocumentNonBlocking(userRef, {
            originalSelfieUrl: base64String,
            updatedAt: serverTimestamp(),
          }, { merge: true });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleExplainMechanic = async () => {
    setIsExplaining(true);
    try {
      const result = await explainAppMechanic({ vibeTitle: vibeResult?.vibeTitle || 'Newcomer' });
      setAppExplanation(result);
      setStep(6); // Explain step
    } catch (error) {
      console.error("Explanation failed", error);
    } finally {
      setIsExplaining(false);
    }
  };

  const handleSaveDailyAnswer = () => {
    if (!user || !dailyAnswer) return;
    setIsSavingDaily(true);
    
    // In this MVP, we store daily answers under the user's profile path for simplicity
    const answerRef = doc(firestore, 'users', user.uid, 'profileAnswers', 'daily-question-' + new Date().toISOString().split('T')[0]);
    setDocumentNonBlocking(answerRef, {
      answerText: dailyAnswer,
      profileQuestionId: 'daily-global-1',
      timestamp: serverTimestamp(),
      userProfileId: user.uid
    }, { merge: true });

    setTimeout(() => {
      setIsSavingDaily(false);
      alert("Answer saved! You're one step closer to unlocking matches.");
    }, 1000);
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
      {step > 0 && step < 7 && (
        <div className="mb-8">
          <Progress value={progress} className="h-1.5" />
          <p className="text-[10px] text-muted-foreground mt-2 text-center font-bold uppercase tracking-widest">
            {step < 4 ? `Step ${step} of 6` : 'Finishing Setup'}
          </p>
        </div>
      )}

      <div className="flex-1 flex flex-col justify-center gap-6">
        {step === 0 && (
          <div className="text-center space-y-8">
            <div className="relative h-[320px] rounded-[2.5rem] overflow-hidden shadow-2xl border-4 border-white">
              {currentImg?.imageUrl ? (
                <Image 
                  src={currentImg.imageUrl} 
                  alt="Welcome" 
                  fill 
                  className="object-cover"
                  data-ai-hint={currentImg.imageHint}
                />
              ) : (
                <div className="w-full h-full bg-zinc-200 flex items-center justify-center">
                  <Heart className="w-12 h-12 text-primary/20" />
                </div>
              )}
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
                  <Label htmlFor={opt} className="flex items-center justify-between p-5 rounded-2xl border-2 border-muted bg-white hover:bg-zinc-50 hover:border-primary/30 cursor-pointer peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 transition-all text-xl font-bold shadow-sm">{opt}</Label>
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
                  <Label htmlFor={opt.label} className="flex flex-col gap-1 p-5 rounded-2xl border-2 border-muted bg-white hover:bg-zinc-50 hover:border-primary/30 cursor-pointer peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 transition-all shadow-sm">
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
              {[{ label: 'Lots of time', icon: '🏃' }, { label: 'A little', icon: '☕' }, { label: 'It\'s complicated', icon: '🗓️' }].map((opt) => (
                <div key={opt.label}>
                  <RadioGroupItem value={opt.label} id={opt.label} className="peer sr-only" />
                  <Label htmlFor={opt.label} className="flex items-center gap-5 p-5 rounded-2xl border-2 border-muted bg-white hover:bg-zinc-50 hover:border-primary/30 cursor-pointer peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 transition-all text-xl font-bold shadow-sm">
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
            <h3 className="text-2xl font-black">Analyzing your vibe...</h3>
          </div>
        )}

        {step === 4 && vibeResult && (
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
            <div className="bg-white p-8 rounded-[2.5rem] border-2 border-primary/10 shadow-xl">
              <p className="text-xl leading-relaxed font-medium text-foreground/90 italic">"{vibeResult.analysis}"</p>
            </div>
            <Button size="lg" className="w-full rounded-full h-16 text-lg font-bold shadow-xl bg-primary" onClick={() => setStep(5)}>
              Next: Profile Photo
            </Button>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-primary bg-primary/10 w-fit px-3 py-1 rounded-full">
                <Camera className="w-4 h-4" />
                <span className="font-bold uppercase tracking-wider text-[10px]">Identification</span>
              </div>
              <h2 className="text-3xl font-black leading-tight">Upload your best selfie</h2>
              <p className="text-muted-foreground font-medium">We use this to verify your identity and show you to matches.</p>
            </div>

            <div 
              className="relative h-[400px] w-full border-4 border-dashed border-muted rounded-[2.5rem] flex flex-col items-center justify-center cursor-pointer hover:bg-zinc-50 transition-colors overflow-hidden group"
              onClick={() => fileInputRef.current?.click()}
            >
              {photo ? (
                <Image src={photo} alt="Profile" fill className="object-cover" />
              ) : (
                <>
                  <Camera className="w-16 h-16 text-muted-foreground mb-4 group-hover:scale-110 transition-transform" />
                  <span className="font-bold text-muted-foreground">Tap to upload</span>
                </>
              )}
              <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handlePhotoUpload} />
            </div>

            {photo && (
              <Button size="lg" className="w-full rounded-full h-16 text-lg font-bold shadow-xl bg-primary" onClick={handleExplainMechanic} disabled={isExplaining}>
                {isExplaining ? <Loader2 className="animate-spin" /> : "Looks Great!"}
              </Button>
            )}
          </div>
        )}

        {step === 6 && appExplanation && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-accent bg-accent/10 w-fit px-3 py-1 rounded-full">
                <Sparkles className="w-4 h-4" />
                <span className="font-bold uppercase tracking-wider text-[10px]">How it works</span>
              </div>
              <h2 className="text-3xl font-black leading-tight">The Purrfect System</h2>
            </div>
            <div className="bg-zinc-900 text-white p-8 rounded-[2.5rem] shadow-2xl space-y-6">
              <p className="text-lg leading-relaxed font-medium opacity-90">{appExplanation.explanation}</p>
              <div className="pt-4 flex items-center gap-3 text-primary">
                <CheckCircle2 className="w-6 h-6" />
                <span className="font-black text-sm uppercase tracking-widest">{appExplanation.cta}</span>
              </div>
            </div>
            <Button size="lg" className="w-full rounded-full h-16 text-lg font-bold shadow-xl bg-primary" onClick={() => setStep(7)}>
              Enter Daily Dashboard
            </Button>
          </div>
        )}

        {step === 7 && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 h-full flex flex-col">
            <div className="flex justify-between items-center">
              <div className="space-y-1">
                <h3 className="text-xl font-black">Daily Unlock</h3>
                <p className="text-xs text-muted-foreground font-bold">Answer to see matches</p>
              </div>
              <div className="bg-primary/10 text-primary px-4 py-2 rounded-full flex items-center gap-2 font-black text-xs">
                <Users className="w-4 h-4" />
                0 Matches
              </div>
            </div>

            <div className="flex-1 space-y-8">
              <div className="bg-white p-8 rounded-[2.5rem] border-2 border-primary shadow-lg space-y-4">
                <span className="text-xs font-black text-primary uppercase tracking-widest">Today's Question</span>
                <h2 className="text-2xl font-black leading-tight">If you could only eat one meal for the rest of your life, what would it be?</h2>
                <div className="relative mt-6">
                  <textarea 
                    className="w-full h-32 p-4 rounded-2xl bg-zinc-50 border-none resize-none focus:ring-2 focus:ring-primary font-medium text-lg"
                    placeholder="Type your answer here..."
                    value={dailyAnswer}
                    onChange={(e) => setDailyAnswer(e.target.value)}
                  />
                </div>
                <Button 
                  className="w-full rounded-full h-14 font-black bg-primary shadow-lg" 
                  disabled={!dailyAnswer || isSavingDaily}
                  onClick={handleSaveDailyAnswer}
                >
                  {isSavingDaily ? <Loader2 className="animate-spin" /> : "Save Answer"}
                </Button>
              </div>

              <div className="space-y-4">
                <h4 className="text-sm font-black uppercase tracking-widest flex items-center gap-2">
                  <Lock className="w-4 h-4" />
                  Locked Matches
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  {[1, 2].map((i) => (
                    <div key={i} className="aspect-[3/4] rounded-[2rem] bg-zinc-200 animate-pulse relative overflow-hidden">
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Lock className="w-8 h-8 text-zinc-400" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
