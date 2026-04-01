import type { Metadata } from 'next';
import './globals.css';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { Toaster } from '@/components/ui/toaster';

export const metadata: Metadata = {
  title: 'Purrfect Match',
  description: 'The dating app for cat lovers (and everyone else).',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body selection:bg-primary/30 min-h-screen bg-zinc-100 flex items-center justify-center sm:p-4 md:p-8">
        <FirebaseClientProvider>
          {/* Phone Frame Wrapper */}
          <div className="relative w-full sm:max-w-[420px] sm:h-[850px] sm:max-h-[95vh] bg-background sm:rounded-[3rem] sm:border-[10px] sm:border-zinc-900 sm:shadow-2xl overflow-hidden flex flex-col transition-all duration-300">
            {/* Simple Camera/Speaker Notch (Visible on desktop) */}
            <div className="hidden sm:block absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 bg-zinc-900 rounded-b-2xl z-50"></div>
            
            {/* Content Area */}
            <main className="flex-1 flex flex-col overflow-y-auto scrollbar-hide relative bg-white">
              {children}
            </main>
            
            <Toaster />
          </div>
        </FirebaseClientProvider>
      </body>
    </html>
  );
}
