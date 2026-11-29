import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';

jest.mock('../../lib/openExternalLink', () => ({ openExternalLink: jest.fn() }));
jest.mock('../../lib/tipJar', () => require('../../__mocks__/tipJarMock').factory());
const tipJarMock = require('../../__mocks__/tipJarMock');
beforeEach(() => tipJarMock.reset());
jest.mock('../../contexts/ThemeContext', () => {
  const { LightColors } = require('../../constants/theme');
  return {
    useTheme: () => ({ colors: LightColors, isDark: false, toggleTheme: jest.fn() }),
    ThemeProvider: ({ children }: any) => children,
  };
});

function renderAbout() {
  const AboutScreen = require('../../app/about').default;
  return render(<AboutScreen />);
}

describe('About screen', () => {
  it('renders the About SlopeInsights section', () => {
    const { getByText } = renderAbout();
    expect(getByText('About SlopeInsights')).toBeTruthy();
    expect(getByText(/My brothers and I built SlopeInsights/)).toBeTruthy();
  });

  it('does not promise lift information yet', () => {
    const { queryByText } = renderAbout();
    expect(queryByText(/lift/i)).toBeNull();
  });

  it('offers in-app tips in the app instead of external payment links', async () => {
    const { findByLabelText, queryByText } = renderAbout();
    fireEvent.press(await findByLabelText('Leave a $1.99 tip'));
    await waitFor(() => expect(tipJarMock.state.sendTip).toHaveBeenCalledWith('tip_small'));
    expect(queryByText(/buy us a coffee/)).toBeNull();
    expect(queryByText(/Venmo/)).toBeNull();
  });

  it('does not mention tips in the app when the store has none', async () => {
    tipJarMock.state.tips = [];
    const { queryByText } = renderAbout();
    await waitFor(() => expect(queryByText(/leave a tip/)).toBeNull());
  });

  it('keeps the donation links on the website', () => {
    tipJarMock.state.native = false;
    const { openExternalLink } = require('../../lib/openExternalLink');
    const { getByText } = renderAbout();
    fireEvent.press(getByText(/buy us a coffee/));
    expect(openExternalLink).toHaveBeenCalledWith('https://buymeacoffee.com/slopeinsights');
    fireEvent.press(getByText(/send a tip on Venmo/));
    expect(openExternalLink).toHaveBeenCalledWith('https://venmo.com/u/Michael-Swanson-61');
  });

  it('has no emoji in the copy', () => {
    const { toJSON } = renderAbout();
    expect(JSON.stringify(toJSON())).not.toMatch(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u);
  });
});
