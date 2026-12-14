"""Entrenamiento en z-scores, proyección posterior y exportación local."""
import gzip
import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.mixture import GaussianMixture
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA
from sklearn.metrics import silhouette_score, davies_bouldin_score
from sklearn.preprocessing import StandardScaler
from threadpoolctl import threadpool_limits

from .datos import leer, preparar, POC, BASE

OUT = Path("build")
SEED = 42


def guardar(nombre, datos):
    with gzip.GzipFile(OUT / (nombre + ".json.gz"), "wb", compresslevel=3, mtime=0) as f:
        f.write(json.dumps(datos, ensure_ascii=False, separators=(",", ":"),
                           allow_nan=False).encode())


def catalogo(df):
    OUT.mkdir(exist_ok=True)
    album = df.groupby(["principal", "album_name"], sort=False).ngroup()
    columnas = ["track_name", "artists", "album_name", "track_genre", "popularity", "mode"]
    tabla = df[columnas + POC].assign(album=album)
    guardar("catalogo", list(tabla.itertuples(name=None)))


def perfiles(df, x, labels):
    grupos = []
    for i in range(int(labels.max()) + 1):
        ix = np.flatnonzero(labels == i)
        g = df.iloc[ix]
        dist = np.linalg.norm(x[ix] - x[ix].mean(axis=0), axis=1)
        generos = g.track_genre.str.split("|", regex=False).explode().value_counts()
        grupos.append(dict(id=i, count=len(g), means=g[POC].mean().round(4).tolist(),
                           popularity=round(float(g.popularity.mean()), 1),
                           genres=list(generos.head(6).items()),
                           representatives=g.index[dist.argsort()[:4]].tolist()))
    return grupos


RESULTADOS = Path("resultados")
METODOS = {"km": "K-Means", "gm": "Mezcla gaussiana"}


def entrenar(x, k, algo, seed=SEED):
    if algo == "km":
        model = KMeans(k, n_init=10, random_state=seed)
    else:
        model = GaussianMixture(n_components=k, covariance_type="full", n_init=2,
                                max_iter=200, random_state=seed)
    model.fit(x)
    if algo == "gm" and not model.converged_:
        raise RuntimeError("La mezcla no convergió")
    return model


def muestrear(df):
    return df.sample(4000, random_state=SEED).index


def comparar(df):
    filtrado = df[df.speechiness < .7]
    muestra, comunes = muestrear(df), muestrear(filtrado)
    RESULTADOS.mkdir(exist_ok=True)
    pd.DataFrame({"completo": muestra, "comunes": comunes}).to_csv(
        RESULTADOS / "muestras.csv", index=False)
    resultados, perfiles_todos = [], {}
    # Decisiones de etapa documentadas en docs/experimentos.md.
    etapas = [(df, POC, "km"), (df, BASE, "km"), (df, BASE, "gm"),
              (filtrado, BASE, "km")]
    for tabla, variables, algo in etapas:
        filtro = tabla is filtrado
        scaler = StandardScaler()
        x = scaler.fit_transform(tabla[variables])
        ix = tabla.index.get_indexer(comunes)
        assert (ix >= 0).all()
        espacio = str(len(variables)) + ("f" if filtro else "")
        for k in range(4, 9):
            nombre = f"{algo}{len(variables)}{k}" + ("f" if filtro else "")
            model = entrenar(x, k, algo)
            y = model.predict(x)
            assert len(np.unique(y)) == k
            pca = PCA(n_components=3, svd_solver="full").fit(x)
            if k == 4 and algo == "km":
                guardar("pca" + espacio, pca.transform(x).round(5).tolist())
            info = dict(id=nombre, espacio=espacio, k=k, features=variables, filtered=filtro,
                        algo=METODOS[algo], seed=SEED, count=len(tabla),
                        params=model.get_params(),
                        pcaExplained=pca.explained_variance_ratio_.tolist(),
                        common=float(silhouette_score(x[ix], y[ix])),
                        db=float(davies_bouldin_score(x, y)), silhouette=None)
            if not filtro:
                m = tabla.index.get_indexer(muestra)
                info["silhouette"] = float(silhouette_score(x[m], y[m]))
            grupos = perfiles(tabla, x, y)
            perfiles_todos[nombre] = grupos
            resultados.append(info)
            guardar(nombre, dict(meta=info, clusters=grupos, labels=y.tolist()))
            joblib.dump((scaler, model, pca), OUT / f"{nombre}.joblib")
            print(nombre, info["silhouette"], info["common"], info["db"],
                  [g["count"] for g in grupos], flush=True)
    for nombre, datos in [("modelos", resultados), ("perfiles", perfiles_todos)]:
        (RESULTADOS / f"{nombre}.json").write_text(
            json.dumps(datos, ensure_ascii=False, indent=2), encoding="utf8")
    guardar("modelos", resultados)


if __name__ == "__main__":
    with threadpool_limits(1):
        df = preparar(leer())
        catalogo(df)
        comparar(df)
