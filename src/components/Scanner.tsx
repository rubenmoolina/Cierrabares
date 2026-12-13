import { useInsets } from '../insets';
import React, { useEffect, useRef, useState } from 'react';
import { Modal, Platform, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Button } from './ui';
import { Icon } from './Icon';
import { Pressable } from 'react-native';

/** En la web hace falta acceso a la cámara. */
export const canScan: boolean =
  Platform.OS !== 'web' || (typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia);

/** Chrome en Android trae lector propio. Safari de iPhone no: ahí lee la librería de cámara (polyfill). */
const hasNativeDetector = Platform.OS === 'web' && typeof window !== 'undefined' && 'BarcodeDetector' in window;

function Frame({ hint }: { hint: string }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
      <View style={{ width: '78%', height: 150, borderRadius: 22, borderWidth: 3, borderColor: 'rgba(255,255,255,0.9)' }} />
      <Text style={{ color: '#fff', fontSize: 15, marginTop: 18, textAlign: 'center', paddingHorizontal: 30 }}>{hint}</Text>
      <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 13, marginTop: 6, textAlign: 'center', paddingHorizontal: 30 }}>
        Si no lo lee, ciérralo y escribe el código a mano.
      </Text>
    </View>
  );
}

function NativeCamera({ onDetected }: { onDetected: (code: string) => void }) {
  const [perm, request] = useCameraPermissions();
  const done = useRef(false);
  if (!perm) return null;
  if (!perm.granted) {
    return (
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', padding: 30, gap: 16 }]}>
        <Text style={{ color: '#fff', fontSize: 16, textAlign: 'center' }}>Necesito la cámara para leer el código de barras.</Text>
        <Button label="Permitir cámara" onPress={() => void request()} />
      </View>
    );
  }
  return (
    <>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
        onBarcodeScanned={(r) => {
          if (done.current) return;
          done.current = true;
          onDetected(r.data);
        }}
      />
      <Frame hint="Apunta al código de barras de la lata o la botella" />
    </>
  );
}

function WebCamera({ onDetected, onFail }: { onDetected: (code: string) => void; onFail: () => void }) {
  const videoRef = useRef<any>(null);
  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setInterval> | null = null;
    let stopped = false;
    (async () => {
      try {
        const Detector = (window as any).BarcodeDetector;
        const detector = new Detector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (stopped || !videoRef.current) return;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        timer = setInterval(async () => {
          try {
            const codes = await detector.detect(videoRef.current);
            if (codes[0]?.rawValue) {
              if (timer) clearInterval(timer);
              onDetected(codes[0].rawValue);
            }
          } catch {
            // Un fotograma sin código no es un error.
          }
        }, 350);
      } catch {
        onFail();
      }
    })();
    return () => {
      stopped = true;
      if (timer) clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      {React.createElement('video', {
        ref: videoRef,
        playsInline: true,
        muted: true,
        style: { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' },
      })}
      <Frame hint="Apunta al código de barras de la lata o la botella" />
    </>
  );
}

/** Pantalla completa con la cámara. Llama a onDetected con el código leído. */
export function Scanner({ open, onClose, onDetected }: { open: boolean; onClose: () => void; onDetected: (code: string) => void }) {
  const { pt } = useInsets();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (open) setFailed(false);
  }, [open]);
  return (
    <Modal visible={open} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        {failed ? (
          <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', padding: 30 }]}>
            <Text style={{ color: '#fff', fontSize: 16, textAlign: 'center' }}>
              No he podido abrir la cámara. Revisa el permiso o escribe el código a mano.
            </Text>
          </View>
        ) : hasNativeDetector ? (
          <WebCamera onDetected={onDetected} onFail={() => setFailed(true)} />
        ) : (
          <NativeCamera onDetected={onDetected} />
        )}
        <Pressable
          onPress={onClose}
          accessibilityLabel="Cerrar escáner"
          style={{ position: 'absolute', top: pt(10) as any, right: 18, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon name="x" size={22} color="#fff" />
        </Pressable>
      </View>
    </Modal>
  );
}
