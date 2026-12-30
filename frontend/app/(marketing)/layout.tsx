import React from 'react';

const Layout = async ({ children }: { children: React.ReactNode }) => {
  return (
    <main className="flex h-screen">
      {/* min-w-0 keeps one wide child from stretching the whole page past the screen */}
      <section className="flex h-full min-w-0 flex-1 flex-col">
        <div>{children}</div>
      </section>
    </main>
  );
};
export default Layout;
