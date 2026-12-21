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
    <link rel="manifest" href="./manifest.json?v=6" />
    <link rel="apple-touch-icon" sizes="180x180" href="./cierrabares-cristal-180.png" />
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

// Pantalla de arranque: el logo se ve desde el primer instante (va dentro de la página, no espera al código).
// Cuando la app avisa de que está lista (window.__ccReady), el logo encoge un poco mientras deja paso a la app.
// Solo cambian la escala y la opacidad, que el móvil mueve sin esfuerzo (el zoom gigante de antes iba a tirones).
const logo = readFileSync('assets/design/splash.svg', 'utf8');
const splash = `
    <style>
      #cc-splash{position:fixed;left:0;top:0;width:100%;height:100vh;height:max(100vh,var(--app-h,0px));z-index:99999;background:radial-gradient(71.7% 53.8% at 97% 52.2%,rgba(124,74,224,.54),rgba(124,74,224,0)),radial-gradient(78.4% 47% at 3% 103.8%,rgba(47,111,208,.34),rgba(47,111,208,0)),#08080D;overflow:hidden;touch-action:none;will-change:opacity}
      #cc-zoom{position:absolute;left:50%;top:50%;width:min(74vw,340px);aspect-ratio:1;margin:0;translate:-50% -50%;transform-origin:50% 53.5%;will-change:transform,opacity}
      #cc-zoom svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;display:block}
      #cc-art{position:absolute;inset:0}
      /* De día: el fondo claro de la app y las líneas blancas del vaso en violeta, que en blanco no se verían. */
      @media (prefers-color-scheme:light){
        #cc-splash{background:radial-gradient(71.7% 53.8% at 97% 52.2%,rgba(124,74,224,.24),rgba(124,74,224,0)),radial-gradient(78.4% 47% at 3% 103.8%,rgba(47,111,208,.16),rgba(47,111,208,0)),#EEF0F6}
        #cc-art [stroke="#F5F5FA"]{stroke:#4B3AA8}
        #cc-hielos [stroke]{stroke:#8E84D6}
        #cc-art ellipse[mask]{opacity:.45}
        #cc-art [fill="#C9D2FF"]{fill:#fff;opacity:.6}
        #cc-vaso path[fill-opacity=".26"]{fill:#4B3AA8;fill-opacity:.16}
      }
      @media (prefers-reduced-motion:no-preference){#cc-art{animation:cc-in .2s ease-out both}}
      @keyframes cc-in{from{opacity:0}}
    </style>
    <div id="cc-splash" aria-hidden="true"><div id="cc-zoom"><div id="cc-art">${logo}</div></div></div>
    <script>
      (function(){
        var t0 = performance.now(), done = false, box = document.getElementById('cc-splash');
        function end(){ if(box){ box.remove(); box = null; } }
        function go(){
          if(done) return; done = true;
          var zoom = document.getElementById('cc-zoom');
          if(!zoom.animate || matchMedia('(prefers-reduced-motion: reduce)').matches){ end(); return; }
          box.style.pointerEvents = 'none';
          // Primero se va el logo y luego aparece la app: si coinciden, las letras se ven a través del vaso.
          zoom.animate([{ transform: 'scale(1)' }, { transform: 'scale(.82)' }], { duration: 340, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
          zoom.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 190, delay: 120, easing: 'ease-in', fill: 'forwards' });
          box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 270, delay: 250, easing: 'cubic-bezier(.3,0,.4,1)', fill: 'forwards' }).onfinish = end;
          setTimeout(end, 2500); // por si el navegador se deja la animación a medias
        }
        // Se deja ver el logo al menos unas décimas, aunque la app cargue antes.
        // Y se espera a que la letra de los títulos esté lista y el móvil haya acabado de cargar, para que no dé tirones.
        window.__ccReady = function(){
          var start = function(){ if(start.used) return; start.used = true; setTimeout(go, Math.max(60, 430 - (performance.now() - t0))); };
          if(document.fonts && document.fonts.ready) document.fonts.ready.then(start);
          setTimeout(start, 350);
        };
        setTimeout(go, 6000); // nunca se queda tapando la app
      })();
    </script>`;
if (!html.includes('cc-splash')) html = html.replace('<div id="root"></div>', () => `<div id="root"></div>${splash}`);
if (!html.includes('cc-splash')) throw new Error('No se ha podido poner la pantalla de arranque.');

writeFileSync(file, html);
console.log('dist/index.html listo como PWA.');
