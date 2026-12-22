"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import Navbar from "@/components/layout/Navbar";
import MobileNav from "@/components/layout/MobileNav";
import { Loader } from "@/components/common/Loader";
import { ROUTES } from "@/hooks/useRouteProtection";

const noopSubscribe = () => () => {};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { isAuthenticated, checkAuth } = useAuthStore();
  const [isLoading, setIsLoading] = useState(true);
  // False on the server and during hydration, where the persisted session
  // isn't readable yet; true once running in the browser
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );

  useEffect(() => {
    const verifyAuth = async () => {
      await checkAuth();
      setIsLoading(false);
    };

    verifyAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push(ROUTES.AUTH.LOGIN);
    }
  }, [isLoading, isAuthenticated, router]);

  // A persisted session renders the app (and the page's skeletons) right
  // away while checkAuth revalidates it; a failed check logs out and redirects.
  if (!hydrated || !isAuthenticated) {
    return <Loader />;
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      {/* Pages may bleed past the padding with negative margins */}
      <main className="overflow-x-clip px-4 sm:px-6 lg:px-10 pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pb-16">
        {children}
      </main>
      <MobileNav />
    </div>
  );
}
