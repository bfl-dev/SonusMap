# SonusMap

Explorador de canciones y álbumes para Ingeniería de Datos. Agrupa pistas por sus descriptores musicales, permite comparar 20 configuraciones preentrenadas y sitúa las pistas disponibles de un álbum frente a conjuntos aleatorios del mismo tamaño.

**Resultado principal.** De 114.000 filas quedan 89.583 canciones únicas válidas. K-Means con seis variables y cinco grupos en el catálogo completo alcanza una silueta de 0,2306 sobre 4.000 pistas. La separación es modesta y la partición es estable (ARI ≥ 0,985 en las repeticiones). Supera a una referencia con columnas permutadas (silueta nula 0,151), con el mayor exceso de seis variables entre k=2 y k=8. Depende de la escala: con cuantiles normales la partición cambia (ARI 0,26). La mezcla gaussiana no muestra un mínimo de BIC en ese rango. El mapa PCA explica el 74,48 % de la varianza. Los géneros y la popularidad solo aportan contexto. Ver [informe, comparación por etapas, perfiles y casos](docs/experimentos.md).

## Abrir la app

En el repositorio ya preparado, desde la raíz, ejecutar en Linux o macOS si el servidor está detenido.

```bash
.venv/bin/python app.py
```

Abrir [http://127.0.0.1:8000](http://127.0.0.1:8000). Usar Ctrl+C para detenerlo. El servidor entrega los datos comprimidos y solo escucha en la máquina local.

### Desde una copia nueva

1. Descargar el [Spotify Tracks Dataset de Maharshi Pandya en Kaggle](https://www.kaggle.com/datasets/maharshipandya/-spotify-tracks-dataset) con **Download**, descomprimir y colocar `dataset.csv` junto a `app.py`. El CSV original queda fuera de Git. El lector comprueba el SHA-256 `b202fa49909b2d5cef71a04b1d21243cfeb36414535f2ca9272aa646721177bd`. Conservar los bytes del archivo original, sin volver a guardarlo desde una planilla.
2. Usar Python 3.14 (probado con 3.14.10 en Linux). En la raíz ejecutar lo siguiente.

```bash
python3.14 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python app.py
```

En Windows usar `py -3.14 -m venv .venv` y `.venv\Scripts\Activate.ps1`. La primera apertura prepara el catálogo local usando el CSV. Git incluye las etiquetas, perfiles, proyecciones y referencias de álbumes. Para usar el mapa no se necesita entrenar, instalar Node ni conectar una cuenta de Spotify.

## Recorrido de revisión

Pulsa **?** junto a **Mapa del catálogo** para interpretar PC1, PC2 y PC3. La guía muestra qué rasgos destacan en cada eje y qué porcentaje de la variación explica para la configuración activa.

1. Con el modelo inicial, girar el mapa, usar la rueda para acercar y seleccionar un punto. El contador muestra 5.973 de 89.583 pistas inicialmente. Se dibuja una de cada quince en orden del CSV y se añaden las selecciones de búsqueda. Los perfiles resaltan los puntos del grupo dentro de esa muestra.
2. Buscar **Blinding Lights** de The Weeknd. Abrir el cluster 5 para consultar medias, etiquetas, popularidad y pistas representativas. Probar las pestañas **Artistas** con Arctic Monkeys y **Géneros** con reggaeton.
3. Buscar en **Álbumes** el disco **Favourite Worst Nightmare**. Se observan 11 pistas en dos grupos. Probar **Aquamosh** de Plastilina Mosh. Hay diez pistas en tres grupos y una dispersión de 1,78 frente a 2,20 de mediana aleatoria.
4. Mantener Aquamosh seleccionado y cambiar a K-Means, k=5, nueve variables, completo. Pasará a dos grupos. Abrir **Sobre el modelo** y revisar variables y métricas. Probar la mezcla gaussiana o el filtrado, cambiar color, tamaño y forma y pulsar **Restablecer**.
5. Buscar **Random Access Memories** para ver el límite de cobertura con dos pistas. Las claves de álbum son aproximadas. Las distancias se calculan antes de proyectar.

## Reproducir el estudio

Con el entorno activado y el servidor detenido, ejecutar desde la raíz.

```bash
python pipeline.py
python -m unittest discover -s tests -v
jupyter nbconvert --to notebook --execute --inplace notebooks/01_auditoria.ipynb notebooks/02_modelado.ipynb
python app.py
```

El pipeline regenera los resultados y archivos de la aplicación. La primera ejecución de UMAP puede tardar por la compilación de Numba. La etapa final de sensibilidad (rango de k, referencia nula, BIC y escalas) tarda unos tres minutos con un hilo. Las bibliotecas numéricas, el hardware y los empates pueden introducir variaciones pequeñas o permutar etiquetas.

| Archivo | Función |
|---|---|
| [01_auditoria.ipynb](notebooks/01_auditoria.ipynb) | Diagnóstico de calidad, distribución, correlaciones y criterio de filtrado |
| [02_modelado.ipynb](notebooks/02_modelado.ipynb) | Compara las corridas, reentrena el modelo principal y comprueba vecindarios y álbumes |
| [sonusmap](sonusmap) | Lectura y limpieza, entrenamiento, referencias aleatorias, validación y controles de sensibilidad |
| [resultados](resultados) | Parámetros, métricas, perfiles, ID de evaluación y mapas PCA y UMAP de la muestra y controles de sensibilidad |
| [build](build) | JSON comprimido para la app. El pipeline también guarda localmente el catálogo y por ajuste un archivo joblib con escalador, modelo y PCA |
| [web](web) | Adaptación del HTML, CSS y JavaScript del [PoC original](https://sonusmap-poc.jazzylime7.chatgpt.site) al catálogo y experimentos locales |

### Prueba de interfaz opcional

Con la aplicación corriendo, en otra terminal de la raíz y con Node 24 y npm instalados, ejecutar lo siguiente.

```bash
npm ci
npm test
```

La prueba carga la página por HTTP con jsdom y Canvas nativo. Comprueba dibujo, cuatro tipos de búsqueda, ficha, perfil, ambos casos, cobertura insuficiente, cambio de algoritmo, variables y escenario, y controles visuales. La revisión visual en un navegador de escritorio queda a cargo del equipo.

## Estado de revisión

- [x] Pipeline y notebooks ejecutados. Verificados los tres controles de datos y la prueba de interfaz.
- [x] Comprobado el arranque desde un archivo de Git extraído con el CSV y el entorno de Python.
- [ ] Revisión visual del equipo, aprobación de resultados y video.
- [ ] Publicación de la versión aprobada, comprobación de permisos y entrega en Campus Virtual antes del lunes 14 de diciembre de 2026 a las 09:00 de Chile.

La versión candidata sigue Gitflow con ramas de funcionalidad integradas en `develop` y una rama de revisión `release/1.0.0`. Las canciones externas y el entrenamiento interactivo quedan fuera de esta entrega.
