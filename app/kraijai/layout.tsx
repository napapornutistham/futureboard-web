import type { Metadata } from "next";
import '@/app/interceptors';

export const metadata: Metadata = {
  title: "KraiJai - Smart Bill Splitting",
  description: "Split bills effortlessly with friends using KraiJai. Join our LINE app for seamless group payments and expense tracking.",
  keywords: "bill splitting, group payments, LINE app, expense tracking, KraiJai",
  openGraph: {
    title: "KraiJai - Smart Bill Splitting",
    description: "Split bills effortlessly with friends using KraiJai. Join our LINE app for seamless group payments and expense tracking.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "KraiJai - Smart Bill Splitting",
    description: "Split bills effortlessly with friends using KraiJai. Join our LINE app for seamless group payments and expense tracking.",
  },
};

export default function KraiJaiLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
} 