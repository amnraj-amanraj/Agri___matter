import type { Metadata, Viewport } from 'next';
import './globals.css';
import { LanguageProvider } from '@/context/LanguageContext';
import { AuthProvider } from '@/context/AuthContext';
import { Navbar } from '@/components/layout/Navbar';
import { BottomNav } from '@/components/layout/BottomNav';
import { Footer } from '@/components/layout/Footer';
import { ThemeProvider } from '@/context/ThemeContext';
import { AuthGate } from '@/components/AuthGate';
import { AuthRouteGuard } from '@/components/AuthRouteGuard';
import { LanguageWelcomeModal } from '@/components/LanguageWelcomeModal';

export const metadata: Metadata = {
  title: 'Agrimatter - Kisan Decision Support App',
  description: 'Simple, mobile-first agricultural decision support for small and marginal farmers in India.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col antialiased">
        <ThemeProvider>
          <LanguageProvider>
            <AuthProvider>
              <LanguageWelcomeModal />
              <a
                href="#main-content"
                className="sr-only z-[60] rounded-xl bg-white px-4 py-3 font-bold text-agri-green-900 shadow-lg focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
              >
                Skip to main content
              </a>
              <Navbar />
              <AuthGate />
              <main
                id="main-content"
                tabIndex={-1}
                className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-8 lg:pb-12 xl:px-8"
              >
                <AuthRouteGuard>{children}</AuthRouteGuard>
              </main>
              <Footer />
              <BottomNav />
            </AuthProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
