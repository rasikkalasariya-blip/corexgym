'use client';

import { Suspense, use, useEffect, useState, type ReactNode } from 'react';

function hydrationGate() {
  let activate: () => void = () => undefined;
  const ready = new Promise<void>(resolve => { activate = resolve; });
  return { ready, activate };
}

function AwaitViewport({ ready, children }: { ready?: Promise<void>; children: ReactNode }) {
  if (ready) use(ready);
  return children;
}

export default function NearViewport({ id, children }: { id: string; children: ReactNode }) {
  const [gate] = useState(() =>
    typeof document !== 'undefined' && document.getElementById(id) ? hydrationGate() : null
  );

  useEffect(() => {
    if (!gate) return;
    const { activate } = gate;
    const section = document.getElementById(id);
    if (!section || !('IntersectionObserver' in window)) {
      activate();
      return;
    }

    const events = ['pointerdown', 'focusin', 'click'] as const;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) open();
    }, { rootMargin: '320px 0px' });
    function onInteraction(event: Event) {
      if (event.target instanceof Node && section?.contains(event.target)) open();
    }
    function stop() {
      observer.disconnect();
      for (const event of events) window.removeEventListener(event, onInteraction, true);
    }
    function open() {
      stop();
      activate();
    }

    for (const event of events) window.addEventListener(event, onInteraction, true);
    observer.observe(section);
    return stop;
  }, [id, gate]);

  // Keep the original server HTML while delaying its client hydration.
  return <Suspense><AwaitViewport ready={gate?.ready}>{children}</AwaitViewport></Suspense>;
}
