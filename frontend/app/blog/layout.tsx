import SkipToContent from '@/components/SupportComponents/SkipToContent';
import Footer from '@/features/blog/components/Footer';
import Header from '@/features/blog/components/Header';

export default function BlogLayoutPage({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative mx-auto min-h-screen max-w-300 px-5 before:fixed before:inset-0 before:z-[-1] before:bg-[radial-gradient(circle_at_50%_20%,rgba(167,139,250,0.1)_0%,rgba(15,16,19,0)_70%)]">
      <SkipToContent />
      <Header />
      <main id="main-content" tabIndex={-1} className="scroll-mt-24">
        {children}
      </main>
      <Footer />
    </div>
  );
}
