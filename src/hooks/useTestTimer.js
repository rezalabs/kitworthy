import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Countdown with an event counter. Time comes from the clock, not from counting
 * ticks, so a busy page or a throttled tab cannot stretch the test.
 */
export function useTestTimer(initialDuration, onComplete) {
    const [timeLeft, setTimeLeft] = useState(initialDuration);
    const [isRunning, setIsRunning] = useState(false);
    const [count, setCount] = useState(0);
    const duration = useRef(initialDuration);
    const remaining = useRef(initialDuration);
    const countRef = useRef(0);
    const onCompleteRef = useRef(onComplete);

    useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);

    useEffect(() => {
        if (!isRunning) return undefined;
        const endsAt = performance.now() + remaining.current;
        const id = setInterval(() => {
            const left = Math.max(0, Math.round(endsAt - performance.now()));
            remaining.current = left;
            setTimeLeft(left);
            if (left === 0) {
                clearInterval(id);
                setIsRunning(false);
                onCompleteRef.current?.({ timeLeft: 0, count: countRef.current });
            }
        }, 50);
        return () => clearInterval(id);
    }, [isRunning]);

    const start = useCallback(() => setIsRunning(true), []);
    const stop = useCallback(() => setIsRunning(false), []);
    const increment = useCallback(() => setCount(++countRef.current), []);
    const reset = useCallback(next => {
        const ms = next ?? duration.current;
        duration.current = ms;
        remaining.current = ms;
        countRef.current = 0;
        setIsRunning(false);
        setTimeLeft(ms);
        setCount(0);
    }, []);

    return {
        timeLeft, isRunning, count, start, stop, increment, reset,
        progress: ((duration.current - timeLeft) / duration.current) * 100,
    };
}
