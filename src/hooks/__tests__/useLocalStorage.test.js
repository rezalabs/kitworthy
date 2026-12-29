import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useLocalStorage } from '../useLocalStorage';

describe('useLocalStorage', () => {
    beforeEach(() => {
        window.localStorage.clear();
        vi.clearAllMocks();
    });

    it('should initialize with initialValue when localStorage is empty', () => {
        const { result } = renderHook(() => useLocalStorage('test-key', 'initial'));
        expect(result.current[0]).toBe('initial');
    });

    it('should initialize with value from localStorage if it exists', () => {
        window.localStorage.setItem('test-key', JSON.stringify('stored-value'));
        const { result } = renderHook(() => useLocalStorage('test-key', 'initial'));
        expect(result.current[0]).toBe('stored-value');
    });

    it('should update localStorage when setValue is called', () => {
        const { result } = renderHook(() => useLocalStorage('test-key', 'initial'));
        
        act(() => {
            result.current[1]('new-value');
        });

        expect(result.current[0]).toBe('new-value');
        expect(window.localStorage.getItem('test-key')).toBe(JSON.stringify('new-value'));
    });

    it('should handle functional updates', () => {
        const { result } = renderHook(() => useLocalStorage('test-key', 1));
        
        act(() => {
            result.current[1](prev => prev + 1);
        });

        expect(result.current[0]).toBe(2);
        expect(window.localStorage.getItem('test-key')).toBe(JSON.stringify(2));
    });

    it('should handle errors during initialization', () => {
        const getItemSpy = vi.spyOn(window.localStorage, 'getItem').mockImplementation(() => {
            throw new Error('Storage error');
        });
        
        const { result } = renderHook(() => useLocalStorage('test-key', 'initial'));
        expect(result.current[0]).toBe('initial');
        getItemSpy.mockRestore();
    });
});
