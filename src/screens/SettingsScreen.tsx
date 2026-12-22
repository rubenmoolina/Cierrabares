import React, { useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import { VersionFooter } from '../components/Diagnostics';
import { Icon } from '../components/Icon';
import { Button, Group, Row, Screen, Segmented, TextArea } from '../components/ui';
import { ASCO_WARNING } from '../asco';
import type { Settings } from '../storage';
import { backupLine, unsavedDrinks } from '../backup';
import type { BackupState } from '../backup';
import { mergeImported, parseCsv } from '../csv';
import { confirmAsync } from '../dialog';
import { canPickFile, pickTextFile } from '../pickFile';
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
  backup: BackupState;
  /** Guarda una copia con el menú de compartir. */
  onExport: () => void;
  onImport: (drinks: Drink[]) => void;
  onClear: () => void;
}

export default function SettingsScreen({ drinks, notificationsOn, settings, onSettings, onToggleNotifications, backup, onExport, onImport, onClear }: Props) {
  const { c, isDark } = useTheme();
  const [importOpen, setImportOpen] = useState(false);
  const [abuela, setAbuela] = useState(false);
  const [text, setText] = useState('');
  const [result, setResult] = useState<{ text: string; ok: boolean } | null>(null);

  async function doPick() {
    try {
      const t = await pickTextFile();
      if (t !== null) doImport(t);
    } catch {
      setResult({ text: 'No he podido leer ese archivo. Prueba con otro o pega el texto.', ok: false });
    }
  }

  function doImport(text: string) {
    const { drinks: parsed, errors, blanked } = parseCsv(text);
    if (parsed.length === 0) {
      setResult({ text: errors[0] ?? 'No he encontrado bebidas en el texto.', ok: false });
      return;
    }
    const { fresh, skipped } = mergeImported(drinks, parsed);
    setText('');
    const ignored =
      (errors.length ? ` ${errors.length === 1 ? 'He ignorado 1 línea' : `He ignorado ${errors.length} líneas`}: ${errors[0]}` : '') +
      (blanked ? ` ${blanked === 1 ? 'He dejado en blanco 1 dato imposible' : `He dejado en blanco ${blanked} datos imposibles`}.` : '');
    if (fresh.length === 0) {
      setResult({ text: `No hay nada nuevo: ${skipped === 1 ? 'esa bebida ya estaba' : `las ${skipped} bebidas ya estaban`} en la app.${ignored}`, ok: true });
      return;
    }
    onImport(fresh);
    const had = skipped > 0 ? ` ${skipped === 1 ? '1 ya estaba y no se ha repetido' : `${skipped} ya estaban y no se han repetido`}.` : '';
    setResult({ text: `${fresh.length === 1 ? 'Importada 1 bebida nueva' : `Importadas ${fresh.length} bebidas nuevas`}.${had}${ignored}`, ok: true });
  }

  async function doClear() {
    if (await confirmAsync('Borrar todo', 'Se borrarán todas las bebidas de este dispositivo. No se puede deshacer.', 'Borrar todo')) onClear();
  }

  return (
    <Screen title="Ajustes">
      <Group header="Resumen" footer="Una noche va de las 6:00 a las 6:00: la madrugada del domingo cuenta en la noche del sábado.">
        <View style={{ padding: 14, gap: 8 }}>
          <Text style={{ color: c.textSecondary, fontSize: 14, fontWeight: '600' }}>El fin de semana empieza el</Text>
          <Segmented options={[{ key: '4', label: 'Viernes' }, { key: '5', label: 'Sábado' }]} value={String(settings.weekendStart)} onChange={(k) => onSettings({ weekendStart: k === '5' ? 5 : 4 })} />
        </View>
      </Group>

      <Group header="Opciones" footer={notificationsSupported ? 'Avisos: lunes (semana), día 1 (mes) y Nochebuena (recap del año). Estos dos ajustes son solo para la app de Android (APK).' : 'Estos dos ajustes son solo para la app de Android (APK): en la web del iPhone no funcionan.'}>
        <Row
          icon="bell"
          title="Avisos de resumen"
          subtitle={notificationsSupported ? 'Semanal, mensual y recap anual' : 'Solo en la app'}
          right={
            <Switch
              value={notificationsOn}
              disabled={!notificationsSupported}
              onValueChange={(v) => void onToggleNotifications(v)}
              trackColor={{ true: c.ok }}
            />
          }
        />
        <Row
          icon="vibrate"
          title="Vibración"
          subtitle="Vibra al guardar y al ganar una chapa"
          right={<Switch value={settings.haptics} onValueChange={(v) => onSettings({ haptics: v })} trackColor={{ true: c.ok }} />}
        />
      </Group>

      <Group header="Ascómetro">
        <Row
          icon="chapa"
          iconColor="#F5B83D"
          title="Ascómetro"
          subtitle={settings.asco ? 'Avisos con tarjetas, chapas y frases sin piedad' : 'Apagado: sin avisos ni tarjetas'}
          right={<Switch value={settings.asco} onValueChange={(v) => onSettings({ asco: v })} trackColor={{ true: c.ok }} />}
        />
      </Group>

      {settings.asco && (
        <Pressable onPress={() => setAbuela((v) => !v)} accessibilityRole="button" accessibilityLabel="Aviso de tu abuela" style={{ marginHorizontal: 4, marginBottom: 18, marginTop: -6, backgroundColor: 'rgba(245,184,61,0.16)', borderColor: '#F5B83D', borderWidth: 1.5, borderRadius: 18, padding: 14, gap: 4 }}>
          <Text style={{ color: diamondText(isDark), fontSize: 13, fontWeight: '800' }}>{abuela ? '👵 TU ABUELA, OTRA VEZ' : '⚠️ AVISO DE TU ABUELA'}</Text>
          <Text style={{ color: c.text, fontSize: 14.5, lineHeight: 20, fontWeight: '600' }}>{abuela ? 'Anda, ve a dormir. Y bebe agua, que luego dices que no te lo he dicho.' : ASCO_WARNING}</Text>
        </Pressable>
      )}

      <Text style={{ color: c.textSecondary, fontSize: 14, lineHeight: 19, marginHorizontal: 16, marginTop: settings.asco ? -8 : -14, marginBottom: 22 }}>
        Tarjetas con mote, chapas y una frase por cada hazaña de la noche (10 cervezas, 5 cubatas…). No premia: te pone a caldo. Apágalo si prefieres una app seria.
      </Text>

      <Group flush header="Tus datos" footer="Todo se guarda solo en este dispositivo. Exporta de vez en cuando para no perderlo si cambias de móvil o borras los datos del navegador.">
        <View style={{ flexDirection: 'row', gap: 12, padding: 14, backgroundColor: c.accent + '18' }}>
          <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="share" size={22} color="#fff" strokeWidth={1.9} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.text, fontSize: 16, fontWeight: '700' }}>Exporta y pregunta a tu IA</Text>
            <Text style={{ color: c.textSecondary, fontSize: 14, lineHeight: 19, marginTop: 2 }}>
              Una copia en CSV con todas tus bebidas: pásasela a tu IA de confianza para sacar métricas y hacerle preguntas sobre tus hábitos. Sirve también como copia de seguridad.
            </Text>
            <Pressable
              onPress={onExport}
              accessibilityRole="button"
              style={({ pressed }) => ({ alignSelf: 'flex-start', backgroundColor: c.accent, paddingHorizontal: 16, paddingVertical: 9, borderRadius: 999, marginTop: 10, transform: [{ scale: pressed ? 0.95 : 1 }] })}
            >
              <Text style={{ color: '#fff', fontSize: 14.5, fontWeight: '700' }}>{`Exportar copia (CSV · ${drinks.length})`}</Text>
            </Pressable>
            <Text style={{ color: unsavedDrinks(drinks, backup).length ? c.textSecondary : c.ok, fontSize: 14, lineHeight: 19, fontWeight: '600', marginTop: 10 }}>{backupLine(drinks, backup)}</Text>
          </View>
        </View>
        <Row icon="download" title="Importar copia" subtitle={canPickFile ? 'Elige el archivo de una copia para recuperar tus bebidas' : 'Pega el texto de una copia exportada para recuperar tus bebidas'} onPress={() => setImportOpen((o) => !o)} chevron />
        <Row icon="trash" title="Borrar todas las bebidas" destructive onPress={drinks.length ? doClear : undefined} />
      </Group>

      {importOpen && (
        <Group header={canPickFile ? 'Importar copia' : 'Pega aquí el CSV exportado'} footer="Lo que ya tengas en la app no se repite.">
          {canPickFile ? (
            <View style={{ padding: 14, gap: 10 }}>
              <Button label="Elegir archivo" onPress={() => void doPick()} />
              <Text style={{ color: c.textSecondary, fontSize: 14 }}>O pega aquí el texto de la copia:</Text>
            </View>
          ) : null}
          <TextArea value={text} onChangeText={setText} autoCapitalize="none" placeholder="fecha,tipo,marca,referencia,…" />
          <View style={{ padding: 14, gap: 10 }}>
            {result ? <Text style={{ color: result.ok ? c.ok : c.danger, fontSize: 14 }}>{result.text}</Text> : null}
            <Button label="Importar texto" kind="tinted" disabled={!text.trim()} onPress={() => doImport(text)} />
          </View>
        </Group>
      )}

      <VersionFooter />
    </Screen>
  );
}
