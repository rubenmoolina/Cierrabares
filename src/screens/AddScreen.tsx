import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Button, Card, Chip, Field, Label, Stars, Title } from '../components/ui';
import { dayLabel, isValidDate, todayStr, yesterdayStr } from '../dates';
import { countBy, normalize } from '../stats';
import { colors } from '../theme';
import { DRINK_TYPES, SUGGESTED_VARIETIES, makeId, typeInfo } from '../types';
import type { Drink, DrinkType } from '../types';

interface Props {
  drinks: Drink[];
  /** Si no es null, el formulario edita esa bebida en lugar de crear una nueva. */
  editing: Drink | null;
  onSave: (drink: Drink) => void;
  onCancelEdit: () => void;
}

export default function AddScreen({ drinks, editing, onSave, onCancelEdit }: Props) {
  const [type, setType] = useState<DrinkType>('cerveza');
  const [brand, setBrand] = useState('');
  const [variety, setVariety] = useState('');
  const [abv, setAbv] = useState('');
  const [date, setDate] = useState(todayStr());
  const [place, setPlace] = useState('');
  const [rating, setRating] = useState<number | undefined>();
  const [notes, setNotes] = useState('');
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);

  // Al entrar en modo edición, rellenamos el formulario con la bebida elegida.
  useEffect(() => {
    if (editing) {
      setType(editing.type);
      setBrand(editing.brand);
      setVariety(editing.variety);
      setAbv(editing.abv === undefined ? '' : String(editing.abv));
      setDate(editing.date);
      setPlace(editing.place ?? '');
      setRating(editing.rating);
      setNotes(editing.notes ?? '');
      setMessage(null);
    } else {
      // Al salir del modo edición dejamos el formulario limpio.
      setBrand('');
      setVariety('');
      setAbv('');
      setRating(undefined);
      setNotes('');
      setPlace('');
      setDate(todayStr());
    }
  }, [editing]);

  // Sugerencias basadas en lo que ya has registrado de este tipo.
  const brandSuggestions = useMemo(() => {
    const typed = normalize(brand);
    return countBy(
      drinks.filter((d) => d.type === type),
      (d) => d.brand,
    )
      .filter((c) => normalize(c.name) !== typed && normalize(c.name).includes(typed))
      .slice(0, 6);
  }, [drinks, type, brand]);

  const varietySuggestions = useMemo(() => {
    const typed = normalize(variety);
    const ofBrand = brand.trim()
      ? drinks.filter((d) => d.type === type && normalize(d.brand) === normalize(brand))
      : [];
    const history = [
      ...countBy(ofBrand, (d) => d.variety),
      ...countBy(
        drinks.filter((d) => d.type === type),
        (d) => d.variety,
      ),
    ].map((c) => c.name);
    const merged = [...history, ...SUGGESTED_VARIETIES[type]];
    const seen = new Set<string>();
    return merged
      .filter((v) => {
        const k = normalize(v);
        if (seen.has(k) || k === typed || !k.includes(typed)) return false;
        seen.add(k);
        return true;
      })
      .slice(0, 8);
  }, [drinks, type, brand, variety]);

  function reset() {
    setBrand('');
    setVariety('');
    setAbv('');
    setRating(undefined);
    setNotes('');
  }

  function submit() {
    if (!brand.trim() && !variety.trim()) {
      setMessage({ text: 'Escribe al menos la marca o la variedad.', ok: false });
      return;
    }
    if (!isValidDate(date)) {
      setMessage({ text: 'La fecha debe tener formato AAAA-MM-DD, por ejemplo 2026-11-22.', ok: false });
      return;
    }
    const abvNum = abv.trim() === '' ? undefined : parseFloat(abv.replace(',', '.'));
    if (abvNum !== undefined && (!Number.isFinite(abvNum) || abvNum < 0 || abvNum > 100)) {
      setMessage({ text: 'La graduación debe ser un número entre 0 y 100.', ok: false });
      return;
    }
    const drink: Drink = {
      id: editing?.id ?? makeId(),
      createdAt: editing?.createdAt ?? Date.now(),
      type,
      brand: brand.trim(),
      variety: variety.trim(),
      abv: abvNum,
      rating,
      place: place.trim() || undefined,
      notes: notes.trim() || undefined,
      date,
    };
    onSave(drink);
    if (editing) return; // el padre cambia de pestaña
    const name = [drink.brand, drink.variety].filter(Boolean).join(' · ');
    setMessage({ text: `${typeInfo(type).emoji} Añadida: ${name}`, ok: true });
    reset();
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
      <Card>
        <Title>{editing ? 'Editar bebida' : 'Añadir bebida'}</Title>

        <Label>Tipo</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 6 }}>
          {DRINK_TYPES.map((t) => (
            <Chip key={t.key} label={`${t.emoji} ${t.label}`} active={type === t.key} onPress={() => setType(t.key)} />
          ))}
        </View>

        <Field label="Marca / bodega" value={brand} onChangeText={setBrand} placeholder="Estrella Galicia, Protos, Bacardí…" />
        {brandSuggestions.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: -6, marginBottom: 10 }}>
            {brandSuggestions.map((s) => (
              <Chip key={s.name} label={s.name} onPress={() => setBrand(s.name)} />
            ))}
          </View>
        )}

        <Field label="Variedad" value={variety} onChangeText={setVariety} placeholder="IPA, Tempranillo, Mojito…" />
        {varietySuggestions.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: -6, marginBottom: 10 }}>
            {varietySuggestions.map((s) => (
              <Chip key={s} label={s} onPress={() => setVariety(s)} />
            ))}
          </View>
        )}

        <Field
          label="Graduación (% vol., opcional)"
          value={abv}
          onChangeText={setAbv}
          keyboardType="decimal-pad"
          placeholder="5,4"
        />

        <Field label="Fecha (AAAA-MM-DD)" value={date} onChangeText={setDate} placeholder="2026-11-22" autoCapitalize="none" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: -6, marginBottom: 10 }}>
          <Chip label="Hoy" active={date === todayStr()} onPress={() => setDate(todayStr())} />
          <Chip label="Ayer" active={date === yesterdayStr()} onPress={() => setDate(yesterdayStr())} />
          {isValidDate(date) && <Text style={{ color: colors.muted, alignSelf: 'center' }}>{dayLabel(date)}</Text>}
        </View>

        <Field label="Lugar (opcional)" value={place} onChangeText={setPlace} placeholder="Bar, casa de Marta…" />

        <Label>Valoración (opcional)</Label>
        <View style={{ marginBottom: 14 }}>
          <Stars value={rating} onChange={setRating} />
        </View>

        <Field label="Notas (opcional)" value={notes} onChangeText={setNotes} multiline placeholder="Sabor, con quién, ocasión…" />

        {message && (
          <Text style={{ color: message.ok ? colors.ok : colors.danger, marginBottom: 12, fontSize: 14 }}>{message.text}</Text>
        )}

        <Button label={editing ? 'Guardar cambios' : 'Añadir'} onPress={submit} />
        {editing && (
          <View style={{ marginTop: 10 }}>
            <Button label="Cancelar edición" kind="ghost" onPress={onCancelEdit} />
          </View>
        )}
      </Card>
    </ScrollView>
  );
}
