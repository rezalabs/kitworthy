import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import TestPage from '../TestPage';
import { ResultsProvider } from '../../lib/results';

function renderPage() {
    return render(
        <MemoryRouter>
            <ResultsProvider>
                <TestPage id="keyboard" title="Test your keyboard" intro="Press every key once." />
            </ResultsProvider>
        </MemoryRouter>,
    );
}

describe('TestPage note draft', () => {
    beforeEach(() => window.localStorage.clear());
    afterEach(cleanup);

    it('keeps a typed note before a verdict is chosen', () => {
        renderPage();
        const input = screen.getByRole('textbox', { name: 'Note for the report (optional)' });
        fireEvent.change(input, { target: { value: 'Sticky key' } });
        cleanup();

        renderPage();
        expect(screen.getByRole('textbox', { name: 'Note for the report (optional)' }).value).toBe('Sticky key');
    });
});
