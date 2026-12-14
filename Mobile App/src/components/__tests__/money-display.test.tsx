import React from 'react';
import { Text } from 'react-native';
import renderer, { act, type ReactTestRenderer } from 'react-test-renderer';

import { LocaleProvider } from '@/i18n';
import { MoneyDisplay } from '../marketplace';
import { INVALID_MONEY, RUPEE } from '@/lib/format';

/**
 * MoneyDisplay's strict interface (Phase 2.1).
 *
 * The component takes **integer paise only** — there is no rupee-number or
 * pre-formatted-string overload any more, because that overload is what let
 * screens pass `Math.round(paise / 100)` and quietly drop the paise. These tests
 * assert the contract at the component boundary, not just the formatter.
 */

async function renderMoney(props: React.ComponentProps<typeof MoneyDisplay>): Promise<ReactTestRenderer> {
  let tree: ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(
      <LocaleProvider>
        <MoneyDisplay {...props} />
      </LocaleProvider>,
    );
  });
  return tree!;
}

/** The amount line, carrying both the visible text and its accessibility label. */
function amountNode(tree: ReactTestRenderer) {
  return tree.root.findAllByType(Text)[0];
}

describe('MoneyDisplay — takes paise', () => {
  it('renders whole rupees without decimals', async () => {
    const tree = await renderMoney({ amountPaise: 45000 });
    expect(amountNode(tree).props.children).toBe(`${RUPEE}450`);
  });

  it('preserves paise instead of rounding them away', async () => {
    const tree = await renderMoney({ amountPaise: 45050 });
    expect(amountNode(tree).props.children).toBe(`${RUPEE}450.50`);
    // the old callers showed ₹451 here — that must never come back
    expect(amountNode(tree).props.children).not.toBe(`${RUPEE}451`);
  });

  it('formats negative adjustments with the sign before the symbol', async () => {
    const tree = await renderMoney({ amountPaise: -5050 });
    expect(amountNode(tree).props.children).toBe(`-${RUPEE}50.50`);
  });

  it('renders a real zero as zero, not a dash', async () => {
    const tree = await renderMoney({ amountPaise: 0 });
    expect(amountNode(tree).props.children).toBe(`${RUPEE}0`);
  });

  it('uses Indian grouping for large amounts', async () => {
    const tree = await renderMoney({ amountPaise: 12500000 });
    expect(amountNode(tree).props.children).toBe(`${RUPEE}1,25,000`);
  });
});

describe('MoneyDisplay — missing and invalid values', () => {
  it('renders a dash for null, undefined and non-finite input', async () => {
    for (const value of [null, undefined, NaN, Infinity, -Infinity] as const) {
      const tree = await renderMoney({ amountPaise: value });
      expect(amountNode(tree).props.children).toBe(INVALID_MONEY);
    }
  });

  it('never prints NaN, undefined or a bare rupee sign', async () => {
    const tree = await renderMoney({ amountPaise: NaN });
    const shown = amountNode(tree).props.children as string;
    expect(shown).not.toContain('NaN');
    expect(shown).not.toContain('undefined');
    expect(shown).not.toBe(RUPEE);
  });
});

describe('MoneyDisplay — presentation contract', () => {
  it('exposes the formatted amount as the accessibility label', async () => {
    const tree = await renderMoney({ amountPaise: 125075 });
    expect(amountNode(tree).props.accessibilityLabel).toBe(`${RUPEE}1,250.75`);
  });

  it('renders the suffix as a separate line so the figure keeps its own size', async () => {
    const tree = await renderMoney({ amountPaise: 845000, suffix: 'this week' });
    const texts = tree.root.findAllByType(Text);
    expect(texts[0].props.children).toBe(`${RUPEE}8,450`);
    expect(texts[1].props.children).toBe('this week');
  });

  it('renders every size variant without throwing', async () => {
    for (const size of ['sm', 'md', 'lg', 'hero'] as const) {
      const tree = await renderMoney({ amountPaise: 45000, size });
      expect(amountNode(tree).props.children).toBe(`${RUPEE}450`);
    }
  });

  it('does no arithmetic of its own — 1 paise is one paise', async () => {
    const tree = await renderMoney({ amountPaise: 1 });
    expect(amountNode(tree).props.children).toBe(`${RUPEE}0.01`);
  });
});
