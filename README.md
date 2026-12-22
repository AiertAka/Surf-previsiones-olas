# Surf previsiones olas

Previsión de surf hecha desde cero con datos públicos y modelos propios para cinco picos de la costa de
Bizkaia: **Lekeitio, Laga (Peñón y La Sponga), Ogella y Mundaka**. El proyecto descarga once años de
oleaje, mide cuánto swell llega realmente a cada pico, compara modelos de aprendizaje automático y de
series temporales, prevé los próximos siete días con una nota de 1 a 5 por hora y lo enseña en una
pequeña web local.

**Informe final:** [docs/Informe_previsiones_surf_Bizkaia.pdf](docs/Informe_previsiones_surf_Bizkaia.pdf)

![Web local con la previsión de la semana](docs/img/web.jpg)

## Propósito

Las webs de previsión dan la altura, el periodo y la dirección de las olas **en mar abierto**. Pero esa
cifra no se traduce igual en todos los picos. Lekeitio está protegido por la isla de San Nicolás y el cabo,
y con swell del oeste apenas recibe una parte del oleaje. Laga, abierto al noroeste, recibe bastante más. La
Sponga solo funciona en bajamar, y un mismo viento puede ser terral en un pico y de mar en el de al lado.

El proyecto tiene tres objetivos:

1. **Traducir** el oleaje de mar abierto a lo que llega a cada pico, con su protección, su marea y su viento.
2. **Prever** la próxima semana y explicar por qué cada día es bueno o malo en cada pico.
3. **Entender los límites** de todo ello: cuánto se puede fiar uno de la previsión y dónde falla.

### Alcance: una demo a escala de Bizkaia

Es una demostración, no un servicio de previsión. Está calibrada para cinco picos entre Mundaka y Lekeitio,
con un punto de referencia en mar abierto, el mareógrafo de Bilbao y la boya de Bilbao-Vizcaya. El método,
en cambio, no tiene nada de local. Los datos de Copernicus existen para toda la costa europea, la ventana
de cada pico se calibra sola y la red neuronal transfiere lo aprendido a un pico nuevo. Añadir un pico
consiste en poner sus coordenadas y sus rangos de tamaño en `config/spots.json`. Ogella se añadió así, al
final, para comprobarlo.

## Cómo funciona

```
Copernicus (oleaje)  ─┐
Open-Meteo (viento)  ─┼─► ventana de exposición ─► altura al romper ─► nota de 1 a 5 ─► web
Marea (armónicos)    ─┤   (y red neuronal)          (Komar-Gaughan)    (tamaño, periodo,
Boya (corrección)    ─┘                                                  viento y marea)
```

- **Ventana de exposición.** Es la fracción del swell de mar abierto que llega a cada pico según su
  dirección. Se ajusta con una curva de cinco parámetros calibrada con once años de Copernicus.
- **Altura al romper.** Sale de la fórmula de rotura de Komar y Gaughan, que tiene en cuenta el periodo.
- **Nota.** Es el producto de cuatro puntuaciones (tamaño, periodo, viento y marea), así que basta un
  factor malo para estropear el día. Los rangos de cada pico salen de la experiencia local.
- **Previsión.** Usa la previsión de oleaje de Copernicus y la de viento de Open-Meteo. En las primeras
  horas se corrige con la última medida de la boya.

## Resultados principales

| Qué se midió | Resultado |
|---|---|
| Ventana calibrada frente a porcentaje fijo por pico | Entre un 27 y un 38 % menos de error (0,10 a 0,11 m) |
| Mejor modelo de aprendizaje automático (red neuronal + contexto) | RMSE 0,067 m frente a 0,098 m de la ventana; R² 0,987 |
| Pico nuevo (Ogella) sin datos propios / con un mes | 0,12 m / 0,089 m |
| Series temporales en Laga a 24 h, solo con el pico / con el Atlántico | 0,46 m / 0,26 m |
| Corrección con la boya de Bilbao-Vizcaya | Un 45 % menos de error a 1 h, un 22 % a 6 h y un 17 % a 24 h |
| Previsión genérica sin protección ni marea en Lekeitio | El 33 % de sus "días buenos" tiene en realidad nota de 2 o menos |

## Limitaciones

Conviene leer el apartado 5 del informe antes de fiarse de la nota.

- **Es una predicción de predicciones.** El error del viento previsto, del modelo de olas y de la traducción
  a cada pico se va sumando. Los 0,067 m de la red solo miden la traducción, no el acierto a varios días.
- **Son modelos sencillos.** Windguru, Surfline o Surf-Forecast combinan varios modelos, batimetría de alta
  resolución, cámaras y previsores humanos. Este proyecto no pretende ganarles.
- **No hay validación en la playa.** No existe ninguna medida de las olas en la rompiente de estos picos.
- **La mejor previsión sigue siendo mirar el mar.** La previsión sirve para elegir el día y el pico
  candidatos. La decisión final se toma conociendo el sitio y yendo a verlo.

## Estructura del repositorio

```
Surf-previsiones-olas/
├── README.md
├── requirements.txt          librerías de Python necesarias
├── config/
│   ├── spots.json            coordenadas, orientación, marea y rangos de tamaño de cada pico
│   ├── api_keys.example.json plantilla de claves (la real, api_keys.json, no se sube)
│   └── euskalmet/            clave privada de Euskalmet (no se sube)
├── notebooks/                todo el trabajo, del 01 al 10, explicado paso a paso
├── datos/
│   ├── originales/           datos tal como se descargan de cada fuente (no se suben)
│   └── transformados/        datos limpios y unificados (no se suben)
├── modelos/                  modelos entrenados (no se suben)
├── resultados/
│   ├── figuras/              gráficos que generan los notebooks
│   └── prevision/            previsiones guardadas con su fecha
├── web/                      mini web local
│   ├── index.html, estilos.css, app.js
│   ├── img/                  foto de la portada
│   └── datos/                previsión que escribe el notebook 09 (no se sube)
└── docs/
    ├── Informe_previsiones_surf_Bizkaia.pdf   informe final
    ├── comparativa_modelos_prevision.md       cómo predicen Windguru, Surfline y Puertos del Estado
    └── img/                                   imágenes del README
```

Todo el trabajo está en notebooks, con una explicación en texto de cada paso: no hay ficheros `.py`. Los
datos, los modelos y la previsión de la web no se suben porque pesan mucho o cambian a diario, y se
regeneran ejecutando los notebooks.

## Notebooks

Se ejecutan en orden. Del 01 al 08 construyen y evalúan el método con el histórico. El 09 y el 10 son
los que se usan para la previsión de la semana.

| Notebook | Qué hace |
|---|---|
| `01_descarga_copernicus` | Descarga el oleaje horario 2015-2025 de Copernicus |
| `02_limpieza_analisis_copernicus` | Limpia el oleaje, elige el punto de malla de cada pico y lo analiza (rosas de swell, climatología, temporales, protección de Lekeitio) |
| `03_descarga_viento_marea_euskalmet` | Descarga el viento de Open-Meteo, un año de marea del mareógrafo de Bilbao y prepara el acceso a Euskalmet |
| `04_union_oleaje_viento_marea` | Calcula la marea de cualquier fecha, clasifica el viento según cada playa y lo une todo en una tabla |
| `05_calibrar_ventanas_exposicion` | Mide qué fracción del swell de mar abierto llega a cada pico según su dirección y ajusta su ventana de exposición |
| `06_altura_rompiente_y_nota` | Calcula la altura de la ola al romper y la nota de 1 a 5 con reglas por pico, y la compara con una previsión sin protección ni marea |
| `07_modelos_aprendizaje_automatico` | Compara modelos de scikit-learn (lineal, Ridge, k vecinos, bosque aleatorio, gradient boosting, red neuronal e híbrido) frente a líneas base, con separación temporal y validación cruzada; mide cuánto histórico necesita un pico nuevo (Ogella) |
| `08_prevision_series_temporales` | Prevé el swell de 1 a 72 horas con series temporales (persistencia, climatología, Holt, autorregresivo, SARIMAX, análogos, árboles, red neuronal y un conjunto) y con el oleaje de cuatro puntos del Atlántico |
| `09_prevision_7_dias` | Descarga la previsión de oleaje, viento y marea, la traduce a cada pico, da la nota hora a hora y guarda los datos de la web |
| `10_boyas_correccion_tiempo_real` | Busca las boyas del golfo de Bizkaia, mide cuánto dura el error del modelo y calcula la corrección con las últimas medidas |

## Fuentes de datos

| Dato | Fuente | Clave |
|---|---|---|
| Oleaje horario 2015-2025 (malla de unos 3 km) | Copernicus Marine, reanálisis `IBI_MULTIYEAR_WAV_005_006` | Cuenta gratuita de Copernicus |
| Previsión de oleaje (10 días) | Copernicus `IBI_ANALYSISFORECAST_WAV_005_005`, o Météo-France vía Open-Meteo | Copernicus (o ninguna) |
| Boyas de oleaje | Copernicus `INSITU_IBI_PHYBGCWAV_DISCRETE_MYNRT_013_033` | Copernicus |
| Oleaje del Atlántico (4 puntos) | Reanálisis ERA5 vía Open-Meteo Marine API | No |
| Viento histórico y previsto | Open-Meteo | No |
| Marea | Mareógrafo de Bilbao (Puertos del Estado), con predicción armónica (UTide) | No |
| Viento medido en la costa | API de Euskalmet | Claves de Euskalmet |

En [docs/comparativa_modelos_prevision.md](docs/comparativa_modelos_prevision.md) se explica cómo predicen
Windguru, Surfline y Puertos del Estado y dónde encaja este proyecto.

## Puesta en marcha (Windows, PowerShell)

```powershell
git clone https://github.com/AiertAka/Surf-previsiones-olas.git
cd Surf-previsiones-olas
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy config\api_keys.example.json config\api_keys.json
```

Rellena `config/api_keys.json` con tu usuario y contraseña de Copernicus y, si usas Euskalmet, con tu
email. La clave privada de Euskalmet va en `config/euskalmet/privateKey.pem`. Después abre el proyecto con
`code .` o `jupyter lab` y ejecuta los notebooks en orden.

## Ver la previsión de la semana

1. Ejecuta `notebooks/10_boyas_correccion_tiempo_real.ipynb`, que es opcional y corrige las primeras horas
   con la boya.
2. Ejecuta `notebooks/09_prevision_7_dias.ipynb`.
3. Abre `web/index.html` con doble clic. La página funciona en local, sin servidor ni publicación.

Para actualizarla otro día basta con volver a ejecutar el 09 y recargar la página.

## Seguridad de las claves

Las claves solo viven en tu ordenador. `config/api_keys.json`, la carpeta `config/euskalmet/` y cualquier
fichero `.pem` están en `.gitignore`, así que nunca se suben a GitHub, y los notebooks las leen sin
mostrarlas. En el repositorio solo está la plantilla `config/api_keys.example.json`, con los valores vacíos.

## Estado

- [x] Descarga, limpieza y análisis del oleaje (2015-2025)
- [x] Viento, marea y tabla unificada
- [x] Ventanas de exposición calibradas para cada pico
- [x] Altura en rompiente y nota de 1 a 5 con reglas por pico
- [x] Comparación de modelos de aprendizaje automático y de series temporales
- [x] Pico nuevo (Ogella) y curva de aprendizaje
- [x] Previsión de 7 días con corrección por boyas
- [x] Mini web local
- [x] Informe final
- [ ] Descargar las estaciones de Euskalmet (falta ejecutar el notebook 03 con las claves)
- [ ] Validar la nota en la playa con un diario de sesiones
- [ ] Medir el error real de la previsión con las previsiones archivadas

Proyecto personal y no comercial. La previsión es experimental: no sirve para decidir si es seguro meterse
al agua.
