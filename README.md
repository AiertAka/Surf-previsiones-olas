# Surf previsiones olas

Modelos de previsión de surf para cuatro spots de Bizkaia (**Lekeitio, Laga (Peñón y La Sponga) y Mundaka**), más
**Ogella** como spot de prueba para comprobar cómo se añade uno nuevo, y una mini web demo. El objetivo es que el mismo método sirva después para cualquier otro spot.

## La idea

Las previsiones habituales, como Windguru, muestran la ola **en mar abierto**: no saben que Lekeitio está
protegida por la isla de San Nicolás y el cabo, y que con un swell del oeste entra mucho menos ola que en
Laga. Este proyecto añade esa pieza que falta. Cada spot tiene una **ventana de exposición**, el rango de
direcciones de swell que le entran de lleno, y fuera de ella la ola se atenúa según la dirección, el
periodo y la marea. La fórmula es común para todos los spots y solo cambian los parámetros de cada uno
(`config/spots.json`), así que añadir un spot nuevo consiste en describirlo.

Los datos ya respaldan la idea. Con el mismo mar, Lekeitio recibe solo un 40 % de la ola de Laga cuando el
swell viene del oeste-noroeste, un 60 % con noroeste y un 90 % con norte (notebook 02).

En [docs/comparativa_modelos_prevision.md](docs/comparativa_modelos_prevision.md) se explica cómo predicen
Windguru, Surfline y Puertos del Estado y dónde encaja este proyecto.

## Fuentes de datos

| Dato | Fuente | Periodo | Clave |
|---|---|---|---|
| Oleaje horario (altura, periodo, dirección, swell y mar de viento) | Copernicus Marine, reanálisis `IBI_MULTIYEAR_WAV_005_006` (malla de ~3 km) | 2015-2025 | Cuenta gratuita de Copernicus |
| Viento horario | Open-Meteo Historical API (reanálisis) | 2015-2025 | No |
| Oleaje del Atlántico (4 puntos, a 250-1.850 km) | Open-Meteo Marine API, reanálisis ERA5 de oleaje del ECMWF (malla de 0,5°) | 2015-2025 | No |
| Previsión de oleaje | Copernicus `IBI_ANALYSISFORECAST_WAV_005_005` (o Météo-France MFWAM global vía Open-Meteo) | Próximos 7 días | Cuenta de Copernicus (o no) |
| Previsión de viento | Open-Meteo Forecast API | Próximos 7 días | No |
| Boyas de oleaje | Copernicus `INSITU_IBI_PHYBGCWAV_DISCRETE_MYNRT_013_033` (Puertos del Estado, Météo-France) | Histórico y última hora | Cuenta de Copernicus |
| Marea | Mareógrafo de Bilbao de Puertos del Estado, con predicción armónica (UTide) | Medido 2023; calculado 2015-2026 | No |
| Viento medido en la costa | API de Euskalmet | Para validar | Claves de Euskalmet |

## Estructura

```
config/
  api_keys.example.json   plantilla de claves (la real, api_keys.json, NO se sube)
  spots.json              descripción y ventana de exposición de cada spot
  euskalmet/              claves de Euskalmet (NO se sube)
datos/
  originales/             datos tal como se descargan de cada fuente, sin tocar
  transformados/          datos limpios y unificados
docs/                     documentación (comparativa de modelos de previsión)
notebooks/                todo el trabajo, en notebooks explicados paso a paso
modelos/                  modelos entrenados
resultados/figuras/       gráficos que generan los notebooks
web/                      mini web local con la previsión (se abre con doble clic en index.html)
```

`datos/` y `modelos/` no se suben a GitHub porque pesan mucho y se regeneran ejecutando los notebooks.

## Notebooks

Se ejecutan en orden. Cada uno explica en texto qué hace cada paso y por qué.

| Notebook | Qué hace |
|---|---|
| `01_descarga_copernicus` | Descarga el oleaje horario 2015-2025 de Copernicus |
| `02_limpieza_analisis_copernicus` | Limpia el oleaje, elige el punto de malla de cada spot y lo analiza (rosas de swell, climatología, temporales, protección de Lekeitio) |
| `03_descarga_viento_marea_euskalmet` | Descarga el viento de Open-Meteo, un año de marea del mareógrafo de Bilbao y prepara el acceso a Euskalmet |
| `04_union_oleaje_viento_marea` | Calcula la marea de cualquier fecha, clasifica el viento según cada playa y lo une todo en una tabla |
| `05_calibrar_ventanas_exposicion` | Mide con datos qué fracción del swell de mar abierto llega a cada spot según su dirección y ajusta su ventana de exposición |
| `06_altura_rompiente_y_nota` | Calcula el swell que llega a cada spot, la altura de la ola al romper y una nota de 1 a 5 con reglas por spot, y la compara con una previsión sin protección ni marea |
| `07_modelos_aprendizaje_automatico` | Entrena y compara modelos de scikit-learn (lineal, Ridge, k vecinos, bosque aleatorio, gradient boosting, red neuronal y un híbrido con la física), con y sin contexto temporal, frente a líneas base, con separación temporal y validación cruzada; mide cuánto histórico necesita un spot nuevo (Ogella) |
| `08_prevision_series_temporales` | Prevé el swell de las próximas 1 a 72 horas con modelos de series temporales (persistencia, climatología, Holt, autorregresivo, SARIMAX, análogos, bosque aleatorio, gradient boosting, red neuronal y un conjunto), añade el oleaje de cuatro puntos del Atlántico para ver venir el swell y explica cómo se prevé de verdad un temporal |
| `09_prevision_7_dias` | Descarga la previsión de oleaje (Copernicus, o Open-Meteo sin clave), viento y marea de los próximos 7 días, la traduce a cada spot y da la nota hora a hora y el mejor momento de cada día; guarda un JSON y los datos de la mini web |
| `10_boyas_correccion_tiempo_real` | Busca las boyas de oleaje del golfo de Bizkaia, mide cuánto dura el error del modelo y calcula la corrección de ahora con las últimas medidas, que aplica el notebook 09 |

## Mini web

La carpeta `web/` tiene una página local, sin servidor ni publicación: `index.html`, `estilos.css` y `app.js`.
El notebook 09 escribe la previsión en `web/datos/prevision.js` cada vez que se ejecuta, y basta con abrir
`web/index.html` en el navegador (doble clic) o recargarla. Tiene un resumen con la mejor nota de cada día en
todos los spots y, para cada spot, una tabla por horas con la nota, la ola al romper, el swell, el periodo y su
dirección, el viento con rachas y si es terral, y la marea, más una gráfica de la semana. Los datos de
`web/datos/` no se suben a GitHub porque cambian con cada previsión.

## Puesta en marcha (Windows, PowerShell)

```powershell
git clone https://github.com/AiertAka/Surf-previsiones-olas.git
cd Surf-previsiones-olas
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy config\api_keys.example.json config\api_keys.json
```

Después, rellena `config/api_keys.json` con tu usuario y contraseña de Copernicus y, si usas Euskalmet,
con tu email. La clave privada de Euskalmet va en `config/euskalmet/privateKey.pem`. Por último abre el
proyecto con `code .` (VS Code) o `jupyter lab` y ejecuta los notebooks en orden.

## Seguridad de las claves

Las claves solo viven en tu ordenador. `config/api_keys.json`, la carpeta `config/euskalmet/` y cualquier
fichero `.pem` están en `.gitignore`, así que nunca se suben a GitHub, y los notebooks las leen sin
mostrarlas ni imprimirlas. En el repositorio solo está la plantilla `config/api_keys.example.json`, con los
valores vacíos.

## Estado y próximos pasos

- [x] Estructura del repositorio y gestión segura de claves
- [x] Descarga, limpieza y análisis del oleaje (2015-2025)
- [x] Comparativa de modelos de previsión
- [x] Viento, marea y tabla unificada (notebooks 03 y 04)
- [ ] Descargar las estaciones de Euskalmet (notebook 03, falta ejecutarlo con tus claves)
- [x] Calibrar las ventanas de exposición de cada spot
- [x] Altura en rompiente (fórmula de rotura) y nota de 1 a 5 con reglas por spot
- [x] Comparar modelos de aprendizaje automático con la ventana física (notebook 07)
- [x] Previsión con series temporales y curva de aprendizaje de un spot nuevo (notebooks 07 y 08)
- [x] Coordenadas exactas, rangos y marea de Ogella
- [ ] Validar con medidas reales (Euskalmet no tiene boyas activas junto a los spots)
- [x] Previsión de 7 días por spot (notebook 09)
- [x] Corrección con boyas en tiempo real (notebook 10)
- [x] Mini web local con la previsión de 7 días
