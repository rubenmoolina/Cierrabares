// Convierte la exportación web de Expo (dist/) en una app instalable (PWA):
// añade el manifiesto, los iconos de iPhone, el modo "pantalla completa" y el service worker.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const file = 'dist/index.html';
if (!existsSync(file)) {
  console.error('No existe dist/index.html. Ejecuta antes: npx expo export --platform web');
  process.exit(1);
}

let html = readFileSync(file, 'utf8');

const head = `
    <meta name="theme-color" content="#EEF0F6" media="(prefers-color-scheme: light)" />
    <meta name="theme-color" content="#08080D" media="(prefers-color-scheme: dark)" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="Cierrabares" />
    <meta name="description" content="Apunta lo que bebes y mira tus números: cuánto, cuándo y de qué. Gratis, sin cuentas y con tus datos solo en tu móvil." />
    <meta property="og:title" content="Cierrabares" />
    <meta property="og:description" content="Apunta lo que bebes y mira tus números: cuánto, cuándo y de qué. Gratis, sin cuentas y con tus datos solo en tu móvil." />
    <link rel="manifest" href="./manifest.json" />
    <link rel="apple-touch-icon" href="./apple-touch-icon.png" />
    <style>
      html,body{background:#EEF0F6;overscroll-behavior:none;height:100%;margin:0}
      @media (prefers-color-scheme:dark){html,body{background:#08080D}}
      /* La raíz ocupa toda la ventana. */
      #root{position:fixed;top:0;left:0;right:0;bottom:0;height:auto!important}
      /* iOS (app instalada, barra translúcida): al abrir, la altura disponible llega una barra de estado
         más corta que la pantalla y deja una franja sin pintar abajo. 100vh sí es la pantalla completa. */
      /* Solo iPhone/iPad (-webkit-touch-callout solo existe en iOS). En Android la raíz se ajusta sola a la zona
         visible: forzar 100vh o la altura de la pantalla la deja por debajo de la barra de botones. */
      @media (display-mode: standalone){
        @supports (-webkit-touch-callout: none){
          html,body{height:100vh}
          #root{bottom:auto;height:100vh!important}
        }
      }
      /* Si además el script mide algo mayor, manda esa medida. */
      html[style*="--app-h"] #root{bottom:auto;height:var(--app-h)!important}
    </style>
    <script>
      (function(){
        var standalone = window.navigator.standalone || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
        // Este ajuste es solo para iOS. En Android hacía la app más alta que la zona visible (tapaba el menú y cortaba botones).
        var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        if(!standalone || !ios) return;
        var probe;
        function vh(){
          if(!probe){ probe=document.createElement('div'); probe.style.cssText='position:fixed;left:0;top:0;width:0;height:100vh;visibility:hidden;pointer-events:none'; document.documentElement.appendChild(probe); }
          return probe.offsetHeight;
        }
        function fit(){
          var portrait = window.innerHeight >= window.innerWidth;
          var h = Math.max(window.innerHeight, vh(), portrait ? window.screen.height : 0);
          document.documentElement.style.setProperty('--app-h', h + 'px');
        }
        fit();
        // iOS corrige su medida unos instantes después de abrir: se vuelve a medir varias veces.
        [100,300,600,1000,1800,3000].forEach(function(t){ setTimeout(fit,t); });
        window.addEventListener('resize', fit);
        window.addEventListener('pageshow', fit);
        document.addEventListener('visibilitychange', function(){ if(!document.hidden) fit(); });
        window.addEventListener('orientationchange', function(){ setTimeout(fit, 300); });
      })();
    </script>
`;

// viewport-fit=cover permite pintar bajo la zona del notch; los márgenes los gestiona la app con env().
html = html.replace(/<meta name="viewport"[^>]*>/, '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />');
if (!html.includes('rel="manifest"')) html = html.replace('</head>', `${head}  </head>`);
html = html.replace(/<html lang="[^"]*"/, '<html lang="es"');
if (!html.includes('lang="es"')) html = html.replace('<html', '<html lang="es"');
html = html.replace(/<title>[^<]*<\/title>/, '<title>Cierrabares</title>');

const sw = `<script>if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('./sw.js').catch(function(){});});}</script>`;
if (!html.includes('serviceWorker')) html = html.replace('</body>', `${sw}</body>`);

writeFileSync(file, html);
console.log('dist/index.html listo como PWA.');
