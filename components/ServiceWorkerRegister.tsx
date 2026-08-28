"use client";

import { useEffect } from "react";

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    if (process.env.NODE_ENV !== "production") {
      // En développement, Next.js ne met pas de hash de contenu dans les
      // noms de fichiers JS (main-app.js, page.js…) : le cache "cache
      // d'abord" du service worker sert alors indéfiniment la toute
      // première version compilée, même après un rechargement — l'appli
      // semblait "ignorer" les modifications. On désactive le SW en dev et
      // on nettoie tout ce qu'un enregistrement précédent aurait pu laisser.
      navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister()));
      if ("caches" in window) {
        caches.keys().then((keys) => keys.forEach((k) => caches.delete(k)));
      }
      return;
    }

    navigator.serviceWorker.register("/sw.js").catch(() => {
      // échec silencieux : l'app reste utilisable sans cache PWA
    });
  }, []);

  return null;
}
