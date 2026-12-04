import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Glass } from './Glass';
import { Icon } from './Icon';
import { padBottom, useTheme, MAX_WIDTH } from '../theme';
import { tap } from '../haptics';

export type Tab = 'add' | 'history' | 'summary' | 'settings';

const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'add', label: 'Añadir', icon: 'plus' },
  { key: 'history', label: 'Diario', icon: 'list' },
  { key: 'summary', label: 'Resumen', icon: 'chart' },
  { key: 'settings', label: 'Ajustes', icon: 'sliders' },
];

/** Barra de pestañas flotante de cristal, al estilo de iOS 26. */
export function TabBar({ tab, onChange, accent, badge }: { tab: Tab; onChange: (t: Tab) => void; accent: string; badge?: Tab | null }) {
  const { c } = useTheme();
  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingBottom: padBottom(10) as any, zIndex: 20 }}
    >
      <View style={{ width: '100%', maxWidth: MAX_WIDTH, paddingHorizontal: 16 }}>
        <Glass radius={32} strong blur={34} tintColor={c.glass} contentStyle={{ flexDirection: 'row', padding: 6 }}>
          {TABS.map((t) => {
            const active = t.key === tab;
            return (
              <Pressable
                key={t.key}
                onPress={() => {
                  tap();
                  onChange(t.key);
                }}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                style={{ flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 26, backgroundColor: active ? accent + '26' : 'transparent' }}
              >
                <View>
                  <Icon name={t.icon} size={24} color={active ? accent : c.textSecondary} strokeWidth={active ? 2.1 : 1.8} />
                  {badge === t.key ? (
                    <View style={{ position: 'absolute', right: -4, top: -2, width: 9, height: 9, borderRadius: 5, backgroundColor: c.danger, borderWidth: 1.5, borderColor: c.glassStrong }} />
                  ) : null}
                </View>
                <Text style={{ color: active ? accent : c.textSecondary, fontSize: 11, fontWeight: active ? '700' : '500', marginTop: 3 }}>{t.label}</Text>
              </Pressable>
            );
          })}
        </Glass>
      </View>
    </View>
  );
}
