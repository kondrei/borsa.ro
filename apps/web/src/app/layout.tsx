import type { ReactNode } from 'react';
import './globals.css';

export interface RootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: Readonly<RootLayoutProps>): ReactNode {
  return children;
}
