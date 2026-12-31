import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Portail Console',
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function ConsolePortalLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
