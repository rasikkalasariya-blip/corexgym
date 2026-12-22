'use client';

import { lazy } from 'react';
import type { ClassSlot, Plan } from '@/lib/content';
import NearViewport from './near-viewport';

const Calculator = lazy(() => import('./calculator'));
const Stories = lazy(() => import('./interactive').then(module => ({ default: module.Stories })));
const Schedule = lazy(() => import('./interactive').then(module => ({ default: module.Schedule })));
const Pricing = lazy(() => import('./interactive').then(module => ({ default: module.Pricing })));
const Gallery = lazy(() => import('./interactive').then(module => ({ default: module.Gallery })));

export function HomeCalculator() {
  return <NearViewport id="calculator"><Calculator /></NearViewport>;
}

export function HomeStories() {
  return <NearViewport id="transformations"><Stories /></NearViewport>;
}

export function HomeSchedule({ slots, days }: { slots: ClassSlot[]; days: string[] }) {
  return <NearViewport id="schedule"><Schedule slots={slots} days={days} preview /></NearViewport>;
}

export function HomePricing({ plans, preview }: { plans: Plan[]; preview: boolean }) {
  return <NearViewport id="pricing"><Pricing plans={plans} preview={preview} /></NearViewport>;
}

export function HomeGallery() {
  return <NearViewport id="facilities"><Gallery small /></NearViewport>;
}
