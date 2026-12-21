import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface ButtonProps {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'plain' | 'danger';
  selected?: boolean;
  disabled?: boolean;
  /** Für Symbol-Knöpfe, deren Text allein nicht verständlich ist. */
  hint?: string;
}

export function Button({ label, onPress, kind = 'plain', selected, disabled, hint }: ButtonProps) {
  const theme = useTheme();
  const plain = selected ? theme.backgroundSelected : theme.backgroundElement;
  const backgroundColor = { primary: theme.primary, danger: theme.badBackground, plain }[kind];
  const color = { primary: theme.onPrimary, danger: theme.bad, plain: theme.text }[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={hint ?? label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor, opacity: disabled ? 0.35 : pressed ? 0.7 : 1 },
      ]}>
      <ThemedText type="smallBold" style={{ color }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

export function Row({ children }: { children: ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <ThemedText type="smallBold" themeColor="textSecondary" accessibilityRole="header">
        {title}
      </ThemedText>
      {children}
    </View>
  );
}

interface FieldProps {
  label: string;
  value: string;
  onChange: (text: string) => void;
  onBlur?: () => void;
  numeric?: boolean;
}

export function Field({ label, value, onChange, onBlur, numeric }: FieldProps) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        onBlur={onBlur}
        keyboardType={numeric ? 'decimal-pad' : 'default'}
        selectTextOnFocus={numeric}
        style={[styles.input, { color: theme.text, borderColor: theme.border }]}
      />
    </View>
  );
}

interface NumberFieldProps {
  label: string;
  value: number;
  min?: number;
  onChange: (value: number) => void;
}

/** Übernimmt gültige Zahlen sofort; Komma und Punkt sind erlaubt. */
export function NumberField({ label, value, min = 0.1, onChange }: NumberFieldProps) {
  const [text, setText] = useState<string | null>(null);
  return (
    <Field
      label={label}
      numeric
      value={text ?? String(Math.round(value * 100) / 100).replace('.', ',')}
      onBlur={() => setText(null)}
      onChange={(next) => {
        setText(next);
        const parsed = Number(next.replace(',', '.'));
        if (next.trim() && parsed >= min && parsed <= 1000) onChange(parsed);
      }}
    />
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two, alignItems: 'flex-end' },
  section: { gap: Spacing.two },
  field: { flexGrow: 1, flexBasis: 90, gap: Spacing.one },
  input: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 16,
  },
});
