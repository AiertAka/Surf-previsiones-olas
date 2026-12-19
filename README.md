# Surf previsiones olas

Modelos de previsión de surf para **Lekeitio, Laga y Mundaka**, con un enfoque que se puede
generalizar a otros spots, y una mini web demo.

La idea clave: cada spot tiene una **ventana de exposición**, es decir, las direcciones de swell que
le entran de lleno. Un spot protegido como Lekeitio recibe mucho menos oleaje cuando el swell no
viene de su ventana. La fórmula es común y solo cambian los parámetros de cada spot
(`config/spots.json`), así que un spot nuevo solo necesita su descripción.

## Estructura

```
config/
  api_keys.example.json   plantilla de claves (la real, api_keys.json, NO se sube)
  spots.json              descripción y ventana de exposición de cada spot
datos/
  originales/             datos tal como se descargan de cada fuente, sin tocar
  transformados/          datos limpios y unificados en un mismo formato
docs/                     documentación (comparativa de modelos de previsión…)
notebooks/                todo el trabajo, en .ipynb explicados con markdown
modelos/                  modelos entrenados
resultados/figuras/       gráficos
web/                      mini web demo
```

`datos/` y `modelos/` no se suben a GitHub porque pesan mucho y se regeneran con los notebooks.

## Puesta en marcha

```bash
python -m venv .venv
source .venv/bin/activate        # en Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp config/api_keys.example.json config/api_keys.json   # y rellena tus claves
jupyter lab
```

## Seguridad de las API keys

- Las claves solo están en `config/api_keys.json`, que está en `.gitignore` y nunca se sube.
- En el repositorio solo está la plantilla `config/api_keys.example.json`, con los valores vacíos.
- Los notebooks leen las claves de ese fichero y nunca las escriben ni las imprimen:

```python
import json
with open("../config/api_keys.json", encoding="utf-8") as f:
    claves = json.load(f)
clave = claves["euskalmet"]
```
