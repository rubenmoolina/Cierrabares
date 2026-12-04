import React, { useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { Button, Group, Row, Screen, TextArea } from '../components/ui';
import { parseCsv, toCsv } from '../csv';
import { dateToStr } from '../dates';
import { confirmAsync, notify } from '../dialog';
import { exportCsv } from '../exportFile';
import { notificationsSupported } from '../notifications';
import { useTheme } from '../theme';
import type { Drink } from '../types';

interface Props {
  drinks: Drink[];
  notificationsOn: boolean;
  onToggleNotifications: (on: boolean) => Promise<boolean>;
  onImport: (drinks: Drink[]) => void;
  onClear: () => void;
}

export default function SettingsScreen({ drinks, notificationsOn, onToggleNotifications, onImport, onClear }: Props) {
  const { c } = useTheme();
  const [importOpen, setImportOpen] = useState(false);
  const [text, setText] = useState('');
  const [result, setResult] = useState<{ text: string; ok: boolean } | null>(null);

  async function doExport() {
    if (drinks.length === 0) {
      notify('Nada que exportar', 'Todavía no has añadido ninguna bebida.');
      return;
    }
    await exportCsv(toCsv(drinks), `cuenta-copas-${dateToStr(new Date())}.csv`);
  }

  function doImport() {
    const { drinks: parsed, errors } = parseCsv(text);
    if (parsed.length === 0) {
      setResult({ text: errors[0] ?? 'No he encontrado bebidas en el texto.', ok: false });
      return;
    }
    onImport(parsed);
    setText('');
    const extra = errors.length ? ` (${errors.length} líneas ignoradas)` : '';
    setResult({ text: `Importadas ${parsed.length} bebidas.${extra}`, ok: true });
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
            ? 'Te avisamos los lunes (semana), el día 1 (mes) y el 31 de diciembre (rewind del año). Al abrir la app también verás un aviso cuando haya un resumen nuevo.'
            : 'Los avisos del móvil están en la app de Android y de iPhone. En la versión web verás un aviso dentro de la app cuando haya un resumen nuevo.'
        }
      >
        <Row
          icon="bell"
          title="Avisos de resumen"
          subtitle={notificationsSupported ? 'Semanal, mensual y rewind anual' : 'No disponible en la web'}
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

      <Group header="Tus datos" footer="Todo se guarda solo en este dispositivo. Exporta un CSV de vez en cuando para no perderlo si cambias de móvil o borras los datos del navegador.">
        <Row icon="download" title={`Exportar CSV (${drinks.length})`} onPress={doExport} chevron />
        <Row icon="upload" title="Importar desde CSV" onPress={() => setImportOpen((o) => !o)} chevron />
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

      <Group>
        <Row icon="trash" title="Borrar todas las bebidas" destructive onPress={drinks.length ? doClear : undefined} />
      </Group>

      <Text style={{ color: c.textTertiary, fontSize: 12, textAlign: 'center', marginTop: 4 }}>Cuenta Copas · v2.0</Text>
    </Screen>
  );
}
