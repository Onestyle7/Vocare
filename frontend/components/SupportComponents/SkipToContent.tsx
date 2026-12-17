export default function SkipToContent() {
  return (
    <a
      href="#main-content"
      className="focus:bg-primary focus:text-primary-foreground sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[1000] focus:rounded-lg focus:px-4 focus:py-3 focus:font-semibold focus:shadow-lg"
    >
      Przejdź do treści
    </a>
  );
}
