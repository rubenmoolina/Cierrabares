import React, { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { VersionFooter } from '../components/Diagnostics';
import { Icon } from '../components/Icon';
import { Toggle } from '../components/Toggle';
import { Button, Fold, Group, Row, Screen, Segmented, TextArea } from '../components/ui';
import { ASCO_WARNING } from '../asco';
import type { Settings } from '../storage';
import { backupLine, unsavedDrinks } from '../backup';
import type { BackupState } from '../backup';
import { importReport } from '../importReport';
import type { ImportReport } from '../importReport';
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
  /** Resultado de importar una copia: guarda lo nuevo y lo cuenta en un aviso. */
  onImported: (r: ImportReport) => void;
  onClear: () => void;
}

/** En iPhone solo puede vibrar lo que nace de un toque: las chapas salen solas. */
const tapOnly = Platform.OS === 'web' && typeof navigator !== 'undefined' && typeof navigator.vibrate !== 'function';

export default function SettingsScreen({ drinks, notificationsOn, settings, onSettings, onToggleNotifications, backup, onExport, onImported, onClear }: Props) {
  const { c, isDark } = useTheme();
  const [importOpen, setImportOpen] = useState(false);
  const [abuela, setAbuela] = useState(false);
  const [text, setText] = useState('');
  const [paste, setPaste] = useState(!canPickFile);

  async function doPick() {
    try {
      const t = await pickTextFile();
      if (t !== null) doImport(t);
    } catch {
      onImported({ kind: 'bad', title: 'No he podido abrir ese archivo', text: 'Prueba con otro, o pega el texto de la copia.', notes: [], fresh: [] });
    }
  }

  function doImport(input: string) {
    const r = importReport(drinks, input);
    onImported(r);
    // Si no ha entrado nada, el panel sigue abierto para probar con otra copia.
    if (r.kind === 'bad') return;
    setText('');
    setPaste(!canPickFile);
    setImportOpen(false);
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

      <Group header="Opciones" footer={notificationsSupported ? 'Avisos: lunes (semana), día 1 (mes) y Nochebuena (recap del año).' : undefined}>
        <Row
          icon="bell"
          title="Avisos de resumen"
          subtitle={notificationsSupported ? 'Semanal, mensual y recap anual' : 'Solo en APK'}
          right={
            <Toggle label="Avisos de resumen" value={notificationsOn} disabled={!notificationsSupported} onValueChange={(v) => void onToggleNotifications(v)} />
          }
        />
        <Row
          icon="vibrate"
          title="Vibración"
          subtitle={tapOnly ? 'Al añadir y repetir (chapas: APK)' : 'Al añadir, repetir y ganar chapas'}
          right={<Toggle label="Vibración" value={settings.haptics} onValueChange={(v) => onSettings({ haptics: v })} />}
        />
      </Group>

      <Group header="Ascómetro">
        <Row
          icon="chapa"
          iconColor="#F5B83D"
          title="Ascómetro"
          subtitle={settings.asco ? 'Avisos con tarjetas, chapas y frases sin piedad' : 'Apagado: sin avisos ni tarjetas'}
          right={<Toggle label="Ascómetro" value={settings.asco} onValueChange={(v) => onSettings({ asco: v })} />}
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
        <Row icon="download" title="Importar copia" subtitle={canPickFile ? 'Elige el archivo de una copia para recuperar tus bebidas' : 'Pega el texto de una copia exportada para recuperar tus bebidas'} onPress={() => setImportOpen((o) => !o)} chevron open={importOpen} />
        <Row icon="trash" title="Borrar todas las bebidas" destructive onPress={drinks.length ? doClear : undefined} />
      </Group>

      <Fold open={importOpen}>
        <Group header="Importar copia" footer="No se borra nada de lo que tienes, y lo repetido no entra dos veces.">
          <View style={{ padding: 14, gap: 12 }}>
            {canPickFile ? <Button label="Elegir archivo" onPress={() => void doPick()} /> : null}
            {paste ? null : (
              <Pressable onPress={() => setPaste(true)} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'center', paddingVertical: 4 }}>
                <Text style={{ color: c.accentText, fontSize: 15, fontWeight: '600' }}>Prefiero pegar el texto</Text>
              </Pressable>
            )}
          </View>
          {paste ? <TextArea value={text} onChangeText={setText} autoCapitalize="none" placeholder="Pega aquí el texto de la copia" /> : null}
          {paste ? (
            <View style={{ padding: 14 }}>
              <Button label="Importar texto" kind="tinted" disabled={!text.trim()} onPress={() => doImport(text)} />
            </View>
          ) : null}
        </Group>
      </Fold>

      <VersionFooter />
    </Screen>
  );
}
