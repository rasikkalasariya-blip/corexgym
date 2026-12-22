'use client';

import { useEffect, useRef } from 'react';

const columns = 12;
const rows = 6;

export default function HeroPointer() {
  const tileGrid = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const grid = tileGrid.current;
    const hero = grid?.closest<HTMLElement>('.hero');
    if (!grid || !hero) return;
    const tiles = Array.from(grid.querySelectorAll<HTMLElement>('.hero-tile'));
    const raisedTiles: HTMLElement[] = [];
    let activeTile = -1;

    const preference = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    const touchMotion = window.matchMedia('(prefers-reduced-motion: no-preference)');
    let frame = 0;
    let x = 0;
    let y = 0;

    function clearTiles() {
      for (const tile of raisedTiles) delete tile.dataset.lift;
      raisedTiles.length = 0;
      activeTile = -1;
    }

    function update() {
      frame = 0;
      if (!hero || !grid) return;
      const bounds = grid.getBoundingClientRect();
      const localX = x - bounds.left;
      const localY = y - bounds.top;
      if (!bounds.width || localX < 0 || localX >= bounds.width || localY < 0 || localY >= bounds.height) {
        reset();
        return;
      }
      hero.style.setProperty('--spot-x', `${localX}px`);
      hero.style.setProperty('--spot-y', `${localY}px`);
      hero.style.setProperty('--depth-x', `${(localX / bounds.width - .5) * -36}px`);
      hero.style.setProperty('--depth-y', `${(localY / bounds.height - .5) * -24}px`);
      hero.dataset.pointerMotion = 'active';

      const column = Math.max(0, Math.min(columns - 1, Math.floor(localX / bounds.width * columns)));
      const row = Math.max(0, Math.min(rows - 1, Math.floor(localY / bounds.height * rows)));
      const index = row * columns + column;
      if (index === activeTile) return;
      clearTiles();
      activeTile = index;
      for (let r = Math.max(0, row - 1); r <= Math.min(rows - 1, row + 1); r++) {
        for (let c = Math.max(0, column - 1); c <= Math.min(columns - 1, column + 1); c++) {
          const tile = tiles[r * columns + c];
          const distance = Math.abs(r - row) + Math.abs(c - column);
          tile.dataset.lift = ['high', 'near', 'edge'][distance];
          raisedTiles.push(tile);
        }
      }
    }

    function move(event: PointerEvent) {
      const enabled = event.pointerType === 'touch' ? touchMotion.matches && event.isPrimary : preference.matches && event.pointerType === 'mouse';
      if (!enabled) return;
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(update);
    }

    function reset() {
      cancelAnimationFrame(frame);
      frame = 0;
      clearTiles();
      if (!hero) return;
      delete hero.dataset.pointerMotion;
      hero.style.removeProperty('--depth-x');
      hero.style.removeProperty('--depth-y');
    }

    function touchStart(event: PointerEvent) {
      if (event.pointerType === 'touch') move(event);
    }

    hero.addEventListener('pointerdown', touchStart, { passive: true });
    hero.addEventListener('pointermove', move, { passive: true });
    hero.addEventListener('pointerleave', reset);
    hero.addEventListener('pointerup', reset);
    hero.addEventListener('pointercancel', reset);
    preference.addEventListener('change', reset);
    touchMotion.addEventListener('change', reset);
    return () => {
      hero.removeEventListener('pointerdown', touchStart);
      hero.removeEventListener('pointermove', move);
      hero.removeEventListener('pointerleave', reset);
      hero.removeEventListener('pointerup', reset);
      hero.removeEventListener('pointercancel', reset);
      preference.removeEventListener('change', reset);
      touchMotion.removeEventListener('change', reset);
      reset();
    };
  }, []);

  return <div className="hero-pointer-layer" aria-hidden="true">
    <div className="hero-spotlight" />
    <div ref={tileGrid} className="hero-tiles">
      {Array.from({ length: columns * rows }, (_, index) => <span key={index} className="hero-tile" />)}
    </div>
  </div>;
}
