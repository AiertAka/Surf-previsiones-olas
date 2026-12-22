# Cómo predicen las olas Windguru y otros servicios

Este documento resume cómo funcionan las previsiones de olas que usamos los surfistas (Windguru,
Surfline, Puertos del Estado…), qué modelos hay detrás y dónde encaja nuestro proyecto.

## 1. La cadena de una previsión de olas

Casi todas las previsiones siguen los mismos pasos. Lo que cambia es hasta qué paso llega cada servicio.

```
1. Modelo atmosférico     →  2. Modelo de oleaje     →  3. Transformación    →  4. Ajuste por spot
   (viento sobre el mar)      en aguas profundas         hacia la costa          (estadística, ML,
   GFS, ECMWF, ICON, WRF…     WAM, WAVEWATCH III,        SWAN, refracción,        observaciones,
                              MFWAM                      batimetría               forecasters)
```

1. **Modelo atmosférico.** Calcula el viento sobre todo el océano. El viento es lo que genera las olas.
2. **Modelo espectral de oleaje.** Con ese viento calcula cómo nace, crece y viaja la energía de las
   olas por el océano. Su resultado en cada punto de la malla es un **espectro**: cuánta energía llega
   de cada dirección y con cada periodo. De ahí salen la altura significativa, el periodo y la
   dirección, y la separación entre swell y mar de viento. Ejemplos: WAM (ECMWF, DWD), WAVEWATCH III
   (NOAA) y MFWAM (Météo-France). Trabajan en **aguas profundas**, con mallas de 3 a 25 km.
3. **Transformación hacia la costa.** Un modelo como SWAN, con la batimetría detallada, calcula cómo
   se refracta, se difracta y pierde energía la ola al acercarse a la costa. Es caro y solo se hace en
   sitios concretos, como los puertos.
4. **Ajuste por spot.** Se corrige el resultado con lo que se sabe del spot: históricos, cámaras,
   reportes y la experiencia de los forecasters. Se traduce en altura en la rompiente y en una nota.

## 2. Windguru

**Qué es:** un **agregador**. No tiene un modelo de olas propio. Muestra en una tabla la salida de
varios modelos públicos para el punto de malla más cercano al spot.

**Modelos que ofrece:** en su propia web cita, entre otros, GFS, ICON, WRF, AROME, HARMONIE, NAM,
GDPS, GWAM y EWAM. Algunos son atmosféricos (viento) y otros son de oleaje: GWAM y EWAM son los
modelos WAM del servicio meteorológico alemán (DWD). Según guías de terceros, también ofrece el
modelo de olas de ECMWF (IFS-WAM, 9 km).

**Cómo leerlo:**
- **Altura de ola:** es la altura significativa **en mar abierto**, en el punto de malla, no la ola
  que vas a surfear. En un spot protegido la ola real puede ser bastante menor, y en un fondo que
  concentra energía puede ser mayor.
- **Periodo:** por debajo de unos 10 s suele ser mar de viento; desde unos 12 s, mar de fondo
  (groundswell) con mucha más energía.
- **Dirección:** de dónde viene el swell. Es lo que decide si entra o no en un spot como Lekeitio.
- **Varios modelos a la vez:** si discrepan mucho en periodo o dirección, la previsión es incierta.

**Limitación clave:** Windguru no hace los pasos 3 y 4. No sabe que Lekeitio está protegida por la
isla de San Nicolás: si el modelo dice 2 m del NO, Windguru enseña 2 m.

## 3. Modelos de oleaje que hay detrás

Datos de la [documentación de la API marina de Open-Meteo](https://open-meteo.com/en/docs/marine-weather-api),
que da acceso a casi todos ellos de forma gratuita.

| Modelo | Organismo | Zona | Malla | Alcance | Se actualiza |
|---|---|---|---|---|---|
| ECMWF WAM | ECMWF | Global | 9 km | 15 días | Cada 6 h |
| MeteoFrance MFWAM | Météo-France (Copernicus) | Global | 0,08° (~8 km) | 10 días | Cada 12 h |
| DWD EWAM | Servicio alemán (DWD) | Europa | 0,05° (~5 km) | 78 h | Cada 12 h |
| DWD GWAM | Servicio alemán (DWD) | Global | 0,25° (~25 km) | 174 h | Cada 12 h |
| NCEP GFS Wave (WAVEWATCH III) | NOAA | Global | 0,25° (~25 km), 0,16° en el Atlántico norte | 16 días | Cada 6 h |
| ERA5-Ocean (reanálisis) | Copernicus Clima | Global | 0,5° (~50 km) | Histórico desde 1940 | Diario |
| **Copernicus IBI** (el que usamos) | Copernicus Marine | Iberia, Bizkaia e Irlanda | 0,027° (~3 km) | Histórico desde 1980 y previsión aparte | Mensual (histórico) |

Con nuestro producto de Copernicus, la malla de ~3 km es la más fina de la tabla. Aun así, la bahía
de Lekeitio mide del orden de un kilómetro, así que ningún modelo de esta tabla "ve" bien su protección.

## 4. Otros servicios

### Puertos del Estado (y AEMET)
- Previsión oficial de oleaje para las costas españolas, con modelos WAM anidados (mallas cada vez
  más finas, con una subregión para el Cantábrico).
- Para los puertos usa **SWAN** (sistema SAPO), que transforma el oleaje hasta la costa: es el paso 3
  de la cadena.
- Alcance de 72 h, dos ejecuciones al día. Fuente: [descripción del sistema de predicción](https://portus.puertos.es/mf/Descripci%C3%B3n_Pred_Oleaje_es.pdf).
  Es un documento antiguo y algunos detalles, como el modelo de viento que cita, pueden haber cambiado.
- Además tiene **boyas reales**, como la de Bilbao-Vizcaya, que nos sirven para validar.

### Surfline (modelo LOTUS)
Es el ejemplo más completo de toda la cadena, según su [propia descripción](https://www.surfline.com/lp/whatsnew/features/lotus-swell-model):
- Lleva los datos de aguas profundas "hasta la playa" con batimetría de alta resolución y modelos costeros.
- Usa **machine learning** y observaciones (25 años de reportes de surf, 20 años de cámaras, satélites
  y boyas) para corregir cada spot. Por ejemplo, detectaron que en un spot el modelo se quedaba corto
  unos 60 cm con swells largos del NO y lo ajustaron.
- Forecasters humanos revisan y corrigen la previsión.

## 5. Por qué fallan en spots como Lekeitio

1. **Resolución:** un modelo de 5 a 25 km no distingue una bahía, un cabo o una isla.
2. **Refracción y difracción:** la ola gira al notar el fondo y "dobla" alrededor de cabos e islas.
   Los swells de periodo largo lo hacen más, por eso a veces entran en sitios protegidos.
3. **Sombra:** según la dirección, un cabo o una isla tapan el swell por completo.
4. **Marea:** cambia la profundidad y la forma de romper, como en Mundaka.
5. **Viento local:** el relieve desvía el viento y el modelo no lo ve.

## 6. Dónde encaja nuestro proyecto

El proyecto es una versión pequeña de lo que hace Surfline, sin modelos costeros caros:

| Paso | Windguru | Surfline LOTUS | Nuestro proyecto |
|---|---|---|---|
| 1. Viento | Varios modelos | Sí | Open-Meteo |
| 2. Oleaje en aguas profundas | Varios modelos | Sí | Copernicus IBI (histórico) y Open-Meteo / IBI (previsión) |
| 3. Transformación a la costa | No | Sí (modelos costeros) | **Ventana de exposición** de cada spot: factor según la dirección del swell |
| 4. Ajuste por spot | No | ML con observaciones y forecasters | Calibración con Copernicus, corrección con boyas y, más adelante, con sesiones propias |
| Generalizar a otros spots | Automático, pero sin corregir | Spot a spot | Basta con describir el spot (coordenadas, orientación, marea y rangos) |

La idea clave es el paso 3: en vez de simular la física de la costa con SWAN, describimos cada spot
con pocos parámetros y aprendemos su efecto con los datos. Así sirve para spots nuevos y corrige
justo lo que Windguru no corrige, como la protección de Lekeitio.

## Fuentes

- [Open-Meteo, API marina: modelos y resoluciones](https://open-meteo.com/en/docs/marine-weather-api)
- [Windguru: ayuda sobre modelos](https://www.windguru.cz/help.php?sec=models)
- [Guía de terceros para leer Windguru (Imsouane)](https://www.kazawave.com/blog/how-to-read-windguru-imsouane)
- [Surfline: modelo LOTUS](https://www.surfline.com/lp/whatsnew/features/lotus-swell-model)
- [Puertos del Estado: descripción del sistema de predicción de oleaje](https://portus.puertos.es/mf/Descripci%C3%B3n_Pred_Oleaje_es.pdf)
- [NOAA: modelos de oleaje (GFS-Wave / WAVEWATCH III)](https://www.emc.ncep.noaa.gov/emc/pages/numerical_forecast_systems/wavemodels.php)
- [Copernicus Marine: IBI_MULTIYEAR_WAV_005_006](https://data.marine.copernicus.eu/product/IBI_MULTIYEAR_WAV_005_006/description)
