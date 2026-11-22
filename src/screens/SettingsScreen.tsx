import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Button, Card, Field, Title } from '../components/ui';
import { parseCsv, toCsv } from '../csv';
import { dateToStr } from '../dates';
import { confirmAsync, notify } from '../dialog';
import { exportCsv } from '../exportFile';
import { colors } from '../theme';
import type { Drink } from '../types';

interface Props {
  drinks: Drink[];
  onImport: (drinks: Drink[]) => void;
  onClear: () => void;
}

export default function SettingsScreen({ drinks, onImport, onClear }: Props) {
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
    const extra = errors.length ? ` (${errors.length} líneas ignoradas: ${errors.slice(0, 2).join(' ')})` : '';
    setResult({ text: `Importadas ${parsed.length} bebidas.${extra}`, ok: true });
  }

  async function doClear() {
    if (await confirmAsync('Borrar todo', 'Se borrarán todas las bebidas de este dispositivo. No se puede deshacer.', 'Borrar todo')) {
      onClear();
    }
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Card>
        <Title>Copia de seguridad</Title>
        <Text style={{ color: colors.muted, fontSize: 14, lineHeight: 20, marginBottom: 14 }}>
          Tus datos se guardan solo en este dispositivo. Exporta un CSV de vez en cuando para no perderlos si cambias de móvil o borras los datos del navegador.
        </Text>
        <Button label={`Exportar CSV (${drinks.length})`} onPress={doExport} />
      </Card>

      <Card>
        <Title>Importar</Title>
        <Text style={{ color: colors.muted, fontSize: 14, lineHeight: 20, marginBottom: 12 }}>
          Pega aquí el contenido de un CSV exportado desde la app. Se añade a lo que ya tienes.
        </Text>
        <Field label="Contenido del CSV" value={text} onChangeText={setText} multiline autoCapitalize="none" placeholder="fecha,tipo,marca,variedad,…" />
        {result && <Text style={{ color: result.ok ? colors.ok : colors.danger, marginBottom: 12, fontSize: 14 }}>{result.text}</Text>}
        <Button label="Importar" kind="ghost" onPress={doImport} disabled={!text.trim()} />
      </Card>

      <Card>
        <Title>Zona peligrosa</Title>
        <Button label="Borrar todas las bebidas" kind="danger" onPress={doClear} disabled={drinks.length === 0} />
      </Card>

      <View style={{ alignItems: 'center', marginTop: 8 }}>
        <Text style={{ color: colors.muted, fontSize: 12 }}>Cuenta Copas · v1.0</Text>
      </View>
    </ScrollView>
  );
}
