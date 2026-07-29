import { useEffect, useState } from "react";
import { WelcomeScreen } from "@/features/workspace/WelcomeScreen";
import { BootSplash } from "@/features/workspace/BootSplash";
import { AppShell } from "@/app/AppShell";
import { useWorkspaceStore, useSettingsStore } from "@/shared/stores/workspace";
import { applyMainWindow, applySplashWindow } from "@/shared/lib/windowLayout";

export default function App() {
  const workspace = useWorkspaceStore((s) => s.workspace);
  const applyTheme = useSettingsStore((s) => s.applyTheme);
  const [booting, setBooting] = useState(true);
  const [progress, setProgress] = useState(0.18);

  useEffect(() => {
    applyTheme();
  }, [applyTheme]);

  useEffect(() => {
    void applySplashWindow();
    setProgress(0.28);
    const t1 = window.setTimeout(() => setProgress(0.55), 220);
    const t2 = window.setTimeout(() => setProgress(0.82), 520);
    const t3 = window.setTimeout(() => {
      setProgress(1);
      setBooting(false);
      void applyMainWindow();
    }, 1100);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, []);

  useEffect(() => {
    if (booting) {
      void applySplashWindow();
    } else {
      void applyMainWindow();
    }
  }, [booting]);

  if (booting) {
    return (
      <BootSplash
        message={progress < 0.5 ? "Iniciando…" : "Carregando preferências…"}
        progress={progress}
      />
    );
  }

  if (!workspace) {
    return <WelcomeScreen />;
  }
  return <AppShell />;
}
