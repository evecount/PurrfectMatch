'use client';

import { useState, useRef, useEffect } from 'react';
import { useUser, useFirestore, useAuth } from '@/firebase';
import { initiateAnonymousSignIn } from '@/firebase/non-blocking-login';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { doc, serverTimestamp, collection, query, where, limit } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { analyzeVibe, type AnalyzeVibeOutput } from '@/ai/flows/analyze-vibe-flow';
import { explainAppMechanic, type ExplainAppOutput } from '@/ai/flows/explain-app-flow';
import { 
  Heart, CreditCard, Target, Clock, Sparkles, Loader2, ArrowRight, 
  Camera, CheckCircle2, Lock, Users, Info, ShieldCheck, 
  MessageCircle, User as UserIcon, Settings, Flame, MapPin
} from 'lucide-react';
import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

type Tab = 'discover' | 'matches' | 'messages' | 'profile';

export default function AppContainer() {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();
  
  // Onboarding State
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({ whoPays: '', goal: '', time: '' });
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [vibeResult, setVibeResult] = useState<AnalyzeVibeOutput | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [isExplaining, setIsExplaining] = useState(false);
  const [appExplanation, setAppExplanation] = useState<ExplainAppOutput | null>(null);

  // App State
  const [activeTab, setActiveTab] = useState<Tab>('discover');
  const [dailyAnswer, setDailyAnswer] = useState('');
  const [isSavingDaily, setIsSavingDaily] = useState(false);
  const [isAnswered, setIsAnswered] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Persist Step 7 if they've already finished onboarding
  useEffect(() => {
    if (user && step === 0) {
      // Logic to check if user has already completed onboarding would go here
      // For the prototype, we'll keep them in the flow unless they finish.
    }
  }, [user]);

  const handleStart = () => {
    if (!user) initiateAnonymousSignIn(auth);
    setStep(1);
  };

  const saveStep = (field: string, value: string) => {
    const newAnswers = { ...answers, [field]: value };
    setAnswers(newAnswers);
    if (user) {
      const userRef = doc(firestore, 'anonymousUsers', user.uid);
      setDocumentNonBlocking(userRef, { [field]: value, updatedAt: serverTimestamp() }, { merge: true });
    }
    if (step < 3) setStep(step + 1);
    else handleVibeAnalysis(newAnswers);
  };

  const handleVibeAnalysis = async (finalAnswers: typeof answers) => {
    setIsAnalyzing(true);
    try {
      const result = await analyzeVibe(finalAnswers);
      setVibeResult(result);
      setStep(4);
    } catch (error) {
      toast({ variant: "destructive", title: "Analysis Failed", description: "Retry vibe check!" });
    } finally { setIsAnalyzing(false); }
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
          setDocumentNonBlocking(userRef, { originalSelfieUrl: base64String, updatedAt: serverTimestamp() }, { merge: true });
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
      setStep(6);
    } catch (error) {
      toast({ variant: "destructive", title: "Error", description: "Failed to load app mechanics." });
    } finally { setIsExplaining(false); }
  };

  const handleSaveDailyAnswer = () => {
    if (!user || !dailyAnswer) return;
    setIsSavingDaily(true);
    const answerRef = doc(firestore, 'users', user.uid, 'profileAnswers', 'daily-global-1');
    setDocumentNonBlocking(answerRef, {
      answerText: dailyAnswer,
      profileQuestionId: 'daily-global-1',
      timestamp: serverTimestamp(),
      userProfileId: user.uid
    }, { merge: true });

    setTimeout(() => {
      setIsSavingDaily(false);
      setIsAnswered(true);
      toast({ title: "Answer Locked In!", description: "Progress saved. You're closer to seeing matches." });
    }, 1500);
  };

  if (isUserLoading) return <div className="flex items-center justify-center min-h-full"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;

  // ONBOARDING SCREENS
  if (step < 7) {
    const currentImg = step === 0 ? PlaceHolderImages.find(i => i.id === 'welcome-hero') : null;
    return (
      <div className="flex-1 flex flex-col w-full px-6 py-10 overflow-y-auto scrollbar-hide bg-white">
        {step > 0 && (
          <div className="mb-8 shrink-0">
            <Progress value={(step / 6) * 100} className="h-1" />
          </div>
        )}

        <div className="flex-1 flex flex-col">
          {step === 0 && (
            <div className="text-center space-y-10 animate-in fade-in duration-700">
              <div className="relative h-[340px] rounded-[3rem] overflow-hidden shadow-2xl border-4 border-white rotate-1">
                {currentImg?.imageUrl && <Image src={currentImg.imageUrl} alt="Welcome" fill className="object-cover" data-ai-hint={currentImg.imageHint} />}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent flex items-end p-8 text-left">
                  <h1 className="text-4xl font-black text-white leading-tight">Find your <br/><span className="text-primary italic">purrfect</span> match.</h1>
                </div>
              </div>
              <div className="space-y-6 px-4">
                <p className="text-zinc-600 text-lg font-semibold leading-snug">Intentional dating for people who know what they want.</p>
                <Button size="lg" className="w-full text-lg h-16 rounded-full shadow-xl bg-primary hover:bg-primary/90" onClick={handleStart}>Get Started <ArrowRight className="ml-2 w-5 h-5" /></Button>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
              <h2 className="text-3xl font-black leading-tight">Who pays on the first date?</h2>
              <RadioGroup onValueChange={(v) => saveStep('whoPays', v)} className="grid gap-3">
                {['Me', 'My Date', 'Split', 'We\'ll see'].map((opt) => (
                  <div key={opt}><RadioGroupItem value={opt} id={opt} className="peer sr-only" /><Label htmlFor={opt} className="flex items-center justify-between p-5 rounded-2xl border-2 border-muted bg-white hover:bg-zinc-50 hover:border-primary/30 cursor-pointer peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 transition-all text-xl font-bold shadow-sm">{opt}</Label></div>
                ))}
              </RadioGroup>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
              <h2 className="text-3xl font-black leading-tight">What are you looking for?</h2>
              <RadioGroup onValueChange={(v) => saveStep('goal', v)} className="grid gap-3">
                {[{ label: 'Relationship', sub: 'Long-term partnership' }, { label: 'Situationship', sub: 'Fun, casual' }, { label: 'Not sure', sub: 'Going with the flow' }].map((opt) => (
                  <div key={opt.label}><RadioGroupItem value={opt.label} id={opt.label} className="peer sr-only" /><Label htmlFor={opt.label} className="flex flex-col gap-1 p-5 rounded-2xl border-2 border-muted bg-white hover:bg-zinc-50 hover:border-primary/30 cursor-pointer peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 transition-all shadow-sm"><span className="text-xl font-bold">{opt.label}</span><span className="text-sm text-muted-foreground font-medium">{opt.sub}</span></Label></div>
                ))}
              </RadioGroup>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
              <h2 className="text-3xl font-black leading-tight">How much time do you have?</h2>
              <RadioGroup onValueChange={(v) => saveStep('time', v)} className="grid gap-3">
                {[{ label: 'Lots of time', icon: '🏃' }, { label: 'A little', icon: '☕' }, { label: 'It\'s complicated', icon: '🗓️' }].map((opt) => (
                  <div key={opt.label}><RadioGroupItem value={opt.label} id={opt.label} className="peer sr-only" /><Label htmlFor={opt.label} className="flex items-center gap-5 p-5 rounded-2xl border-2 border-muted bg-white hover:bg-zinc-50 hover:border-primary/30 cursor-pointer peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-primary/5 transition-all text-xl font-bold shadow-sm"><span className="text-3xl">{opt.icon}</span>{opt.label}</Label></div>
                ))}
              </RadioGroup>
            </div>
          )}

          {isAnalyzing && (
            <div className="flex-1 flex flex-col items-center justify-center gap-6 text-center animate-pulse">
              <Sparkles className="w-24 h-24 text-primary" />
              <h3 className="text-2xl font-black">Roasting your vibe...</h3>
            </div>
          )}

          {step === 4 && vibeResult && (
            <div className="space-y-8 animate-in zoom-in-95 duration-700 flex flex-col h-full text-center">
              <div className="mx-auto bg-primary/10 w-24 h-24 rounded-full flex items-center justify-center shadow-inner"><Sparkles className="w-12 h-12 text-primary" /></div>
              <h2 className="text-4xl font-black tracking-tight">{vibeResult.vibeTitle}</h2>
              <div className="bg-white p-8 rounded-[2.5rem] border-2 border-primary/10 shadow-xl"><p className="text-xl leading-relaxed font-semibold text-zinc-800 italic">"{vibeResult.analysis}"</p></div>
              <Button size="lg" className="mt-auto w-full rounded-full h-16 text-lg font-bold shadow-xl bg-primary" onClick={() => setStep(5)}>Add Profile Photo <ArrowRight className="ml-2 w-5 h-5" /></Button>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 flex-1 flex flex-col">
              <h2 className="text-3xl font-black leading-tight">Put a face to the vibe</h2>
              <div className="relative aspect-[3/4] w-full border-4 border-dashed border-zinc-200 rounded-[3rem] flex flex-col items-center justify-center cursor-pointer hover:bg-zinc-50 transition-all overflow-hidden group shadow-inner" onClick={() => fileInputRef.current?.click()}>
                {photo ? <Image src={photo} alt="Profile" fill className="object-cover" /> : <div className="flex flex-col items-center gap-4 text-center"><Camera className="w-12 h-12 text-zinc-300" /><span className="font-black text-xl text-zinc-800">Tap to upload</span></div>}
                <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handlePhotoUpload} />
              </div>
              {photo && <Button size="lg" className="mt-auto w-full rounded-full h-16 text-lg font-bold shadow-xl bg-primary" onClick={handleExplainMechanic} disabled={isExplaining}>{isExplaining ? <Loader2 className="animate-spin" /> : "Looks Great!"}</Button>}
            </div>
          )}

          {step === 6 && appExplanation && (
            <div className="space-y-8 animate-in fade-in zoom-in-95 duration-700 flex-1 flex flex-col">
              <h2 className="text-3xl font-black leading-tight">The Purrfect System</h2>
              <div className="bg-zinc-900 text-white p-10 rounded-[3rem] shadow-2xl space-y-8 relative overflow-hidden flex-1">
                <p className="text-xl leading-relaxed font-semibold opacity-90">{appExplanation.explanation}</p>
                <div className="pt-4 flex items-center gap-4 text-primary border-t border-white/10"><CheckCircle2 className="w-8 h-8" /><span className="font-black text-sm uppercase tracking-widest leading-none">{appExplanation.cta}</span></div>
              </div>
              <Button size="lg" className="mt-6 w-full rounded-full h-16 text-lg font-bold shadow-xl bg-primary" onClick={() => setStep(7)}>Enter App</Button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // MAIN APP VIEW (Step 7+)
  return (
    <div className="flex-1 flex flex-col bg-zinc-50 h-full relative overflow-hidden">
      {/* Header */}
      <header className="px-6 pt-12 pb-4 bg-white/80 backdrop-blur-md sticky top-0 z-40 flex justify-between items-center border-b border-zinc-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center shadow-lg rotate-3">
             <Heart className="w-5 h-5 text-white fill-white" />
          </div>
          <h1 className="text-xl font-black tracking-tighter">PURRFECT</h1>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="rounded-full bg-zinc-100"><Flame className="w-5 h-5 text-orange-500" /></Button>
          <div className="bg-zinc-100 p-1 rounded-full flex items-center">
            {photo && <Image src={photo} alt="Me" width={32} height={32} className="rounded-full object-cover" />}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto scrollbar-hide px-6 py-6 pb-32">
        {activeTab === 'discover' && (
          <div className="space-y-8 animate-in fade-in duration-500">
            {/* Daily Unlock Section */}
            <section className="bg-white p-8 rounded-[2.5rem] border-2 border-primary/20 shadow-xl space-y-6 relative overflow-hidden">
               <div className="absolute -top-10 -right-10 w-32 h-32 bg-primary/5 rounded-full blur-2xl"></div>
               <div className="space-y-2">
                  <div className="flex items-center gap-2 text-primary font-black text-[10px] uppercase tracking-widest">
                    <Sparkles className="w-3 h-3" />
                    Today's Global Question
                  </div>
                  <h2 className="text-2xl font-black leading-tight text-zinc-900">If you could only eat one meal for the rest of your life, what would it be?</h2>
               </div>
               
               {!isAnswered ? (
                 <div className="space-y-4">
                    <textarea 
                      className="w-full h-32 p-5 rounded-[2rem] bg-zinc-50 border-none resize-none focus:ring-2 focus:ring-primary font-semibold text-lg shadow-inner"
                      placeholder="Describe your perfect meal..."
                      value={dailyAnswer}
                      onChange={(e) => setDailyAnswer(e.target.value)}
                    />
                    <Button 
                      className="w-full rounded-full h-16 text-lg font-black bg-primary shadow-lg" 
                      disabled={!dailyAnswer || isSavingDaily}
                      onClick={handleSaveDailyAnswer}
                    >
                      {isSavingDaily ? <Loader2 className="animate-spin" /> : "Unlock Matches"}
                    </Button>
                 </div>
               ) : (
                 <div className="bg-primary/5 p-6 rounded-3xl border border-primary/10 flex items-center gap-4">
                    <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <p className="font-black text-sm text-zinc-900">Answer Locked!</p>
                      <p className="text-xs text-muted-foreground font-medium">You've unlocked visibility for 5 new people.</p>
                    </div>
                 </div>
               )}
            </section>

            {/* Profiles Feed */}
            <section className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-black uppercase tracking-widest text-zinc-400">Discovering Now</h3>
                <div className="flex gap-1">
                   <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse"></div>
                   <div className="w-1.5 h-1.5 rounded-full bg-primary/40"></div>
                </div>
              </div>

              <div className="grid gap-6">
                {[
                  { name: 'Luna', age: 24, hint: 'cat person', location: 'Brooklyn', locked: !isAnswered },
                  { name: 'Oliver', age: 27, hint: 'music lover', location: 'Manhattan', locked: true }
                ].map((profile, i) => (
                  <div key={i} className="group relative aspect-[3/4] rounded-[3rem] overflow-hidden shadow-xl border-2 border-white">
                    <Image 
                      src={`https://picsum.photos/seed/${profile.name}/800/1200`} 
                      alt={profile.name} 
                      fill 
                      className={cn("object-cover transition-all duration-700", profile.locked && "blur-2xl grayscale scale-110")}
                      data-ai-hint={profile.hint}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent p-8 flex flex-col justify-end">
                      {profile.locked ? (
                        <div className="space-y-3 text-center mb-10">
                          <div className="mx-auto w-14 h-14 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center border border-white/30">
                            <Lock className="w-6 h-6 text-white" />
                          </div>
                          <p className="text-white font-black text-sm uppercase tracking-widest">Answer more to unlock</p>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                             <h4 className="text-3xl font-black text-white">{profile.name}, {profile.age}</h4>
                             <CheckCircle2 className="w-5 h-5 text-primary fill-primary text-white" />
                          </div>
                          <div className="flex items-center gap-1 text-white/80 text-sm font-bold">
                            <MapPin className="w-3 h-3" />
                            {profile.location}
                          </div>
                        </div>
                      )}
                    </div>
                    {!profile.locked && (
                      <div className="absolute top-6 right-6 flex flex-col gap-3">
                         <Button size="icon" className="rounded-full w-14 h-14 bg-white text-zinc-900 shadow-2xl hover:bg-zinc-50 border-none"><Heart className="w-7 h-7" /></Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'matches' && (
          <div className="space-y-8 animate-in slide-in-from-right-4 duration-500">
             <div className="space-y-1">
               <h2 className="text-3xl font-black">Mutual Matches</h2>
               <p className="text-muted-foreground font-medium text-sm">You both answered the same daily question!</p>
             </div>
             <div className="grid grid-cols-2 gap-4">
               {[1, 2].map((i) => (
                 <div key={i} className="aspect-[3/4] bg-zinc-100 rounded-[2.5rem] flex flex-col items-center justify-center p-6 text-center space-y-4 border-2 border-white shadow-sm opacity-50">
                    <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center">
                      <Users className="w-8 h-8 text-zinc-300" />
                    </div>
                    <p className="text-xs font-black text-zinc-400 uppercase tracking-widest">Coming Soon</p>
                 </div>
               ))}
             </div>
             <div className="bg-primary/5 p-10 rounded-[3rem] text-center border-2 border-primary/10 border-dashed space-y-4">
                <Heart className="w-12 h-12 text-primary mx-auto opacity-20" />
                <p className="font-bold text-zinc-500">Matches unlock once both people have answered 3 shared questions.</p>
             </div>
          </div>
        )}

        {activeTab === 'messages' && (
          <div className="space-y-8 animate-in slide-in-from-right-4 duration-500 h-full flex flex-col items-center justify-center text-center px-6">
            <div className="w-24 h-24 bg-zinc-100 rounded-full flex items-center justify-center mb-4">
              <MessageCircle className="w-10 h-10 text-zinc-300" />
            </div>
            <h2 className="text-2xl font-black">No messages yet</h2>
            <p className="text-muted-foreground font-medium">Your conversations will appear here once you match.</p>
            <Button variant="outline" className="mt-6 rounded-full border-2 font-bold px-8 h-12" onClick={() => setActiveTab('discover')}>Find Matches</Button>
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="space-y-10 animate-in slide-in-from-bottom-4 duration-500 pb-20">
             <div className="relative text-center">
                <div className="relative w-40 h-40 mx-auto rounded-[3rem] overflow-hidden border-4 border-white shadow-2xl rotate-2">
                   {photo && <Image src={photo} alt="Profile" fill className="object-cover" />}
                </div>
                <div className="mt-6 space-y-1">
                  <h2 className="text-3xl font-black">Me, 28</h2>
                  <div className="inline-block px-3 py-1 bg-primary/10 rounded-full">
                    <span className="text-primary font-black text-[10px] uppercase tracking-widest">{vibeResult?.vibeTitle || 'Newcomer'}</span>
                  </div>
                </div>
             </div>

             <div className="grid gap-4">
                <div className="bg-white p-6 rounded-[2rem] border border-zinc-100 shadow-sm flex items-center justify-between">
                   <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-zinc-100 rounded-full flex items-center justify-center"><UserIcon className="w-5 h-5 text-zinc-500" /></div>
                      <span className="font-black text-zinc-700">Edit Profile</span>
                   </div>
                   <ArrowRight className="w-4 h-4 text-zinc-300" />
                </div>
                <div className="bg-white p-6 rounded-[2rem] border border-zinc-100 shadow-sm flex items-center justify-between">
                   <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-zinc-100 rounded-full flex items-center justify-center"><Settings className="w-5 h-5 text-zinc-500" /></div>
                      <span className="font-black text-zinc-700">Account Settings</span>
                   </div>
                   <ArrowRight className="w-4 h-4 text-zinc-300" />
                </div>
             </div>

             <div className="bg-zinc-900 p-8 rounded-[2.5rem] text-white space-y-4">
                <h4 className="text-sm font-black uppercase tracking-widest text-primary">Your AI Vibe</h4>
                <p className="font-semibold text-lg opacity-80 italic">"{vibeResult?.analysis || "We're still getting to know you..."}"</p>
             </div>
          </div>
        )}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-xl border-t border-zinc-100 px-6 py-4 pb-8 flex justify-between items-center z-50">
        {[
          { id: 'discover', icon: Heart, label: 'Feed' },
          { id: 'matches', icon: Users, label: 'Matches' },
          { id: 'messages', icon: MessageCircle, label: 'Chats' },
          { id: 'profile', icon: UserIcon, label: 'Profile' }
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id as Tab)}
            className={cn(
              "flex flex-col items-center gap-1 transition-all",
              activeTab === item.id ? "text-primary scale-110" : "text-zinc-300 hover:text-zinc-500"
            )}
          >
            <item.icon className={cn("w-7 h-7", activeTab === item.id && "fill-current")} />
            <span className="text-[10px] font-black uppercase tracking-tighter">{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

