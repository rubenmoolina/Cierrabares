// Lo justo que usa la web de react-dom, sin añadir otro paquete.
declare module 'react-dom' {
  export function createPortal(children: import('react').ReactNode, container: Element): import('react').ReactPortal;
  export function flushSync<T>(fn: () => T): T;
}
