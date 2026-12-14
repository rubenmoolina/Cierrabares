import React, { useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import { VersionFooter } from '../components/Diagnostics';
import { Icon } from '../components/Icon';
import { Button, Group, Row, Screen, Segmented, TextArea } from '../components/ui';
import { ASCO_LEVELS, ASCO_WARNING } from '../asco';
import type { Settings } from '../storage';
import { mergeImported, parseCsv, toCsv } from '../csv';
import { dateToStr } from '../dates';
import { confirmAsync, notify } from '../dialog';
import { exportCsv } from '../exportFile';
import { notificationsSupported } from '../notifications';
import { useTheme } from '../theme';
import { diamondText } from '../components/Asco';
import type { Drink } from '../types';

interface Props {
  drinks: Drink[];
  notificationsOn: boolean;
  settings: Settings;
  onSettings: (patch: Partial<Settings>) => void;
  onToggleNotifications: (on: boolean) => Promise<boolean>;
  onImport: (drinks: Drink[]) => void;
  onClear: () => void;
}

export default function SettingsScreen({ drinks, notificationsOn, settings, onSettings, onToggleNotifications, onImport, onClear }: Props) {
  const { c, isDark } = useTheme();
  const [importOpen, setImportOpen] = useState(false);
  const [abuela, setAbuela] = useState(false);
  const [text, setText] = useState('');
  const [result, setResult] = useState<{ text: string; ok: boolean } | null>(null);

  async function doExport() {
    if (drinks.length === 0) {
      notify('Nada que exportar', 'Todavía no has añadido ninguna bebida.');
      return;
    }
    await exportCsv(toCsv(drinks), `cierrabares-${dateToStr(new Date())}.csv`);
  }

  function doImport() {
    const { drinks: parsed, errors } = parseCsv(text);
    if (parsed.length === 0) {
      setResult({ text: errors[0] ?? 'No he encontrado bebidas en el texto.', ok: false });
      return;
    }
    const { fresh, skipped } = mergeImported(drinks, parsed);
    setText('');
    const ignored = errors.length ? ` (${errors.length} líneas ignoradas)` : '';
    if (fresh.length === 0) {
      setResult({ text: `No hay nada nuevo: las ${skipped} bebidas ya estaban en la app.${ignored}`, ok: true });
      return;
    }
    onImport(fresh);
    const had = skipped > 0 ? ` ${skipped} ya estaban y no se han repetido.` : '';
    setResult({ text: `Importadas ${fresh.length} bebidas nuevas.${had}${ignored}`, ok: true });
  }

  async function doClear() {
    if (await confirmAsync('Borrar todo', 'Se borrarán todas las bebidas de este dispositivo. No se puede deshacer.', 'Borrar todo')) onClear();
  }

  return (
    <Screen title="Ajustes">
      <Group
        header="Avisos"
        footer={
          notificationsSupported
            ? 'Te avisamos los lunes (semana), el día 1 (mes) y el 31 de diciembre (recap del año). Al abrir la app también verás un aviso cuando haya un resumen nuevo.'
            : 'Los avisos del móvil están en la app de Android y de iPhone. En la versión web verás un aviso dentro de la app cuando haya un resumen nuevo.'
        }
      >
        <Row
          icon="bell"
          title="Avisos de resumen"
          subtitle={notificationsSupported ? 'Semanal, mensual y recap anual' : 'No disponible en la web'}
          right={
            <Switch
              value={notificationsOn}
              disabled={!notificationsSupported}
              onValueChange={(v) => void onToggleNotifications(v)}
              trackColor={{ true: c.ok }}
            />
          }
        />
      </Group>

      <Group footer="Un golpecito al pulsar, al guardar una bebida y al sacar una chapa. En iPhone depende de la versión de Safari (17.4 o más); en Android funciona siempre.">
        <Row
          icon="sparkle"
          title="Vibración"
          subtitle={settings.haptics ? 'Activada' : 'Apagada'}
          right={<Switch value={settings.haptics} onValueChange={(v) => onSettings({ haptics: v })} trackColor={{ true: c.ok }} />}
        />
      </Group>

      <Group
        header="Ascómetro"
        footer="Tarjetas con mote, chapas y una frase por cada hazaña de la noche (10 cervezas, 5 cubatas, litronas…). No premia: te pone a caldo. Apágalo si prefieres una app seria."
      >
        <Row
          icon="chapa"
          iconColor="#F5B83D"
          title="Ascómetro"
          subtitle={settings.asco ? 'Avisos con tarjetas, puntos y frases' : 'Apagado: sin avisos ni tarjetas'}
          right={<Switch value={settings.asco} onValueChange={(v) => onSettings({ asco: v })} trackColor={{ true: c.ok }} />}
        />
        {settings.asco && (
          <View style={{ padding: 14, gap: 8 }}>
            <Text style={{ color: c.textSecondary, fontSize: 14, fontWeight: '600' }}>Intensidad de las frases</Text>
            <Segmented options={ASCO_LEVELS} value={settings.ascoLevel} onChange={(k) => onSettings({ ascoLevel: k as Settings['ascoLevel'] })} />
          </View>
        )}
      </Group>

      {settings.asco && (
        <Pressable onPress={() => setAbuela((v) => !v)} accessibilityRole="button" accessibilityLabel="Aviso de tu abuela" style={{ marginHorizontal: 4, marginBottom: 18, marginTop: -6, backgroundColor: 'rgba(245,184,61,0.16)', borderColor: '#F5B83D', borderWidth: 1.5, borderRadius: 18, padding: 14, gap: 4 }}>
          <Text style={{ color: diamondText(isDark), fontSize: 13, fontWeight: '800' }}>{abuela ? '👵 TU ABUELA, OTRA VEZ' : '⚠️ AVISO DE TU ABUELA'}</Text>
          <Text style={{ color: c.text, fontSize: 14.5, lineHeight: 20, fontWeight: '600' }}>{abuela ? 'Anda, ve a dormir. Y bebe agua, que luego dices que no te lo he dicho.' : ASCO_WARNING}</Text>
        </Pressable>
      )}

      <Group header="Resumen" footer="Una noche va de las 6:00 a las 6:00: la madrugada del domingo cuenta en la noche del sábado.">
        <View style={{ padding: 14, gap: 8 }}>
          <Text style={{ color: c.textSecondary, fontSize: 14, fontWeight: '600' }}>El fin de semana empieza el</Text>
          <Segmented options={[{ key: '4', label: 'Viernes' }, { key: '5', label: 'Sábado' }]} value={String(settings.weekendStart)} onChange={(k) => onSettings({ weekendStart: k === '5' ? 5 : 4 })} />
        </View>
      </Group>

      <Group header="Tus datos" footer="Todo se guarda solo en este dispositivo. Exporta de vez en cuando para no perderlo si cambias de móvil o borras los datos del navegador.">
        <View style={{ flexDirection: 'row', gap: 12, padding: 14, backgroundColor: c.accent + '18' }}>
          <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="sparkle" size={22} color="#fff" strokeWidth={1.9} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.text, fontSize: 16, fontWeight: '700' }}>Exporta y pregunta a tu IA</Text>
            <Text style={{ color: c.textSecondary, fontSize: 14, lineHeight: 19, marginTop: 2 }}>
              Una copia en CSV con todas tus bebidas: pásasela a tu IA de confianza para sacar métricas y hacerle preguntas sobre tus hábitos. Sirve también como copia de seguridad.
            </Text>
            <Pressable
              onPress={doExport}
              accessibilityRole="button"
              style={({ pressed }) => ({ alignSelf: 'flex-start', backgroundColor: c.accent, paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999, marginTop: 10, transform: [{ scale: pressed ? 0.95 : 1 }] })}
            >
              <Text style={{ color: '#fff', fontSize: 14.5, fontWeight: '700' }}>{`Exportar copia (CSV · ${drinks.length})`}</Text>
            </Pressable>
          </View>
        </View>
        <Row icon="upload" title="Importar copia" subtitle="Recupera una copia CSV" onPress={() => setImportOpen((o) => !o)} chevron />
        <Row icon="trash" title="Borrar todas las bebidas" destructive onPress={drinks.length ? doClear : undefined} />
      </Group>

      {importOpen && (
        <Group header="Pega aquí el CSV exportado">
          <TextArea value={text} onChangeText={setText} autoCapitalize="none" placeholder="fecha,tipo,marca,referencia,…" />
          <View style={{ padding: 14, gap: 10 }}>
            {result ? <Text style={{ color: result.ok ? c.ok : c.danger, fontSize: 14 }}>{result.text}</Text> : null}
            <Button label="Importar" kind="tinted" disabled={!text.trim()} onPress={doImport} />
          </View>
        </Group>
      )}

      <VersionFooter />
    </Screen>
  );
}
