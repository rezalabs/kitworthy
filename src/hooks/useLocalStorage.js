import { useCallback, useEffect, useRef, useState } from 'react';

const read = (key, fallback) => {
    try {
        const item = window.localStorage.getItem(key);
        return item === null ? fallback : JSON.parse(item);
    } catch (error) {
        console.warn(`Could not read "${key}" from localStorage:`, error);
        return fallback;
    }
};

/**
 * useState that survives a reload. Falls back to plain state when storage is
 * blocked or full. Functional updates always see the latest value.
 */
export function useLocalStorage(key, initialValue) {
    const [value, setState] = useState(() => read(key, initialValue));
    const touched = useRef(false);

    const setValue = useCallback(next => {
        touched.current = true;
        setState(next);
    }, []);

    useEffect(() => {
        if (!touched.current) return;
        try {
            window.localStorage.setItem(key, JSON.stringify(value));
        } catch (error) {
            console.warn(`Could not save "${key}" to localStorage:`, error);
        }
    }, [key, value]);

    return [value, setValue];
}
