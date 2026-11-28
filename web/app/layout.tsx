import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SIMRS TamanHospital (mock)',
  description: 'Mock hospital information system for the take-home project',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
