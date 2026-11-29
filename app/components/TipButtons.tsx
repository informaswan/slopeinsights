import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import type { TipJar } from '../hooks/useTipJar';
import { FontSize, Radius, Spacing } from '../constants/theme';
import { touchPad } from '../constants/touch';

interface Props {
  tipJar: TipJar;
  textColor: string;
  borderColor: string;
  mutedColor: string;
}

/** One button per tip amount the store offers. Renders nothing until the store has products. */
export function TipButtons({ tipJar, textColor, borderColor, mutedColor }: Props) {
  if (tipJar.tips.length === 0) return null;
  return (
    <View style={styles.container}>
      <View style={styles.row}>
        {tipJar.tips.map((tip) => (
          <Pressable
            key={tip.id}
            accessibilityRole="button"
            accessibilityLabel={`Leave a ${tip.price} tip`}
            disabled={tipJar.sending}
            style={[styles.button, { borderColor, opacity: tipJar.sending ? 0.5 : 1 }]}
            onPress={() => tipJar.send(tip.id)}
          >
            <Text style={[styles.buttonText, { color: textColor }]}>{tip.price}</Text>
          </Pressable>
        ))}
      </View>
      {tipJar.thanked && <Text style={[styles.note, { color: mutedColor }]}>Thank you, that really helps!</Text>}
      {tipJar.failed && <Text style={[styles.note, { color: mutedColor }]}>That didn't go through. You were not charged.</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.xs },
  row: { flexDirection: 'row', gap: Spacing.sm, flexWrap: 'wrap' },
  button: {
    borderWidth: 1, borderRadius: Radius.md, paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2 + touchPad, minWidth: 64, alignItems: 'center',
  },
  buttonText: { fontSize: FontSize.sm + 1, fontWeight: '600' },
  note: { fontSize: FontSize.sm, lineHeight: 18 },
});
