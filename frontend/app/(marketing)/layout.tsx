import React from 'react';

const Layout = async ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="flex h-screen">
      <section className="flex h-full min-w-0 flex-1 flex-col">
        <div>{children}</div>
      </section>
    </div>
  );
};
export default Layout;
