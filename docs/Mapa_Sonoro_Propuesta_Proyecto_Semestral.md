# Mapa Sonoro

Propuesta de proyecto semestral de minería de datos

Presentación para aprobación académica  
18 de octubre de 2026

## Resumen ejecutivo

Se propone desarrollar Mapa Sonoro, un explorador analítico de canciones que utiliza clustering para organizar un catálogo musical según sus características sonoras, emocionales aproximadas y armónicas. Su función central será un mapa 3D global, con una vista de detalle por cluster, búsquedas y herramientas para interpretar las agrupaciones y analizar la cohesión de álbumes.

La primera versión incluirá el explorador completo y la comparación de modelos entrenados previamente sobre el Spotify Tracks Dataset. El trabajo académico abarcará análisis exploratorio de datos, preparación de variables, comparación de alternativas y validación de resultados. El ingreso de canciones nuevas y el laboratorio de experimentación interactiva se reservan para futuras iteraciones.

## Problema y pregunta de investigación

Las etiquetas de género y la popularidad permiten describir un catálogo, pero por sí solas no muestran sus relaciones de similitud sonora. Dos canciones de géneros distintos pueden compartir características, mientras que las canciones de un mismo álbum pueden ser heterogéneas. El proyecto busca hacer visibles esas relaciones y explicar qué rasgos sostienen cada agrupación.

La pregunta central es cómo cambian las agrupaciones y la cohesión observada de los álbumes al variar las características musicales, el algoritmo y el uso del dataset completo o de un subconjunto filtrado.

## Objetivo general

Construir y evaluar un explorador musical interactivo que permita investigar similitudes entre canciones mediante clustering y visualización 3D, con resultados reproducibles e interpretables.

## Objetivos específicos

- **Preparar y comprender los datos.** Examinar calidad, distribuciones, correlaciones, duplicados y cobertura de álbumes.
- **Comparar agrupamientos.** Evaluar conjuntos de variables y algoritmos en los escenarios completo y filtrado.
- **Facilitar la exploración.** Integrar búsquedas, detalle por cluster, visualización configurable y análisis de álbumes.
- **Sustentar los hallazgos.** Documentar métricas, estabilidad, ejemplos interpretables y límites de las conclusiones.

## Público objetivo

Personas interesadas en descubrir relaciones musicales, oyentes que quieran explorar artistas y álbumes, y estudiantes o docentes que necesiten examinar resultados de minería de datos. La interfaz deberá ser comprensible sin conocimientos previos de clustering.

## Datos y criterios de agrupamiento

### Spotify Tracks Dataset

Se utilizará el Spotify Tracks Dataset de Maharshi Pandya, publicado en Kaggle y disponible también en el repositorio del autor en Hugging Face. El catálogo consultado contiene 114 000 registros tabulares e incluye identificadores, nombres de canciones, artistas y álbumes, género, popularidad y descriptores musicales \[1, 2\]. El tamaño final, los géneros efectivos y la cantidad de canciones únicas se determinarán al auditar la versión descargada.

La unidad de agrupamiento será la canción identificada por track_id. Se eliminará la duplicación de una misma canción en la matriz de entrenamiento, conservando sus relaciones con géneros y álbumes en los metadatos. Las versiones con identificadores diferentes se revisarán antes de decidir si representan la misma grabación.

### Características candidatas

| **Bloque** | **Variables candidatas** | **Tratamiento propuesto** |
| --- | --- | --- |
| Sonoro y rítmico | danceability, energy, loudness, tempo, acousticness, instrumentalness, speechiness y liveness | Escalar variables continuas y revisar asimetrías, valores atípicos y redundancia. |
| Emocional aproximado | valence y lectura conjunta con energy | Usar como aproximación descriptiva del carácter musical; no como emoción real del oyente. |
| Armónico y métrico | key, mode y time_signature | Comparar codificación categórica o circular de la tonalidad; evitar tratar sus códigos como una escala lineal. |
| Control de sensibilidad | duration_ms | Evaluar su aporte con y sin duración para detectar si domina la distancia. |

Estos bloques son perspectivas de análisis, no copias de variables: energy se incorporará una sola vez. Se compararán bloques por separado y combinaciones, cuidando que el número de columnas o su escala no determine por sí solo el peso de cada perspectiva.

### Variables para búsqueda e interpretación

Género y popularidad quedarán excluidos de las variables de clustering, de la distancia entre canciones y de la proyección. Se utilizarán después para describir los grupos, buscar, resaltar y comparar distribuciones. Nombres, artistas y álbumes servirán como identificadores de consulta, sin intervenir en la formación de clusters.

### Escenarios completo y filtrado

El escenario completo conservará el catálogo tras la limpieza común. El filtrado aplicará reglas explícitas sobre los descriptores musicales para estudiar un subconjunto más homogéneo, por ejemplo al revisar contenido predominantemente hablado. Las reglas y umbrales se fijarán después del EDA, sin filtrar por género o popularidad. Se informarán exclusiones, cambios de composición y resultados en las canciones compartidas.

## Metodología y comparación de alternativas

### Análisis exploratorio de datos

- **Auditoría inicial.** Fijar versión y procedencia del archivo; revisar tipos, valores faltantes, rangos inválidos, duplicados y consistencia de identificadores. Distinguir registros originales de canciones únicas.
- **Exploración univariada y conjunta.** Examinar distribuciones, dispersión, correlaciones y relaciones entre variables. Revisar especialmente redundancia entre energía y sonoridad, estimaciones de tempo y valores de tonalidad no válidos.
- **Cobertura e interpretación.** Describir géneros, popularidad y disponibilidad de canciones por álbum como contexto. No usarlos para construir los grupos ni exigir que estos reproduzcan las etiquetas existentes.
- **Preparación reproducible.** Definir imputación o exclusión justificada, escalamiento estándar o robusto, transformaciones y codificación. Guardar cada transformación junto al modelo que la utiliza.

### Diseño comparativo

La comparación se organizará por etapas para poder atribuir los cambios a decisiones concretas. Primero se variarán los bloques de características con un algoritmo base; luego se compararán algoritmos en las configuraciones más informativas; finalmente se repetirá el contraste en los escenarios completo y filtrado. Se conservarán las alternativas descartadas y la razón de su descarte.

| **Dimensión** | **Alternativas iniciales** | **Criterio de decisión** |
| --- | --- | --- |
| Características | Sonoras; emocionales aproximadas; armónicas; combinaciones | Aporte a separación, estabilidad e interpretación. |
| Agrupamiento | K-means como base; mezclas gaussianas; una alternativa de densidad como HDBSCAN | Geometría de grupos, incertidumbre, ruido y costo. |
| Preparación | Escalamiento estándar o robusto y codificaciones de tonalidad | Sensibilidad a escala, atípicos y codificación. |
| Proyección 3D | PCA como referencia y UMAP como alternativa | Legibilidad y conservación de vecindarios. |
| Cobertura | Dataset completo y subconjunto filtrado | Cambios explicables y estabilidad sobre canciones comunes. |

### Separación entre clustering y proyección

El agrupamiento se calculará en el espacio de características preparado; el mapa 3D será una representación para explorarlo. Se evitará elegir un modelo solo por la apariencia de sus puntos. PCA y UMAP se compararán como proyecciones, con parámetros y semillas documentados. Los ejes se identificarán como componentes de la proyección, salvo que exista una interpretación validada \[3, 4\].

No se fija de antemano el número de clusters ni un algoritmo ganador. Se explorará un rango acotado de parámetros. Cuando el costo exija muestreo, se documentará la muestra y se comprobará la solución final sobre el catálogo correspondiente.

## Explorador analítico de la primera versión

### Mapa 3D global y detalle por cluster

La pantalla principal mostrará el catálogo activo en un espacio 3D donde cada punto represente una canción. La posición reflejará la proyección de sus características; el color inicial identificará el cluster. El usuario podrá rotar, acercar y seleccionar puntos. La ficha de una canción mostrará título, artista, álbum, géneros disponibles, características y asignación de grupo.

Al seleccionar un cluster se abrirá una vista enfocada, con las canciones del grupo, su tamaño, perfil de características y distribuciones de género y popularidad. El detalle conservará el contexto del mapa global y permitirá reconocer canciones representativas o alejadas del perfil del grupo. No implicará entrenar un nuevo agrupamiento durante la navegación.

### Búsquedas y selección

- **Canción.** Encontrar coincidencias del catálogo, distinguir versiones y resaltar la canción elegida en el mapa.
- **Artista.** Localizar sus canciones y observar su concentración o dispersión entre clusters; contemplar colaboraciones.
- **Álbum.** Resaltar las canciones disponibles y abrir sus indicadores de cohesión y distribución entre grupos.
- **Género.** Resaltar coincidencias y mostrar su distribución entre clusters, conservando el resto del catálogo como contexto.

La búsqueda operará sobre el dataset cargado. Una consulta sin coincidencias lo indicará claramente y no incorporará canciones externas.

### Visualización configurable

Se implementará una base visual clara con controles acotados. El color podrá alternar entre cluster y variables continuas como energía o valence; el tamaño podrá representar popularidad o mantenerse uniforme. La forma se reservará para categorías pequeñas, como modo mayor o menor, y la transparencia distinguirá la selección del contexto.

Cada configuración mostrará su leyenda y permitirá restablecer la vista inicial. El género se explorará mediante búsqueda y distribución; asignar una forma a cada género dificultaría la lectura. Los cambios de apariencia no modificarán los modelos ni la pertenencia a los clusters.

### Comparación de modelos preentrenados

El usuario podrá alternar y comparar configuraciones guardadas, con su escenario, variables, algoritmo, parámetros, métricas y perfiles de cluster. En esta propuesta, preentrenado significa ajustado previamente durante el trabajo analítico y cargado por la aplicación. El entrenamiento se realizará fuera de la interfaz. La comparación conservará la selección cuando la canción exista en ambos escenarios y advertirá que las coordenadas y los números de cluster pueden cambiar.

## Cohesión de álbumes y evaluación

### Análisis de cohesión de álbumes

La cohesión se entenderá como similitud entre las canciones disponibles de un álbum bajo una representación musical concreta. El análisis combinará su localización en el mapa con medidas calculadas en el espacio de características, evitando confundir cercanía visual con evidencia suficiente de similitud.

- **Dispersión interna.** Calcular la distancia media de las canciones al centro del álbum en el espacio preparado; una menor dispersión indicará mayor homogeneidad bajo esa configuración.
- **Distribución entre clusters.** Mostrar cuántos grupos ocupa el álbum, la proporción de canciones en el grupo dominante y la dispersión de esa distribución. Ninguna medida aislada decidirá su cohesión.
- **Referencia comparable.** Contrastar la dispersión con conjuntos aleatorios del mismo número de canciones y del mismo escenario, usando repeticiones y semillas registradas.
- **Cobertura y trazabilidad.** Mostrar cantidad de canciones observadas, representación y modelo utilizados. Si hay muy pocas canciones, marcar evidencia insuficiente en vez de asignar una calificación concluyente.

Se utilizará una clave provisional de artista y nombre de álbum, revisando homónimos, colaboraciones, recopilatorios y reediciones. El dataset no garantiza la discografía completa. Por ello, el resultado describirá las pistas observadas y no se presentará como una valoración artística o de calidad del álbum.

### Validación de las alternativas

| **Aspecto** | **Evidencia que se obtendrá** |
| --- | --- |
| Calidad interna | Silhouette y Davies-Bouldin cuando sean aplicables; tamaños de grupos y proporción de ruido en modelos de densidad. |
| Estabilidad | Repeticiones con distintas semillas y muestras; comparación de particiones sobre las mismas canciones mediante el índice de Rand ajustado o ARI. |
| Interpretación | Perfiles de variables, canciones representativas y casos de contraste; género y popularidad solo como contexto posterior. |
| Proyección | Conservación de vecinos respecto del espacio de características y revisión de distorsiones del mapa 3D. |
| Uso y rendimiento | Pruebas de búsqueda, navegación, comparación, leyendas y tiempos de respuesta con el catálogo activo. |

Las métricas se leerán en conjunto \[3\]. Las comparaciones directas requerirán el mismo conjunto de canciones y una representación compatible; los resultados de espacios distintos se contextualizarán. En modelos con ruido se reportará también la cobertura evaluada. No se usará la coincidencia con géneros como criterio para seleccionar el mejor modelo.

No se promete un valor mínimo de separación antes de analizar los datos. Un resultado con estructura débil también será válido si se demuestra y explica con evidencia.

## Alcance y plan de trabajo

### Compromiso de la primera versión

La primera versión entregará el explorador analítico completo sobre un catálogo fijo. Su alcance incluye tanto el desarrollo de la aplicación como la investigación que sustenta los modelos; no se limita a una visualización de un único agrupamiento.

| **Componente** | **Primera versión** | **Futuras iteraciones** |
| --- | --- | --- |
| Datos y análisis | EDA, limpieza, escenarios completo y filtrado, comparación de características y algoritmos. | Otras fuentes y actualización del catálogo. |
| Exploración | Mapa 3D global, detalle por cluster y búsquedas por canción, artista, álbum y género. | Nuevos recorridos de descubrimiento e integraciones. |
| Interpretación | Perfiles de grupos, análisis de cohesión de álbumes y visualización configurable. | Análisis musical más detallado y fuentes complementarias. |
| Modelos | Selección y comparación de configuraciones entrenadas previamente. | Laboratorio experimental con entrenamiento y ajuste interactivo. |
| Canciones externas | Consulta de canciones presentes en el dataset. | Ingreso de una canción nueva y asignación o incorporación al mapa. |

El ingreso de canciones nuevas requerirá resolver cómo obtener descriptores compatibles y cómo asignarles un grupo y una posición. El laboratorio experimental requerirá gestionar entrenamiento, recursos y resultados dentro de la interfaz. Ambas funciones quedan fuera del MVP y podrán abordarse después de validar el explorador.

### Secuencia propuesta para el semestre

- **Etapa 1 — Definición y EDA.** Confirmar los criterios académicos, auditar el dataset y documentar decisiones de calidad y filtrado.
- **Etapa 2 — Preparación y modelos.** Construir el procesamiento reproducible, comparar alternativas y seleccionar las configuraciones que se publicarán en el explorador.
- **Etapa 3 — Aplicación.** Integrar mapas, búsqueda, perfiles de cluster, análisis de álbumes y comparación de modelos guardados.
- **Etapa 4 — Validación y entrega.** Revisar métricas, estabilidad, usabilidad y rendimiento; preparar informe, demostración y conclusiones.

### Productos de entrega propuestos

Se entregarán el informe académico, los análisis reproducibles de EDA y modelado, el catálogo preparado con sus reglas de transformación, los modelos y proyecciones guardados, y una aplicación funcional acompañada de instrucciones de uso. Las fechas y el formato final se ajustarán al calendario y a los requisitos del curso.

## Limitaciones y validaciones pendientes

### Límites que deben acompañar los resultados

- **Representatividad del catálogo.** La muestra de Spotify no equivale a toda la música disponible. El filtrado puede introducir sesgos; se documentarán sus efectos y la población que cada resultado describe.
- **Alcance de los descriptores.** Valence y energía aproximan rasgos musicales, sin medir respuestas emocionales individuales. Tonalidad y modo no describen progresiones de acordes ni toda la estructura armónica. No se analizarán letras ni audio crudo en el MVP.
- **Distorsión y dependencia del método.** La reducción a tres dimensiones puede acercar o separar puntos de forma engañosa. Los clusters dependen de variables, escalas y parámetros; sus etiquetas no son categorías musicales universales.
- **Identidad y cobertura de álbumes.** Los metadatos pueden mezclar ediciones y contener solo parte de un álbum. La deduplicación deberá preservar sus relaciones y evitar conclusiones basadas en cobertura insuficiente.
- **Capacidad de la aplicación.** El catálogo global puede exigir carga progresiva, aceleración gráfica o niveles de detalle. Se mantendrá todo el catálogo activo disponible para búsqueda; cualquier agregación o muestra visual indicará su cobertura y permitirá acceder al detalle.
- **Dependencias externas.** El funcionamiento se basará en una copia versionada del dataset y artefactos locales, sin requerir consultas en vivo a Spotify. Se confirmarán condiciones de uso y atribución de la versión elegida.

### Decisiones por validar con el profesor

Se solicitará confirmar la pertinencia del problema, el uso de clustering como técnica principal y la suficiencia del dataset para el proyecto semestral. También deberán acordarse el número y la profundidad de las alternativas exigidas, los criterios de evaluación, las fechas y los entregables del curso.

Tras el EDA quedarán por resolver las reglas del subconjunto filtrado, las codificaciones y ponderaciones, los parámetros y modelos finales, la cobertura mínima para analizar álbumes y los objetivos de rendimiento. Estas decisiones se justificarán con evidencia antes de cerrar la implementación. La aprobación del explorador completo como primera versión deberá considerar el tiempo disponible del semestre.

### Referencias

[\[1\] Maharshi Pandya — Spotify Tracks Dataset](https://www.kaggle.com/datasets/maharshipandya/-spotify-tracks-dataset) — Publicación original del dataset en Kaggle.

[\[2\] Repositorio del autor en Hugging Face](https://huggingface.co/datasets/maharshipandya/spotify-tracks-dataset) — Catálogo y campos de la versión consultada.

[\[3\] scikit-learn — Clustering](https://scikit-learn.org/stable/modules/clustering.html) — Alternativas de agrupamiento y evaluación.

[\[4\] UMAP — Basic UMAP Parameters](https://umap-learn.readthedocs.io/en/latest/parameters.html) — Configuración e interpretación de proyecciones.

Fuentes consultadas el 18 de octubre de 2026.
