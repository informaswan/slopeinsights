// Stand-in for lib/tipJar so component tests don't need the store module.
// Use: jest.mock('../../lib/tipJar', () => require('../../__mocks__/tipJarMock').factory());
const DEFAULT_TIPS = [
  { id: 'tip_small', price: '$1.99' },
  { id: 'tip_medium', price: '$4.99' },
  { id: 'tip_large', price: '$9.99' },
];
const state = { native: true, tips: DEFAULT_TIPS, sendTip: jest.fn(async () => 'thanks') };

function reset() {
  state.native = true;
  state.tips = DEFAULT_TIPS;
  state.sendTip.mockClear();
}

function factory() {
  return {
    get TIPS_NATIVE() { return state.native; },
    loadTips: async () => state.tips,
    sendTip: (id) => state.sendTip(id),
  };
}

module.exports = { state, factory, reset };
