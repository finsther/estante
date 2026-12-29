import {act, renderHook} from '@testing-library/react';
import {afterEach, beforeEach, expect, it, vi} from 'vitest';
import type {GameSummary} from '../../../shared/model/game';
import * as motion from '../../components/prefers-reduced-motion';
import {useGamesLeavingFavorites} from './use-games-leaving-favorites';

const prefersReducedMotion = vi.spyOn(motion, 'prefersReducedMotion');

function library(...favorites: boolean[]): GameSummary[] {
  return favorites.map((isFavorite, index) => ({id: index + 1, isFavorite}) as GameSummary);
}

beforeEach(() => {
  vi.useFakeTimers();
  prefersReducedMotion.mockReturnValue(false);
});

afterEach(() => {
  vi.useRealTimers();
});

it('keeps an unmarked game until its heart has emptied', () => {
  const {result, rerender} = renderHook(useGamesLeavingFavorites, {
    initialProps: library(true, true, false),
  });
  expect([...result.current]).toEqual([]);

  rerender(library(false, true, false));
  expect([...result.current]).toEqual([1]);

  act(() => {
    vi.advanceTimersByTime(300);
  });
  expect([...result.current]).toEqual([]);
});

it('lets an unmarked game go at once without motion', () => {
  prefersReducedMotion.mockReturnValue(true);
  const {result, rerender} = renderHook(useGamesLeavingFavorites, {initialProps: library(true)});

  rerender(library(false));

  expect([...result.current]).toEqual([]);
});
