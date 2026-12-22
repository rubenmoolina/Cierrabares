import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { RANK_ART } from './rankArt';
import { Glass } from './Glass';
import { Icon } from './Icon';
import { ASCO_WARNING_SHORT, formatPts, lineFor } from '../asco';
import type { AscoCard, EarnedCard, Rank } from '../asco';
import { titleFont, useTheme } from '../theme';
import { useInsets } from '../insets';
import { chapa } from '../haptics';
import { ms, spring } from '../motion';

export const DIAMOND = '#F5B83D';
/** Versión del amarillo que se lee sobre fondo claro (el normal solo se lee sobre oscuro). */
export const diamondText = (isDark: boolean) => (isDark ? DIAMOND : '#8A4B00');

const CAT_COLOR: Record<string, string> = {
  Cerveza: '#F5A623', Formato: '#E8A33D', Cubata: '#5B7CFA', Mezcla: '#B070F0', Chupito: '#F0555A', Vino: '#C0405E', Licor: '#9B6BFF',
  Horario: '#3FB6A8', Calendario: '#4C9AFF', Lugar: '#4CAF7A', Volumen: '#E5542D', Constancia: '#E5542D', Marca: '#46A0C8',
};
export const catColor = (cat: string) => CAT_COLOR[cat] ?? '#8A93A8';
/** Color del texto de la etiqueta de categoría: más oscuro en claro y más claro en oscuro donde hacía falta. */
const CAT_TEXT: Record<string, [string, string]> = { Volumen: ['#9B3A1E', '#FF8A6B'], Constancia: ['#9B3A1E', '#FF8A6B'], Mezcla: ['#6A2FB5', '#C58AF5'] };
export const catText = (cat: string, isDark: boolean) => (CAT_TEXT[cat] ? CAT_TEXT[cat][isDark ? 1 : 0] : catColor(cat));

/** Insignia redonda del rango: icono de un objeto sobre fondo dorado. */
export function RankBadge({ icon, size = 46 }: { icon: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: 'rgba(255,255,255,0.10)', borderWidth: 2, borderColor: DIAMOND, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size * 0.8} height={size * 0.8} viewBox="0 0 48 48">
        {(RANK_ART[icon] ?? []).map((sh, i) =>
          sh.d ? (
            <Path key={i} d={sh.d} fill={sh.fill} stroke={sh.stroke} strokeWidth={sh.w} strokeLinecap="round" strokeLinejoin="round" />
          ) : (
            <Circle key={i} cx={sh.c![0]} cy={sh.c![1]} r={sh.c![2]} fill={sh.fill} stroke={sh.stroke} strokeWidth={sh.w} />
          ),
        )}
      </Svg>
    </View>
  );
}

/** Tarjeta del Ascómetro: chapa y puntos a la izquierda, mote, categoría y la frase. `locked` la deja en gris con su pista. */
export function AscoCardView({ earned, card, times, locked, compact }: { earned?: EarnedCard; card: AscoCard; times?: number; locked?: boolean; compact?: boolean }) {
  const { c, isDark } = useTheme();
  const cc = catColor(card.category);
  return (
    <View style={{ flexDirection: 'row', gap: 12, padding: compact ? 12 : 14, alignItems: 'center', opacity: locked ? 0.55 : 1 }}>
      <View style={{ width: 64, alignItems: 'center', gap: 2 }}>
        <Icon name="chapa" size={30} color={locked ? c.textTertiary : DIAMOND} strokeWidth={1.8} />
        <Text style={{ color: locked ? c.textTertiary : c.text, fontSize: 15, fontWeight: '800', fontFamily: titleFont }}>{formatPts(card.pts)}</Text>
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <Text style={{ color: c.text, fontSize: 16, fontWeight: '800', flexShrink: 1 }}>{card.name}</Text>
          {times && times > 1 ? <Text style={{ color: diamondText(isDark), fontSize: 13, fontWeight: '800' }}>{`×${times}`}</Text> : null}
        </View>
        <View style={{ alignSelf: 'flex-start', backgroundColor: cc + '2A', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 2 }}>
          <Text style={{ color: catText(card.category, isDark), fontSize: 11.5, fontWeight: '700' }}>{card.category}</Text>
        </View>
        <Text style={{ color: c.textSecondary, fontSize: 14, lineHeight: 19 }}>{locked ? `Cómo se consigue: ${card.hint}.` : earned ? lineFor(earned) : ''}</Text>
      </View>
    </View>
  );
}

/** Aviso animado que sale al conseguir una tarjeta nueva. Se cierra solo o tocándolo. */
export function AscoPopup({ cards, rankUp, onClose, onOpenSummary }: { cards: EarnedCard[] | null; rankUp?: Rank | null; onClose: () => void; onOpenSummary?: () => void }) {
  const { c } = useTheme();
  const { pt } = useInsets();
  const a = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const [pts, setPts] = useState(0);
  const [shown, setShown] = useState<EarnedCard[] | null>(null);
  const native = Platform.OS !== 'web';

  useEffect(() => {
    if (!cards || cards.length === 0) return;
    setShown(cards);
    chapa();
    setPts(0);
    a.setValue(0);
    spin.setValue(0);
    spring(a, { toValue: 1, stiffness: 170, damping: 13, mass: 0.9, useNativeDriver: native }).start();
    Animated.timing(spin, { toValue: 1, duration: ms(900), easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
    const target = cards[0].card.pts;
    const t0 = Date.now();
    const iv = setInterval(() => {
      const p = Math.min(1, (Date.now() - t0) / 900);
      setPts(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p >= 1) clearInterval(iv);
    }, 40);
    const timer = setTimeout(() => close(), 6500);
    return () => {
      clearInterval(iv);
      clearTimeout(timer);
    };
  }, [cards]); // eslint-disable-line react-hooks/exhaustive-deps

  function close() {
    Animated.timing(a, { toValue: 0, duration: ms(220), useNativeDriver: native }).start(() => {
      setShown(null);
      onClose();
    });
  }

  if (!shown) return null;
  const top = shown[0];
  const extra = shown.length - 1;
  const rot = spin.interpolate({ inputRange: [0, 1], outputRange: ['-25deg', '0deg'] });
  const cc = catColor(top.card.category);
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 90, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 22 }]} pointerEvents="box-none">
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim, opacity: a }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => { close(); }} accessibilityLabel="Cerrar Ascómetro" />
      </Animated.View>
      <Animated.View style={{ width: '100%', maxWidth: 380, marginTop: pt(0) as any, opacity: a, transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }, { translateY: a.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] }}>
        <Pressable onPress={() => { close(); }} accessibilityRole="button">
          {/* Fondo casi opaco: con el cristal solo, se transparentaba el texto de la pantalla de debajo y se veía mezclado. */}
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: 30, backgroundColor: c.bg, opacity: 0.93 }} />
          <Glass strong radius={30} blur={30} tintColor={cc + '22'} contentStyle={{ padding: 22, alignItems: 'center', gap: 10 }}>
            <Text style={{ color: c.textSecondary, fontSize: 13, fontWeight: '800', letterSpacing: 0.4 }}>ASCÓMETRO</Text>
            <Animated.View style={{ transform: [{ rotate: rot }] }}>
              <Icon name="chapa" size={64} color={DIAMOND} strokeWidth={1.6} />
            </Animated.View>
            <Text style={{ color: c.text, fontSize: 40, fontWeight: '800', fontFamily: titleFont, letterSpacing: -1 }}>{`+${formatPts(pts)}`}</Text>
            <Text style={{ color: c.textSecondary, fontSize: 14, fontWeight: '700', marginTop: -8 }}>chapas</Text>
            <Text style={{ color: c.text, fontSize: 22, fontWeight: '800', textAlign: 'center', lineHeight: 28, fontFamily: titleFont }}>{top.card.name}</Text>
            <View style={{ backgroundColor: cc + '2A', borderRadius: 999, paddingHorizontal: 11, paddingVertical: 3 }}>
              <Text style={{ color: cc, fontSize: 12.5, fontWeight: '700' }}>{top.card.category}</Text>
            </View>
            <Text style={{ color: c.textSecondary, fontSize: 16, lineHeight: 22, textAlign: 'center' }}>{lineFor(top)}</Text>
            {rankUp ? (
              <View style={{ alignSelf: 'stretch', backgroundColor: DIAMOND + '22', borderRadius: 18, padding: 12, gap: 3, marginTop: 4 }}>
                <Text style={{ color: DIAMOND, fontSize: 12.5, fontWeight: '800' }}>¡SUBES DE RANGO!</Text>
                <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
                  <RankBadge icon={rankUp.icon} />
                  <Text style={{ color: c.text, fontSize: 16, fontWeight: '800', lineHeight: 21, flex: 1 }}>{`Has alcanzado al ilustre ${rankUp.title}`}</Text>
                </View>
                <Text style={{ color: c.textSecondary, fontSize: 14, lineHeight: 19 }}>{rankUp.line}</Text>
              </View>
            ) : null}
            <Text style={{ color: c.textTertiary, fontSize: 12.5, lineHeight: 15, textAlign: 'center', marginTop: 4 }}>{`⚠️ ${ASCO_WARNING_SHORT}`}</Text>
            {extra > 0 ? (
              <Pressable
                onPress={() => {
                  onOpenSummary?.();
                  close();
                }}
                accessibilityRole="button"
                style={{ marginTop: 4, paddingVertical: 8, paddingHorizontal: 16, borderRadius: 999, backgroundColor: DIAMOND + '26', borderWidth: 1, borderColor: DIAMOND + '88' }}
              >
                <Text style={{ color: DIAMOND, fontSize: 14, fontWeight: '800' }}>{`Ver ${extra === 1 ? 'la otra tarjeta' : `las otras ${extra} tarjetas`} en Resumen`}</Text>
              </Pressable>
            ) : null}
          </Glass>
        </Pressable>
      </Animated.View>
    </View>
  );
}
