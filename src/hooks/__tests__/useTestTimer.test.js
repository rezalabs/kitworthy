import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useTestTimer } from '../useTestTimer';

describe('useTestTimer', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    it('should initialize with initialDuration', () => {
        const { result } = renderHook(() => useTestTimer(5000, () => {}));
        expect(result.current.timeLeft).toBe(5000);
        expect(result.current.isRunning).toBe(false);
        expect(result.current.count).toBe(0);
    });

    it('should start the timer', () => {
        const { result } = renderHook(() => useTestTimer(5000, () => {}));
        
        act(() => {
            result.current.start();
        });

        expect(result.current.isRunning).toBe(true);
    });

    it('should countdown when running', () => {
        const { result } = renderHook(() => useTestTimer(5000, () => {}));
        
        act(() => {
            result.current.start();
        });

        act(() => {
            vi.advanceTimersByTime(1000);
        });

        expect(result.current.timeLeft).toBe(4000);
    });

    it('should increment count', () => {
        const { result } = renderHook(() => useTestTimer(5000, () => {}));
        
        act(() => {
            result.current.increment();
        });

        expect(result.current.count).toBe(1);
    });

    it('should complete and call onComplete', () => {
        const onComplete = vi.fn();
        const { result } = renderHook(() => useTestTimer(500, onComplete));
        
        act(() => {
            result.current.start();
            result.current.increment();
        });

        act(() => {
            vi.advanceTimersByTime(500);
        });

        expect(result.current.timeLeft).toBe(0);
        expect(result.current.isRunning).toBe(false);
        expect(onComplete).toHaveBeenCalledWith({ timeLeft: 0, count: 1 });
    });

    it('should reset the timer', () => {
        const { result } = renderHook(() => useTestTimer(5000, () => {}));
        
        act(() => {
            result.current.start();
            result.current.increment();
            vi.advanceTimersByTime(1000);
        });

        act(() => {
            result.current.reset(2000);
        });

        expect(result.current.timeLeft).toBe(2000);
        expect(result.current.isRunning).toBe(false);
        expect(result.current.count).toBe(0);
    });
});
