"use client";

import { useEffect, useState } from "react";
import { InstallPhoneIcon } from "@/components/Icons";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export function PwaServiceWorkerRegistrar() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }
    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .catch(() => {
        // Ignore SW registration errors on restricted browsers
      });
  }, []);

  return null;
}

export function PwaInstallButton() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [installedMsg, setInstalledMsg] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const standalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone ===
        true;
    setIsStandalone(Boolean(standalone));

    const ua = window.navigator.userAgent;
    setIsIos(/iPad|iPhone|iPod/i.test(ua));

    function onBeforeInstallPrompt(e: Event) {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    }

    function onAppInstalled() {
      setIsStandalone(true);
      setDeferredPrompt(null);
      setShowGuide(false);
      setInstalledMsg("홈 화면에 추가되었습니다. 오프라인에서도 열 수 있습니다.");
    }

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  if (isStandalone) {
    return null;
  }

  async function handleClick() {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === "accepted") {
          setInstalledMsg("홈 화면 추가를 수락했습니다.");
        }
        setDeferredPrompt(null);
        return;
      } catch {
        // Fall back to inline guide
      }
    }
    setShowGuide((prev) => !prev);
  }

  return (
    <div className="contents">
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-[#cfc6b8] bg-white px-3.5 text-sm font-semibold text-[#1c1917] transition-colors hover:bg-[#f3eee6] sm:w-auto"
      >
        <InstallPhoneIcon className="h-4 w-4 shrink-0" />
        홈 화면에 추가
      </button>

      {installedMsg && (
        <p
          role="status"
          className="col-span-full rounded-lg bg-[#ecfdf5] px-3 py-2 text-xs font-medium text-[#0f766e]"
        >
          {installedMsg}
        </p>
      )}

      {showGuide && (
        <div
          role="region"
          aria-label="홈 화면에 추가 방법"
          className="col-span-full w-full rounded-xl border border-[#e4ddd3] bg-[#faf8f5] px-3.5 py-3 text-xs leading-relaxed text-[#1c1917]"
        >
          {isIos ? (
            <p>
              <strong>iPhone · Safari 설치 방법:</strong> 1. 브라우저 하단{" "}
              <strong>공유 버튼(□↑)</strong> 탭 → 2.{" "}
              <strong>&lsquo;홈 화면에 추가&rsquo;</strong> 선택. 오프라인 카페에서도
              바로 열립니다.
            </p>
          ) : (
            <p>
              <strong>홈 화면 앱 설치 방법:</strong> 브라우저 주소창 오른쪽{" "}
              <strong>설치 아이콘</strong> 또는 메뉴(⋮) →{" "}
              <strong>&lsquo;홈 화면에 추가 / 앱 설치&rsquo;</strong>를 선택하면
              오프라인에서도 바로 계산할 수 있습니다.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
