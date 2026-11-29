import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Sidebar } from '../../components/Sidebar';

const mockPush = jest.fn();
let mockPathname = '/';
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => mockPathname,
}));
jest.mock('../../lib/openExternalLink', () => ({ openExternalLink: jest.fn() }));
jest.mock('../../lib/tipJar', () => require('../../__mocks__/tipJarMock').factory());
const tipJarMock = require('../../__mocks__/tipJarMock');
const mockToggleTheme = jest.fn();
jest.mock('../../contexts/ThemeContext', () => {
  const { LightColors } = require('../../constants/theme');
  return {
    useTheme: () => ({ colors: LightColors, isDark: false, toggleTheme: mockToggleTheme }),
    ThemeProvider: ({ children }: any) => children,
  };
});
let mockFavoriteIds: string[] = [];
jest.mock('../../contexts/FavoritesContext', () => ({
  useFavorites: () => ({ favoriteIds: mockFavoriteIds, isLoaded: true, toggleFavorite: jest.fn() }),
}));
jest.mock('../../lib/api', () => ({
  api: {
    getResorts: jest.fn(async () => [
      { id: 'vail', name: 'Vail', pass_type: 'epic', region: 'Colorado', state: 'CO' },
      { id: 'mammoth', name: 'Mammoth Mountain', pass_type: 'ikon', region: 'California', state: 'CA' },
    ]),
  },
}));

beforeEach(() => {
  mockPush.mockClear();
  mockToggleTheme.mockClear();
  mockFavoriteIds = [];
  mockPathname = '/';
  tipJarMock.reset();
});

describe('Sidebar', () => {
  it('shows navigation, support links, dark mode and About', () => {
    const { getByText, getByLabelText } = render(<Sidebar />);
    expect(getByText('SlopeInsights')).toBeTruthy();
    expect(getByText('All mountains')).toBeTruthy();
    expect(getByText('My mountains')).toBeTruthy();
    expect(getByText('Road cameras')).toBeTruthy();
    expect(getByText('Feedback')).toBeTruthy();
    expect(getByLabelText('Dark mode')).toBeTruthy();
    expect(getByText('About')).toBeTruthy();
  });

  it('shows how many mountains are saved, and hides the count when none are', () => {
    const { queryByText, rerender } = render(<Sidebar />);
    expect(queryByText('2')).toBeNull();
    mockFavoriteIds = ['vail', 'mammoth'];
    rerender(<Sidebar />);
    expect(queryByText('2')).toBeTruthy();
  });

  it('navigates from the nav items and reports the navigation', () => {
    const onNavigate = jest.fn();
    const { getByText } = render(<Sidebar onNavigate={onNavigate} />);
    fireEvent.press(getByText('My mountains'));
    expect(mockPush).toHaveBeenCalledWith('/');
    fireEvent.press(getByText('All mountains'));
    expect(mockPush).toHaveBeenCalledWith('/all');
    fireEvent.press(getByText('Road cameras'));
    expect(mockPush).toHaveBeenCalledWith('/road-cameras');
    fireEvent.press(getByText('Feedback'));
    expect(mockPush).toHaveBeenCalledWith('/feedback');
    fireEvent.press(getByText('About'));
    expect(mockPush).toHaveBeenCalledWith('/about');
    expect(onNavigate).toHaveBeenCalledTimes(5);
  });

  it('searches mountains by name and opens the one you pick', async () => {
    const { getByLabelText, findByText, queryByText } = render(<Sidebar />);
    fireEvent.changeText(getByLabelText('Search mountains'), 'vai');
    fireEvent.press(await findByText('Vail'));
    expect(mockPush).toHaveBeenCalledWith('/resort/vail');
    expect(queryByText('Mammoth Mountain')).toBeNull();
  });

  it('says so when nothing matches', async () => {
    const { getByLabelText, findByText } = render(<Sidebar />);
    fireEvent.changeText(getByLabelText('Search mountains'), 'zzz');
    expect(await findByText('No mountains match')).toBeTruthy();
  });

  it('hides search results once a mountain is picked', async () => {
    const { getByLabelText, findByText, queryByText } = render(<Sidebar />);
    fireEvent.changeText(getByLabelText('Search mountains'), 'mammoth');
    fireEvent.press(await findByText('Mammoth Mountain'));
    await waitFor(() => expect(queryByText('Mammoth Mountain')).toBeNull());
  });

  it('offers in-app tips in the app, with no external payment links', async () => {
    const { findByLabelText, queryByText } = render(<Sidebar />);
    expect(await findByLabelText('Leave a $4.99 tip')).toBeTruthy();
    expect(queryByText('Buy us a coffee')).toBeNull();
    expect(queryByText('Tip on Venmo')).toBeNull();
  });

  it('sends the tip through the store when an amount is pressed, then says thanks', async () => {
    const { findByLabelText, findByText } = render(<Sidebar />);
    fireEvent.press(await findByLabelText('Leave a $4.99 tip'));
    await findByText('Thank you, that really helps!');
    expect(tipJarMock.state.sendTip).toHaveBeenCalledWith('tip_medium');
  });

  it('hides the support box in the app when the store has no tip products', async () => {
    tipJarMock.state.tips = [];
    const { queryByText } = render(<Sidebar />);
    await waitFor(() => expect(queryByText('Free to use')).toBeNull());
  });

  it('keeps the donation links on the website', () => {
    tipJarMock.state.native = false;
    const { openExternalLink } = require('../../lib/openExternalLink');
    const { getByText } = render(<Sidebar />);
    fireEvent.press(getByText('Buy us a coffee'));
    expect(openExternalLink).toHaveBeenCalledWith('https://buymeacoffee.com/slopeinsights');
    fireEvent.press(getByText('Tip on Venmo'));
    expect(openExternalLink).toHaveBeenCalledWith('https://venmo.com/u/Michael-Swanson-61');
  });

  it('toggles dark mode', () => {
    const { getByLabelText } = render(<Sidebar />);
    fireEvent(getByLabelText('Dark mode'), 'valueChange', true);
    expect(mockToggleTheme).toHaveBeenCalledTimes(1);
  });

  it('has no emoji', () => {
    const { toJSON } = render(<Sidebar />);
    expect(JSON.stringify(toJSON())).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
  });
});
